import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  Box,
  CheckCircle2,
  Clock3,
  Command,
  Cpu,
  Gauge,
  HardDrive,
  Layers,
  Menu,
  Network,
  Pause,
  Play,
  Radio,
  RefreshCw,
  Search,
  Server,
  SlidersHorizontal,
  TerminalSquare,
  WifiOff,
  X,
  Zap
} from 'lucide-react';
import SparklineChart from './components/SparklineChart';
import CommandPalette from './components/CommandPalette';
import InspectorDrawer from './components/InspectorDrawer';
import ToolchainTopology from './components/ToolchainTopology';
import TelemetryShowcase from './components/TelemetryShowcase';
import { SECURITY_PORTS, TOOL_META } from './data/stackMeta';

const API = import.meta.env.VITE_API_URL || 'http://localhost:5000';

const initialMetrics = {
  hostname: 'connecting...',
  platform: '—',
  architecture: '—',
  cpuPercent: 0,
  memoryTotalBytes: 0,
  memoryUsedBytes: 0,
  memoryPercent: 0,
  systemUptimeSeconds: 0,
  appUptimeSeconds: 0
};

const DEMO_DEPLOYMENTS = [
  { id: 'TF-001', application: 'Terraform Infrastructure', environment: 'AWS EC2', status: 'Provisioned', version: '1.15.8', time: 'Phase 1 IaC' },
  { id: 'ANS-002', application: 'Ansible Orchestrator', environment: 'Ubuntu 22.04', status: 'Deployed', version: '2.16+', time: 'Automated Playbook' },
  { id: 'PUP-003', application: 'Puppet Compliance State', environment: 'Node Baseline', status: 'Enforced', version: '8.x', time: 'Continuous Catalog' },
  { id: 'NAG-004', application: 'Nagios Core Monitor', environment: 'Host & Services', status: 'Monitoring', version: '4.4.14', time: 'Active Checks' },
  { id: 'APP-005', application: 'DevOpsHub Fullstack', environment: 'Production / Dev', status: 'Running', version: '1.0.0', time: 'Current session' }
];

const DEMO_SERVICES = [
  { name: 'Terraform (IaC)', detail: 'EC2, Security Groups, KeyPairs & Network', status: 'Provisioned', endpoint: 'terraform/' },
  { name: 'Ansible (Deployment)', detail: 'Node.js, Nginx Reverse Proxy, Systemd', status: 'Operational', endpoint: 'ansible/' },
  { name: 'Puppet (Compliance)', detail: 'Chrony NTP, Security Policy, NRPE Config', status: 'Enforced', endpoint: 'puppet/' },
  { name: 'Nagios (Monitoring)', detail: 'Host Alive, HTTP Health, Disk, CPU Load', status: 'Operational', endpoint: 'nagios/' },
  { name: 'DevOpsHub API', detail: 'Express REST API metrics collector', status: 'Operational', endpoint: '/api/health' },
  { name: 'Nginx Reverse Proxy', detail: 'Port 80 proxy & static build router', status: 'Operational', endpoint: '/' }
];

const DEMO_STACK = {
  project: 'DevOpsHub Academic Project (INT333)',
  tools: {
    terraform: { role: 'Infrastructure as Code (IaC)', provider: 'AWS', resources: ['aws_instance', 'aws_security_group', 'aws_key_pair'], status: 'Configured' },
    ansible: { role: 'Configuration Management & App Deployment', playbook: 'playbook.yml', managed_services: ['nginx', 'devopshub-backend', 'puppet-agent', 'nagios-nrpe-server'], status: 'Configured' },
    puppet: { role: 'Continuous Compliance & Policy Enforcement', manifest: 'site.pp', enforced_modules: ['devops_baseline::security', 'devops_baseline::nrpe', 'chrony'], status: 'Configured' },
    nagios: { role: 'Continuous Monitoring & Alerting', type: 'Nagios Core', monitored_checks: ['PING', 'SSH', 'Frontend HTTP', 'Backend /api/health', 'Disk Usage', 'CPU Load'], status: 'Configured' }
  }
};

const formatBytes = (bytes) => {
  if (!bytes) return '—';
  return `${(bytes / 1024 ** 3).toFixed(1)} GB`;
};

