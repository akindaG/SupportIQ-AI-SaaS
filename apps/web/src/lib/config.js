export const config = {
  apiBaseUrl: (import.meta.env.VITE_API_BASE_URL || "http://localhost:8000").replace(/\/$/, ""),
  authMode: import.meta.env.VITE_AUTH_MODE || "development",
  oidc: {
    authority: import.meta.env.VITE_OIDC_AUTHORITY || "",
    clientId: import.meta.env.VITE_OIDC_CLIENT_ID || "",
    scope: import.meta.env.VITE_OIDC_SCOPE || "openid profile email",
    redirectUri: import.meta.env.VITE_OIDC_REDIRECT_URI || window.location.origin,
    postLogoutRedirectUri:
      import.meta.env.VITE_OIDC_POST_LOGOUT_REDIRECT_URI || window.location.origin,
  },
}
