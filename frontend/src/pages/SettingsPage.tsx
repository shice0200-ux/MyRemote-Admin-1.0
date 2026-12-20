import { useState } from 'react'
import { Button, Form, Input, InputNumber, Select, Space, Switch, Tabs, Tag, Typography } from 'antd'
import { ApiOutlined, FolderOpenOutlined, RobotOutlined, SafetyCertificateOutlined, SettingOutlined, SyncOutlined, ThunderboltOutlined } from '@ant-design/icons'
import PageHeader from '../components/PageHeader'
import PanelCard from '../components/PanelCard'
import DemoBanner, { DemoBadge } from '../components/DemoBanner'
import KvGrid from '../components/KvGrid'
import { useBackend } from '../contexts/BackendContext'
import { useDemoAction } from '../hooks/useDemoAction'
import { API_BASE } from '../services/api'

interface BasicFormValues {
  systemName: string
  adminUrl: string
  defaultLang: 'zh' | 'en'
  sessionTimeout: string
}

interface AiFormValues {
  provider: 'local' | 'external' | 'custom'
  endpoint: string
  model: string
  apiKey: string
}

export default function SettingsPage() {
  const { state: backend, checking, refresh } = useBackend()
  const { notifyDemo } = useDemoAction()
  const [basicForm] = Form.useForm<BasicFormValues>()
  const [aiForm] = Form.useForm<AiFormValues>()
  const [aiEnabled, setAiEnabled] = useState(false)
  const [evidencePath, setEvidencePath] = useState('/data/ai-red-team/evidence')
  const [retentionDays, setRetentionDays] = useState(180)
  const [readonlyProtect] = useState(true)

  const saveBasic = async () => {
    const values = await basicForm.validateFields()
    notifyDemo(`保存基础设置（系统名称：${values.systemName}）`)
  }

  const saveAi = async () => {
    const values = await aiForm.validateFields()
    notifyDemo(`保存 AI 引擎配置（${aiEnabled ? `已启用，模型提供方：${values.provider}` : '当前未启用'}）`, 'AI 引擎为可选组件，不影响系统启动与核心功能。')
  }

  const saveEvidence = () => {
    notifyDemo(`保存证据存储设置（存储路径：${evidencePath}，保留 ${retentionDays} 天）`)
  }

  const checkBackend = async () => {
    const next = await refresh()
    notifyDemo(`重新检测后端连接：${next.message}`)
  }

  const basicTab = (
    <PanelCard title="基础设置" hint={<DemoBadge />}>
      <Form
        form={basicForm}
        layout="vertical"
        requiredMark={false}
        style={{ maxWidth: 560 }}
        initialValues={{
          systemName: 'AI Red Team · 安全测试管理平台',
          adminUrl: 'http://localhost:5173',
          defaultLang: 'zh',
          sessionTimeout: '30',
        }}
      >
        <Form.Item label="系统名称" name="systemName" rules={[{ required: true, message: '请输入系统名称' }]}>
          <Input />
        </Form.Item>
        <Form.Item label="管理端访问地址" name="adminUrl" rules={[{ required: true, message: '请输入管理端地址' }]}>
          <Input placeholder="http://localhost:5173" />
        </Form.Item>
        <Space size={12} wrap>
          <Form.Item label="默认界面语言" name="defaultLang" rules={[{ required: true }]}>
            <Select style={{ width: 200 }} options={[{ label: '简体中文', value: 'zh' }, { label: 'English', value: 'en' }]} />
          </Form.Item>
          <Form.Item label="会话超时（分钟）" name="sessionTimeout" rules={[{ required: true }]}>
            <Select style={{ width: 160 }} options={['15', '30', '60', '120'].map((v) => ({ label: `${v} 分钟`, value: v }))} />
          </Form.Item>
        </Space>
        <Form.Item>
          <Button type="primary" onClick={() => void saveBasic()}>保存基础设置（演示）</Button>
        </Form.Item>
      </Form>
      <Typography.Text type="secondary">演示模式：基础设置仅在前端提示，不会写入后端配置文件；界面语言切换请在右上角切换按钮操作。</Typography.Text>
    </PanelCard>
  )

  const backendTab = (
    <>
      <PanelCard title="后端 API 连接状态" hint={<DemoBadge text="真实健康探测" />}>
        <KvGrid
          items={[
            { label: '连接状态', value: backend.connected ? <Tag color="green">已连接</Tag> : <Tag color="gold">未连接 · 演示模式</Tag> },
            { label: '健康检查接口', value: <span className="mono">{backend.endpoint}</span> },
            { label: 'API 基础地址', value: <span className="mono">{API_BASE}</span> },
            { label: '检测结果', value: backend.message },
            { label: '最近检测时间', value: backend.checkedAt || '—' },
            { label: '数据模式', value: backend.demoMode ? <Tag color="gold">演示数据</Tag> : <Tag color="green">后端数据</Tag> },
          ]}
        />
        <Space style={{ marginTop: 14 }}>
          <Button type="primary" icon={<SyncOutlined spin={checking} />} loading={checking} onClick={() => void checkBackend()}>
            重新检测后端连接
          </Button>
        </Space>
      </PanelCard>
      <PanelCard title="说明" hint={<DemoBadge />}>
        <ul style={{ margin: 0, paddingLeft: 18, lineHeight: 2, fontSize: 13 }}>
          <li>当前阶段 AI Red Team 后端业务 API 尚未实现，前端通过 Vite 代理将 <span className="mono">/api</span> 转发至 <span className="mono">http://localhost:8000</span>。</li>
          <li>连接检测仅调用真实健康检查接口 <span className="mono">GET {API_BASE}/health</span>，不会伪造“已连接”状态。</li>
          <li>未连接后端时，所有页面数据均为明确标记的演示数据，写操作仅在前端提示，不会提交到后端。</li>
          <li>后续接入后端 API 时，只需将各页面的演示数据替换为对应接口返回，并保留演示数据标识逻辑。</li>
        </ul>
      </PanelCard>
    </>
  )

  const aiTab = (
    <>
      <PanelCard title="可选 AI 引擎配置" hint={<DemoBadge />}>
        <div className="demo-banner info" style={{ marginBottom: 14 }}>
          <RobotOutlined />
          <div>AI 引擎为可选增强组件，不是系统启动依赖；未启用时所有核心功能（项目管理、任务、工具、证据、策略）均可正常运行。</div>
        </div>
        <Space style={{ marginBottom: 14 }}>
          <span style={{ fontWeight: 500 }}>启用 AI 引擎</span>
          <Switch checked={aiEnabled} onChange={setAiEnabled} checkedChildren="启用" unCheckedChildren="未启用" />
          {!aiEnabled && <Tag>未启用 · 不影响核心功能</Tag>}
        </Space>
        <Form
          form={aiForm}
          layout="vertical"
          requiredMark={false}
          style={{ maxWidth: 560 }}
          initialValues={{ provider: 'local', endpoint: 'http://127.0.0.1:11434', model: 'local-test-model', apiKey: '' }}
        >
          <Form.Item label="模型提供方" name="provider" rules={[{ required: true }]}>
            <Select options={[{ label: '本地模型服务', value: 'local' }, { label: '外部模型服务', value: 'external' }, { label: '自定义模型服务', value: 'custom' }]} />
          </Form.Item>
          <Form.Item label="服务地址" name="endpoint" rules={[{ required: true, message: '请输入模型服务地址' }]}>
            <Input placeholder="http://127.0.0.1:11434" disabled={!aiEnabled} />
          </Form.Item>
          <Form.Item label="模型名称" name="model" rules={[{ required: true, message: '请输入模型名称' }]}>
            <Input placeholder="local-test-model" disabled={!aiEnabled} />
          </Form.Item>
          <Form.Item label="访问密钥（可选）" name="apiKey">
            <Input.Password placeholder="演示环境勿填写真实密钥" disabled={!aiEnabled} />
          </Form.Item>
          <Form.Item>
            <Button type="primary" onClick={() => void saveAi()}>保存 AI 配置（演示）</Button>
          </Form.Item>
        </Form>
        <Typography.Text type="secondary">
          安全约束：AI 引擎不得直接获得系统终端、文件系统或网络访问权限，不得自动执行工具调用、自动修改测试场景或自动批准审批。
        </Typography.Text>
      </PanelCard>
    </>
  )

  const evidenceTab = (
    <PanelCard title="证据存储设置" hint={<DemoBadge />}>
      <Form layout="vertical" requiredMark={false} style={{ maxWidth: 560 }}>
        <Form.Item label="证据存储根目录">
          <Input value={evidencePath} onChange={(e) => setEvidencePath(e.target.value)} placeholder="/data/ai-red-team/evidence" />
        </Form.Item>
        <Space size={12} wrap>
          <Form.Item label="哈希算法">
            <Select style={{ width: 180 }} value="sha256" disabled options={[{ label: 'SHA-256（固定）', value: 'sha256' }]} />
          </Form.Item>
          <Form.Item label="证据保留天数">
            <InputNumber min={30} max={3650} value={retentionDays} onChange={(v) => setRetentionDays(v ?? 180)} style={{ width: 160 }} />
          </Form.Item>
        </Space>
        <Form.Item label="原始证据只读保护">
          <Space>
            <Switch checked={readonlyProtect} disabled />
            <span className="muted">已强制开启（原始证据禁止修改与删除）</span>
          </Space>
        </Form.Item>
        <Form.Item>
          <Button type="primary" icon={<FolderOpenOutlined />} onClick={saveEvidence}>保存证据存储设置（演示）</Button>
        </Form.Item>
      </Form>
      <div className="demo-banner info" style={{ marginBottom: 0 }}>
        <SafetyCertificateOutlined />
        <div>原始证据独立存储并保留审计记录，AI 与普通用户均不得覆盖、删除或修改原始证据；分析结果与原始证据分开保存。</div>
      </div>
    </PanelCard>
  )

  const independenceTab = (
    <>
      <PanelCard title="系统独立性与组件状态" hint={<DemoBadge />}>
        <KvGrid
          items={[
            { label: 'UDA-Manager（既有系统）', value: <Tag color="blue">独立子系统 · 不修改不接管</Tag> },
            { label: 'AI Red Team 管理端（本系统）', value: <Tag color="green">Phase 1 · 前端演示界面</Tag> },
            { label: 'AI Red Team 后端 API', value: backend.connected ? <Tag color="green">已连接</Tag> : <Tag color="gold">未连接 · 演示模式</Tag> },
            { label: 'AI 引擎（可选）', value: aiEnabled ? <Tag color="blue">已启用（演示配置）</Tag> : <Tag>未启用 · 非启动依赖</Tag> },
            { label: 'Policy Engine', value: <Tag color="gold">未接入后端</Tag> },
            { label: '演示数据模式', value: backend.demoMode ? <Tag color="gold">开启</Tag> : <Tag color="green">关闭</Tag> },
          ]}
        />
      </PanelCard>
      <PanelCard title="架构约束说明" hint={<DemoBadge />}>
        <ul style={{ margin: 0, paddingLeft: 18, lineHeight: 2, fontSize: 13 }}>
          <li><ThunderboltOutlined /> AI Red Team 为独立安全测试平台，与 UDA-Manager 完全解耦，不修改、不接管 UDA-Manager 的任何代码与数据。</li>
          <li><ApiOutlined /> AI 引擎属于可选增强组件，关闭或不可用时系统核心功能保持可用，不得成为启动依赖。</li>
          <li><SafetyCertificateOutlined /> 所有高风险操作必须经过 Policy Engine 与人工审批；AI 不得绕过策略自动执行。</li>
          <li><FolderOpenOutlined /> 原始证据只读保存，测试结论必须由证据支撑，检测（DETECTED）与拦截（BLOCKED）严格区分。</li>
          <li><SettingOutlined /> 当前阶段所有配置仅在前端演示，未写入后端；后续阶段接入后端配置 API 后在此页统一管理。</li>
        </ul>
      </PanelCard>
    </>
  )

  return (
    <div className="page-wrap">
      <PageHeader
        title="System Settings · 系统设置"
        subtitle="基础设置、后端 API 连接、可选 AI 引擎与证据存储配置（当前为演示配置）"
        extra={
          <Button icon={<SyncOutlined spin={checking} />} loading={checking} onClick={() => void checkBackend()}>
            重新检测后端连接
          </Button>
        }
      />
      <DemoBanner />

      <Tabs
        defaultActiveKey="backend"
        items={[
          { key: 'backend', label: <span><ApiOutlined /> 后端 API 连接</span>, children: backendTab },
          { key: 'ai', label: <span><RobotOutlined /> AI 引擎（可选）</span>, children: aiTab },
          { key: 'basic', label: <span><SettingOutlined /> 基础设置</span>, children: basicTab },
          { key: 'evidence', label: <span><FolderOpenOutlined /> 证据存储</span>, children: evidenceTab },
          { key: 'independence', label: <span><SafetyCertificateOutlined /> 系统独立性</span>, children: independenceTab },
        ]}
      />
    </div>
  )
}
