# 安全与平台边界
敏感权限默认拒绝；管理员不能代替设备用户同意。任务执行只允许 health.check、agent.info、user.notify；clipboard.write 仅作为受授权任务接口占位，当前 Agent 明确不执行。禁止任意 Shell、隐蔽屏幕采集、静默剪切板读取和绕过 OS 权限。

当前仅提供 Python Agent 基础版，不是 Windows Service 或安装包。Android/iOS 原生客户端未交付；iOS 不支持通用常驻 Agent 和任意系统控制。远程桌面/WebRTC、键鼠控制、文件传输、剪切板原生 UI、真正定时调度器均属于后续开发。
