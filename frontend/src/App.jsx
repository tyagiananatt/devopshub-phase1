import { useEffect, useState } from 'react';
import { Activity, AlertCircle, ArrowUpRight, Box, CheckCircle2, ChevronDown, Clock3, Cpu, Gauge, HardDrive, LayoutDashboard, Menu, RefreshCw, Server, Settings2, ShieldCheck, TerminalSquare, X } from 'lucide-react';

const API = import.meta.env.VITE_API_URL || 'http://localhost:5000';
const initialMetrics = { hostname: 'Connecting…', platform: '—', architecture: '—', cpuPercent: 0, memoryTotalBytes: 0, memoryUsedBytes: 0, memoryPercent: 0, systemUptimeSeconds: 0, appUptimeSeconds: 0 };
const formatBytes = (bytes) => {
  if (!bytes) return '—';
  const gb = bytes / (1024 ** 3);
  return `${gb.toFixed(1)} GB`;
};
const formatDuration = (seconds = 0) => {
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  return `${days}d ${hours}h ${minutes}m`;
};

function MetricCard({ icon: Icon, label, value, note, percent }) {
  return <section className="metric-card">
    <div className="metric-top"><span className="metric-icon"><Icon size={18} /></span><span className="metric-label">{label}</span><span className="metric-live">LIVE</span></div>
    <div className="metric-value">{value}</div>
    {percent !== undefined && <div className="meter"><span style={{ width: `${Math.max(0, Math.min(100, percent))}%` }} /></div>}
    <div className="metric-note">{note}</div>
  </section>;
}

