# Déploiement, CI/CD et exploitation — Fayeeku

> Pour le chapitre 8 du mémoire. Ce document distingue ce qui a été réellement exécuté de l'architecture cible.

## 1. Ce qui a été réellement exécuté (6 novembre 2026)

| Opération | Résultat | Preuve |
|---|---|---|
| Construction de l'image Docker de production (`docker build`) | Réussie (image de 1,43 Go) | Commande reproductible |
| Démarrage du conteneur de production + PostgreSQL + Redis | Migrations appliquées, contrôle de santé « healthy », en-têtes de sécurité présents | `docker logs fayeeku_app` |
| Parcours de bout en bout **contre l'image de production** | 21/21 | [`preuves/2026-11-06/e2e-production/`](preuves/2026-11-06/e2e-production/) |
| Mesure des temps de réponse sur l'image de production | p95 ≤ 122 ms | [`performance.txt`](preuves/2026-11-06/performance.txt) |
| Sauvegarde et restauration | Données identiques | [`restauration.txt`](preuves/2026-11-06/restauration.txt) |
| Tests automatisés (types, unitaires, intégration) | 40/40 | [`tests-automatises.txt`](preuves/2026-11-06/tests-automatises.txt) |
| **20 déc. 2026 :** première exécution du pipeline GitHub Actions | Qualité, parcours 21/21, image démarrée, testée (21/21) et publiée ; déploiement ignoré (désactivé) | [`ci-github.txt`](preuves/2026-12-20/ci-github.txt) |

**Démonstration locale :** tout ce qui précède a été exécuté sur un poste de développement, pas sur un serveur
public.

## 2. Ce qui est écrit mais pas encore exécuté

| Élément | État |
|---|---|
| Job `deploiement` | Écrit et relu ; **désactivé** (variable `DEPLOY_ENABLED` absente) : aucun serveur de production n'existe |
| Déploiement sur un serveur public en HTTPS | Architecture cible ci-dessous, **non réalisée** |

## 3. Architecture cible

Diagramme : [`uml/export/08-deploiement.png`](uml/export/08-deploiement.png).

**Modèle retenu : un serveur virtuel (VPS) avec Docker Compose.**

| Option | Avantages | Inconvénients | Verdict |
|---|---|---|---|
| VPS + Docker Compose | Coût faible et prévisible, contrôle total, identique au poste de développement | Mises à jour du système à la charge de l'équipe | **Retenu** pour un lancement |
| Plateforme managée (PaaS) | Moins d'administration | Coût plus élevé ; PostgreSQL et Redis souvent facturés à part | Envisageable plus tard |
| Kubernetes | Montée en charge, haute disponibilité | Complexité disproportionnée pour un prototype | Écarté |

**Environnements :**

| Environnement | Où | Données | Paiements |
|---|---|---|---|
| Développement | Poste local (`npm run dev`) | Démo fictive | Simulateur |
| Préproduction | **Même serveur**, projet Compose séparé `/opt/fayeeku-preprod` : sa propre base (volume distinct), son propre `.env` (secrets différents de la production), port 4101, sous-domaine `preprod.<domaine>` | Démo fictive | Simulateur, `ALLOW_TIME_TRAVEL=true` |
| Production | VPS, domaine en HTTPS | Réelles | Wave réel (`PAYMENT_MODE=live`), `ALLOW_TIME_TRAVEL=false` |

**Réseau :** seuls les ports 80/443 et 22 (SSH par clé, sans mot de passe) sont ouverts ; PostgreSQL, Redis et
l'API n'écoutent que sur `127.0.0.1` (déjà le cas dans `docker-compose.yml`).

**Proxy retenu : Caddy**, installé sur le serveur. Il obtient et renouvelle seul les certificats Let's Encrypt et
transmet `<domaine>` vers `127.0.0.1:4100` et `preprod.<domaine>` vers `127.0.0.1:4101`. L'application fait
confiance à un seul proxy (`trust proxy = 1`) : c'est indispensable pour que la limitation par adresse IP lise la
vraie adresse du client, et cela suppose que l'API ne soit jamais exposée directement.

## 4. Pipeline CI/CD

**Mode retenu : intégration continue + livraison continue avec validation humaine** (pas de déploiement continu
automatique : un paiement en production justifie une approbation).

| Étape (job) | Déclencheur | Contenu | Bloquant si |
|---|---|---|---|
| `qualite` | Tout push sur `main`/`develop`, toute proposition de modification | Installation, types, tests unitaires et d'intégration sur PostgreSQL, construction, audit | Erreur de type, test en échec, construction impossible, faille critique |
| `e2e` | Après `qualite` | Application démarrée, données de démo, parcours complet dans Chrome ; captures conservées | Une vérification échoue |
| `image` | Après `e2e` | Construction de l'image, **démarrage de cette image** sur une base de test, parcours complet contre elle ; puis publication sur GHCR étiquetée avec le commit, empreinte (digest) affichée (branche `main`) | Construction, démarrage ou parcours en échec |
| `deploiement` | Après `image`, branche `main`, **seulement si `DEPLOY_ENABLED=true`** | Approbation dans l'environnement GitHub « production », puis SSH (hôte vérifié) : téléchargement de l'image du commit, redémarrage, contrôle de santé | SSH ou contrôle de santé en échec (erreur propagée, `set -euo pipefail`) |

