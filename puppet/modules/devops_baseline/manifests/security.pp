# ==============================================================================
# Puppet Sub-Class: devops_baseline::security
# Manages system banner, administrative users, and filesystem permissions
# ==============================================================================

class devops_baseline::security {

  # 1. Enforce academic and security banner in /etc/motd
  file { '/etc/motd':
    ensure  => file,
    owner   => 'root',
    group   => 'root',
    mode    => '0644',
    content => @(MOTD)
      =======================================================================
               DEVOPSHUB ENTERPRISE SERVER - ACADEMIC PROJECT (INT333)
               Provisioned by : Terraform
               Deployed by    : Ansible
               Policy State   : Enforced by Puppet
               Monitored by   : Nagios Core
      =======================================================================
      Authorized access only. All activities are monitored and audited.
      | MOTD
  }

  # 2. Enforce DevOps Admin Group and User
  group { 'devopsteam':
    ensure => present,
    gid    => 1500,
  }

  user { 'devopsadmin':
    ensure     => present,
    uid        => 1500,
    gid        => 'devopsteam',
    home       => '/home/devopsadmin',
    managehome => true,
    shell      => '/bin/bash',
    require    => Group['devopsteam'],
  }

  # 3. Enforce secure log directory permissions
  file { '/var/log/devopshub':
    ensure => directory,
    owner  => 'ubuntu',
    group  => 'devopsteam',
    mode   => '0750',
  }
}
