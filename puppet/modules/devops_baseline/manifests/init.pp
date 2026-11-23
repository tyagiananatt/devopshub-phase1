# ==============================================================================
# Puppet Module: devops_baseline
# Main entrypoint managing packages, time sync, security, and NRPE integration
# ==============================================================================

class devops_baseline (
  String  $admin_user       = 'devopsadmin',
  String  $nagios_server_ip = '127.0.0.1',
  Integer $app_port         = 5000,
) {

  # 1. Enforce Time Synchronization (Chrony)
  package { 'chrony':
    ensure => installed,
  }

  service { 'chrony':
    ensure     => running,
    enable     => true,
    require    => Package['chrony'],
  }

  # 2. Enforce Required Tools & Compliance Packages
  $compliance_packages = ['htop', 'curl', 'unzip', 'sysstat', 'fail2ban']
  package { $compliance_packages:
    ensure => installed,
  }

  service { 'fail2ban':
    ensure  => running,
    enable  => true,
    require => Package['fail2ban'],
  }

  # 3. Include subcomponents
  contain devops_baseline::security
  contain devops_baseline::nrpe

  Class['devops_baseline::security'] -> Class['devops_baseline::nrpe']
}