**Traçabilité :** l'image porte l'identifiant du commit (`ghcr.io/<dépôt>:<sha>`) ; c'est **cette** image qui est
testée par le parcours complet, puis publiée, puis déployée, sans être reconstruite.

**Secrets :** stockés dans les secrets GitHub (`PROD_SSH_HOST`, `PROD_SSH_KEY`, `PROD_SSH_KNOWN_HOSTS`) et dans le
`.env` du serveur ; jamais dans le dépôt ni dans les journaux. Les jobs `e2e` et `image` génèrent leurs propres
secrets jetables.

## 5. Prérequis du serveur (à préparer une fois, avant d'activer le job `deploiement`)

- Utilisateur `deploy` sans mot de passe, connexion par clé SSH seulement, membre du groupe `docker`, sans droits
  administrateur ; sa clé publique dans `~deploy/.ssh/authorized_keys`, la clé privée dans `PROD_SSH_KEY`.
- Empreinte du serveur (`ssh-keyscan <hôte>`) vérifiée à la main puis copiée dans `PROD_SSH_KNOWN_HOSTS`.
- `/opt/fayeeku` contenant `docker-compose.yml` (copie de celui du dépôt) et `.env` (jamais dans le dépôt) ; le job
  ne transfère aucun fichier, il ne fait que télécharger l'image et redémarrer.
- Paquet GHCR public, ou `docker login ghcr.io` fait une fois sur le serveur avec un jeton en lecture seule.
- `FAYEEKU_IMAGE` est lue par `docker-compose.yml` (`image: ${FAYEEKU_IMAGE:-fayeeku:local}`) : le job l'exporte
  avant `docker compose pull`.
- Environnement GitHub « production » configuré avec au moins une personne d'approbation, puis variable de dépôt
  `DEPLOY_ENABLED=true`.

## 5 bis. Procédure de mise en production

1. Sur le serveur : `/opt/fayeeku` contenant `docker-compose.yml` et un `.env` de production (secrets générés,
   `NODE_ENV=production`, `PAYMENT_MODE=live`, `ALLOW_TIME_TRAVEL=false`, `APP_URL=https://…`).
2. **Sauvegarde avant toute mise à jour :** `scripts/backup.sh /opt/fayeeku/backups`.
3. Mise à jour : `FAYEEKU_IMAGE=ghcr.io/<dépôt>:<sha> docker compose --profile app up -d`. Les migrations
   s'appliquent au démarrage.
4. Vérifications : `curl -f https://<domaine>/api/health`, connexion avec un compte de test, ouverture d'une page
   de paiement.

## 6. Retour arrière

- **Application seule** (pas de migration dans la version) : relancer avec l'image précédente
  (`FAYEEKU_IMAGE=…:<sha-précédent>`).
- **Version avec migration :** les migrations Prisma ne s'annulent pas automatiquement. Règle d'équipe :
  migrations **additives** uniquement (ajouter colonnes et tables, ne pas en supprimer dans la même version), ce
  qui garde la version précédente compatible avec la base. En dernier recours : restauration de la sauvegarde
  faite à l'étape 2 (`scripts/restore.sh`), avec perte des écritures intervenues depuis.

## 7. Supervision

| Quoi | Comment |
|---|---|
| Disponibilité | Contrôle de santé Docker et sonde externe sur `/api/health`. **Attention :** Docker relance un conteneur qui s'arrête (`restart: unless-stopped`), mais **pas** un conteneur seulement marqué « unhealthy » ; c'est la sonde externe qui alerte, et le redémarrage reste manuel |
| Erreurs | Journaux du conteneur ; erreurs 500 journalisées avec la route concernée |
| Cycle de facturation | Journal « [tâches] cycle de facturation » chaque heure ; entrée `BILLING_CYCLE` dans l'audit |
| Notifications refusées | Entrées `WEBHOOK_REJECTED` dans l'audit (tentatives de falsification) |
| Sauvegardes | Tâche cron quotidienne ; test de restauration mensuel |

## 8. Clé de chiffrement et reprise

La sauvegarde de la base contient les clés Wave des marchands **chiffrées**. Pour les relire après une reprise, il
faut la clé `APP_ENCRYPTION_KEY`, qui n'est **pas** dans la sauvegarde. Elle est conservée à part, dans un
gestionnaire de secrets accessible à deux personnes, jamais dans les preuves ni dans le dépôt.

| Élément | Valeur retenue |
|---|---|
| Conservation applicative | 14 jours de sauvegardes quotidiennes sur le serveur (`KEEP_DAYS=14`, `scripts/backup.sh`) |
| Copies hors du serveur | Option « sauvegardes » de l'hébergeur : 7 copies du serveur entier, conservées par Hetzner |
| Objectif de reprise | 24 h pour remettre le service en marche à partir de la dernière sauvegarde (perte maximale : 24 h d'écritures) |
| Exercice réalisé | Restauration de la base seule, en local (T-33, 20 déc.) ; la reconstruction complète d'un serveur n'a pas été exercée |
