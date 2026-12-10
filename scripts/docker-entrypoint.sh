#!/bin/sh
set -e

export PGHOST="${POSTGRES_HOST:-db}"
export PGPORT="${POSTGRES_PORT:-5432}"
export PGUSER="${POSTGRES_USER:-grace_admin}"
export PGPASSWORD="${POSTGRES_PASSWORD:-grace_prod_secure_pass_2026}"
export PGDATABASE="${POSTGRES_DB:-grace_health}"

# Construire DATABASE_URL avec encodage URL sûr (gère les caractères spéciaux dans POSTGRES_PASSWORD)
export DATABASE_URL=$(node -e '
  const user = encodeURIComponent(process.env.PGUSER);
  const pass = encodeURIComponent(process.env.PGPASSWORD);
  const host = process.env.PGHOST;
  const port = process.env.PGPORT;
  const db = encodeURIComponent(process.env.PGDATABASE);
  process.stdout.write(`postgresql://${user}:${pass}@${host}:${port}/${db}?schema=public`);
')

echo "[entrypoint] Vérification de la disponibilité de PostgreSQL ($PGHOST:$PGPORT/$PGDATABASE)..."
READY=0
for i in $(seq 1 30); do
  if psql -tAc "SELECT 1" >/dev/null 2>&1; then
    echo "[entrypoint] PostgreSQL est connecté et prêt."
    READY=1
    break
  fi
  sleep 1
done

if [ "$READY" != "1" ]; then
  echo "[entrypoint] ERREUR : impossible de joindre PostgreSQL."
  psql -tAc "SELECT 1" || true
fi

# Vérifier si la table User existe déjà, sinon appliquer le schéma SQL initial
TABLE_EXISTS=$(psql -tAc "SELECT to_regclass('public.\"User\"');" 2>/dev/null || echo "")
if [ -z "$TABLE_EXISTS" ] || [ "$TABLE_EXISTS" = "" ]; then
  echo "[entrypoint] Initialisation des tables Grace Health (0001_init/migration.sql)..."
  psql -v ON_ERROR_STOP=1 -f ./prisma/migrations/0001_init/migration.sql
  echo "[entrypoint] Schéma PostgreSQL appliqué avec succès."
else
  echo "[entrypoint] Tables PostgreSQL déjà présentes."
fi

# Seed automatique sécurisé UNIQUEMENT si la base est vide (0 utilisateur)
if [ "$AUTO_SEED" = "true" ] && [ -f "./prisma/seed.js" ]; then
  USER_COUNT=$(psql -tAc 'SELECT COUNT(*) FROM "User";' 2>/dev/null | tr -d '[:space:]')
  if [ "$USER_COUNT" = "0" ]; then
    echo "[entrypoint] Base vide détectée (0 utilisateur) : chargement des données initiales Grace Health..."
    node ./prisma/seed.js
    echo "[entrypoint] Seed Grace Health terminé avec succès."
  else
    echo "[entrypoint] Base déjà peuplée ($USER_COUNT utilisateur(s)) : seed initial ignoré."
  fi
fi

echo "[entrypoint] Démarrage de Grace Health 360°..."
exec "$@"
