# ==============================================================================
# Puppet Sub-Class: devops_baseline::nrpe
# Configures Nagios Remote Plugin Executor (NRPE) for continuous monitoring
# ==============================================================================

class devops_baseline::nrpe {

  $nrpe_packages = [
    'nagios-nrpe-server',
    'nagios-plugins',
    'monitoring-plugins-basic',
    'monitoring-plugins-standard'
  ]

  package { $nrpe_packages:
    ensure => installed,
  }

  file { '/etc/nagios/nrpe.cfg':
    ensure  => file,
    owner   => 'root',
    group   => 'root',
    mode    => '0644',
    content => template('devops_baseline/nrpe.cfg.erb'),
    require => Package['nagios-nrpe-server'],
    notify  => Service['nagios-nrpe-server'],
  }

  service { 'nagios-nrpe-server':
    ensure     => running,
    enable     => true,
    hasrestart => true,
    hasstatus  => true,
    require    => Package['nagios-nrpe-server'],
  }
}
