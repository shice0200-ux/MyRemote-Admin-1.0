import { createContext, useContext, useMemo, useState, type ReactNode } from 'react'

export interface DemoSession {
  username: string
  displayName: string
  role: string
  /** 登录态为演示模式（后端认证 API 尚未实现） */
  demo: true
  loginAt: string
}

interface AuthContextValue {
  session: DemoSession | null
  /** 演示登录：当前无后端认证 API，仅建立前端演示会话 */
  demoLogin: (username: string, _password: string) => DemoSession
  logout: () => void
}

const STORAGE_KEY = 'art_demo_session'

const AuthContext = createContext<AuthContextValue | null>(null)

function readSession(): DemoSession | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as DemoSession
    if (parsed && parsed.username && parsed.demo === true) return parsed
    return null
  } catch {
    return null
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<DemoSession | null>(() => readSession())

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      demoLogin: (username: string, _password: string) => {
        const next: DemoSession = {
          username,
          displayName: username,
          role: '演示管理员',
          demo: true,
          loginAt: new Date().toLocaleString('zh-CN', { hour12: false }),
        }
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
        setSession(next)
        return next
      },
      logout: () => {
        localStorage.removeItem(STORAGE_KEY)
        setSession(null)
      },
    }),
    [session],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
