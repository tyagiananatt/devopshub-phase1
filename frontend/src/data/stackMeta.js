export const TOOL_ORDER = ['terraform', 'ansible', 'puppet', 'nagios'];

export const TOOL_META = {
  terraform: {
    id: 'terraform',
    num: '01',
    name: 'Terraform',
    stage: 'PROVISION',
    role: 'Infrastructure as Code',
    command: 'cd terraform && terraform plan -out=tfplan',
    applyCommand: 'cd terraform && terraform apply -auto-approve tfplan',
    configPath: 'terraform/main.tf',
    summary: 'Provisions AWS EC2 compute instances, VPC security groups (ports 22, 80, 5000, 5666, 8080), and SSH keypairs.',
    configSnippet: `resource "aws_instance" "devopshub_node" {
  ami                    = var.ubuntu_ami
  instance_type          = var.instance_type
  key_name               = aws_key_pair.devopshub_key.key_name
  vpc_security_group_ids = [aws_security_group.devopshub_sg.id]

  tags = {
    Name    = "DevOpsHub-INT333-Node"
    Managed = "Terraform"
  }
}`,
    resourceDetails: {
      aws_instance: 't2.micro Ubuntu 22.04 LTS EC2 compute node with public IPv4',
      aws_security_group: 'Ingress rules for 22 (SSH), 80 (HTTP), 5000 (API), 5666 (NRPE), 8080 (Nagios)',
      aws_key_pair: 'RSA SSH keypair (devopshub-key.pem) for Ansible & admin access'
    },
    dryRunLogs: [
      '[tf] Initializing provider plugins (hashicorp/aws v5.x)...',
      '[tf] Refreshing state: aws_key_pair.devopshub_key',
      '[tf] Refreshing state: aws_security_group.devopshub_sg',
      '[tf] Refreshing state: aws_instance.devopshub_node',
      '[tf] Plan: 0 to add, 0 to change, 0 to destroy. Infrastructure matches state.'
    ]
  },
  ansible: {
    id: 'ansible',
    num: '02',
    name: 'Ansible',
    stage: 'ORCHESTRATE',
    role: 'Config & App Deployment',
    command: 'ansible-playbook -i ansible/inventory.ini ansible/playbook.yml --check',
    applyCommand: 'ansible-playbook -i ansible/inventory.ini ansible/playbook.yml',
    configPath: 'ansible/playbook.yml',
    summary: 'Configures Node.js runtime, Nginx reverse proxy, systemd units, and deploys fullstack build artifacts.',
    configSnippet: `- name: Configure DevOpsHub Target Node
  hosts: devopshub
  become: true
  roles:
    - common
    - nginx
    - app
    - puppet_setup
    - nagios_client`,
    resourceDetails: {
      nginx: 'Reverse proxy listening on port 80, routing /api/* to :5000 and static UI',
      'devopshub-backend': 'Systemd service running Express API on port 5000',
      'puppet-agent': 'Installed and configured for baseline policy enforcement',
      'nagios-nrpe-server': 'Remote plugin executor daemon listening on port 5666'
    },
    dryRunLogs: [
      '[ansible] PLAY [Configure DevOpsHub Target Node] ***********************',
      '[ansible] TASK [common : Ensure base packages & chrony] ********* ok: [ec2-node]',
      '[ansible] TASK [nginx : Deploy reverse proxy vhost] ************ ok: [ec2-node]',
      '[ansible] TASK [app : Sync backend & systemd service] ********** ok: [ec2-node]',
      '[ansible] PLAY RECAP: ok=14  changed=0  unreachable=0  failed=0'
    ]
  },
  puppet: {
    id: 'puppet',
    num: '03',
    name: 'Puppet',
    stage: 'ENFORCE',
    role: 'Policy & Drift Compliance',
    command: 'sudo puppet apply puppet/manifests/site.pp --noop',
    applyCommand: 'sudo puppet apply puppet/manifests/site.pp',
    configPath: 'puppet/manifests/site.pp',
    summary: 'Continuously enforces SSH security banners, chrony NTP sync, devopsteam user policy, and NRPE daemon state.',
    configSnippet: `node default {
  include devops_baseline::security
  include devops_baseline::nrpe

  service { 'chrony':
    ensure => running,
    enable => true,
  }
}`,
    resourceDetails: {
      'devops_baseline::security': 'Enforces /etc/issue.net banner and devopsteam admin user',
      'devops_baseline::nrpe': 'Manages /etc/nagios/nrpe.cfg and ensures nagios-nrpe-server is running',
      chrony: 'Ensures accurate NTP time synchronization across the host'
    },
    dryRunLogs: [
      '[puppet] Info: Loading facts from node baseline...',
      '[puppet] Notice: Compiled catalog for devopshub-node in 0.42 seconds',
      '[puppet] Info: /Stage[main]/Devops_baseline::Security: No drift detected',
      '[puppet] Info: /Stage[main]/Devops_baseline::Nrpe: Service[nagios-nrpe-server] running',
      '[puppet] Notice: Applied catalog in 0.89 seconds (0 corrective changes).'
    ]
  },
  nagios: {
    id: 'nagios',
    num: '04',
    name: 'Nagios Core',
    stage: 'OBSERVE',
    role: 'Continuous Health Monitoring',
    command: 'docker compose -f nagios/docker-compose.yml exec nagios nagios -v /opt/nagios/etc/nagios.cfg',
    applyCommand: 'docker compose -f nagios/docker-compose.yml up -d',
    configPath: 'nagios/objects/devopshub_services.cfg',
    summary: 'Executes active host & service checks across PING, SSH, HTTP, API /api/health, CPU load, and root disk.',
    configSnippet: `define service {
  use                 generic-service
  host_name           devopshub-node
  service_description DevOpsHub API Health
  check_command       check_http!-p 5000 -u /api/health
  check_interval      1
}`,
    resourceDetails: {
      PING: 'ICMP echo check verifying host network reachability',
      SSH: 'TCP port 22 handshake check for OpenSSH daemon',
      'Frontend HTTP': 'Port 80 Nginx HTTP 200 OK availability probe',
      'Backend /api/health': 'Port 5000 Express REST health endpoint verification',
      'Disk Usage': 'NRPE root partition free space threshold check',
      'CPU Load': 'NRPE 1/5/15 minute load average threshold check'
    },
    dryRunLogs: [
      '[nagios] Reading configuration data from /opt/nagios/etc/nagios.cfg...',
      '[nagios] Checked 1 host, 6 service definitions, 1 contact group.',
      '[nagios] Total Warnings: 0 | Total Errors: 0',
      '[nagios] NRPE v4.1.0 handshake verified on port 5666.',
      '[nagios] Things look okay - No serious problems were detected.'
    ]
  }
};

export const SECURITY_PORTS = [
  { port: 22, proto: 'TCP', service: 'OpenSSH', owner: 'Terraform / Ansible', exposure: 'Admin CIDR', status: 'OPEN' },
  { port: 80, proto: 'TCP', service: 'Nginx Proxy', owner: 'Ansible / Nginx', exposure: '0.0.0.0/0', status: 'OPEN' },
  { port: 5000, proto: 'TCP', service: 'Express API', owner: 'DevOpsHub Backend', exposure: 'Internal / Proxy', status: 'LISTENING' },
  { port: 5666, proto: 'TCP', service: 'Nagios NRPE', owner: 'Puppet / Nagios', exposure: 'Monitor Subnet', status: 'ENFORCED' },
  { port: 8080, proto: 'TCP', service: 'Nagios Web UI', owner: 'Nagios Core', exposure: 'Admin Auth', status: 'ACTIVE' }
];
