# Déploiement, CI/CD et exploitation — Fayeeku

> Pour le chapitre 8 du mémoire. Le canevas demande de **distinguer ce qui a été réellement exécuté de
> l'architecture cible**. Ce document le fait explicitement.

## 1. Ce qui a été réellement exécuté (6 novembre 2026)

| Opération | Résultat | Preuve |
|---|---|---|
| Construction de l'image Docker de production (`docker build`) | Réussie (image de 1,43 Go) | Commande reproductible |
| Démarrage du conteneur de production + PostgreSQL + Redis | Migrations appliquées, contrôle de santé « healthy », en-têtes de sécurité présents | `docker logs fayeeku_app` |
| Parcours de bout en bout **contre l'image de production** | 21/21 | [`preuves/2026-11-06/e2e-production/`](preuves/2026-11-06/e2e-production/) |
| Mesure des temps de réponse sur l'image de production | p95 ≤ 122 ms | [`performance.txt`](preuves/2026-11-06/performance.txt) |
| Sauvegarde et restauration | Données identiques | [`restauration.txt`](preuves/2026-11-06/restauration.txt) |
| Tests automatisés (types, unitaires, intégration) | 40/40 | [`tests-automatises.txt`](preuves/2026-11-06/tests-automatises.txt) |

**Démonstration locale :** tout ce qui précède a été exécuté sur un poste de développement, pas sur un serveur
public.

## 2. Ce qui est écrit mais pas encore exécuté

| Élément | État |
|---|---|
| Pipeline GitHub Actions ([`.github/workflows/ci.yml`](../.github/workflows/ci.yml)) | Écrit et relu ; **pas encore exécuté**, le dépôt n'étant pas publié sur GitHub. À la première publication, joindre la capture de l'exécution et son identifiant. |
| Publication de l'image sur GHCR | Prévue dans le pipeline, non exécutée |
| Déploiement sur un serveur public en HTTPS | Architecture cible ci-dessous, non réalisée |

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
| Préproduction | Même serveur, autre dossier et autres ports, ou second petit VPS | Démo fictive | Simulateur |
| Production | VPS, domaine en HTTPS | Réelles | Wave réel (`PAYMENT_MODE=live`), `ALLOW_TIME_TRAVEL=false` |

**Réseau :** seuls les ports 80/443 (reverse proxy Caddy ou Nginx avec certificat Let's Encrypt) et 22 (SSH par
clé, sans mot de passe) sont ouverts ; PostgreSQL, Redis et l'API n'écoutent que sur `127.0.0.1`
(déjà le cas dans `docker-compose.yml`).

## 4. Pipeline CI/CD

**Mode retenu : intégration continue + livraison continue avec validation humaine** (pas de déploiement continu
automatique : un paiement en production justifie une approbation).

| Étape (job) | Déclencheur | Contenu | Bloquant si |
|---|---|---|---|
| `qualite` | Tout push sur `main`/`develop`, toute proposition de modification | Installation, types, tests unitaires et d'intégration sur PostgreSQL, construction, audit | Erreur de type, test en échec, construction impossible, faille critique |
| `e2e` | Après `qualite` | Application démarrée, données de démo, parcours complet dans Chrome ; captures conservées | Une vérification échoue |
| `image` | Après `e2e` | Construction de l'image ; publication sur GHCR étiquetée avec l'identifiant du commit (branche `main`) | Construction impossible |
| `deploiement` | Après `image`, branche `main` | **Approbation dans l'environnement GitHub « production »**, puis SSH : mise à jour vers l'image du commit, contrôle de santé | Contrôle de santé en échec |

**Traçabilité :** l'image porte l'identifiant du commit (`ghcr.io/<dépôt>:<sha>`), le même artefact est promu
sans être reconstruit.

**Secrets :** stockés dans les secrets GitHub (`PROD_SSH_HOST`, `PROD_SSH_KEY`) et dans le `.env` du serveur ;
jamais dans le dépôt ni dans les journaux. Le job `e2e` génère ses propres secrets jetables.

## 5. Procédure de mise en production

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
| Disponibilité | Contrôle de santé Docker ; sonde externe sur `/api/health` (ex. service gratuit de surveillance) |
| Erreurs | Journaux du conteneur ; erreurs 500 journalisées avec la route concernée |
| Cycle de facturation | Journal « [tâches] cycle de facturation » chaque heure ; entrée `BILLING_CYCLE` dans l'audit |
| Notifications refusées | Entrées `WEBHOOK_REJECTED` dans l'audit (tentatives de falsification) |
| Sauvegardes | Tâche cron quotidienne ; test de restauration mensuel |
