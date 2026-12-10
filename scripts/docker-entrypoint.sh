#!/bin/sh
set -e

# Construire DATABASE_URL avec encodage URL sûr (gère les caractères spéciaux dans POSTGRES_PASSWORD)
if [ -n "$POSTGRES_USER" ] && [ -n "$POSTGRES_PASSWORD" ] && [ -n "$POSTGRES_DB" ]; then
  export DATABASE_URL=$(node -e '
    const user = encodeURIComponent(process.env.POSTGRES_USER);
    const pass = encodeURIComponent(process.env.POSTGRES_PASSWORD);
    const host = process.env.POSTGRES_HOST || "db";
    const port = process.env.POSTGRES_PORT || "5432";
    const db = encodeURIComponent(process.env.POSTGRES_DB);
    process.stdout.write(`postgresql://${user}:${pass}@${host}:${port}/${db}?schema=public`);
  ')
fi

echo "[entrypoint] Vérification de la disponibilité de PostgreSQL..."
node -e "
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
async function check() {
  let lastError = null;
  for (let i = 0; i < 30; i++) {
    try {
      await prisma.\$queryRaw\`SELECT 1\`;
      console.log('[entrypoint] PostgreSQL est connecté et prêt.');
      process.exit(0);
    } catch (e) {
      lastError = e;
      await new Promise(r => setTimeout(r, 1000));
    }
  }
  console.error('[entrypoint] Impossible de se connecter à PostgreSQL:', lastError?.message || lastError);
  process.exit(0);
}
check();
" || true

echo "[entrypoint] Synchronisation du schéma Prisma..."
if [ -f "./node_modules/prisma/build/index.js" ]; then
  if [ -d "./prisma/migrations" ] && [ "$(ls -A ./prisma/migrations 2>/dev/null)" ]; then
    node ./node_modules/prisma/build/index.js migrate deploy || echo "[entrypoint] Migrations déjà à jour ou avertissement ignoré."
  else
    node ./node_modules/prisma/build/index.js db push --skip-generate || echo "[entrypoint] db push terminé avec avertissement."
  fi
else
  echo "[entrypoint] Prisma CLI introuvable, étape ignorée."
fi

if [ "$AUTO_SEED" = "true" ] && [ -f "./prisma/seed.js" ]; then
  USER_COUNT=$(node -e "
    const { PrismaClient } = require('@prisma/client');
    const prisma = new PrismaClient();
    prisma.user.count()
      .then((c) => { console.log(c); process.exit(0); })
      .catch(() => { console.log(-1); process.exit(0); });
  ")
  if [ "$USER_COUNT" = "0" ]; then
    echo "[entrypoint] Base vide détectée et AUTO_SEED=true : chargement des données initiales Grace Health..."
    node ./prisma/seed.js || echo "[entrypoint] Seed terminé avec avertissement."
  elif [ "$USER_COUNT" = "-1" ]; then
    echo "[entrypoint] Impossible de lire la table User (vérifiez la connexion DB)."
  else
    echo "[entrypoint] Base déjà peuplée ($USER_COUNT utilisateur(s)) : seed initial ignoré pour préserver vos données."
  fi
fi

echo "[entrypoint] Démarrage de Grace Health 360°..."
exec "$@"
