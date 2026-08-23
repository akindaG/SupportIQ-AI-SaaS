import { getAccessToken } from "./auth"
import { config } from "./config"

function devUserId() {
  return window.localStorage.getItem("supportiq.dev.userId")
}

export function setDevelopmentIdentity({ userId, organizationId }) {
  window.localStorage.setItem("supportiq.dev.userId", userId)
  window.localStorage.setItem("supportiq.organizationId", organizationId)
}

export function getSelectedOrganizationId() {
  return window.localStorage.getItem("supportiq.organizationId")
}

export function setSelectedOrganizationId(value) {
  if (value) window.localStorage.setItem("supportiq.organizationId", value)
  else window.localStorage.removeItem("supportiq.organizationId")
}

async function request(path, options = {}) {
  const headers = new Headers(options.headers || {})
  headers.set("Content-Type", "application/json")

  if (config.authMode === "oidc") {
    const token = await getAccessToken()
    if (token) headers.set("Authorization", `Bearer ${token}`)
  } else if (devUserId()) {
    headers.set("X-User-ID", devUserId())
  }

  const organizationId = options.organizationId ?? getSelectedOrganizationId()
  if (organizationId) headers.set("X-Organization-ID", organizationId)

  const response = await fetch(`${config.apiBaseUrl}${path}`, { ...options, headers })
  const payload = response.status === 204 ? null : await response.json().catch(() => null)
  if (!response.ok) {
    const message = payload?.detail || `Request failed with status ${response.status}`
    throw new Error(message)
  }
  return payload
}

export const api = {
  bootstrapDevelopment: (body) =>
    request("/v1/dev/bootstrap", { method: "POST", body: JSON.stringify(body), organizationId: null }),
  me: () => request("/v1/me", { organizationId: null }),
  organizations: () => request("/v1/organizations", { organizationId: null }),
  createOrganization: (name) =>
    request("/v1/organizations", {
      method: "POST",
      body: JSON.stringify({ name }),
      organizationId: null,
    }),
  tickets: () => request("/v1/tickets"),
  ticket: (id) => request(`/v1/tickets/${id}`),
  createTicket: (body) => request("/v1/tickets", { method: "POST", body: JSON.stringify(body) }),
  health: () => request("/health/live", { organizationId: null }),
}
