variable "region" {
  description = "Région AWS du projet (le plan gratuit limite le compte à une seule région)"
  type        = string
  default     = "eu-north-1"
}

# Vide par défaut : les identifiants temporaires sont passés par variables d'environnement, car le fournisseur
# AWS de Terraform ne lit pas encore les sessions « aws login » (voir docs/deploiement-aws.md).
variable "aws_profile" {
  description = "Profil AWS CLI (facultatif)"
  type        = string
  default     = null
}

variable "instance_type" {
  description = "m7i-flex.large : 2 vCPU, 8 Go, admis par le plan gratuit des nouveaux comptes"
  type        = string
  default     = "m7i-flex.large"
}

variable "admin_public_key_path" {
  type    = string
  default = "~/.ssh/fayeeku_aws_admin.pub"
}

variable "admin_private_key_path" {
  type    = string
  default = "~/.ssh/fayeeku_aws_admin"
}
