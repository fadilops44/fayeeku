# Fayeeku — préproduction de démonstration sur AWS (plan gratuit, crédits offerts)
#
# Terraform crée l'INFRASTRUCTURE uniquement : serveur EC2, adresse IP fixe, pare-feu, clé SSH d'administration.
# La CONFIGURATION (système, Docker, Caddy, application) est faite par Ansible : infra/ansible/.
# Terraform écrit l'inventaire Ansible (infra/ansible/inventory/aws-demo.ini) à partir de ce qu'il a créé.
#
#   terraform init && terraform apply      # crée
#   terraform destroy                      # supprime tout après la soutenance

terraform {
  required_version = ">= 1.5"
  required_providers {
    aws   = { source = "hashicorp/aws", version = "~> 5.80" }
    local = { source = "hashicorp/local", version = "~> 2.5" }
  }
}

provider "aws" {
  region  = var.region
  profile = var.aws_profile
  default_tags {
    tags = { Projet = "fayeeku", Environnement = "preprod-demo", GerePar = "terraform" }
  }
}

# Image Ubuntu 24.04 LTS officielle (éditeur Canonical)
data "aws_ami" "ubuntu" {
  most_recent = true
  owners      = ["099720109477"]
  filter {
    name   = "name"
    values = ["ubuntu/images/hvm-ssd-gp3/ubuntu-noble-24.04-amd64-server-*"]
  }
}

data "aws_vpc" "default" {
  default = true
}

resource "aws_key_pair" "admin" {
  key_name   = "fayeeku-admin"
  public_key = file(pathexpand(var.admin_public_key_path))
}

# Pare-feu réseau : HTTP/HTTPS ouverts ; SSH ouvert car les machines GitHub Actions n'ont pas d'adresse fixe.
# SSH n'accepte que les clés (réglé par Ansible) et fail2ban bloque les essais répétés.
resource "aws_security_group" "web" {
  name        = "fayeeku-web"
  description = "Fayeeku - HTTP, HTTPS et SSH par cle"
  vpc_id      = data.aws_vpc.default.id

  ingress {
    description = "HTTP - redirection HTTPS et validation Lets Encrypt"
    from_port   = 80
    to_port     = 80
    protocol    = "tcp"
    cidr_blocks = ["0.0.0.0/0"]
  }
  ingress {
    description = "HTTPS"
    from_port   = 443
    to_port     = 443
    protocol    = "tcp"
    cidr_blocks = ["0.0.0.0/0"]
  }
  ingress {
    description = "SSH par cle uniquement"
    from_port   = 22
    to_port     = 22
    protocol    = "tcp"
    cidr_blocks = ["0.0.0.0/0"]
  }
  egress {
    description = "Sorties - paquets, image GHCR, certificats"
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    cidr_blocks = ["0.0.0.0/0"]
  }
}

# Adresse IP fixe : elle donne le nom de domaine gratuit <ip-avec-tirets>.sslip.io
resource "aws_eip" "public" {
  domain = "vpc"
}

resource "aws_instance" "app" {
  ami                    = data.aws_ami.ubuntu.id
  instance_type          = var.instance_type
  key_name               = aws_key_pair.admin.key_name
  vpc_security_group_ids = [aws_security_group.web.id]

  root_block_device {
    volume_size = 20
    volume_type = "gp3"
    encrypted   = true
  }

  metadata_options {
    http_tokens = "required" # IMDSv2 uniquement
  }

  tags = { Name = "fayeeku-preprod-demo" }
}

resource "aws_eip_association" "app" {
  instance_id   = aws_instance.app.id
  allocation_id = aws_eip.public.id
}

locals {
  domain = "${replace(aws_eip.public.public_ip, ".", "-")}.sslip.io"
}

# Inventaire Ansible généré : le lien entre les deux outils
resource "local_file" "inventory" {
  filename        = "${path.module}/../../ansible/inventory/aws-demo.ini"
  file_permission = "0644"
  content         = <<-EOT
    # Généré par Terraform (infra/terraform/aws-demo) — ne pas modifier à la main
    [fayeeku]
    preprod-demo ansible_host=${aws_eip.public.public_ip} ansible_user=ubuntu ansible_ssh_private_key_file=${pathexpand(var.admin_private_key_path)} fayeeku_domain=${local.domain}
  EOT
}
