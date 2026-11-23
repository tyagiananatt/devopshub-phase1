
output "instance_id" {
  description = "EC2 instance ID"
  value       = aws_instance.app_server.id
}

output "public_ip" {
  description = "EC2 Public IP address"
  value       = aws_instance.app_server.public_ip
}

output "ssh_command" {
  description = "Command to SSH into the provisioned EC2 instance"
  value       = "ssh -i ~/.ssh/${var.key_name}.pem ubuntu@${aws_instance.app_server.public_ip}"
}

output "devopshub_web_url" {
  description = "DevOpsHub Frontend Application URL"
  value       = "http://${aws_instance.app_server.public_ip}"
}

output "devopshub_api_url" {
  description = "DevOpsHub Backend API URL"
  value       = "http://${aws_instance.app_server.public_ip}:5000/api/health"
}

output "nagios_url" {
  description = "Nagios Core Monitoring Dashboard URL"
  value       = "http://${aws_instance.app_server.public_ip}:8080/nagios"
}

