import type { ReactNode } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { Spin } from 'antd'
import { useAuth } from '../contexts/AuthContext'
import AdminLayout from '../layouts/AdminLayout'
import LoginPage from '../pages/LoginPage'
import DashboardPage from '../pages/DashboardPage'
import ProjectsPage from '../pages/ProjectsPage'
import TasksPage from '../pages/TasksPage'
import EnvironmentsPage from '../pages/EnvironmentsPage'
import AttackSimulationPage from '../pages/AttackSimulationPage'
import DefenseIntelligencePage from '../pages/DefenseIntelligencePage'
import LinkSimulationPage from '../pages/LinkSimulationPage'
import TestApplicationFactoryPage from '../pages/TestApplicationFactoryPage'
import VulnerabilityAnalysisPage from '../pages/VulnerabilityAnalysisPage'
import ToolRegistryPage from '../pages/ToolRegistryPage'
import EvidenceCenterPage from '../pages/EvidenceCenterPage'
import OptimizationCenterPage from '../pages/OptimizationCenterPage'
import BlockchainWalletPage from '../pages/BlockchainWalletPage'
import PolicyPage from '../pages/PolicyPage'
import ReportsPage from '../pages/ReportsPage'
import SettingsPage from '../pages/SettingsPage'

function RequireAuth({ children }: { children: ReactNode }) {
  const { session, initializing } = useAuth()
  const location = useLocation()
  if (initializing) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 12 }}>
        <Spin />
        <span>正在校验登录状态…</span>
      </div>
    )
  }
  if (!session) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />
  }
  return <>{children}</>
}

export default function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route
        path="/"
        element={
          <RequireAuth>
            <AdminLayout />
          </RequireAuth>
        }
      >
        <Route index element={<Navigate to="/dashboard" replace />} />
        <Route path="dashboard" element={<DashboardPage />} />
        <Route path="projects" element={<ProjectsPage />} />
        <Route path="tasks" element={<TasksPage />} />
        <Route path="environments" element={<EnvironmentsPage />} />
        <Route path="attack-simulation" element={<AttackSimulationPage />} />
        <Route path="defense-intelligence" element={<DefenseIntelligencePage />} />
        <Route path="link-simulation" element={<LinkSimulationPage />} />
        <Route path="app-factory" element={<TestApplicationFactoryPage />} />
        <Route path="vulnerability" element={<VulnerabilityAnalysisPage />} />
        <Route path="tools" element={<ToolRegistryPage />} />
        <Route path="evidence" element={<EvidenceCenterPage />} />
        <Route path="optimization" element={<OptimizationCenterPage />} />
        <Route path="blockchain" element={<BlockchainWalletPage />} />
        <Route path="policy" element={<PolicyPage />} />
        <Route path="reports" element={<ReportsPage />} />
        <Route path="settings" element={<SettingsPage />} />
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Route>
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  )
}
