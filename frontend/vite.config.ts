import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// AI Red Team 管理后台（独立前端）
// 后端 API 尚未实现时，前端运行在“演示数据模式”；
// 一旦后端提供 /api/v1/* 接口，可通过 proxy 或 VITE_API_BASE_URL 直接对接。
export default defineConfig({
  plugins: [react()],
  server: {
    host: true,
    port: 5173,
    strictPort: false,
    proxy: {
      '/api': {
        target: 'http://localhost:8000',
        changeOrigin: true,
      },
    },
  },
  preview: {
    host: true,
    port: 4173,
  },
})
