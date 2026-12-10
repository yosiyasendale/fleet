import { useEffect, useMemo, useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import { ServerService } from '../bindings/github.com/yosiyasendale/fleet/desktop'

type Server = {
  id: string
  name: string
  host: string
  user: string
  port: number
  addedAt: string
}

type Page = 'overview' | 'servers'

function Icon({ name }: { name: 'fleet' | 'grid' | 'server' | 'plus' | 'search' | 'close' | 'arrow' | 'terminal' | 'trash' }) {
  const paths: Record<typeof name, ReactNode> = {
    fleet: <><path d="M4 17.5 9.5 6l5.5 11.5" /><path d="M7 12h5" /><path d="M16 7h4v10h-4z" /></>,
    grid: <><rect x="3.5" y="3.5" width="7" height="7" rx="1.5" /><rect x="13.5" y="3.5" width="7" height="7" rx="1.5" /><rect x="3.5" y="13.5" width="7" height="7" rx="1.5" /><rect x="13.5" y="13.5" width="7" height="7" rx="1.5" /></>,
    server: <><rect x="3" y="4" width="18" height="7" rx="2" /><rect x="3" y="13" width="18" height="7" rx="2" /><path d="M7 7.5h.01M7 16.5h.01M11 7.5h6M11 16.5h6" /></>,
    plus: <><path d="M12 5v14M5 12h14" /></>,
    search: <><circle cx="10.8" cy="10.8" r="6.8" /><path d="m16 16 4.5 4.5" /></>,
    close: <><path d="m6 6 12 12M18 6 6 18" /></>,
    arrow: <><path d="M5 12h14M13 6l6 6-6 6" /></>,
    terminal: <><path d="m5 7 5 5-5 5M13 17h6" /></>,
    trash: <><path d="M4 7h16M10 11v6M14 11v6M5 7l1 13h12l1-13M9 7V4h6v3" /></>,
  }

  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      {paths[name]}
    </svg>
  )
}

