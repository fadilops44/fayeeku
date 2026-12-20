# Guide d'installation — Fayeeku

Ce guide permet de lancer Fayeeku de zéro sur un poste macOS, Linux ou Windows (WSL2).

## 1. Prérequis

| Logiciel | Version testée | Vérification |
|---|---|---|
| Node.js | 22 ou 24 | `node -v` |
| npm | 10 ou 11 | `npm -v` |
| Docker Desktop (ou Docker Engine + Compose) | 29 | `docker compose version` |
| Git | 2.x | `git --version` |
| Google Chrome | récent | seulement pour les tests de bout en bout et l'export des diagrammes |

Ports utilisés sur le poste : **3010** (interface), **4100** (API), **5434** (PostgreSQL), **6381** (Redis).
Ils ont été choisis pour ne pas entrer en conflit avec d'autres projets (5432, 6379…).

## 2. Installation (développement)

```bash
# 1. Récupérer le projet
git clone https://github.com/fadilops44/fayeeku.git fayeeku && cd fayeeku

# 2. Installer les dépendances
npm install

# 3. Créer la configuration locale à partir de l'exemple
cp .env.example .env
#    puis remplacer les trois valeurs « à_générer » :
#    JWT_SECRET               → openssl rand -base64 48
#    APP_ENCRYPTION_KEY       → openssl rand -base64 32
#    SIMULATOR_WEBHOOK_SECRET → sim_ suivi de : openssl rand -hex 24

# 4. Démarrer PostgreSQL et Redis
docker compose up -d db redis

# 5. Créer les tables
npx prisma migrate deploy

# 6. Charger les données de démonstration (fictives)
npm run db:seed

# 7. Lancer l'API et l'interface
npm run dev
```

Ouvrir **http://127.0.0.1:3010**.

> Le serveur refuse de démarrer si une valeur de `.env` manque ou est invalide, et affiche laquelle.

## 3. Comptes de démonstration

Créés par `npm run db:seed`, avec les adresses et mots de passe définis dans `.env` (valeurs par défaut dans
`.env.example`, à usage local uniquement) :

| Rôle | Variable email | Variable mot de passe |
|---|---|---|
| Administrateur | `SEED_ADMIN_EMAIL` | `SEED_ADMIN_PASSWORD` |
| Marchand « Sunu Académie (démo) » | `SEED_DEMO_EMAIL` | `SEED_DEMO_PASSWORD` |

Toutes les données sont fictives. `npm run db:seed` **efface** la base configurée puis la recrée ; il refuse de
s'exécuter si `NODE_ENV=production`.

## 4. Commandes utiles

| Commande | Rôle |
|---|---|
| `npm run dev` | API (port 4100, rechargement automatique) + interface (port 3010) |
| `npm run lint` | Vérification des types TypeScript |
| `npm test` | Tests unitaires et d'intégration (base `fayeeku_test` créée automatiquement) |
| `node --env-file=.env tests/e2e/parcours.mjs` | Parcours complet dans Chrome (application lancée, données de démo chargées) |
| `node --env-file=.env tests/perf/latence.mjs http://127.0.0.1:4100` | Mesure des temps de réponse |
| `npm run build` | Construction de l'interface (dossier `dist`) |
| `npm run db:seed` | Réinitialise les données de démonstration |
| `npx prisma studio` | Explorateur de la base dans le navigateur |
| `scripts/backup.sh` / `scripts/restore.sh` | Sauvegarde / restauration de la base |
| `node docs/uml/render.mjs` | Régénère les images des diagrammes UML |

## 5. Lancer la version de production en local (Docker)

```bash
docker compose --profile app up -d --build
# Application complète : http://127.0.0.1:4100
```

Si le port 4100 est déjà pris (par exemple par `npm run dev`) :

```bash
APP_PORT=4200 PUBLIC_URL=http://127.0.0.1:4200 docker compose --profile app up -d --build
```

Arrêt : `docker compose --profile app stop app`.

## 6. Paiements réels Wave (facultatif)

1. Dans `.env`, passer `PAYMENT_MODE=live`.
2. Publier l'application sur une adresse **HTTPS** (Wave l'exige) et la renseigner dans `APP_URL`.
3. Dans Fayeeku, **Paramètres → Paiements** : saisir la clé d'API Wave Business et le secret de signature,
   puis déclarer chez Wave l'adresse de notification affichée.

Sans clé Wave, les paiements passent par le simulateur, signalé « Mode démonstration » sur la page de paiement.

## 7. Analyse IA (facultatif)

Renseigner `GEMINI_API_KEY` dans `.env`. Sans clé, le tableau de bord n'affiche simplement pas d'analyse.
Le nom du modèle est défini dans `server/src/routes/insights.ts` ; à mettre à jour si Google le retire.

## 8. Problèmes fréquents

| Symptôme | Cause probable | Solution |
|---|---|---|
| `Configuration invalide : JWT_SECRET…` | `.env` incomplet | Compléter les valeurs « à_générer » |
| `Can't reach database server` | Conteneurs arrêtés | `docker compose up -d db redis` |
| `port already in use` | Port occupé | Libérer le port ou changer `APP_PORT` / les ports du `docker-compose.yml` |
| « Trop de tentatives » à la connexion | 10 échecs en 15 min | Attendre 15 min ou redémarrer l'API |
| Page blanche | Erreur de compilation de l'interface | Lire le terminal de `npm run dev` ; `npm run build` affiche l'erreur |
