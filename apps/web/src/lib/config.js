const appEnv = import.meta.env.VITE_APP_ENV || "development"
const authMode = import.meta.env.VITE_AUTH_MODE || "development"

export const config = {
  appEnv,
  apiBaseUrl: (import.meta.env.VITE_API_BASE_URL || "http://localhost:8000").replace(/\/$/, ""),
  authMode,
  oidc: {
    authority: import.meta.env.VITE_OIDC_AUTHORITY || "",
    clientId: import.meta.env.VITE_OIDC_CLIENT_ID || "",
    scope: import.meta.env.VITE_OIDC_SCOPE || "openid profile email",
    redirectUri: import.meta.env.VITE_OIDC_REDIRECT_URI || window.location.origin,
    postLogoutRedirectUri:
      import.meta.env.VITE_OIDC_POST_LOGOUT_REDIRECT_URI || window.location.origin,
  },
}

export function validateRuntimeConfig() {
  if (config.appEnv === "production" && config.authMode !== "oidc") {
    throw new Error("Production SupportIQ web deployments must use OIDC authentication")
  }

  if (config.authMode === "oidc") {
    const missing = []
    if (!config.oidc.authority) missing.push("VITE_OIDC_AUTHORITY")
    if (!config.oidc.clientId) missing.push("VITE_OIDC_CLIENT_ID")
    if (!config.apiBaseUrl) missing.push("VITE_API_BASE_URL")
    if (missing.length) {
      throw new Error(`Missing SupportIQ OIDC configuration: ${missing.join(", ")}`)
    }
  }

  if (config.appEnv === "production" && /localhost|127\.0\.0\.1/.test(config.apiBaseUrl)) {
    throw new Error("Production SupportIQ web deployments cannot use a localhost API URL")
  }
}
