# DevOpsHub – Phase 1 & Advanced Configuration Management

A fullstack React + Express infrastructure dashboard integrated with the 4 mandatory academic DevOps tools: **Terraform**, **Ansible**, **Puppet**, and **Nagios**.

## Academic DevOps Toolchain

| Tool | Role | Implementation Location |
| :--- | :--- | :--- |
| **Terraform** | Infrastructure as Code (IaC) - AWS EC2 & Security Groups | [`terraform/`](./terraform/) |
| **Ansible** | App Deployment & Nginx Reverse Proxy Orchestration | [`ansible/`](./ansible/) |
| **Puppet** | Continuous Compliance & Baseline Policy Enforcement | [`puppet/`](./puppet/) |
| **Nagios** | Continuous Health, Service & Resource Monitoring | [`nagios/`](./nagios/) |

> 📖 **Full Implementation & Viva Guide:** See [DEVOPS_GUIDE.md](./DEVOPS_GUIDE.md) for step-by-step commands, architecture diagrams, and viva answers.

---

## Quick Start (Run Locally)

### 1. Start the Backend API
```powershell
cd backend
npm install
npm run dev
```
The API runs at `http://localhost:5000`. Test `/api/health`, `/api/metrics`, and `/api/devops-stack`.

### 2. Start the Frontend Dashboard
```powershell
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173` in your browser. The dashboard highlights the live status of the 4 DevOps tools.

### 3. Launch Nagios Core Monitoring UI
```powershell
cd nagios
docker compose up -d
```
Open `http://localhost:8080/nagios` (Login: `nagiosadmin` / `nagiosadmin`).


## Run on AWS later
The backend listens on `0.0.0.0` and reads its port from `PORT`. Set `VITE_API_URL` at frontend build time to the API URL or reverse-proxy `/api` through Nginx. We will implement this in the deployment phase; do not expose port 5000 publicly in the final setup.

## Important
This starter project does not connect to Softtoi or any production system. Deployment data is sample data for the first academic-project version. CPU and memory metrics are real measurements from the host running the API.
