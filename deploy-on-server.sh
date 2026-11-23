#!/bin/bash
# ==============================================================================
# DevOpsHub All-In-One Automated Deployment Script (For Ubuntu 22.04 EC2)

# Runs Ansible and Puppet directly on the provisioned server
# ==============================================================================

set -e

echo "=========================================================="
echo " [Step 1/4] Installing Ansible & Git on the server"
echo "=========================================================="
sudo apt update
sudo apt install -y software-properties-common git curl
sudo add-apt-repository --yes --update ppa:ansible/ansible
sudo apt install -y ansible

SCRIPT_DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" &> /dev/null && pwd )"
cd "$SCRIPT_DIR"

echo "=========================================================="
echo " [Step 2/4] Running Ansible Playbook (Local Execution)"
echo "=========================================================="
cat << 'EOF' > /tmp/inventory_local.ini
[devopshub_servers]
localhost ansible_connection=local

[devopshub_servers:vars]
ansible_python_interpreter=/usr/bin/python3
EOF

ansible-playbook -i /tmp/inventory_local.ini ansible/playbook.yml

echo "=========================================================="
echo " [Step 3/4] Running Puppet State Enforcement"
echo "=========================================================="
if ! which puppet > /dev/null 2>&1; then
  wget https://apt.puppet.com/puppet8-release-jammy.deb -O /tmp/puppet8.deb
  sudo dpkg -i /tmp/puppet8.deb
  sudo apt update
  sudo apt install -y puppet-agent || sudo apt install -y puppet
fi

PUPPET_BIN="/opt/puppetlabs/bin/puppet"
if [ ! -f "$PUPPET_BIN" ]; then
  PUPPET_BIN="$(which puppet)"
fi

sudo "$PUPPET_BIN" apply --modulepath="$SCRIPT_DIR/puppet/modules" "$SCRIPT_DIR/puppet/manifests/site.pp"

echo "=========================================================="
echo " [Step 4/4] Verifying All Services"
echo "=========================================================="
echo "1. DevOpsHub Express API:"
sudo systemctl status devopshub-backend --no-pager | grep "Active:"
echo "2. Nginx Web Server:"
sudo systemctl status nginx --no-pager | grep "Active:"
echo "3. Nagios NRPE Daemon (Puppet):"
sudo systemctl status nagios-nrpe-server --no-pager | grep "Active:"
echo "4. Testing /api/health endpoint:"
curl -s http://localhost:5000/api/health
echo ""

echo "=========================================================="
echo " DEPLOYMENT SUCCESSFUL!"
echo " Access your live frontend at: http://$(curl -s http://checkip.amazonaws.com)"
echo "=========================================================="
