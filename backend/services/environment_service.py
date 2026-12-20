"""AI Red Team - 测试环境校验与连通性检查服务

原则：
- 登记环境 != 已成功隔离：创建环境后状态为 pending_check，必须通过真实检查才会变为 active；
- 允许测试的网络范围仅限私有网段 / 回环地址，拒绝公网与其他范围；
- 测试目标必须属于环境登记目标，且解析后的 IP 必须落在允许网段内。
"""

import ipaddress
import socket
import uuid
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional, Tuple
from urllib.parse import urlparse

import httpx
from sqlalchemy.orm import Session

from backend.core.config import settings
from backend.db.models import EnvironmentChecks, EnvironmentTargets, TestEnvironments

# 允许的测试网络范围：RFC1918 私有网段 + 本地回环
ALLOWED_NETWORKS = [
    ipaddress.ip_network("10.0.0.0/8"),
    ipaddress.ip_network("172.16.0.0/12"),
    ipaddress.ip_network("192.168.0.0/16"),
    ipaddress.ip_network("127.0.0.0/8"),
]

ALLOWED_ISOLATION_LEVELS = {"strict", "isolated"}
ALLOWED_ENV_TYPES = {"container", "isolated_network", "vm", "local"}


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


def validate_network_cidr(cidr: Optional[str]) -> Tuple[bool, str]:
    if not cidr:
        return False, "未配置允许测试的网络范围"
    try:
        net = ipaddress.ip_network(cidr, strict=False)
    except ValueError:
        return False, f"网络范围格式非法: {cidr}"
    if not any(net.subnet_of(allowed) for allowed in ALLOWED_NETWORKS):
        return False, f"网络范围 {cidr} 不属于允许的私有/回环测试网段"
    return True, "ok"


def extract_host(address: str) -> Optional[str]:
    value = (address or "").strip()
    if not value:
        return None
    if "://" in value:
        return urlparse(value).hostname
    return value.split("/")[0].split(":")[0] or None


def resolve_host_ips(host: str) -> List[str]:
    if not host:
        return []
    try:
        ipaddress.ip_address(host)
        return [host]
    except ValueError:
        pass
    if host == "localhost":
        return ["127.0.0.1"]
    try:
        infos = socket.getaddrinfo(host, None)
    except socket.gaierror:
        return []
    ips = []
    for info in infos:
        ip = info[4][0]
        if ip not in ips:
            ips.append(ip)
    return ips


def check_target_in_scope(target: EnvironmentTargets, network_cidr: Optional[str]) -> Tuple[bool, str, List[str]]:
    """校验目标地址解析结果是否全部落在环境允许网段内。"""
    ok, detail = validate_network_cidr(network_cidr)
    if not ok:
        return False, detail, []
    net = ipaddress.ip_network(network_cidr, strict=False)
    host = extract_host(target.address)
    if not host:
        return False, "目标地址为空或无法解析", []
    ips = resolve_host_ips(host)
    if not ips:
        return False, f"无法解析目标主机: {host}", []
    outside = [ip for ip in ips if ipaddress.ip_address(ip) not in net]
    if outside:
        return False, f"目标 {host} 解析地址 {outside} 不在允许网段 {network_cidr} 内", ips
    return True, "ok", ips


def target_base_url(target: EnvironmentTargets) -> str:
    address = (target.address or "").strip()
    if address.startswith("http://") or address.startswith("https://"):
        return address.rstrip("/")
    protocol = (target.protocol or "http").strip() or "http"
    port = f":{target.port}" if target.port else ""
    path = (target.path or "").strip()
    if path and not path.startswith("/"):
        path = "/" + path
    return f"{protocol}://{address}{port}{path}".rstrip("/")


