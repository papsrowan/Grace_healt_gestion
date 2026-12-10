# Guide de Déploiement VPS — Grace Health 360° (Sans Nom de Domaine)

Cette configuration suit exactement l'architecture multi-applications Docker de votre VPS (identique à `ecommerce-jordan` / `docker-compose.production.yml`) tout en rendant **Grace Health 360°** accessible immédiatement via l'adresse IP du serveur, sans nom de domaine.

- **Base PostgreSQL 16 isolée** : réseau Docker interne `grace-health-net` (aucun conflit avec les autres bases PostgreSQL sur le VPS).
- **Application Next.js Standalone** : exposée par défaut sur le port **`3006`** (`http://IP_DU_VPS:3006`), libre si une autre application utilise déjà le port `3005`.
- **Initialisation automatique & sûre** : au premier démarrage, `docker-entrypoint.sh` pousse le schéma Prisma et charge les données initiales **uniquement si la base est vide** (vos données de production ne seront jamais écrasées lors des redémarrages).
- **Rapports machine persistants** : stockés dans le volume Docker `grace_health_prod_app_uploads` (`/app/uploads`).

---

## 1. Transférer ou cloner le projet sur le VPS

Connectez-vous au VPS via SSH, puis clonez votre dépôt :

```bash
git clone <URL_DE_VOTRE_DEPOT_GIT> grace-health
cd grace-health
```

---

## 2. Configurer `.env.production`

Copiez le modèle et générez une clé secrète JWT :

```bash
cp .env.production.example .env.production
openssl rand -base64 48
nano .env.production
```

Points essentiels à vérifier dans `.env.production` :

```env
APP_PORT=3006
APP_BIND_HOST=0.0.0.0

POSTGRES_DB=grace_health
POSTGRES_USER=grace_admin
POSTGRES_PASSWORD=VotreMotDePasseFort2026!

JWT_SECRET=collez_la_cle_generee_par_openssl_ici

# IMPORTANT : garder false tant que vous accédez en HTTP (http://IP_DU_VPS:3006 sans HTTPS)
COOKIE_SECURE=false

# true pour garder la bascule rapide des profils démo, false en exploitation stricte
ENABLE_DEMO_SWITCH=true
AUTO_SEED=true
```

---

## 3. Ouvrir le port `3006` dans le pare-feu UFW (si UFW est actif)

Pour accéder directement sans nom de domaine via `http://IP_DU_VPS:3006` :

```bash
sudo ufw allow 3006/tcp
sudo ufw status
```

---

## 4. Construire et démarrer les conteneurs

```bash
docker compose --env-file .env.production -f docker-compose.production.yml up -d --build
```

*(Optionnel : pour activer aussi la sauvegarde quotidienne automatique à 2h00 du matin :)*
```bash
docker compose --env-file .env.production -f docker-compose.production.yml --profile backup up -d --build
```

---

## 5. Vérifier le démarrage et accéder à l'application

```bash
docker compose --env-file .env.production -f docker-compose.production.yml ps
docker compose --env-file .env.production -f docker-compose.production.yml logs -f app
```

Les deux conteneurs `grace-health-db` et `grace-health-app` doivent afficher `Up (healthy)`.

Test de santé rapide :
```bash
curl http://127.0.0.1:3006/api/health
```

Ouvrez ensuite dans votre navigateur :
**`http://IP_DU_VPS:3006`**

### Comptes initiaux (mot de passe `Grace2026!`)
- **Admin 360°** : `admin@gracehealth.cm`
- **Accueil & Carnets** : `accueil@gracehealth.cm`
- **Spécialiste Machine** : `specialiste@gracehealth.cm`
- **Caisse & Facturation** : `caisse@gracehealth.cm`
- **Stock Shineway** : `stock@gracehealth.cm`

---

## 6. Mise à jour ultérieure (après un `git push`)

```bash
cd grace-health
git pull origin main
docker compose --env-file .env.production -f docker-compose.production.yml up -d --build app
```

---

## 7. Plus tard : passer sur un Nom de Domaine + HTTPS (Nginx Hôte)

Lorsque vous disposerez d'un nom de domaine (ex. `app.gracehealth-douala.cm`) :

1. Dans `.env.production`, passez :
   ```env
   APP_BIND_HOST=127.0.0.1
   COOKIE_SECURE=true
   ENABLE_DEMO_SWITCH=false
   ```
2. Ajoutez un bloc serveur Nginx sur le VPS pointant vers `http://127.0.0.1:3006` (avec `client_max_body_size 15M;` pour les rapports PDF/images de la machine corporelle).
3. Activez SSL avec Certbot :
   ```bash
   sudo certbot --nginx -d app.gracehealth-douala.cm
   ```
4. Recréez le conteneur app :
   ```bash
   docker compose --env-file .env.production -f docker-compose.production.yml up -d app
   ```
5. Fermez le port direct `3006` dans UFW :
   ```bash
   sudo ufw delete allow 3006/tcp
   ```