export default function App() {
  const [metrics, setMetrics] = useState(initialMetrics);
  const [deployments, setDeployments] = useState([]);
  const [services, setServices] = useState([]);
  const [apiState, setApiState] = useState('checking');
  const [lastUpdated, setLastUpdated] = useState(null);
  const [menuOpen, setMenuOpen] = useState(false);

  async function refresh() {
    try {
      const [healthRes, metricsRes, deploymentsRes, servicesRes] = await Promise.all([
        fetch(`${API}/api/health`), fetch(`${API}/api/metrics`), fetch(`${API}/api/deployments`), fetch(`${API}/api/services`)
      ]);
      if (![healthRes, metricsRes, deploymentsRes, servicesRes].every((r) => r.ok)) throw new Error('API request failed');
      const [health, nextMetrics, nextDeployments, nextServices] = await Promise.all([
        healthRes.json(), metricsRes.json(), deploymentsRes.json(), servicesRes.json()
      ]);
      setMetrics(nextMetrics);
      setDeployments(nextDeployments);
      setServices(nextServices);
      setApiState(health.status === 'ok' ? 'online' : 'offline');
      setLastUpdated(new Date());
    } catch {
      setApiState('offline');
    }
  }

  useEffect(() => {
    refresh();
    const timer = setInterval(refresh, 5000);
    return () => clearInterval(timer);
  }, []);

  const [activeTab, setActiveTab] = useState('Overview');

  const navItems = [
    { label: 'Overview', icon: LayoutDashboard },
    { label: 'Infrastructure', icon: Server },
    { label: 'Deployments', icon: Box },
    { label: 'Monitoring', icon: Activity }
  ];

  const devopsTools = [
    {
      name: 'Terraform',
      category: 'IaC Provisioning',
      desc: 'Provisions AWS EC2, Security Groups (ports 22, 80, 5000, 5666, 8080), KeyPairs',
      status: 'CONFIGURED',
      statusColor: '#62d7b2',
      command: 'terraform apply'
    },
    {
      name: 'Ansible',
      category: 'Config & App Deploy',
      desc: 'Orchestrates Node.js runtime, Nginx reverse proxy, systemd services, and dependencies',
      status: 'READY',
      statusColor: '#60a5fa',
      command: 'ansible-playbook playbook.yml'
    },
    {
      name: 'Puppet',
      category: 'Policy Compliance',
      desc: 'Enforces security banner, chrony NTP sync, devopsteam user, and NRPE monitoring daemon',
      status: 'ENFORCED',
      statusColor: '#f59e0b',
      command: 'puppet apply site.pp'
    },
    {
      name: 'Nagios',
      category: 'Continuous Monitoring',
      desc: 'Monitors Host Alive, SSH, Nginx HTTP, Express API (/api/health), CPU load & root disk',
      status: 'ACTIVE',
      statusColor: '#10b981',
      command: 'docker compose up -d'
    }
  ];


  return <div className="app-shell">
    <aside className={`sidebar ${menuOpen ? 'sidebar-open' : ''}`}>
      <div className="brand"><div className="brand-mark"><TerminalSquare size={21} /></div><div><strong>devops<span>hub</span></strong><small>INFRASTRUCTURE CONSOLE</small></div><button className="mobile-close" onClick={() => setMenuOpen(false)} aria-label="Close menu"><X size={18}/></button></div>
      <div className="workspace-label">WORKSPACE</div>
      <div className="workspace"><div className="workspace-avatar">D</div><div><b>DevOpsHub</b><small>Personal workspace</small></div><ChevronDown size={15}/></div>
      <div className="nav-label">PLATFORM</div>
      <nav>{navItems.map(({ label, icon: Icon }) => (
        <a
          key={label}
          className={`nav-item ${activeTab === label ? 'active' : ''}`}
          href={`#${label.toLowerCase()}`}
          onClick={(e) => {
            e.preventDefault();
            setActiveTab(label);
            setMenuOpen(false);
          }}
        >
          <Icon size={17} />
          <span>{label}</span>
          {label === 'Monitoring' && <i className="nav-dot" />}
        </a>
      ))}</nav>
      <div className="sidebar-bottom">
        <div className="help-card">
          <div className="help-icon"><ShieldCheck size={17}/></div>
          <b>DevOps Stack Status</b>
          <p>Terraform, Ansible, Puppet & Nagios configured.</p>
          <span className="help-link">4 Tools Active <ArrowUpRight size={13}/></span>
        </div>
        <div className="profile">
          <div className="profile-avatar">AT</div>
          <div><b>Admin User</b><small>Project administrator</small></div>
          <Settings2 size={17}/>
        </div>
      </div>
    </aside>

    {menuOpen && <button className="scrim" onClick={() => setMenuOpen(false)} aria-label="Close navigation"/>}
    <main className="main-content" id="overview">
      <header className="topbar">
        <div className="breadcrumb">
          <button className="mobile-menu" onClick={() => setMenuOpen(true)} aria-label="Open menu"><Menu size={20}/></button>
          <span>Workspace</span>
          <span className="crumb-slash">/</span>
          <b>{activeTab}</b>
        </div>
        <div className="top-actions">
          <span className="environment"><i/> DEV / ACADEMIC</span>
          <button className="icon-button" onClick={refresh} aria-label="Refresh data"><RefreshCw size={16}/></button>
          <div className="top-avatar">AT</div>
        </div>
      </header>

      <div className="page-wrap">
        <section className="page-heading">
          <div>
            <div className="eyebrow">INFRASTRUCTURE / {activeTab.toUpperCase()}</div>
            <h1>Good to see you, Admin <span>✦</span></h1>
            <p>DevOps toolchain integrated: Terraform + Ansible + Puppet + Nagios</p>
          </div>
          <div className="heading-status">
            <span className={`status-pill ${apiState}`}><i/>{apiState === 'online' ? 'API CONNECTED' : apiState === 'offline' ? 'API DISCONNECTED' : 'CONNECTING'}</span>
            <small>{lastUpdated ? `Updated ${lastUpdated.toLocaleTimeString()}` : 'Waiting for API connection'}</small>
          </div>
        </section>

        {activeTab === 'Overview' && (
          <section className="welcome-banner">
            <div className="banner-copy">
              <div className="banner-tag"><span/> 4 MANDATORY DEVOPS TOOLS INTEGRATED</div>
              <h2>Terraform · Ansible<br/>Puppet · Nagios</h2>
              <p>Automated provisioning, continuous configuration compliance, deployment orchestration, and health monitoring.</p>
              <a href="#tools" className="banner-link">Inspect toolchain <ArrowUpRight size={15}/></a>
            </div>
            <div className="banner-art">
              <div className="orbit orbit-one"/>
              <div className="orbit orbit-two"/>
              <div className="orbit orbit-three"/>
              <div className="server-illustration">
                <div className="server-unit"><span/><span/><span/></div>
                <div className="server-unit"><span/><span/><span/></div>
                <div className="server-unit"><span/><span/><span/></div>
                <div className="server-base"/>
              </div>
              <div className="float-chip chip-top"><Activity size={14}/> Nagios active</div>
              <div className="float-chip chip-bottom"><CheckCircle2 size={14}/> Puppet state OK</div>
            </div>
          </section>
        )}

        {/* 4 Mandatory DevOps Tools Showcase */}
        <div className="section-heading" id="tools">
          <div>
            <h2>Academic DevOps Toolchain (Mandatory Stack)</h2>
            <p>End-to-end integration across the infrastructure and application lifecycle</p>
          </div>
          <span className="refresh-note"><span className="pulse-dot"/> 4 Tools Ready</span>
        </div>
        <section className="metrics-grid" style={{ marginBottom: '25px' }}>
          {devopsTools.map((tool) => (
            <div key={tool.name} className="metric-card" style={{ display: 'flex', flexDirection: 'column' }}>
              <div className="metric-top">
                <span className="metric-icon" style={{ color: tool.statusColor }}><TerminalSquare size={16} /></span>
                <span className="metric-label">{tool.name.toUpperCase()}</span>
                <span className="metric-live" style={{ color: tool.statusColor }}>{tool.status}</span>
              </div>
              <div style={{ fontSize: '12px', fontWeight: 700, color: '#f0f4fa', marginTop: '8px' }}>{tool.category}</div>
              <div className="metric-note" style={{ flex: 1, marginTop: '6px', fontSize: '9px', lineHeight: '1.4' }}>{tool.desc}</div>
              <code style={{ marginTop: '10px', fontSize: '8px', background: '#0b1320', padding: '4px 6px', borderRadius: '4px', color: '#79dfbd', display: 'block', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                $ {tool.command}
              </code>
            </div>
          ))}
        </section>

        {/* System Metrics */}
        {(activeTab === 'Overview' || activeTab === 'Infrastructure' || activeTab === 'Monitoring') && (
          <>
            <div className="section-heading">
              <div>
                <h2>Live host metrics (Nagios / API Agent)</h2>
                <p>Live resource usage from the host running the API</p>
              </div>
              <span className="refresh-note"><span className="pulse-dot"/> Refreshes every 5 seconds</span>
            </div>
            <section className="metrics-grid">
              <MetricCard icon={Cpu} label="CPU USAGE" value={`${metrics.cpuPercent}%`} note="Current processor utilization" percent={metrics.cpuPercent}/>
              <MetricCard icon={Gauge} label="MEMORY USAGE" value={`${metrics.memoryPercent}%`} note={`${formatBytes(metrics.memoryUsedBytes)} of ${formatBytes(metrics.memoryTotalBytes)} used`} percent={metrics.memoryPercent}/>
              <MetricCard icon={Clock3} label="SYSTEM UPTIME" value={formatDuration(metrics.systemUptimeSeconds)} note="Time since last system boot"/>
              <MetricCard icon={HardDrive} label="API UPTIME" value={formatDuration(metrics.appUptimeSeconds)} note="Time since API process started"/>
            </section>
          </>
        )}

        {/* Services & Deployments */}
        {(activeTab === 'Overview' || activeTab === 'Deployments' || activeTab === 'Infrastructure') && (
          <section className="lower-grid" id="services">
            <div className="panel">
              <div className="panel-heading">
                <div><h3>Integrated services</h3><p>Current tool & service availability</p></div>
                <span className="panel-count">{services.length} SERVICES</span>
              </div>
              <div className="service-list">
                {services.length ? services.map((service) => (
                  <div className="service-row" key={service.name}>
                    <div className="service-symbol"><Server size={17}/></div>
                    <div className="service-info"><b>{service.name}</b><small>{service.detail}</small></div>
                    <span className="service-status"><i/>{service.status}</span>
                  </div>
                )) : <div className="empty-state">Waiting for service information…</div>}
              </div>
            </div>

            <div className="panel">
              <div className="panel-heading">
                <div><h3>DevOps pipeline lifecycle</h3><p>Artifact deployment & enforcement activity</p></div>
                <span className="panel-count">5 RECENT</span>
              </div>
              <div className="deployment-list">
                {deployments.length ? deployments.map((item) => (
                  <div className="deployment-row" key={item.id}>
                    <div className="deployment-symbol"><Box size={16}/></div>
                    <div className="deployment-info"><b>{item.application}</b><small>{item.id} · {item.environment} · v{item.version}</small></div>
                    <span className="deployment-status"><i/>{item.status}</span>
                  </div>
                )) : <div className="empty-state">No deployment information available.</div>}
              </div>
            </div>
          </section>
        )}

        <footer>
          <span>© 2026 DevOpsHub. INT333 Advanced Configuration Management Project.</span>
          <span>Host: <b>{metrics.hostname}</b> · Platform: <b>{metrics.platform}</b> · Stack: <b>TF + ANSIBLE + PUPPET + NAGIOS</b></span>
        </footer>
      </div>
    </main>
  </div>;

}
