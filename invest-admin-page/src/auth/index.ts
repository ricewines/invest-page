/// 统一认证客户端（invest-admin-page）
/// 对接 invest-auth：验证码登录 + token 本地存储 + 请求自动携带 + 401 跳登录

/// 本系统 clientId（必须与 auth 注册表中的 'invest-admin' 一致）
export const CLIENT_ID = 'invest-admin'

/// 认证中心 API 前缀（Vite 代理到 http://localhost:6013）
const AUTH_API = '/invest/auth/api/auth'

const TOKEN_KEY = 'invest-admin-access-token'
const REFRESH_KEY = 'invest-admin-refresh-token'
const USER_KEY = 'invest-admin-user'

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

/// ---------- 认证 API ----------
async function post<T>(path: string, body: unknown): Promise<R<T>> {
  const res = await fetch(`${AUTH_API}/${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  })
  return res.json()
}

/// 发送验证码（scene: EMAIL / PHONE）
export const sendCode = (scene: 'EMAIL' | 'PHONE', target: string) =>
  post<void>('send-code', { clientId: CLIENT_ID, scene, target })

/// 验证码登录
export const login = (scene: 'EMAIL' | 'PHONE', target: string, code: string) =>
  post<TokenPair>('login', { clientId: CLIENT_ID, scene, target, code })

/// 登出（服务端令牌入黑名单）
export const logout = async () => {
  const token = getToken()
  if (token) {
    try {
      await fetch(`${AUTH_API}/logout`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` }
      })
    } catch (_) {
      // 网络异常也清除本地 token
    }
  }
  clearTokens()
}

/// ---------- 请求头注入：包装原生 fetch ----------
/// 自动为所有 fetch 请求添加 Authorization；401 时清除 token 并跳转登录页
export function authFetch(url: RequestInfo | URL, init: RequestInit = {}): Promise<Response> {
  const token = getToken()
  const headers = new Headers(init.headers)
  if (token) {
    headers.set('Authorization', `Bearer ${token}`)
  }
  const nextInit: RequestInit = { ...init, headers }
  return fetch(url, nextInit).then((res) => {
    if (res.status === 401) {
      clearTokens()
      const loginUrl = '/invest-admin-page/login'
      if (location.pathname + location.hash !== loginUrl) {
        location.href = loginUrl
      }
    }
    return res
  })
}

/// 用包装后的 fetch 覆盖全局，使现有页面的 fetch 调用无需改动即自动携带 token
export function installAuthFetch() {
  const nativeFetch = window.fetch.bind(window)
  window.fetch = ((input: RequestInfo | URL, init?: RequestInit) => {
    const token = getToken()
    const headers = new Headers(init?.headers)
    if (token) {
      headers.set('Authorization', `Bearer ${token}`)
    }
    return nativeFetch(input, { ...init, headers }).then((res) => {
      if (res.status === 401) {
        clearTokens()
        const loginUrl = '/invest-admin-page/login'
        if (location.pathname !== loginUrl) {
          location.href = loginUrl
        }
      }
      return res
    })
  }) as typeof fetch
}
