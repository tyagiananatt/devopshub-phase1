# DevOpsHub - Academic Project Complete DevOps Implementation Guide
**Course / Subject:** INT333 Advanced Configuration Management  
**Project:** DevOpsHub Infrastructure Console  
**Mandatory Tools Integrated:** Terraform · Ansible · Puppet · Nagios

---

## 1. System Architecture & DevOps Lifecycle

```
 +-------------------------------------------------------------------------+
 |                      DEVOPS TOOLCHAIN PIPELINE                          |
 +-------------------------------------------------------------------------+
       |
       v
 [ 1. TERRAFORM ] (Infrastructure as Code - IaC)
       |--> Provisions AWS EC2 (Ubuntu 22.04 LTS)
       |--> Configures Security Groups (Ports: 22, 80, 5000, 5173, 5666, 8080)
       |--> Outputs Server Public IP & SSH Connection
       |
       v
 [ 2. ANSIBLE ] (Configuration Management & Deployment Orchestration)
       |--> Pushes packages: Node.js 22 LTS, Nginx, UFW Firewall, Git
       |--> Deploys DevOpsHub backend & builds frontend dist
       |--> Configures Systemd Service (`devopshub-backend.service`)
       |--> Configures Nginx reverse proxy (Port 80 -> Frontend & /api/ -> :5000)
       |
       v
 [ 3. PUPPET ] (Continuous State Compliance & Security Policy)
       |--> Enforces security baseline banner (`/etc/motd`)
       |--> Enforces NTP time synchronization (`chrony`)
       |--> Enforces devops administrative user & permissions
       |--> Enforces Nagios NRPE agent daemon & configuration
       |
       v
 [ 4. NAGIOS ] (Continuous Health & Performance Monitoring)
       |--> Active PING / Host Alive check
       |--> SSH Service availability (Port 22)
       |--> DevOpsHub Web Frontend HTTP status (Port 80)
       |--> DevOpsHub Backend API health check (`/api/health` -> JSON status ok)
       |--> NRPE CPU Load & Disk Usage metrics
       |--> Live Web Dashboard UI (`http://<ip>:8080/nagios`)
```

---

## 2. Directory Structure of the 4 Mandatory Tools

```
devopshub-phase1/
├── terraform/                       # [TOOL 1: IaC]
│   ├── provider.tf                  # AWS provider declaration (v6.x)
│   ├── variables.tf                 # Region, instance type, key pair variables
│   ├── main.tf                      # EC2 instance, VPC, Security Group, SSH Key
│   └── outputs.tf                   # Public IP, SSH command, Web URL, API URL
│
├── ansible/                         # [TOOL 2: CONFIGURATION & DEPLOYMENT]
│   ├── ansible.cfg                  # Inventory and execution defaults
│   ├── inventory.ini                # Target servers & SSH connection variables
│   ├── playbook.yml                 # Master orchestration playbook
│   └── roles/
│       ├── common/tasks/main.yml    # Baseline packages, UFW firewall rules
│       ├── app/                     # Node.js 22 LTS, npm install & build, systemd service
│       │   ├── tasks/main.yml
│       │   └── templates/devopshub-backend.service.j2
│       ├── nginx/                   # Nginx web server & reverse proxy
│       │   ├── tasks/main.yml
│       │   └── templates/devopshub.conf.j2
│       ├── puppet_setup/tasks/main.yml # Installs and executes Puppet apply
│       └── nagios_client/tasks/main.yml# Installs and configures NRPE agent
│
├── puppet/                          # [TOOL 3: COMPLIANCE & STATE ENFORCEMENT]
│   ├── manifests/
│   │   └── site.pp                  # Master manifest classifying nodes
│   └── modules/devops_baseline/
│       ├── manifests/
│       │   ├── init.pp              # Base class (chrony time sync, packages)
│       │   ├── security.pp          # /etc/motd banner, devops user & permissions
│       │   └── nrpe.pp              # NRPE monitoring agent & service enforcement
│       └── templates/
│           └── nrpe.cfg.erb         # NRPE configuration template with checks
│
├── nagios/                          # [TOOL 4: MONITORING & ALERTING]
│   ├── docker-compose.yml           # 1-command Nagios Core web server container
│   ├── install_nagios.sh            # Native Ubuntu installation script
│   └── objects/
│       ├── devopshub_host.cfg       # Host definition for DevOpsHub server
│       ├── devopshub_services.cfg   # Service checks (HTTP, API health, SSH, Ping, Disk, Load)
│       ├── commands.cfg             # Custom Nagios check commands
│       └── contacts.cfg             # Notification and admin contacts
│
├── backend/                         # Express API (Node.js 22)
└── frontend/                        # React + Vite dashboard (DevOps toolchain view)
```

---

## 3. Step-by-Step Implementation Guide

### Step 1: Run DevOpsHub Locally
Verify the fullstack application on your development machine:

1. **Start the Backend API:**
   ```powershell
   cd devopshub-phase1/backend
   npm install
   npm run dev
   ```
   *Runs at `http://localhost:5000` (test `/api/health` and `/api/metrics`).*

