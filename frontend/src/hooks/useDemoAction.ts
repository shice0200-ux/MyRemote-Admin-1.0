import { App } from 'antd'
import { demoActionText } from '../services/api'

/**
 * 演示模式操作反馈：统一提示“前端模拟、未提交后端”，不显示虚假成功状态。
 */
export function useDemoAction() {
  const { message } = App.useApp()

  const notifyDemo = (action: string, extra?: string) => {
    message.info({
      content: extra ? `${demoActionText(action)} ${extra}` : demoActionText(action),
      duration: 4,
    })
  }

  const notifyValidation = (text: string) => {
    message.warning({ content: text, duration: 3 })
  }

  return { notifyDemo, notifyValidation }
}