function App() {
  const [page, setPage] = useState<Page>('overview')
  const [servers, setServers] = useState<Server[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [search, setSearch] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')
  const [form, setForm] = useState({ name: '', host: '', user: '', port: '22' })

  useEffect(() => {
    let active = true
    ServerService.ListServers()
      .then((items) => {
        if (items === null) {
          throw new Error('The server service returned no inventory.')
        }
        if (active) {
          setServers(items)
          setLoadError('')
        }
      })
      .catch((error: unknown) => {
        if (active) {
          setLoadError(error instanceof Error ? error.message : 'Could not load the server inventory.')
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [])

  const filteredServers = useMemo(() => {
    const term = search.trim().toLowerCase()
    if (!term) return servers
    return servers.filter((server) =>
      [server.name, server.host, server.user].some((value) => value.toLowerCase().includes(term)),
    )
  }, [search, servers])

  const openForm = () => {
    setFormError('')
    setForm({ name: '', host: '', user: '', port: '22' })
    setShowForm(true)
  }

  const addServer = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setFormError('')
    const port = Number(form.port)
    if (!Number.isInteger(port) || port < 1 || port > 65535) {
      setFormError('Enter a port between 1 and 65535.')
      return
    }

    setSaving(true)
    try {
      const created = await ServerService.AddServer(form.name, form.host, form.user, port)
      setServers((current) => [...current, created])
      setShowForm(false)
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'Could not save this server.')
    } finally {
      setSaving(false)
    }
  }

  const removeServer = async (id: string) => {
    try {
      await ServerService.DeleteServer(id)
      setServers((current) => current.filter((server) => server.id !== id))
      setLoadError('')
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : 'Could not remove this server.')
    }
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <a className="brand" href="#" onClick={(event) => { event.preventDefault(); setPage('overview') }}>
          <span className="brand-mark"><Icon name="fleet" /></span>
          <span>fleet<span className="brand-period">.</span></span>
        </a>

        <div className="workspace-label">WORKSPACE</div>
        <nav className="navigation" aria-label="Main navigation">
          <button className={`nav-item ${page === 'overview' ? 'active' : ''}`} onClick={() => setPage('overview')}>
            <Icon name="grid" /><span>Overview</span>
          </button>
          <button className={`nav-item ${page === 'servers' ? 'active' : ''}`} onClick={() => setPage('servers')}>
            <Icon name="server" /><span>Servers</span><span className="nav-count">{servers.length}</span>
          </button>
        </nav>

        <div className="sidebar-bottom">
          <div className="connection-card">
            <span className="connection-icon"><Icon name="terminal" /></span>
            <div><strong>Local workspace</strong><span>Data stays on this device</span></div>
            <span className="connection-dot" />
          </div>
          <div className="sidebar-version">FLEET DESKTOP <span>v0.1.0</span></div>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div className="breadcrumb"><span>Fleet</span><span className="breadcrumb-slash">/</span><strong>{page === 'overview' ? 'Overview' : 'Servers'}</strong></div>
          <div className="topbar-right">
            <span className="local-badge"><span />LOCAL ONLY</span>
            <button className="avatar" aria-label="Fleet workspace">F</button>
          </div>
        </header>

        <div className="page-content">
          {loadError && <div className="notice error-notice" role="alert">{loadError}</div>}
          {page === 'overview' ? (
            <Overview
              servers={servers}
              loading={loading}
              onAddServer={openForm}
              onDeleteServer={removeServer}
              onViewServers={() => setPage('servers')}
            />
          ) : (
            <ServersPage
              servers={filteredServers}
              total={servers.length}
              loading={loading}
              search={search}
              onSearch={setSearch}
              onAddServer={openForm}
              onDeleteServer={removeServer}
            />
          )}
        </div>
      </main>

      {showForm && (
        <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setShowForm(false) }}>
          <section className="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">
            <div className="modal-heading">
              <div><span className="eyebrow">SERVER INVENTORY</span><h2 id="modal-title">Add a server</h2></div>
              <button className="icon-button" aria-label="Close dialog" onClick={() => setShowForm(false)}><Icon name="close" /></button>
            </div>
            <p className="modal-intro">Save a host to your local Fleet inventory. SSH checks and remote actions are not enabled yet.</p>
            <form onSubmit={addServer}>
              <label>Server name<input autoFocus required value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="production-web-01" /></label>
              <label>Host or SSH alias<input required value={form.host} onChange={(event) => setForm({ ...form, host: event.target.value })} placeholder="203.0.113.10 or web-prod" /></label>
              <div className="form-row">
                <label>SSH username<input required value={form.user} onChange={(event) => setForm({ ...form, user: event.target.value })} placeholder="deploy" /></label>
                <label>Port<input required inputMode="numeric" value={form.port} onChange={(event) => setForm({ ...form, port: event.target.value })} /></label>
              </div>
              {formError && <div className="form-error" role="alert">{formError}</div>}
              <div className="modal-actions">
                <button type="button" className="button secondary" onClick={() => setShowForm(false)}>Cancel</button>
                <button type="submit" className="button primary" disabled={saving}>{saving ? 'Saving…' : 'Save server'}<Icon name="arrow" /></button>
              </div>
            </form>
          </section>
        </div>
      )}
    </div>
  )
}

