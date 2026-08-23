import { useCallback, useEffect, useMemo, useState } from "react"
import {
  Activity,
  ArrowRight,
  BarChart3,
  Bot,
  Building2,
  CheckCircle2,
  ChevronRight,
  Inbox,
  LayoutDashboard,
  LogOut,
  Plus,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
  TicketCheck,
  Users,
  Zap,
} from "lucide-react"
import { Link, Navigate, Route, Routes, useLocation, useNavigate, useParams } from "react-router-dom"

import { finishOidcCallbackIfNeeded, getUserManager } from "./lib/auth"
import { api, getSelectedOrganizationId, setDevelopmentIdentity, setSelectedOrganizationId } from "./lib/api"
import { config } from "./lib/config"

function Brand() {
  return (
    <Link className="brand" to="/">
      <span className="brand-mark"><Sparkles size={18} /></span>
      <span>SupportIQ <b>AI</b></span>
    </Link>
  )
}

function Landing({ onEnter }) {
  return (
    <div className="landing">
      <nav className="landing-nav"><Brand /><button className="button ghost" onClick={onEnter}>Sign in</button></nav>
      <main className="hero">
        <div className="eyebrow"><Zap size={15} /> Enterprise support intelligence</div>
        <h1>Turn every support conversation into an <span>actionable AI decision.</span></h1>
        <p>SupportIQ classifies, prioritizes, routes and analyzes customer requests while keeping humans in control of high-risk decisions.</p>
        <div className="hero-actions">
          <button className="button primary" onClick={onEnter}>Open workspace <ArrowRight size={17} /></button>
          <a className="button ghost" href="#platform">Explore platform</a>
        </div>
        <div className="trust-row">
          <span><ShieldCheck size={16} /> Tenant isolated</span>
          <span><Activity size={16} /> Observable AI</span>
          <span><Users size={16} /> Human review</span>
        </div>
      </main>
      <section className="feature-grid" id="platform">
        {[['AI Routing','Fast queue classification with confidence-aware review.'],['Agent Copilot','A workspace designed for summaries, next actions and assisted replies.'],['Support Analytics','Operational and AI performance signals in one command center.']].map(([title, body], index) => (
          <article className="feature-card" key={title}><span className="feature-icon">{index === 0 ? <Bot /> : index === 1 ? <TicketCheck /> : <BarChart3 />}</span><h3>{title}</h3><p>{body}</p></article>
        ))}
      </section>
    </div>
  )
}

function DevelopmentLogin({ onReady }) {
  const [form, setForm] = useState({ organization_name: "Acme Support", user_name: "Admin User", email: "admin@example.com" })
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(false)
  async function submit(event) {
    event.preventDefault(); setBusy(true); setError("")
    try {
      const result = await api.bootstrapDevelopment(form)
      setDevelopmentIdentity({ userId: result.user_id, organizationId: result.organization_id })
      await onReady()
    } catch (err) { setError(err.message) } finally { setBusy(false) }
  }
  return <div className="auth-page"><div className="auth-panel"><Brand /><div className="auth-copy"><span className="eyebrow">Local development</span><h1>Create your SupportIQ workspace</h1><p>This flow is only available when the API is running in development authentication mode.</p></div><form onSubmit={submit} className="form-stack"><label>Workspace name<input value={form.organization_name} onChange={(e)=>setForm({...form,organization_name:e.target.value})} /></label><label>Your name<input value={form.user_name} onChange={(e)=>setForm({...form,user_name:e.target.value})} /></label><label>Email<input type="email" value={form.email} onChange={(e)=>setForm({...form,email:e.target.value})} /></label>{error && <div className="error">{error}</div>}<button className="button primary full" disabled={busy}>{busy ? "Creating..." : "Create workspace"}</button></form></div><div className="auth-visual"><div className="signal-card"><span>Support operations</span><strong>Unified intelligence layer</strong><div className="signal-lines"><i/><i/><i/><i/></div></div></div></div>
}

function WorkspaceCreate({ onCreated }) {
  const [name, setName] = useState("")
  const [error, setError] = useState("")
  async function submit(event) { event.preventDefault(); try { const org = await api.createOrganization(name); setSelectedOrganizationId(org.id); await onCreated() } catch (err) { setError(err.message) } }
  return <div className="center-card"><Building2 size={28}/><h2>Create your first workspace</h2><p>Every ticket, prediction and audit event is isolated to an organization.</p><form onSubmit={submit} className="form-stack"><label>Organization name<input value={name} minLength={2} onChange={(e)=>setName(e.target.value)} placeholder="Acme Support" /></label>{error && <div className="error">{error}</div>}<button className="button primary">Create workspace</button></form></div>
}

const nav = [
  ["/app", "Overview", LayoutDashboard],
  ["/app/tickets", "Ticket Inbox", Inbox],
  ["/app/analytics", "Analytics", BarChart3],
  ["/app/settings", "Settings", Settings],
]

