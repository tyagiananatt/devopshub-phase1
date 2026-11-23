#!/bin/bash
# ==============================================================================
# DevOpsHub Nagios Core Installation Script for Ubuntu 22.04 LTS
# ==============================================================================

set -e

echo "=== [1/5] Installing Prerequisites ==="
sudo apt update
sudo apt install -y autoconf gcc libc6 make wget unzip apache2 apache2-utils \
  libapache2-mod-php libgd-dev libssl-dev bc gawk dc build-essential snmp libnet-snmp-perl \
  nagios-plugins nagios-nrpe-plugin

echo "=== [2/5] Downloading Nagios Core 4.4.14 ==="
cd /tmp
wget -O nagioscore.tar.gz https://github.com/NagiosEnterprises/nagioscore/archive/nagios-4.4.14.tar.gz
tar xzf nagioscore.tar.gz
cd nagioscore-nagios-4.4.14/

echo "=== [3/5] Compiling and Installing Nagios ==="
sudo ./configure --with-httpd-conf=/etc/apache2/sites-enabled
sudo make all
sudo make install-groups-users
sudo usermod -a -G nagios www-data
sudo make install
sudo make install-daemoninit
sudo make install-commandmode
sudo make install-config
sudo make install-webconf

echo "=== [4/5] Configuring Web Authentication (nagiosadmin / admin123) ==="
sudo a2enmod rewrite cgi
sudo htpasswd -b -c /usr/local/nagios/etc/htpasswd.users nagiosadmin admin123

echo "=== [5/5] Copying DevOpsHub Monitoring Definitions ==="
SCRIPT_DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" &> /dev/null && pwd )"
sudo cp "$SCRIPT_DIR/objects/"*.cfg /usr/local/nagios/etc/objects/
sudo sed -i '/cfg_file=\/usr\/local\/nagios\/etc\/objects\/devopshub_host.cfg/d' /usr/local/nagios/etc/nagios.cfg
echo "cfg_file=/usr/local/nagios/etc/objects/devopshub_host.cfg" | sudo tee -a /usr/local/nagios/etc/nagios.cfg
echo "cfg_file=/usr/local/nagios/etc/objects/devopshub_services.cfg" | sudo tee -a /usr/local/nagios/etc/nagios.cfg

sudo systemctl restart apache2
sudo systemctl restart nagios
echo "=== Nagios Core Installation Complete! Access: http://<YOUR_IP>/nagios (nagiosadmin / admin123) ==="