def _probe_target(target: EnvironmentTargets, timeout: float) -> Dict[str, Any]:
    """真实连通性探测：HTTP 服务使用受限 GET，其他目标使用 TCP 连接。"""
    host = extract_host(target.address)
    if target.target_type in ("web_service", "auth_service", "receiver_endpoint"):
        url = target_base_url(target)
        try:
            with httpx.Client(timeout=timeout, follow_redirects=False, trust_env=False) as client:
                resp = client.get(url)
            return {
                "target_id": target.target_id,
                "reachable": True,
                "probe": "http_get",
                "url": url,
                "status_code": resp.status_code,
                "detail": "HTTP 服务可达",
            }
        except Exception as exc:  # noqa: BLE001
            return {
                "target_id": target.target_id,
                "reachable": False,
                "probe": "http_get",
                "url": url,
                "status_code": None,
                "detail": f"HTTP 探测失败: {exc.__class__.__name__}",
            }
    port = target.port or 80
    try:
        with socket.create_connection((host, port), timeout=timeout):
            pass
        return {
            "target_id": target.target_id,
            "reachable": True,
            "probe": "tcp_connect",
            "address": f"{host}:{port}",
            "detail": "TCP 连接成功",
        }
    except OSError as exc:
        return {
            "target_id": target.target_id,
            "reachable": False,
            "probe": "tcp_connect",
            "address": f"{host}:{port}",
            "detail": f"TCP 连接失败: {exc.__class__.__name__}",
        }


def run_environment_check(db: Session, env: TestEnvironments, user) -> EnvironmentChecks:
    """执行真实环境检查：授权 / 隔离级别 / 网段 / 目标登记 / 目标连通性。

    只有全部检查通过才会将环境置为 active 且 isolation_verified=True。
    """
    now = utcnow()
    checks: List[Dict[str, Any]] = []

    # 1) 授权状态
    auth_ok = (env.authorization_status or "") == "authorized"
    if auth_ok and env.authorization_expires_at is not None:
        expires = env.authorization_expires_at
        if expires.tzinfo is None:
            expires = expires.replace(tzinfo=timezone.utc)
        auth_ok = expires > now
    checks.append({
        "name": "environment_authorization",
        "passed": auth_ok,
        "detail": "环境授权有效" if auth_ok else "环境未授权或授权已过期",
    })

    # 2) 隔离级别与类型
    isolation_ok = (env.isolation_level or "") in ALLOWED_ISOLATION_LEVELS
    checks.append({
        "name": "isolation_level",
        "passed": isolation_ok,
        "detail": f"隔离级别 {env.isolation_level}" if isolation_ok else "隔离级别必须为 strict 或 isolated",
    })
    type_ok = (env.env_type or "") in ALLOWED_ENV_TYPES
    checks.append({
        "name": "environment_type",
        "passed": type_ok,
        "detail": f"环境类型 {env.env_type}" if type_ok else "环境类型不在允许范围",
    })

    # 3) 允许测试的网络范围
    cidr_ok, cidr_detail = validate_network_cidr(env.network_cidr)
    checks.append({"name": "network_cidr", "passed": cidr_ok, "detail": cidr_detail})

    # 4) 已登记目标
    targets = (
        db.query(EnvironmentTargets)
        .filter(EnvironmentTargets.environment_id == env.id, EnvironmentTargets.enabled.is_(True))
        .all()
    )
    checks.append({
        "name": "targets_registered",
        "passed": len(targets) > 0,
        "detail": f"已登记启用目标 {len(targets)} 个" if targets else "环境未登记任何启用的测试目标",
    })

    results: List[Dict[str, Any]] = []
    scope_all_ok = True
    for target in targets:
        in_scope, scope_detail, ips = check_target_in_scope(target, env.network_cidr)
        if not in_scope:
            scope_all_ok = False
        probe = _probe_target(target, timeout=min(settings.EXECUTION_REQUEST_TIMEOUT, 5))
        probe["in_scope"] = in_scope
        probe["scope_detail"] = scope_detail
        probe["resolved_ips"] = ips
        results.append(probe)
    checks.append({
        "name": "targets_in_network_scope",
        "passed": scope_all_ok and bool(targets),
        "detail": "全部目标均在允许网段内" if scope_all_ok and targets else "存在不在允许网段内或无法解析的目标",
    })
    reachable_all = bool(targets) and all(r["reachable"] for r in results)
    checks.append({
        "name": "targets_reachable",
        "passed": reachable_all,
        "detail": "全部目标可达" if reachable_all else "存在不可达目标",
    })

    passed = all(c["passed"] for c in checks)
    check = EnvironmentChecks(
        id=str(uuid.uuid4()),
        check_id=f"CHK-{uuid.uuid4().hex[:10].upper()}",
        environment_id=env.id,
        status="passed" if passed else "failed",
        checks=checks,
        results=results,
        checked_by=user.id,
        checked_at=now,
    )
    db.add(check)

    env.last_check_status = check.status
    env.last_check_at = now
    env.isolation_verified = bool(passed)
    env.status = "active" if passed else "check_failed"
    env.updated_at = now
    db.add(env)
    return check
