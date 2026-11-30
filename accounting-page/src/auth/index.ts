/// 统一认证客户端（accounting-page）
/// 对接 invest-auth：验证码登录 + token 本地存储 + axios 自动携带 + 401 跳登录

import axios from 'axios'

/// 本系统 clientId（必须与 auth 注册表中的 'invest-accounting' 一致）
export const CLIENT_ID = 'invest-accounting'

/// 认证中心 API 前缀（Vite 代理到 http://localhost:6013）
const AUTH_API = '/invest/auth/api/auth'

const TOKEN_KEY = 'invest-accounting-access-token'
const REFRESH_KEY = 'invest-accounting-refresh-token'
const USER_KEY = 'invest-accounting-user'

export interface TokenPair {
  accessToken: string
  refreshToken: string
  tokenType: string
  expiresIn: number
  userId: number
  clientId: string
}

export interface R<T> {
  code: number
  msg: string
  data: T
}

/// ---------- token 本地存储 ----------
export const getToken = (): string | null => localStorage.getItem(TOKEN_KEY)
export const getRefreshToken = (): string | null => localStorage.getItem(REFRESH_KEY)

export const saveTokens = (pair: TokenPair) => {
  localStorage.setItem(TOKEN_KEY, pair.accessToken)
  localStorage.setItem(REFRESH_KEY, pair.refreshToken)
  localStorage.setItem(USER_KEY, JSON.stringify({ userId: pair.userId, clientId: pair.clientId }))
}

export const clearTokens = () => {
  localStorage.removeItem(TOKEN_KEY)
  localStorage.removeItem(REFRESH_KEY)
  localStorage.removeItem(USER_KEY)
}

/// ---------- 认证 API（独立 axios 实例，避免触发业务请求拦截器） ----------
const authHttp = axios.create({ baseURL: AUTH_API })

const post = <T>(path: string, body: unknown): Promise<R<T>> =>
  authHttp.post<R<T>>(path, body).then((res) => res.data)

export const sendCode = (scene: 'EMAIL' | 'PHONE', target: string) =>
  post<void>('send-code', { clientId: CLIENT_ID, scene, target })

export const login = (scene: 'EMAIL' | 'PHONE', target: string, code: string) =>
  post<TokenPair>('login', { clientId: CLIENT_ID, scene, target, code })

export const logout = async () => {
  const token = getToken()
  if (token) {
    try {
      await authHttp.post('/logout', null, { headers: { Authorization: `Bearer ${token}` } })
    } catch (_) {
      // 忽略网络异常，本地 token 仍清除
    }
  }
  clearTokens()
}

/// 跳登录页（base 为 /accounting-page）
export const goLogin = () => {
  clearTokens()
  if (location.pathname !== '/accounting-page/login') {
    location.href = '/accounting-page/login'
  }
}

/// ---------- 安装业务请求的 token 拦截器 ----------
/// 对全局 axios 实例：请求自动带 Authorization；响应 401 清 token 并跳登录
export function installAuthInterceptors() {
  axios.interceptors.request.use((config) => {
    const token = getToken()
    if (token) {
      config.headers.set('Authorization', `Bearer ${token}`)
    }
    return config
  })

  axios.interceptors.response.use(
    (response) => response,
    (error) => {
      if (error?.response?.status === 401) {
        goLogin()
      }
      return Promise.reject(error)
    }
  )
}
