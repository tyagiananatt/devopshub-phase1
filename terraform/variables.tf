
variable "aws_region" {
  description = "AWS region for DevOpsHub infrastructure"
  type        = string
  default     = "ap-south-1"
}

variable "instance_type" {
  description = "EC2 instance type (t3.micro is Free Tier eligible in ap-south-1)"
  type        = string
  default     = "t3.micro"
}

variable "project_name" {
  description = "Project name tag prefix"
  type        = string
  default     = "devopshub"
}

variable "environment" {
  description = "Deployment environment"
  type        = string
  default     = "academic"
}

variable "key_name" {
  description = "Name of existing AWS EC2 Key Pair (or key to create)"
  type        = string
  default     = "devopshub-key"
}

variable "ssh_public_key" {
  description = "Optional SSH Public Key string. If provided, creates an aws_key_pair resource."
  type        = string
  default     = ""
}


