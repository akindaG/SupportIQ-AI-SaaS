import { UserManager, WebStorageStateStore } from "oidc-client-ts"

import { config } from "./config"

let manager

export function getUserManager() {
  if (config.authMode !== "oidc") return null
  if (!manager) {
    manager = new UserManager({
      authority: config.oidc.authority,
      client_id: config.oidc.clientId,
      redirect_uri: config.oidc.redirectUri,
      post_logout_redirect_uri: config.oidc.postLogoutRedirectUri,
      response_type: "code",
      scope: config.oidc.scope,
      automaticSilentRenew: true,
      monitorSession: true,
      loadUserInfo: true,
      userStore: new WebStorageStateStore({ store: window.localStorage }),
    })
  }
  return manager
}

export async function finishOidcCallbackIfNeeded() {
  if (config.authMode !== "oidc") return
  const params = new URLSearchParams(window.location.search)
  if (params.has("code") && params.has("state")) {
    await getUserManager().signinRedirectCallback()
    window.history.replaceState({}, document.title, window.location.pathname)
  }
}

export async function getAccessToken() {
  if (config.authMode !== "oidc") return null
  const manager = getUserManager()
  let user = await manager.getUser()
  if (!user || user.expired) {
    try {
      user = await manager.signinSilent()
    } catch {
      return null
    }
  }
  return user?.access_token || null
}