function AppShell({ session, reloadSession, onSignOut, children }) {
  const location = useLocation()
  const organizations = session?.memberships || []
  const selectedId = getSelectedOrganizationId()
  function changeOrg(value) { setSelectedOrganizationId(value); reloadSession() }
  return <div className="app-shell"><aside className="sidebar"><Brand /><div className="workspace-select"><span>Workspace</span><select value={selectedId || ""} onChange={(e)=>changeOrg(e.target.value)}>{organizations.map((org)=><option key={org.organization_id} value={org.organization_id}>{org.organization_name}</option>)}</select></div><nav>{nav.map(([to,label,Icon])=><Link key={to} to={to} className={location.pathname === to ? "active" : ""}><Icon size={18}/><span>{label}</span></Link>)}</nav><div className="sidebar-bottom"><div className="user-chip"><span>{session?.name?.slice(0,1)?.toUpperCase() || "U"}</span><div><strong>{session?.name}</strong><small>{session?.email}</small></div></div><button className="icon-button" onClick={onSignOut} title="Sign out"><LogOut size={17}/></button></div></aside><main className="app-main"><header className="topbar"><div><span className="status-dot"/> AI operations online</div><div className="command"><Search size={16}/><span>Search SupportIQ</span><kbd>⌘ K</kbd></div></header>{children}</main></div>
}

function Metric({ label, value, detail, icon: Icon }) { return <article className="metric"><div><span>{label}</span><strong>{value}</strong><small>{detail}</small></div><span className="metric-icon"><Icon size={20}/></span></article> }

function Dashboard() {
  return <div className="page"><div className="page-heading"><div><span className="eyebrow">Command center</span><h1>Support operations</h1><p>Live workspace for customer support intelligence and AI-assisted triage.</p></div><Link className="button primary" to="/app/tickets"><Plus size={17}/> New ticket</Link></div><div className="metrics"><Metric label="Open tickets" value="—" detail="Database backed" icon={Inbox}/><Metric label="AI automation" value="—" detail="Starts after model migration" icon={Bot}/><Metric label="Review queue" value="—" detail="Confidence governed" icon={ShieldCheck}/><Metric label="SLA health" value="—" detail="Coming in operations phase" icon={Activity}/></div><div className="dashboard-grid"><section className="panel span-2"><div className="panel-head"><div><h2>Intelligence timeline</h2><p>Operational events will appear here as tickets and predictions flow through SupportIQ.</p></div><span className="pill">Live architecture</span></div><div className="empty-state"><Activity size={30}/><h3>Ready for real support traffic</h3><p>The SaaS foundation now persists tenant-scoped tickets and is ready for the routing model migration.</p></div></section><section className="panel"><div className="panel-head"><div><h2>AI controls</h2><p>Production guardrails</p></div></div><div className="control-list"><div><CheckCircle2/><span><b>Human review</b><small>Low-confidence decisions remain reviewable.</small></span></div><div><ShieldCheck/><span><b>Tenant boundary</b><small>Every business record is workspace scoped.</small></span></div><div><Activity/><span><b>Traceability</b><small>Predictions and feedback have persistence models.</small></span></div></div></section></div></div>
}

function Tickets() {
  const [tickets,setTickets] = useState([]); const [loading,setLoading]=useState(true); const [error,setError]=useState(""); const [showCreate,setShowCreate]=useState(false); const [body,setBody]=useState("")
  const load=useCallback(async()=>{setLoading(true);try{setTickets(await api.tickets());setError("")}catch(err){setError(err.message)}finally{setLoading(false)}},[])
  useEffect(()=>{load()},[load])
  async function create(event){event.preventDefault();try{await api.createTicket({body,source:"manual",priority:"normal"});setBody("");setShowCreate(false);load()}catch(err){setError(err.message)}}
  return <div className="page"><div className="page-heading"><div><span className="eyebrow">Operations</span><h1>Ticket inbox</h1><p>Tenant-isolated support requests persisted in PostgreSQL.</p></div><button className="button primary" onClick={()=>setShowCreate(!showCreate)}><Plus size={17}/> New ticket</button></div>{showCreate&&<form className="panel compose" onSubmit={create}><label>Customer request<textarea value={body} minLength={8} onChange={(e)=>setBody(e.target.value)} placeholder="Describe the customer issue..."/></label><div><button className="button ghost" type="button" onClick={()=>setShowCreate(false)}>Cancel</button><button className="button primary">Create ticket</button></div></form>}{error&&<div className="error">{error}</div>}<section className="panel ticket-table"><div className="ticket-row table-head"><span>Ticket</span><span>Status</span><span>Priority</span><span>Source</span><span></span></div>{loading?<div className="empty-state"><Activity className="spin"/> Loading tickets</div>:tickets.length===0?<div className="empty-state"><Inbox size={30}/><h3>No tickets yet</h3><p>Create the first request to begin building your support intelligence history.</p></div>:tickets.map(ticket=><Link className="ticket-row" to={`/app/tickets/${ticket.id}`} key={ticket.id}><span><strong>{ticket.subject || ticket.body.slice(0,72)}</strong><small>{ticket.id.slice(0,8)}</small></span><span><i className="status-badge">{ticket.status}</i></span><span>{ticket.priority}</span><span>{ticket.source}</span><ChevronRight size={17}/></Link>)}</section></div>
}

