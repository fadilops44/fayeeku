#!/usr/bin/env sh
# Sauvegarde de la base PostgreSQL de Fayeeku (format compressé de pg_dump).
# Usage : scripts/backup.sh [dossier]      (par défaut : ./backups)
# En production, à planifier chaque nuit (cron) et à copier hors du serveur.
set -eu

CONTAINER="${DB_CONTAINER:-fayeeku_db}"
DB_USER="${DB_USER:-fayeeku}"
DB_NAME="${DB_NAME:-fayeeku}"
DIR="${1:-./backups}"
KEEP_DAYS="${KEEP_DAYS:-14}"

mkdir -p "$DIR"
FILE="$DIR/${DB_NAME}-$(date +%Y%m%d-%H%M%S).dump"

docker exec "$CONTAINER" pg_dump -U "$DB_USER" -d "$DB_NAME" -Fc > "$FILE"
# Une sauvegarde vide ou illisible est une sauvegarde ratée : on vérifie qu'elle se lit
docker exec -i "$CONTAINER" pg_restore --list < "$FILE" > /dev/null

# Rotation : suppression des sauvegardes plus anciennes que KEEP_DAYS jours
find "$DIR" -name "${DB_NAME}-*.dump" -mtime +"$KEEP_DAYS" -delete

echo "Sauvegarde créée : $FILE ($(du -h "$FILE" | cut -f1))"