function Overview({ servers, loading, onAddServer, onDeleteServer, onViewServers }: {
  servers: Server[]
  loading: boolean
  onAddServer: () => void
  onDeleteServer: (id: string) => void
  onViewServers: () => void
}) {
  return (
    <>
      <section className="page-heading">
        <div><span className="eyebrow">FLEET CONTROL CENTER</span><h1>Good to see you.</h1><p>Manage your server inventory from one local workspace.</p></div>
        <button className="button primary" onClick={onAddServer}><Icon name="plus" />Add server</button>
      </section>

      <section className="stats-grid" aria-label="Fleet summary">
        <article className="stat-card">
          <div className="stat-top"><span>Managed servers</span><span className="stat-icon blue"><Icon name="server" /></span></div>
          <div className="stat-number">{loading ? '—' : servers.length}</div>
          <div className="stat-foot"><span className="stat-dot blue-dot" />Saved in this workspace</div>
        </article>
        <article className="stat-card">
          <div className="stat-top"><span>SSH connectivity</span><span className="stat-icon amber"><Icon name="terminal" /></span></div>
          <div className="stat-text">Not checked</div>
          <div className="stat-foot">Connection checks are coming next</div>
        </article>
        <article className="stat-card">
          <div className="stat-top"><span>Workspace</span><span className="stat-icon green"><Icon name="fleet" /></span></div>
          <div className="stat-text">On this device</div>
          <div className="stat-foot"><span className="stat-dot green-dot" />No cloud account required</div>
        </article>
      </section>

      <section className="section-card">
        <div className="section-heading">
          <div><h2>Your servers</h2><p>Hosts you've added to the local inventory</p></div>
          {servers.length > 0 && <button className="text-button" onClick={onViewServers}>View all <Icon name="arrow" /></button>}
        </div>
        {loading ? <div className="loading-state">Loading your inventory…</div> : servers.length === 0 ? (
          <EmptyState onAddServer={onAddServer} />
        ) : (
          <ServerTable servers={servers.slice(0, 5)} onDeleteServer={onDeleteServer} />
        )}
      </section>

      <div className="prototype-note"><span className="note-mark">i</span><span><strong>Early access:</strong> Fleet currently saves server details locally. SSH connections, projects, and remote operations are not implemented yet.</span></div>
    </>
  )
}

function ServersPage({ servers, total, loading, search, onSearch, onAddServer, onDeleteServer }: {
  servers: Server[]
  total: number
  loading: boolean
  search: string
  onSearch: (value: string) => void
  onAddServer: () => void
  onDeleteServer: (id: string) => void
}) {
  return (
    <>
      <section className="page-heading">
        <div><span className="eyebrow">INFRASTRUCTURE</span><h1>Servers</h1><p>{total} {total === 1 ? 'server' : 'servers'} in your local inventory</p></div>
        <button className="button primary" onClick={onAddServer}><Icon name="plus" />Add server</button>
      </section>
      <section className="section-card server-list-card">
        <div className="list-toolbar">
          <div><h2>All servers</h2><p>Inventory is stored on this device only</p></div>
          <label className="search-field"><Icon name="search" /><input value={search} onChange={(event) => onSearch(event.target.value)} placeholder="Search servers" aria-label="Search servers" /></label>
        </div>
        {loading ? <div className="loading-state">Loading your inventory…</div> : total === 0 ? (
          <EmptyState onAddServer={onAddServer} />
        ) : servers.length === 0 ? (
          <div className="loading-state">No servers match “{search}”.</div>
        ) : (
          <ServerTable servers={servers} onDeleteServer={onDeleteServer} />
        )}
      </section>
    </>
  )
}

function EmptyState({ onAddServer }: { onAddServer: () => void }) {
  return (
    <div className="empty-state">
      <span className="empty-icon"><Icon name="server" /></span>
      <h3>No servers added yet</h3>
      <p>Add your first host to start building your Fleet inventory.</p>
      <button className="button secondary" onClick={onAddServer}><Icon name="plus" />Add your first server</button>
    </div>
  )
}

function ServerTable({ servers, onDeleteServer }: { servers: Server[]; onDeleteServer: (id: string) => void }) {
  return (
    <div className="table-scroll">
      <table>
        <thead><tr><th>SERVER</th><th>HOST</th><th>SSH USER</th><th>PORT</th><th>STATUS</th><th aria-label="Actions" /></tr></thead>
        <tbody>
          {servers.map((server) => (
            <tr key={server.id}>
              <td><span className="server-name"><span className="server-avatar"><Icon name="server" /></span><strong>{server.name}</strong></span></td>
              <td className="mono">{server.host}</td>
              <td className="mono">{server.user}</td>
              <td className="mono">{server.port}</td>
              <td><span className="status-pill"><span />Unverified</span></td>
              <td><button className="delete-server" aria-label={`Remove ${server.name}`} onClick={() => onDeleteServer(server.id)}><Icon name="trash" /></button></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export default App
