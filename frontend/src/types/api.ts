// 真实后端 API 数据类型（与 backend/api/v1/*.py 响应保持一致）

export interface BackendUser {
  id: string
  username: string
  email: string
  is_superuser: boolean
  is_active: boolean
  roles: string[]
}

export interface LoginResponse {
  access_token: string
  token_type: string
  expires_in: number
  user: BackendUser
}

/**
 * 后端 TestCampaigns.scope 为自由 JSON 对象。
 * 项目管理页面使用 items / environment / owner 字段保存授权范围与元数据。
 */
export interface ProjectScope {
  items?: string[]
  environment?: string
  owner?: string
  [key: string]: unknown
}

export interface ApiProject {
  id: string
  campaign_id: string
  name: string
  description: string | null
  scope: ProjectScope | null
  status: string
  start_date: string | null
  end_date: string | null
  created_by: string | null
  created_at: string
}

export interface ProjectCreatePayload {
  campaign_id: string
  name: string
  description?: string
  scope?: ProjectScope
  start_date?: string
  end_date?: string
}

export interface ProjectUpdatePayload {
  name?: string
  description?: string
  scope?: ProjectScope
  status?: string
  start_date?: string
  end_date?: string
}
