#!/usr/bin/env sh
# Vérifie qu'une base restaurée est identique à la base d'origine, au-delà du nombre de lignes (R09) :
# empreinte du contenu de chaque table, montants et statuts, cohérence des versements, orphelins,
# contraintes et index (requêtes dans scripts/verifier-restauration.sql).
# Usage : scripts/verifier-restauration.sh <base_origine> <base_restaurée>
set -eu
SRC="${1:?base origine requise}"
DST="${2:?base restaurée requise}"
CONTAINER="${DB_CONTAINER:-fayeeku_db}"
DB_USER="${DB_USER:-fayeeku}"
SQL="$(dirname "$0")/verifier-restauration.sql"
A=$(mktemp); B=$(mktemp)
docker exec -i "$CONTAINER" psql -U "$DB_USER" -d "$SRC" -tA -f - < "$SQL" > "$A"
docker exec -i "$CONTAINER" psql -U "$DB_USER" -d "$DST" -tA -f - < "$SQL" > "$B"
cat "$B"
if diff -u "$A" "$B" > /dev/null; then
  echo "RÉSULTAT : base restaurée identique à la base origine ($(wc -l < "$A" | tr -d ' ') contrôles)"; rm -f "$A" "$B"
else
  echo "RÉSULTAT : DIFFÉRENCES"; diff -u "$A" "$B" || true; rm -f "$A" "$B"; exit 1
fi
