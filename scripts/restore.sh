#!/usr/bin/env sh
# Restauration d'une sauvegarde dans une base PostgreSQL.
# Usage : scripts/restore.sh <fichier.dump> <base_cible>
# La base cible est recréée : ne jamais viser la base de production sans l'avoir arrêtée
# et sauvegardée. Pour un test de restauration, utiliser une base séparée (ex. fayeeku_restore).
set -eu

FILE="${1:?fichier .dump requis}"
TARGET="${2:?base cible requise}"
CONTAINER="${DB_CONTAINER:-fayeeku_db}"
DB_USER="${DB_USER:-fayeeku}"

docker exec "$CONTAINER" dropdb -U "$DB_USER" --if-exists "$TARGET"
docker exec "$CONTAINER" createdb -U "$DB_USER" "$TARGET"
docker exec -i "$CONTAINER" pg_restore -U "$DB_USER" -d "$TARGET" --no-owner < "$FILE"
echo "Base « $TARGET » restaurée depuis $FILE"
