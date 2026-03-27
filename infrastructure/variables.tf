variable "aws_region" {
  description = "AWS region for all resources"
  type        = string
  default     = "us-east-1"
}

variable "project_name" {
  description = "Project name used for resource naming"
  type        = string
  default     = "recs-tracker"
}

variable "domain_name" {
  description = "Domain name for the application"
  type        = string
  default     = "recs.jackkoppa.com"
}

variable "google_client_id" {
  description = "Google OAuth2 client ID"
  type        = string
  sensitive   = true
}

variable "google_maps_api_key" {
  description = "Google Maps API key"
  type        = string
  sensitive   = true
}

variable "jwt_secret" {
  description = "Secret key for signing session JWTs"
  type        = string
  sensitive   = true
}
