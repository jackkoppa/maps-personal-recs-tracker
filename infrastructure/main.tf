terraform {
  required_version = ">= 1.0"

  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.0"
    }
  }

  # Local state - add terraform.tfstate to .gitignore
}

provider "aws" {
  region = var.aws_region
}
