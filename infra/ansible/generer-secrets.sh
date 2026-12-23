#!/usr/bin/env bash
# Crée les secrets du serveur, les chiffre avec ansible-vault et range le mot de passe du coffre hors du dépôt.
set -euo pipefail
cd "$(dirname "$0")"
PASS_FILE="$HOME/.config/fayeeku/vault-pass"
VAULT=group_vars/all/vault.yml
[ -f "$VAULT" ] && { echo "$VAULT existe déjà : rien à faire."; exit 0; }
install -d -m 700 "$(dirname "$PASS_FILE")"
[ -f "$PASS_FILE" ] || (umask 077; openssl rand -base64 32 > "$PASS_FILE")
rnd() { openssl rand -base64 "$1" | tr -d '/+=\n' | cut -c1-"$2"; }
(umask 077; cat > "$VAULT" <<YAML
vault_db_password: "$(rnd 32 32)"
vault_jwt_secret: "$(rnd 64 64)"
vault_encryption_key: "$(openssl rand -base64 32)"
vault_simulator_webhook_secret: "$(rnd 32 32)"
vault_seed_admin_password: "Adm-$(rnd 24 16)"
vault_seed_demo_password: "Dem-$(rnd 24 16)"
YAML
)
ansible-vault encrypt "$VAULT" >/dev/null
echo "Secrets créés et chiffrés dans $VAULT (mot de passe du coffre : $PASS_FILE)."
