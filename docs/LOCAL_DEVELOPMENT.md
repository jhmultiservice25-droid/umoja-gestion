# Démarrage local — UMOJA GESTION

## Prérequis

- Node.js 22 ou supérieur (Node 24 recommandé).
- pnpm 11.
- PostgreSQL 15 ou supérieur.
- Windows : les commandes ci-dessous fonctionnent dans PowerShell ou CMD; aucun WSL ou Docker n'est requis.

## 1. Installer les dépendances

Depuis la racine du dépôt :

```bash
corepack enable
pnpm install
```

## 2. Configurer PostgreSQL

Créer une base vide nommée `umoja_gestion`, puis copier `.env.example` vers `.env` à la racine et adapter `DATABASE_URL`.

Ne jamais pousser le fichier `.env` sur GitHub.

## 3. Préparer Prisma et les données de démonstration

```bash
pnpm db:generate
pnpm db:validate
pnpm db:migrate -- --name init
pnpm db:seed
```

Le seed crée une organisation, un établissement et trois produits fictifs. Il ne crée pas de véritable système de connexion.

Identifiants de contexte de démonstration :
- Organisation : `11111111-1111-4111-8111-111111111111`
- Établissement : `22222222-2222-4222-8222-222222222222`
- Utilisateur de démonstration : `33333333-3333-4333-8333-333333333333`

Ces identifiants ne sont pas des identifiants de connexion ni des secrets.

## 4. Démarrer l'API

Dans un terminal :

```bash
pnpm dev:api
```

Vérifier `http://localhost:3000/api/health`.

## 5. Démarrer l'interface Angular

Dans un deuxième terminal :

```bash
pnpm dev:web
```

Ouvrir `http://localhost:4200`. Le proxy Angular transmet `/api` vers l'API locale. Dans le panneau de configuration de l'interface, saisir les trois identifiants de démonstration ci-dessus.

## Routes initiales

- `GET /api/health`
- `GET /api/products?siteId=...`
- `POST /api/products`
- `GET /api/stock/balances?siteId=...`
- `GET /api/stock/movements?siteId=...`
- `POST /api/stock/adjustments`
- `GET /api/sales?siteId=...`
- `POST /api/sales`
- `GET /api/cash/sessions?siteId=...`
- `POST /api/cash/open`
- `POST /api/cash/close`

## Limites de cette version

Cette livraison est un squelette fonctionnel à valider localement, pas une version de production.

- Le contexte tenant est temporairement transmis par l'en-tête `x-organization-id`. Cet en-tête peut être falsifié : il ne constitue PAS une authentification ni une autorisation. Ne pas exposer cette API à Internet. La prochaine étape obligatoire est l'authentification, la vérification de l'appartenance et les permissions côté serveur.
- Le modèle de caisse calcule les encaissements espèces des ventes; les paiements mixtes, décaissements, remboursements, remises avancées et rapprochements seront ajoutés ensuite.
- Le numéro de ticket généré est provisoire et ne constitue pas une numérotation fiscale ou une facture normalisée.
- Le mode hors ligne, le LAN multi-postes, les conflits de synchronisation, les sauvegardes et la conformité DGI ne sont pas encore implémentés.
- Avant toute utilisation réelle : tests automatisés, migrations revues, audit sécurité, gestion des droits, tests de concurrence et sauvegardes/restaurations.

## Dépôt public

Ne pas ajouter de données de clients, exports réels, mots de passe, clés API ou fichiers de sauvegarde. Basculer le dépôt en privé avant d'y intégrer des éléments propriétaires ou sensibles.
