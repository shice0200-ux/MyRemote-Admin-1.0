import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Alert, App, Button, Checkbox, Form, Input, Space, Tag, Typography } from 'antd'
import {
  ApiOutlined,
  AuditOutlined,
  BugOutlined,
  ExperimentOutlined,
  LockOutlined,
  SafetyCertificateOutlined,
  ThunderboltOutlined,
  WalletOutlined,
} from '@ant-design/icons'
import { useAuth } from '../contexts/AuthContext'
import { useBackend } from '../contexts/BackendContext'

const FEATURES = [
  { icon: <ThunderboltOutlined />, text: 'Attack Simulation 攻击模拟中心' },
  { icon: <ApiOutlined />, text: 'Defense Intelligence 防御情报中心' },
  { icon: <BugOutlined />, text: 'Vulnerability Analysis 漏洞分析' },
  { icon: <AuditOutlined />, text: 'Evidence Center 证据与审计' },
  { icon: <WalletOutlined />, text: 'Blockchain & Wallet Security' },
  { icon: <SafetyCertificateOutlined />, text: 'Policy Engine 策略与审批' },
]

export default function LoginPage() {
  const navigate = useNavigate()
  const { session, demoLogin } = useAuth()
  const { state: backend } = useBackend()
  const { message } = App.useApp()
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (session) navigate('/dashboard', { replace: true })
  }, [session, navigate])

  const onFinish = (values: { username: string; password: string; remember?: boolean }) => {
    setSubmitting(true)
    try {
      demoLogin(values.username.trim(), values.password)
      message.info(
        '演示模式登录：当前尚未对接后端认证 API，仅建立前端演示会话（未进行真实身份校验）。',
      )
      navigate('/dashboard', { replace: true })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="login-page">
      <div className="login-brand">
        <div>
          <Space align="center" size={12}>
            <span className="art-logo-mark" style={{ width: 44, height: 44, fontSize: 18 }}>
              ART
            </span>
            <div>
              <div style={{ fontSize: 18, fontWeight: 700 }}>AI Red Team</div>
              <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.6)' }}>
                安全攻防模拟与防御验证平台
              </div>
            </div>
          </Space>
          <h1>安全测试管理控制台</h1>
          <p>
            独立运行的安全攻防模拟与防御验证平台。在明确授权的测试环境中组织安全测试任务，
            模拟授权测试场景，检验目标防御系统的识别、检测、拦截、记录与追踪能力，并保留完整测试证据与审计记录。
          </p>
          <div className="login-feature-list">
            {FEATURES.map((f) => (
              <div className="login-feature" key={f.text}>
                {f.icon} {f.text}
              </div>
            ))}
          </div>
        </div>
        <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.45)' }}>
          Phase 1 · 可视化后台管理界面（UI 演示阶段） · 独立于 UDA-Manager 防御项目
        </div>
      </div>

      <div className="login-panel">
        <div className="login-card">
          <Typography.Title level={3} style={{ marginTop: 0, marginBottom: 4 }}>
            登录管理后台
          </Typography.Title>
          <Typography.Paragraph type="secondary" style={{ marginBottom: 16, fontSize: 13 }}>
            使用管理员账号进入 AI Red Team 安全测试控制台
          </Typography.Paragraph>

          <Alert
            type="warning"
            showIcon
            icon={<ExperimentOutlined />}
            style={{ marginBottom: 16 }}
            message="演示模式登录"
            description="后端认证 API 尚未实现。当前登录仅建立前端演示会话，不代表真实身份认证。"
          />

          <Form
            layout="vertical"
            onFinish={onFinish}
            initialValues={{ username: 'admin', remember: true }}
            requiredMark={false}
          >
            <Form.Item
              label="用户名"
              name="username"
              rules={[
                { required: true, message: '请输入用户名' },
                { min: 3, message: '用户名至少 3 个字符' },
              ]}
            >
              <Input size="large" prefix={<ExperimentOutlined />} placeholder="例如：admin" autoComplete="username" />
            </Form.Item>
            <Form.Item
              label="密码"
              name="password"
              rules={[
                { required: true, message: '请输入密码' },
                { min: 4, message: '密码至少 4 个字符' },
              ]}
            >
              <Input.Password size="large" prefix={<LockOutlined />} placeholder="演示环境：任意 ≥4 位字符" autoComplete="current-password" />
            </Form.Item>
            <Form.Item name="remember" valuePropName="checked" style={{ marginBottom: 12 }}>
              <Checkbox>记住演示登录状态（保存在浏览器本地）</Checkbox>
            </Form.Item>
            <Button type="primary" htmlType="submit" size="large" block loading={submitting}>
              登录控制台
            </Button>
          </Form>

          <div style={{ marginTop: 16, display: 'flex', flexDirection: 'column', gap: 8 }}>
            <Alert
              type="info"
              showIcon
              message="演示账号：admin / 任意 ≥4 位密码"
              description="未连接后端认证服务，任意符合校验规则的输入均可进入演示后台。"
            />
            <div style={{ fontSize: 12, color: '#6b7280', display: 'flex', justifyContent: 'space-between' }}>
              <span>后端 API 状态</span>
              <Tag color={backend.connected ? 'success' : 'warning'} style={{ marginInlineEnd: 0 }}>
                {backend.connected ? '已连接' : '未连接（演示模式）'}
              </Tag>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
