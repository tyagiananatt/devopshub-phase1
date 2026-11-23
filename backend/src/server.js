import express from 'express';
import cors from 'cors';
import os from 'node:os';

const app = express();
const PORT = Number(process.env.PORT || 5000);
const startedAt = Date.now();

app.use(cors({ origin: process.env.FRONTEND_ORIGIN || 'http://localhost:5173' }));
app.use(express.json());

function cpuSnapshot() {
  const cpus = os.cpus();
  let idle = 0;
  let total = 0;
  for (const cpu of cpus) {
    for (const value of Object.values(cpu.times)) total += value;
    idle += cpu.times.idle;
  }
  return { idle, total };
}

function cpuUsagePercent() {
  const first = cpuSnapshot();
  return new Promise((resolve) => {
    setTimeout(() => {
      const second = cpuSnapshot();
      const idleDelta = second.idle - first.idle;
      const totalDelta = second.total - first.total;
      const usage = totalDelta > 0 ? (1 - idleDelta / totalDelta) * 100 : 0;
      resolve(Math.max(0, Math.min(100, Number(usage.toFixed(1)))));
    }, 250);
  });
}

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'devopshub-api', timestamp: new Date().toISOString() });
});

app.get('/api/metrics', async (_req, res) => {
  const totalMemory = os.totalmem();
  const freeMemory = os.freemem();
  const cpuPercent = await cpuUsagePercent();

  res.json({
    hostname: os.hostname(),
    platform: os.platform(),
    architecture: os.arch(),
    cpuPercent,
    memoryTotalBytes: totalMemory,
    memoryUsedBytes: totalMemory - freeMemory,
    memoryPercent: Number((((totalMemory - freeMemory) / totalMemory) * 100).toFixed(1)),
    systemUptimeSeconds: os.uptime(),
    appUptimeSeconds: Math.floor((Date.now() - startedAt) / 1000),
    sampledAt: new Date().toISOString()
  });
});

app.get('/api/deployments', (_req, res) => {
  res.json([
    { id: 'TF-001', application: 'Terraform Infrastructure', environment: 'AWS EC2', status: 'Provisioned', version: '1.15.8', time: 'Phase 1 IaC' },
    { id: 'ANS-002', application: 'Ansible Orchestrator', environment: 'Ubuntu 22.04', status: 'Deployed', version: '2.16+', time: 'Automated Playbook' },
    { id: 'PUP-003', application: 'Puppet Compliance State', environment: 'Node Baseline', status: 'Enforced', version: '8.x', time: 'Continuous Catalog' },
    { id: 'NAG-004', application: 'Nagios Core Monitor', environment: 'Host & Services', status: 'Monitoring', version: '4.4.14', time: 'Active Checks' },
    { id: 'APP-005', application: 'DevOpsHub Fullstack', environment: 'Production / Dev', status: 'Running', version: '1.0.0', time: 'Current session' }
  ]);
});

app.get('/api/services', (_req, res) => {
  res.json([
    { name: 'Terraform (IaC)', detail: 'EC2, Security Groups, KeyPairs & Network', status: 'Provisioned', endpoint: 'terraform/' },
    { name: 'Ansible (Deployment)', detail: 'Node.js, Nginx Reverse Proxy, Systemd', status: 'Operational', endpoint: 'ansible/' },
    { name: 'Puppet (Compliance)', detail: 'Chrony NTP, Security Policy, NRPE Config', status: 'Enforced', endpoint: 'puppet/' },
    { name: 'Nagios (Monitoring)', detail: 'Host Alive, HTTP Health, Disk, CPU Load', status: 'Operational', endpoint: 'nagios/' },
    { name: 'DevOpsHub API', detail: 'Express REST API metrics collector', status: 'Operational', endpoint: '/api/health' },
    { name: 'Nginx Reverse Proxy', detail: 'Port 80 proxy & static build router', status: 'Operational', endpoint: '/' }
  ]);
});

app.get('/api/devops-stack', (_req, res) => {
  res.json({
    project: 'DevOpsHub Academic Project (INT333)',
    tools: {
      terraform: {
        role: 'Infrastructure as Code (IaC)',
        provider: 'AWS',
        resources: ['aws_instance', 'aws_security_group', 'aws_key_pair'],
        status: 'Configured'
      },
      ansible: {
        role: 'Configuration Management & App Deployment',
        playbook: 'playbook.yml',
        managed_services: ['nginx', 'devopshub-backend', 'puppet-agent', 'nagios-nrpe-server'],
        status: 'Configured'
      },
      puppet: {
        role: 'Continuous Compliance & Policy Enforcement',
        manifest: 'site.pp',
        enforced_modules: ['devops_baseline::security', 'devops_baseline::nrpe', 'chrony'],
        status: 'Configured'
      },
      nagios: {
        role: 'Continuous Monitoring & Alerting',
        type: 'Nagios Core',
        monitored_checks: ['PING', 'SSH', 'Frontend HTTP', 'Backend /api/health', 'Disk Usage', 'CPU Load'],
        status: 'Configured'
      }
    }
  });
});


app.listen(PORT, '0.0.0.0', () => {
  console.log(`DevOpsHub API listening on port ${PORT}`);
});
