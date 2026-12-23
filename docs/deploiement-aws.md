# Préproduction de démonstration sur AWS — réalisée le 23 décembre 2026

Mise en ligne réelle de Fayeeku, **après le dépôt du mémoire**, sur un compte AWS « plan gratuit » (crédits
offerts, aucun paiement). C'est une **préproduction** : données fictives, paiements simulés
(`PAYMENT_MODE=simulation`), horloge simulée autorisée pour la démonstration. Ce n'est pas une production.

- Adresse : <https://16-171-91-56.sslip.io> (domaine gratuit sslip.io, certificat Let's Encrypt)
- Région : eu-north-1 (Stockholm), imposée par le projet AWS
- Serveur : EC2 m7i-flex.large (2 vCPU, 8 Go), Ubuntu 24.04, disque chiffré, IMDSv2 uniquement

## Répartition des rôles

| Outil | Rôle | Fichiers |
|---|---|---|
| Terraform | Crée l'infrastructure : serveur, IP fixe, groupe de sécurité, clé SSH ; écrit l'inventaire Ansible | `infra/terraform/aws-demo/` |
| Ansible | Configure : mises à jour, durcissement SSH, ufw, fail2ban, utilisateur `deploy`, Docker, Caddy, application, données de démo | `infra/ansible/` (4 rôles) |
| ansible-vault | Chiffre les secrets du serveur ; mot de passe du coffre hors du dépôt (`~/.config/fayeeku/vault-pass`) | `group_vars/all/vault.yml` (non versionné) |
| GitHub Actions | Teste, publie l'image, puis la **déploie après approbation** et vérifie l'adresse publique | `.github/workflows/ci.yml` |

## Reproduire

```bash
# 1. Connexion AWS temporaire (aucune clé d'accès stockée)
aws login --profile fayeeku-console --region eu-north-1
export AWS_REGION=eu-north-1
eval "$(aws configure export-credentials --profile fayeeku-console --region eu-north-1 --format env)"

# 2. Clés SSH (administration et pipeline)
ssh-keygen -t ed25519 -N "" -f ~/.ssh/fayeeku_aws_admin
ssh-keygen -t ed25519 -N "" -f ~/.ssh/fayeeku_aws_deploy

# 3. Infrastructure
cd infra/terraform/aws-demo && terraform init && terraform apply

# 4. Configuration et application
cd ../../ansible && ./generer-secrets.sh && ansible-playbook playbook.yml
```

Le playbook est **idempotent** : relancé sur un serveur déjà configuré, il ne change rien (vérifié : 0 modification).

## Pipeline : mise en ligne par étiquette de version

Un **push** sur `main` est testé (qualité, parcours, image) et l'image est publiée, mais **rien n'est déployé**.
La mise en ligne se déclenche uniquement en créant une **étiquette de version** sur un commit de `main` :

```bash
git tag -a v1.0.0 -m "Version 1.0.0"
git push origin v1.0.0
```

Le pipeline reteste alors ce commit, publie l'image `:v1.0.0`, vérifie que l'étiquette pointe bien sur un commit de
`main`, puis déploie **automatiquement** en préproduction (environnement GitHub « preprod », qui n'accepte que les
étiquettes `v*.*.*`). L'environnement « production », qui exige l'approbation du propriétaire du dépôt, est
conservé pour une future production réelle. Revenir en arrière = redéployer l'étiquette précédente.

Variables du dépôt : `DEPLOY_ENABLED=true`, `PROD_URL`. Secrets de l'environnement « preprod » : `PROD_SSH_HOST`,
`PROD_SSH_KEY` (clé dédiée de l'utilisateur `deploy`, sans droits administrateur), `PROD_SSH_KNOWN_HOSTS`
(empreinte ED25519 vérifiée par la connexion d'administration).

Le job télécharge l'image du commit, redémarre l'application, affiche la version et l'empreinte déployées, puis
vérifie depuis Internet : santé et base (200), **version en ligne égale à l'étiquette** (`/api/health` renvoie
`version`, fixée à la construction de l'image), interface (200), espace marchand sans connexion (401), reçu
inexistant (404), en-tête HSTS.

## Écarts assumés par rapport à la cible

- SSH ouvert à Internet (clé uniquement, fail2ban) : les machines GitHub Actions n'ont pas d'adresse fixe.
  Cible : accès par VPN ou exécuteur auto-hébergé.
- Un seul serveur, base dans un conteneur, sauvegarde non programmée : suffisant pour une démonstration.
- Le garde-fou du jeu de démonstration (refus en `NODE_ENV=production`) est levé **une seule fois**, sur la
  base neuve, par Ansible.

## Supprimer après la soutenance

```bash
cd infra/terraform/aws-demo && terraform destroy
```
