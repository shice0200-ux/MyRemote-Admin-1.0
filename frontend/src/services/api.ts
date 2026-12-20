// 后端 API 连接探测与演示模式说明。
// 原则：
// 1. 后端业务 API 尚未实现时，页面只使用明确标记的演示数据；
// 2. 不伪造“真实成功”状态，所有无后端支持的写操作统一走 demoAction 提示；
// 3. 后端连接状态通过真实 HTTP 健康检查获取，不做假。

export const API_BASE: string = import.meta.env.VITE_API_BASE_URL || '/api/v1'

export interface BackendState {
  /** 是否真实连接到 AI Red Team 后端 API */
  connected: boolean
  /** 当前页面数据是否处于演示模式（未连接后端时恒为 true） */
  demoMode: boolean
  message: string
  checkedAt: string
  endpoint: string
}

export const DEMO_NOTICE =
  '当前未连接 AI Red Team 后端 API，页面展示的数据均为演示数据，不代表真实测试任务、真实攻击结果或真实防御检测结果。'

export async function checkBackend(): Promise<BackendState> {
  const endpoint = `${API_BASE}/health`
  const checkedAt = new Date().toLocaleString('zh-CN', { hour12: false })
  const controller = new AbortController()
  const timer = window.setTimeout(() => controller.abort(), 2500)
  try {
    const res = await fetch(endpoint, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    })
    if (!res.ok) {
      return {
        connected: false,
        demoMode: true,
        message: `后端健康检查返回 HTTP ${res.status}，业务 API 尚未实现`,
        checkedAt,
        endpoint,
      }
    }
    const contentType = res.headers.get('content-type') || ''
    if (!contentType.includes('application/json')) {
      return {
        connected: false,
        demoMode: true,
        message: '未检测到后端 JSON API（可能返回了前端静态页面）',
        checkedAt,
        endpoint,
      }
    }
    const data = (await res.json()) as Record<string, unknown>
    if (data && data.demo === true) {
      return {
        connected: false,
        demoMode: true,
        message: '后端声明为占位/演示服务，业务 API 不可用',
        checkedAt,
        endpoint,
      }
    }
    const status = String(data?.status ?? '').toLowerCase()
    if (status === 'ok' || status === 'healthy' || status === 'operational') {
      return {
        connected: true,
        demoMode: false,
        message: `已连接后端 API：${API_BASE}`,
        checkedAt,
        endpoint,
      }
    }
    return {
      connected: false,
      demoMode: true,
      message: '后端健康检查响应格式未识别，按演示模式处理',
      checkedAt,
      endpoint,
    }
  } catch {
    return {
      connected: false,
      demoMode: true,
      message: '无法连接后端 API，当前为演示数据模式',
      checkedAt,
      endpoint,
    }
  } finally {
    window.clearTimeout(timer)
  }
}

/**
 * 演示模式写操作反馈文案。
 * 注意：不使用“成功”字样，避免把前端模拟伪装成真实后端结果。
 */
export function demoActionText(action: string): string {
  return `演示模式：已在前端模拟「${action}」，该操作未提交到后端 API，刷新页面后不会保留。`
}
