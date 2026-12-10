# Grace Health 360° — Système de Gestion Clinique (Douala)

Application web **Next.js + PostgreSQL (Docker) + Prisma** conçue pour le centre de santé **Grace Health (Douala, Cameroun)** en partenariat avec **Shineway (Shinny)**.

## Fonctionnalités Clés

- **Vision Administrateur 360° (`/`)** : Flux des patients en direct, trésorerie encaissée vs facturée, créances différées, taux de conversion prescription → achat, alertes stocks Shineway et activité des spécialistes.
- **Accueil & Carnets (`/accueil`)** : Enregistrement rapide de patients existants ou nouveaux, délivrance de carnet de consultation (tarif configurable en FCFA), orientation **Consultation** ou **Achat direct**, file d'attente temps réel.
- **Espace Spécialiste & Machine Corporelle (`/consultations`)** : Constantes vitales (calcul automatique IMC), analyse machine modulable par systèmes corporels (Normal / Vigilance / Anomalie + score), import de rapport PDF/Image de la machine, ordonnance Shineway avec visibilité stock en temps réel.
- **Caisse, Dispensation & Facturation (`/caisse`)** : Pré-chargement des ordonnances et carnets, gestion des achats partiels ou totaux, déduction atomique du stock Shineway, règlement comptant (Espèces, Orange Money, MTN Mobile Money, Virement) ou **Paiement différé / Crédit** avec acompte et échéance.
- **Double Format Imprimable (`/factures/[id]/print`)** : Bascule instantanée entre **Ticket / Reçu 80 mm** et **Facture A4 professionnelle Grace Health**.
- **Suivi des Paiements Différés (`/creances`)** : Recouvrement des dettes clients, alertes échéances dépassées et encaissement des versements successifs.
- **Dossier Patient 360° (`/patients/[id]`)** : Comparatif détaillé **Médicaments Prescrits vs Achetés**, historique des bilans corporels machine, factures et chronologie des visites.
- **Stocks & Approvisionnements Shineway (`/stocks`)** : Catalogue produits, seuils d'alerte, lots/péremptions, réceptions fournisseur Shineway et journal d'audit complet des mouvements.
- **Multi-rôles & Sécurité** : 5 profils dédiés (`ADMIN`, `RECEPTION`, `SPECIALIST`, `CASHIER`, `STOCK_MANAGER`) avec sessions JWT `HttpOnly` et bascule rapide en mode démo.

## Démarrage Rapide

```bash
# 1. Démarrer PostgreSQL avec Docker
npm run db:up

# 2. Synchroniser le schéma Prisma et charger les données initiales
npm run db:push
npm run db:seed

# 3. Lancer l'application Next.js
npm run dev
```

Application accessible sur : http://localhost:3000

## Comptes de Démonstration (Mot de passe : `Grace2026!`)

| Poste | E-mail |
| :--- | :--- |
| Administrateur 360° | `admin@gracehealth.cm` |
| Accueil & Carnets | `accueil@gracehealth.cm` |
| Spécialiste Machine | `specialiste@gracehealth.cm` |
| Caisse & Facturation | `caisse@gracehealth.cm` |
| Gestionnaire Stock Shineway | `stock@gracehealth.cm` |

## Déploiement VPS (Sans Nom de Domaine)

Configuration calquée sur le déploiement multi-apps Docker (`Dockerfile` standalone + `docker-compose.production.yml` + `scripts/docker-entrypoint.sh`) :

```bash
cp .env.production.example .env.production
# Modifiez POSTGRES_PASSWORD et JWT_SECRET dans .env.production
sudo ufw allow 3006/tcp
docker compose --env-file .env.production -f docker-compose.production.yml up -d --build
```

Accès immédiat : `http://IP_DU_VPS:3006` (voir le guide détaillé dans `docs/DEPLOYMENT.md`).