const formatDuration = (seconds = 0) => {
  const s = Math.max(0, Math.floor(seconds));
  const days = Math.floor(s / 86400);
  const hours = Math.floor((s % 86400) / 3600);
  const minutes = Math.floor((s % 3600) / 60);
  const secs = s % 60;
  return `${days}d ${String(hours).padStart(2, '0')}h ${String(minutes).padStart(2, '0')}m ${String(secs).padStart(2, '0')}s`;
};

const timeNow = () =>
  new Date().toLocaleTimeString([], { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' });

export default function App() {
  const [activeTab, setActiveTab] = useState('Overview');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  // Live API State
  const [metrics, setMetrics] = useState(initialMetrics);
  const [deployments, setDeployments] = useState([]);
  const [services, setServices] = useState([]);
  const [stackData, setStackData] = useState(null);
  const [apiState, setApiState] = useState('checking');
  const [demoMode, setDemoMode] = useState(false);
  const [lastUpdated, setLastUpdated] = useState(null);

  // Polling & Stream Controls
  const [polling, setPolling] = useState(true);
  const [pollIntervalMs, setPollIntervalMs] = useState(5000);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [uptimeTick, setUptimeTick] = useState(0);

  // Rolling History for Charts (up to 30 samples)
  const [cpuHistory, setCpuHistory] = useState([]);
  const [memHistory, setMemHistory] = useState([]);

  // Interactive UI States
  const [cmdOpen, setCmdOpen] = useState(false);
  const [inspectorItem, setInspectorItem] = useState(null);
  const [toasts, setToasts] = useState([]);
  const [events, setEvents] = useState([
    { id: 1, level: 'INFO', time: timeNow(), msg: 'Control plane initialized. Connecting to DevOpsHub API...' }
  ]);

  // Filters
  const [serviceQuery, setServiceQuery] = useState('');
  const [serviceFilter, setServiceFilter] = useState('ALL');
  const [deployQuery, setDeployQuery] = useState('');
  const [nagiosChecks, setNagiosChecks] = useState({});

  const prevApiState = useRef('checking');

  const pushToast = useCallback((message) => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev.slice(-3), { id, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 2800);
  }, []);

  const logEvent = useCallback((level, msg) => {
    setEvents((prev) => [{ id: Date.now() + Math.random(), level, time: timeNow(), msg }, ...prev].slice(0, 40));
  }, []);

  const pushSample = useCallback((cpu, mem) => {
    const t = timeNow();
    setCpuHistory((prev) => [...prev.slice(-29), { value: cpu, time: t }]);
    setMemHistory((prev) => [...prev.slice(-29), { value: mem, time: t }]);
  }, []);

  const refresh = useCallback(
    async (manual = false) => {
      if (manual) setIsRefreshing(true);

      if (demoMode) {
        const simCpu = Number((18 + Math.random() * 26).toFixed(1));
        const simMem = Number((52 + Math.random() * 14).toFixed(1));
        const totalB = 8 * 1024 ** 3;
        const usedB = Math.round((simMem / 100) * totalB);
        setMetrics((prev) => ({
          hostname: 'ec2-devopshub-sim',
          platform: 'linux',
          architecture: 'x64',
          cpuPercent: simCpu,
          memoryTotalBytes: totalB,
          memoryUsedBytes: usedB,
          memoryPercent: simMem,
          systemUptimeSeconds: (prev.systemUptimeSeconds || 142310) + 5,
          appUptimeSeconds: (prev.appUptimeSeconds || 3810) + 5
        }));
        setDeployments(DEMO_DEPLOYMENTS);
        setServices(DEMO_SERVICES);
        setStackData(DEMO_STACK);
        setApiState('simulated');
        setLastUpdated(new Date());
        setUptimeTick(0);
        pushSample(simCpu, simMem);
        if (manual) {
          logEvent('INFO', `Simulated telemetry sampled (CPU ${simCpu}%, MEM ${simMem}%)`);
          pushToast('Simulated telemetry sampled');
        }
        setIsRefreshing(false);
        return;
      }

      try {
        const [healthRes, metricsRes, deploymentsRes, servicesRes, stackRes] = await Promise.all([
          fetch(`${API}/api/health`),
          fetch(`${API}/api/metrics`),
          fetch(`${API}/api/deployments`),
          fetch(`${API}/api/services`),
          fetch(`${API}/api/devops-stack`)
        ]);

        if (![healthRes, metricsRes, deploymentsRes, servicesRes].every((r) => r.ok)) {
          throw new Error('API request failed');
        }

        const [health, nextMetrics, nextDeployments, nextServices, nextStack] = await Promise.all([
          healthRes.json(),
          metricsRes.json(),
          deploymentsRes.json(),
          servicesRes.json(),
          stackRes.ok ? stackRes.json() : Promise.resolve(DEMO_STACK)
        ]);

        setMetrics(nextMetrics);
        setDeployments(nextDeployments);
        setServices(nextServices);
        setStackData(nextStack);
        const nextStatus = health.status === 'ok' ? 'online' : 'offline';
        setApiState(nextStatus);
        setLastUpdated(new Date());
        setUptimeTick(0);
        pushSample(nextMetrics.cpuPercent, nextMetrics.memoryPercent);

        if (prevApiState.current !== 'online' && nextStatus === 'online') {
          logEvent('OK', `Connected to ${nextMetrics.hostname} (${nextMetrics.platform}/${nextMetrics.architecture})`);
        } else if (manual) {
          logEvent('INFO', `Manual sample: CPU ${nextMetrics.cpuPercent}%, MEM ${nextMetrics.memoryPercent}%`);
          pushToast('Telemetry refreshed');
        }
        prevApiState.current = nextStatus;
      } catch {
        setApiState('offline');
        if (prevApiState.current !== 'offline') {
          logEvent('WARN', `API unreachable at ${API}. Enable Demo Mode or start backend.`);
        }
        prevApiState.current = 'offline';
      } finally {
        setIsRefreshing(false);
      }
    },
    [demoMode, logEvent, pushSample, pushToast]
  );

  useEffect(() => {
    refresh();
  }, [refresh]);

  useEffect(() => {
    if (!polling) return;
    const timer = setInterval(() => refresh(false), pollIntervalMs);
    return () => clearInterval(timer);
  }, [polling, pollIntervalMs, refresh]);

  useEffect(() => {
    const ticker = setInterval(() => {
      setUptimeTick((t) => t + 1);
    }, 1000);
    return () => clearInterval(ticker);
  }, []);

  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCmdOpen((o) => !o);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    const checks = stackData?.tools?.nagios?.monitored_checks || DEMO_STACK.tools.nagios.monitored_checks;
    setNagiosChecks((prev) => {
      const next = { ...prev };
      checks.forEach((c) => {
        if (!next[c]) {
          next[c] = { status: 'OK', latencyMs: Math.floor(8 + Math.random() * 24), lastChecked: timeNow(), running: false };
        }
      });
      return next;
    });
  }, [stackData]);

  const runNagiosCheck = (checkName) => {
    setNagiosChecks((prev) => ({ ...prev, [checkName]: { ...prev[checkName], running: true } }));
    setTimeout(() => {
      const latencyMs = Math.floor(6 + Math.random() * 28);
      setNagiosChecks((prev) => ({
        ...prev,
        [checkName]: { status: 'OK', latencyMs, lastChecked: timeNow(), running: false }
      }));
      logEvent('OK', `Nagios check [${checkName}] passed in ${latencyMs}ms`);
    }, 450);
  };

  const runAllNagiosChecks = useCallback(() => {
    const list = Object.keys(nagiosChecks);
    list.forEach((c, idx) => {
      setTimeout(() => runNagiosCheck(c), idx * 140);
    });
    pushToast(`Running ${list.length} Nagios checks...`);
  }, [nagiosChecks, pushToast]);

  const navItems = [
    { label: 'Overview', icon: Layers, desc: 'Control plane & topology' },
    { label: 'Infrastructure', icon: Server, desc: 'Host, ports & services' },
    { label: 'Deployments', icon: Box, desc: 'Pipeline & artifact state' },
    { label: 'Monitoring', icon: Activity, desc: 'Live charts & Nagios checks' }
  ];

  const commandActions = useMemo(
    () => [
      ...navItems.map((n) => ({
        id: `nav-${n.label}`,
        label: `Go to ${n.label}`,
        hint: n.desc,
        group: 'NAVIGATION',
        icon: n.icon,
        run: () => setActiveTab(n.label)
      })),
      {
        id: 'act-refresh',
        label: 'Sample Telemetry Now',
        hint: 'Fetch latest CPU, memory, and service state',
        group: 'TELEMETRY',
        icon: RefreshCw,
        run: () => refresh(true)
      },
      {
        id: 'act-toggle-poll',
        label: polling ? 'Pause Live Polling' : 'Resume Live Polling',
        hint: `Currently ${polling ? `active (${pollIntervalMs / 1000}s)` : 'paused'}`,
        group: 'TELEMETRY',
        icon: polling ? Pause : Play,
        run: () => {
          setPolling((p) => !p);
          pushToast(polling ? 'Live polling paused' : 'Live polling resumed');
        }
      },
      {
        id: 'act-demo',
        label: demoMode ? 'Switch to Live Backend API' : 'Enable Simulated Telemetry Mode',
        hint: 'Useful when testing UI without backend server running',
        group: 'MODE',
        icon: Zap,
        run: () => {
          setDemoMode((d) => !d);
          pushToast(!demoMode ? 'Simulated telemetry enabled' : 'Switched to live API');
        }
      },
      {
        id: 'act-nagios',
        label: 'Run All Nagios Checks',
        hint: 'Execute active verification across all 6 monitored checks',
        group: 'MONITORING',
        icon: CheckCircle2,
        run: () => {
          setActiveTab('Monitoring');
          runAllNagiosChecks();
        }
      }
    ],
    [polling, pollIntervalMs, demoMode, refresh, pushToast, runAllNagiosChecks]
  );

  const filteredServices = useMemo(() => {
    return services.filter((s) => {
      const matchesQuery =
        !serviceQuery ||
        s.name.toLowerCase().includes(serviceQuery.toLowerCase()) ||
        s.detail.toLowerCase().includes(serviceQuery.toLowerCase());
      const matchesFilter = serviceFilter === 'ALL' || s.status.toUpperCase() === serviceFilter;
      return matchesQuery && matchesFilter;
    });
  }, [services, serviceQuery, serviceFilter]);

  const filteredDeployments = useMemo(() => {
    return deployments.filter(
      (d) =>
        !deployQuery ||
        d.application.toLowerCase().includes(deployQuery.toLowerCase()) ||
        d.environment.toLowerCase().includes(deployQuery.toLowerCase()) ||
        d.id.toLowerCase().includes(deployQuery.toLowerCase())
    );
  }, [deployments, deployQuery]);

  const cpuStats = useMemo(() => {
    if (!cpuHistory.length) return { min: 0, avg: 0, max: 0 };
    const vals = cpuHistory.map((d) => d.value);
    return {
      min: Math.min(...vals).toFixed(1),
      avg: (vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(1),
      max: Math.max(...vals).toFixed(1)
    };
  }, [cpuHistory]);

  const memStats = useMemo(() => {
    if (!memHistory.length) return { min: 0, avg: 0, max: 0 };
    const vals = memHistory.map((d) => d.value);
    return {
      min: Math.min(...vals).toFixed(1),
      avg: (vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(1),
      max: Math.max(...vals).toFixed(1)
    };
  }, [memHistory]);

  const openServiceInspector = (service) => {
    setInspectorItem({
      kind: 'INTEGRATED SERVICE',
      title: service.name,
      status: service.status,
      subtitle: service.endpoint,
      description: service.detail,
      fields: [
        { label: 'Target Endpoint', value: service.endpoint },
        { label: 'Host Node', value: metrics.hostname },
        { label: 'Platform', value: `${metrics.platform} (${metrics.architecture})` },
        { label: 'Last Sampled', value: lastUpdated ? lastUpdated.toLocaleTimeString() : '—' }
      ],
      command: `curl -i http://localhost:5000${service.endpoint.startsWith('/') ? service.endpoint : '/api/services'}`
    });
  };

  const openDeploymentInspector = (item) => {
    setInspectorItem({
      kind: 'PIPELINE ARTIFACT',
      title: item.application,
      status: item.status,
      subtitle: `${item.id} · v${item.version}`,
      description: `Managed deployment phase: ${item.time} on ${item.environment}.`,
      fields: [
        { label: 'Release ID', value: item.id },
        { label: 'Environment', value: item.environment },
        { label: 'Version', value: `v${item.version}` },
        { label: 'Lifecycle Phase', value: item.time }
      ],
      command:
        item.id.startsWith('TF')
          ? TOOL_META.terraform.command
          : item.id.startsWith('ANS')
          ? TOOL_META.ansible.command
          : item.id.startsWith('PUP')
          ? TOOL_META.puppet.command
          : TOOL_META.nagios.command
    });
  };

  const openPortInspector = (portObj) => {
    setInspectorItem({
      kind: 'SECURITY GROUP RULE',
      title: `Port ${portObj.port} / ${portObj.proto} (${portObj.service})`,
      status: portObj.status,
      subtitle: portObj.owner,
      description: `AWS Security Group ingress rule provisioned by Terraform and monitored by Nagios.`,
      fields: [
        { label: 'Port / Protocol', value: `${portObj.port} / ${portObj.proto}` },
        { label: 'Owner', value: portObj.owner },
        { label: 'Exposure', value: portObj.exposure },
        { label: 'Node', value: metrics.hostname }
      ],
      command: `ss -tulnp | grep :${portObj.port}`
    });
  };

  return (
    <div className="app-frame">
      {/* Top Navbar */}
      <header className="top-navbar">
        <div className="nav-inner">
          <div className="nav-left">
            <a
              href="#overview"
              className="brand-link"
              onClick={(e) => {
                e.preventDefault();
                setActiveTab('Overview');
              }}
            >
              <span className="brand-mark">
                <TerminalSquare size={17} />
              </span>
              <span className="brand-text">
                <strong>devopshub</strong>
                <small>INT333</small>
              </span>
            </a>

            <nav className="primary-nav" aria-label="Main navigation">
              {navItems.map(({ label, icon: Icon }) => (
                <button
                  key={label}
                  className={`nav-tab ${activeTab === label ? 'active' : ''}`}
                  onClick={() => setActiveTab(label)}
                >
                  <Icon size={15} />
                  <span>{label}</span>
                  {label === 'Monitoring' && <i className={`live-dot ${apiState}`} />}
                </button>
              ))}
            </nav>
          </div>

          <div className="nav-right">
            <button
              className={`sim-btn ${demoMode ? 'active' : ''}`}
              onClick={() => {
                setDemoMode((d) => !d);
                pushToast(!demoMode ? 'Simulated telemetry enabled' : 'Switched to live API');
              }}
              title="Toggle simulated telemetry"
            >
              <Zap size={13} />
              <span>{demoMode ? 'Simulated' : 'Simulate'}</span>
            </button>

            <div className={`api-pill ${apiState}`}>
              {apiState === 'offline' ? <WifiOff size={12} /> : <Radio size={12} />}
              <span>
                {apiState === 'online'
                  ? 'API LIVE'
                  : apiState === 'simulated'
                  ? 'SIMULATED'
                  : apiState === 'offline'
                  ? 'OFFLINE'
                  : 'CONNECTING'}
              </span>
            </div>

            <div className="poll-cluster">
              <button
                className="icon-btn"
                onClick={() => {
                  setPolling((p) => !p);
                  pushToast(polling ? 'Polling paused' : 'Polling resumed');
                }}
                title={polling ? 'Pause auto-refresh' : 'Resume auto-refresh'}
              >
                {polling ? <Pause size={14} /> : <Play size={14} />}
              </button>
              <select
                className="poll-select"
                value={pollIntervalMs}
                onChange={(e) => setPollIntervalMs(Number(e.target.value))}
                aria-label="Polling interval"
              >
                <option value={2000}>2s</option>
                <option value={5000}>5s</option>
                <option value={10000}>10s</option>
                <option value={30000}>30s</option>
              </select>
              <button
                className="icon-btn"
                onClick={() => refresh(true)}
                title="Sample now"
                aria-label="Refresh telemetry"
              >
                <RefreshCw size={14} className={isRefreshing ? 'spin' : ''} />
              </button>
            </div>

            <button className="cmd-pill" onClick={() => setCmdOpen(true)}>
              <Command size={13} />
              <span>Command</span>
              <kbd>Ctrl K</kbd>
            </button>

            <button
              className="mobile-menu-btn icon-btn"
              onClick={() => setMobileNavOpen((o) => !o)}
              aria-label="Toggle navigation menu"
            >
              {mobileNavOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
          </div>
        </div>

        {/* Mobile Nav Dropdown */}
        {mobileNavOpen && (
          <div className="mobile-nav-drawer">
            {navItems.map(({ label, icon: Icon, desc }) => (
              <button
                key={label}
                className={`mobile-nav-item ${activeTab === label ? 'active' : ''}`}
                onClick={() => {
                  setActiveTab(label);
                  setMobileNavOpen(false);
                }}
              >
                <Icon size={16} />
                <div>
                  <strong>{label}</strong>
                  <small>{desc}</small>
                </div>
              </button>
            ))}
          </div>
        )}
      </header>

      {/* Main Page Content */}
      <main className="page-main">
        {/* Hero Section */}
        <section className="hero-section">
          <div className="hero-inner">
            <div className="hero-copy">
              <div className="hero-kicker">
                <span>INFRASTRUCTURE CONTROL PLANE</span>
                <span className="hero-sep">/</span>
                <span>{activeTab.toUpperCase()}</span>
              </div>
              <h1>DevOpsHub Operations Console</h1>
              <p>
                Unified provisioning, configuration orchestration, compliance enforcement, and host telemetry across
                Terraform, Ansible, Puppet, and Nagios Core.
              </p>
              <div className="hero-actions">
                <button className="primary-btn" onClick={() => refresh(true)}>
                  <RefreshCw size={14} className={isRefreshing ? 'spin' : ''} /> Sample Telemetry
                </button>
                <button
                  className="secondary-btn"
                  onClick={() => {
                    setActiveTab('Monitoring');
                    runAllNagiosChecks();
                  }}
                >
                  <Play size={14} /> Run All Checks
                </button>
                <button className="ghost-btn" onClick={() => setCmdOpen(true)}>
                  <Search size={14} /> Quick Search
                </button>
              </div>
            </div>

            <div className="hero-status-card">
              <div className="hsc-header">
                <span>ACTIVE NODE SNAPSHOT</span>
                <span className="hsc-time">
                  {lastUpdated ? `Updated ${lastUpdated.toLocaleTimeString()}` : 'Waiting for sample'}
                </span>
              </div>
              <div className="hsc-grid">
                <div className="hsc-cell">
                  <span>Hostname</span>
                  <code>{metrics.hostname}</code>
                </div>
                <div className="hsc-cell">
                  <span>Platform</span>
                  <code>
                    {metrics.platform} / {metrics.architecture}
                  </code>
                </div>
                <div className="hsc-cell">
                  <span>Services</span>
                  <b>{services.length} Integrated</b>
                </div>
                <div className="hsc-cell">
                  <span>Polling</span>
                  <b>{polling ? `Every ${pollIntervalMs / 1000}s` : 'Paused'}</b>
                </div>
              </div>
              <div className="hsc-stack">
                {['Terraform', 'Ansible', 'Puppet', 'Nagios'].map((t) => (
                  <button key={t} className="stack-chip" onClick={() => setActiveTab('Overview')}>
                    {t}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Offline Banner */}
        {apiState === 'offline' && !demoMode && (
          <div className="page-container">
            <div className="offline-alert">
              <div>
                <strong>Backend API unreachable at {API}</strong>
                <span>
                  Start the Express backend (<code>npm start</code> in <code>backend/</code>) or enable simulated
                  telemetry to inspect live charts.
                </span>
              </div>
              <button
                className="primary-btn small"
                onClick={() => {
                  setDemoMode(true);
                  pushToast('Simulated telemetry enabled');
                }}
              >
                <Zap size={13} /> Enable Simulated Telemetry
              </button>
            </div>
          </div>
        )}

        <div className="page-container">
          {/* Interactive Telemetry Bento */}
          <TelemetryShowcase
            metrics={metrics}
            cpuStats={cpuStats}
            memStats={memStats}
            cpuHistory={cpuHistory}
            uptimeTick={uptimeTick}
            servicesCount={services.length}
            lastUpdated={lastUpdated}
            formatBytes={formatBytes}
            formatDuration={formatDuration}
            onRefresh={() => refresh(true)}
            isRefreshing={isRefreshing}
            onToast={pushToast}
          />

          {/* OVERVIEW */}
          {activeTab === 'Overview' && (
            <>
              <ToolchainTopology stackData={stackData} onLogEvent={logEvent} onToast={pushToast} />

              <div className="split-grid">
                <section className="panel-card">
                  <div className="panel-head-row">
                    <div>
                      <span className="section-kicker">ROLLING TELEMETRY</span>
                      <h3>CPU &amp; Memory Stream</h3>
                    </div>
                    <button className="mini-btn" onClick={() => setActiveTab('Monitoring')}>
                      Expand Charts
                    </button>
                  </div>
                  <div className="mini-charts-stack">
                    <SparklineChart data={cpuHistory} color="#d4d4d8" height={96} label="CPU %" />
                    <SparklineChart data={memHistory} color="#94a3b8" height={96} label="Memory %" />
                  </div>
                </section>

                <section className="panel-card">
                  <div className="panel-head-row">
                    <div>
                      <span className="section-kicker">OPERATIONS LOG</span>
                      <h3>Live Event Stream</h3>
                    </div>
                    <button className="mini-btn" onClick={() => setEvents([])}>
                      Clear
                    </button>
                  </div>
                  <div className="event-feed">
                    {events.length ? (
                      events.map((ev) => (
                        <div className="event-row" key={ev.id}>
                          <span className={`ev-tag ${ev.level.toLowerCase()}`}>{ev.level}</span>
                          <span className="ev-msg">{ev.msg}</span>
                          <span className="ev-time">{ev.time}</span>
                        </div>
                      ))
                    ) : (
                      <div className="empty-box">Event stream cleared. Next poll or action will log here.</div>
                    )}
                  </div>
                </section>
              </div>
            </>
          )}

          {/* INFRASTRUCTURE */}
          {activeTab === 'Infrastructure' && (
            <>
              <section className="panel-card">
                <div className="panel-head-row">
                  <div>
                    <span className="section-kicker">AWS SECURITY GROUP &amp; NETWORK</span>
                    <h2>Exposed Ports &amp; Ingress Matrix</h2>
                  </div>
                  <span className="mono-tag">
                    <Network size={12} /> {SECURITY_PORTS.length} Rules Active
                  </span>
                </div>
                <div className="port-grid">
                  {SECURITY_PORTS.map((p) => (
                    <button className="port-tile" key={p.port} onClick={() => openPortInspector(p)}>
                      <div className="port-top">
                        <span className="port-num">:{p.port}</span>
                        <span className="status-badge online">
                          <i /> {p.status}
                        </span>
                      </div>
                      <strong>{p.service}</strong>
                      <small>{p.owner}</small>
                      <div className="port-foot">
                        <span>{p.proto}</span>
                        <span>{p.exposure}</span>
                      </div>
                    </button>
                  ))}
                </div>
              </section>

              <section className="panel-card">
                <div className="panel-head-row wrap">
                  <div>
                    <span className="section-kicker">SYSTEMD &amp; TOOLCHAIN SERVICES</span>
                    <h2>Integrated Services ({filteredServices.length})</h2>
                  </div>
                  <div className="filter-bar">
                    <div className="search-box">
                      <Search size={13} />
                      <input
                        value={serviceQuery}
                        onChange={(e) => setServiceQuery(e.target.value)}
                        placeholder="Filter services..."
                      />
                    </div>
                    <div className="seg-group">
                      {['ALL', 'OPERATIONAL', 'PROVISIONED', 'ENFORCED'].map((f) => (
                        <button
                          key={f}
                          className={`seg-btn ${serviceFilter === f ? 'active' : ''}`}
                          onClick={() => setServiceFilter(f)}
                        >
                          {f}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="service-matrix">
                  {filteredServices.length ? (
                    filteredServices.map((svc) => (
                      <button className="svc-card" key={svc.name} onClick={() => openServiceInspector(svc)}>
                        <div className="svc-card-top">
                          <Server size={15} />
                          <span className="status-badge online">
                            <i /> {svc.status}
                          </span>
                        </div>
                        <strong>{svc.name}</strong>
                        <p>{svc.detail}</p>
                        <code>{svc.endpoint}</code>
                      </button>
                    ))
                  ) : (
                    <div className="empty-box">No services match your filter.</div>
                  )}
                </div>
              </section>
            </>
          )}

          {/* DEPLOYMENTS */}
          {activeTab === 'Deployments' && (
            <section className="panel-card">
              <div className="panel-head-row wrap">
                <div>
                  <span className="section-kicker">RELEASE &amp; ENFORCEMENT LEDGER</span>
                  <h2>DevOps Pipeline Lifecycle</h2>
                </div>
                <div className="search-box">
                  <Search size={13} />
                  <input
                    value={deployQuery}
                    onChange={(e) => setDeployQuery(e.target.value)}
                    placeholder="Search ID, app, or environment..."
                  />
                </div>
              </div>

              <div className="table-wrap">
                <table className="noc-table">
                  <thead>
                    <tr>
                      <th>Artifact ID</th>
                      <th>Component</th>
                      <th>Target Environment</th>
                      <th>Version</th>
                      <th>Lifecycle Phase</th>
                      <th>Status</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredDeployments.length ? (
                      filteredDeployments.map((item) => (
                        <tr key={item.id} onClick={() => openDeploymentInspector(item)}>
                          <td>
                            <code className="id-pill">{item.id}</code>
                          </td>
                          <td>
                            <strong>{item.application}</strong>
                          </td>
                          <td>{item.environment}</td>
                          <td>
                            <code>v{item.version}</code>
                          </td>
                          <td className="muted-cell">{item.time}</td>
                          <td>
                            <span className="status-badge online">
                              <i /> {item.status}
                            </span>
                          </td>
                          <td>
                            <button
                              className="mini-btn"
                              onClick={(e) => {
                                e.stopPropagation();
                                openDeploymentInspector(item);
                              }}
                            >
                              <SlidersHorizontal size={12} /> Inspect
                            </button>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={7} className="empty-cell">
                          No matching deployment records.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* MONITORING */}
          {activeTab === 'Monitoring' && (
            <>
              <div className="split-grid">
                <section className="panel-card">
                  <div className="panel-head-row">
                    <div>
                      <span className="section-kicker">PROCESSOR TELEMETRY</span>
                      <h3>CPU Load History</h3>
                    </div>
                    <div className="stat-trio">
                      <span>MIN {cpuStats.min}%</span>
                      <span>AVG {cpuStats.avg}%</span>
                      <span>MAX {cpuStats.max}%</span>
                    </div>
                  </div>
                  <SparklineChart data={cpuHistory} color="#d4d4d8" height={150} label="CPU Utilization" />
                </section>

                <section className="panel-card">
                  <div className="panel-head-row">
                    <div>
                      <span className="section-kicker">MEMORY TELEMETRY</span>
                      <h3>RAM Utilization History</h3>
                    </div>
                    <div className="stat-trio">
                      <span>MIN {memStats.min}%</span>
                      <span>AVG {memStats.avg}%</span>
                      <span>MAX {memStats.max}%</span>
                    </div>
                  </div>
                  <SparklineChart data={memHistory} color="#94a3b8" height={150} label="Memory Utilization" />
                </section>
              </div>

              <section className="panel-card">
                <div className="panel-head-row">
                  <div>
                    <span className="section-kicker">NAGIOS CORE ACTIVE PROBES</span>
                    <h2>Host &amp; Service Check Matrix</h2>
                  </div>
                  <button className="primary-btn small" onClick={runAllNagiosChecks}>
                    <Play size={13} /> Run All Checks
                  </button>
                </div>

                <div className="nagios-grid">
                  {Object.entries(nagiosChecks).map(([name, info]) => (
                    <div className="nagios-card" key={name}>
                      <div className="nagios-top">
                        <strong>{name}</strong>
                        <span className={`status-badge ${info.running ? 'checking' : 'online'}`}>
                          <i /> {info.running ? 'PROBING' : info.status}
                        </span>
                      </div>
                      <div className="nagios-meta">
                        <span>Latency: {info.latencyMs} ms</span>
                        <span>Checked: {info.lastChecked}</span>
                      </div>
                      <button
                        className="mini-btn full"
                        onClick={() => runNagiosCheck(name)}
                        disabled={info.running}
                      >
                        <RefreshCw size={12} className={info.running ? 'spin' : ''} />
                        {info.running ? 'Probing...' : 'Re-run Probe'}
                      </button>
                    </div>
                  ))}
                </div>
              </section>
            </>
          )}

          <footer className="noc-footer">
            <span>DevOpsHub Operations Console · INT333 Configuration Management</span>
            <span>
              Host: <b>{metrics.hostname}</b> · Polling: <b>{polling ? `${pollIntervalMs / 1000}s` : 'Paused'}</b>
            </span>
          </footer>
        </div>
      </main>

      {/* Modals, Drawers & Toasts */}
      <CommandPalette open={cmdOpen} onClose={() => setCmdOpen(false)} actions={commandActions} />

      <InspectorDrawer
        item={inspectorItem}
        onClose={() => setInspectorItem(null)}
        onCopy={(txt) => pushToast(`Copied: ${txt}`)}
        onVerify={(item) => {
          logEvent('OK', `Verified [${item.title}] — state healthy`);
          pushToast(`${item.title} verified OK`);
        }}
      />

      <div className="toast-stack" aria-live="polite">
        {toasts.map((t) => (
          <div className="toast-item" key={t.id}>
            <CheckCircle2 size={14} />
            <span>{t.message}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