2. **Start the Frontend UI:**
   ```powershell
   cd devopshub-phase1/frontend
   npm install
   npm run dev
   ```
   *Opens at `http://localhost:5173`. You will see the 4 tools prominently displayed in the DevOps Toolchain section.*

---

### Step 2: Implement Tool 1 — Terraform (IaC)

1. Open PowerShell and navigate to the terraform directory:
   ```powershell
   cd devopshub-phase1/terraform
   ```
2. Initialize Terraform:
   ```powershell
   terraform init
   ```
3. Preview the infrastructure to be created:
   ```powershell
   terraform plan
   ```
4. Apply the configuration (creates EC2 instance and Security Group):
   ```powershell
   terraform apply -auto-approve
   ```
5. View outputs:
   ```powershell
   terraform output
   ```
   *Note the `public_ip` output (e.g., `13.233.xx.xx`).*

---

### Step 3: Implement Tool 2 — Ansible (Configuration Management)

1. Open `devopshub-phase1/ansible/inventory.ini` and update `YOUR_EC2_PUBLIC_IP` with the IP output from Terraform:
   ```ini
   [devopshub_servers]
   app_server ansible_host=13.233.xx.xx ansible_user=ubuntu ansible_ssh_private_key_file=~/.ssh/devopshub-key.pem
   ```
2. Run the Ansible playbook:
   ```bash
   cd devopshub-phase1/ansible
   ansible-playbook -i inventory.ini playbook.yml
   ```
   **What this does:**
   - Installs Node.js 22, Git, Nginx, UFW.
   - Deploys the DevOpsHub backend as a systemd service.
   - Builds and hosts the frontend via Nginx on Port 80.
   - Automatically invokes Puppet and configures the Nagios client!

---

### Step 4: Implement Tool 3 — Puppet (Compliance Enforcement)

To demonstrate Puppet's declarative state enforcement independently:

1. SSH into the server:
   ```bash
   ssh -i ~/.ssh/devopshub-key.pem ubuntu@<EC2_PUBLIC_IP>
   ```
2. Run Puppet Apply to enforce system baseline and compliance:
   ```bash
   sudo puppet apply --modulepath=/opt/devopshub-puppet/modules /opt/devopshub-puppet/manifests/site.pp
   ```
3. **Verify Puppet Enforcement:**
   - **Check Security Banner:**
     ```bash
     cat /etc/motd
     ```
     *(Displays the academic DevOpsHub compliance banner)*
   - **Check Chrony NTP Time Sync:**
     ```bash
     systemctl status chrony
     chronyc tracking
     ```
   - **Check Admin User Creation:**
     ```bash
     id devopsadmin
     ```
   - **Check NRPE Service:**
     ```bash
     systemctl status nagios-nrpe-server
     ```

---

### Step 5: Implement Tool 4 — Nagios (Continuous Monitoring)

You can launch the Nagios Core Web UI in seconds using Docker:

1. Navigate to the `nagios/` directory:
   ```bash
   cd devopshub-phase1/nagios
   ```
2. Start Nagios Core container:
   ```bash
   docker compose up -d
   ```
3. Open your browser and access:
   ```
   http://localhost:8080/nagios
   ```
   - **Username:** `nagiosadmin`
   - **Password:** `nagiosadmin`
4. Click on **Services** or **Hosts** in the left sidebar to see:
   - ✅ **DevOpsHub Frontend HTTP** (Port 80 - OK)
   - ✅ **DevOpsHub Backend API** (Port 5000 `/api/health` - OK)
   - ✅ **SSH Service** (Port 22 - OK)
   - ✅ **PING Status** (Host Alive - OK)
   - ✅ **Root Partition Disk Usage** (OK)
   - ✅ **Current CPU Load** (OK)

*(Note: For monitoring the remote EC2 instance, edit `nagios/objects/devopshub_host.cfg` and set `address <EC2_PUBLIC_IP>`)*

---

## 4. Academic Viva / Evaluation Q&A

### Q1: Why use both Terraform and Ansible?
- **Terraform** is an **Infrastructure as Code (IaC)** tool. It is declarative and excels at orchestrating cloud lifecycle: provisioning VMs, VPCs, subnets, and security groups.
- **Ansible** is a **Configuration Management & Deployment** tool. It is agentless and excels at provisioning software inside the OS: installing runtimes (Node.js), deploying code, configuring web servers (Nginx), and managing systemd daemons.

### Q2: What is the difference between Ansible and Puppet in this project?
- **Ansible** is push-based and procedural/orchestration-focused. We use it to coordinate the sequential deployment steps (e.g., clone code, npm build, restart service).
- **Puppet** is pull-based/declarative state enforcement. We use it to define and enforce a strict compliance baseline (time sync with Chrony, system banners, mandatory users, and monitoring daemons) preventing configuration drift.

### Q3: How does Nagios verify that DevOpsHub is healthy?
- Nagios runs active plugins:
  - `check_http` hits `http://<host>:5000/api/health` and verifies both an HTTP 200 response and that the JSON payload contains `"status":"ok"`.
  - `check_http` also tests the Nginx reverse proxy on Port 80.
  - NRPE daemon executes internal health checks for CPU load, disk saturation, and process counts.
