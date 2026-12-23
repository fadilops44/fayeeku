output "ip_publique" {
  value = aws_eip.public.public_ip
}

output "url" {
  value = "https://${local.domain}"
}

output "instance_id" {
  value = aws_instance.app.id
}
