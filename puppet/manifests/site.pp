# ==============================================================================
# DevOpsHub Puppet Master Manifest (site.pp)
# Enforces system baseline, compliance, security, and NRPE monitoring configuration
# ==============================================================================

node default {
  class { 'devops_baseline':
    admin_user       => 'devopsadmin',
    nagios_server_ip => '127.0.0.1',
    app_port         => 5000,
  }
}