function TicketDetail() { const {id}=useParams(); const [ticket,setTicket]=useState(null); const [error,setError]=useState(""); useEffect(()=>{api.ticket(id).then(setTicket).catch(err=>setError(err.message))},[id]); if(error)return <div className="page"><div className="error">{error}</div></div>; if(!ticket)return <div className="page"><div className="empty-state">Loading ticket...</div></div>; return <div className="page"><Link className="back-link" to="/app/tickets">← Ticket inbox</Link><div className="page-heading"><div><span className="eyebrow">Ticket {ticket.id.slice(0,8)}</span><h1>{ticket.subject || "Customer support request"}</h1></div><span className="pill">{ticket.status}</span></div><div className="dashboard-grid"><section className="panel span-2"><h2>Customer message</h2><p className="ticket-body">{ticket.body}</p></section><section className="panel"><h2>AI intelligence</h2><div className="empty-state compact"><Bot size={28}/><h3>Routing model next</h3><p>This ticket is ready for the XGBoost inference service migration.</p></div></section></div></div> }

function Analytics() { return <div className="page"><div className="page-heading"><div><span className="eyebrow">Intelligence</span><h1>Analytics</h1><p>Operational, customer and AI-quality analytics will use persisted SaaS data.</p></div></div><div className="panel empty-state"><BarChart3 size={34}/><h3>Analytics foundation ready</h3><p>We will connect real prediction, feedback, SLA and workload metrics after the inference layer is migrated.</p></div></div> }
function SettingsPage() { return <div className="page"><div className="page-heading"><div><span className="eyebrow">Administration</span><h1>Workspace settings</h1><p>Identity, membership, integrations and model controls will live here.</p></div></div><div className="settings-grid"><div className="panel"><Users/><h3>Members & RBAC</h3><p>Owner, admin, manager, agent, analyst and viewer roles are already represented in the backend.</p></div><div className="panel"><ShieldCheck/><h3>Identity</h3><p>{config.authMode === "oidc" ? "OIDC/JWT mode enabled." : "Development authentication mode."}</p></div><div className="panel"><Bot/><h3>AI models</h3><p>Model registry and feedback persistence are prepared for the production inference service.</p></div></div></div> }

function App() {
  const [session,setSession]=useState(null); const [loading,setLoading]=useState(true); const [needsDevLogin,setNeedsDevLogin]=useState(false); const navigate=useNavigate()
  const loadSession=useCallback(async()=>{try{const me=await api.me();setSession(me);setNeedsDevLogin(false);const current=getSelectedOrganizationId();if(!current&&me.memberships?.length)setSelectedOrganizationId(me.memberships[0].organization_id)}catch(err){if(config.authMode==="development")setNeedsDevLogin(true);else setSession(null)}finally{setLoading(false)}},[])
  useEffect(()=>{(async()=>{try{await finishOidcCallbackIfNeeded(); if(config.authMode==="oidc"){const user=await getUserManager().getUser();if(!user||user.expired){setLoading(false);return}} await loadSession()}catch{setLoading(false)}})()},[loadSession])
  async function enter(){if(config.authMode==="oidc"){await getUserManager().signinRedirect()}else{navigate("/login")}}
  async function signOut(){if(config.authMode==="oidc")await getUserManager().signoutRedirect();else{localStorage.removeItem("supportiq.dev.userId");localStorage.removeItem("supportiq.organizationId");setSession(null);setNeedsDevLogin(true);navigate("/")}}
  const hasWorkspace=useMemo(()=>Boolean(session?.memberships?.length),[session])
  if(loading)return <div className="splash"><Brand/><Activity className="spin"/></div>
  return <Routes><Route path="/" element={session?<Navigate to="/app" replace/>:<Landing onEnter={enter}/>}/><Route path="/login" element={config.authMode==="development"&&needsDevLogin?<DevelopmentLogin onReady={loadSession}/>:<Navigate to="/app" replace/>}/><Route path="/app/*" element={!session?<Navigate to="/" replace/>:!hasWorkspace?<WorkspaceCreate onCreated={loadSession}/>:<AppShell session={session} reloadSession={loadSession} onSignOut={signOut}><Routes><Route index element={<Dashboard/>}/><Route path="tickets" element={<Tickets/>}/><Route path="tickets/:id" element={<TicketDetail/>}/><Route path="analytics" element={<Analytics/>}/><Route path="settings" element={<SettingsPage/>}/></Routes></AppShell>}/><Route path="*" element={<Navigate to="/" replace/>}/></Routes>
}

export default App
