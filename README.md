# UMOJA GESTION

**Gestion commerciale, caisse et stocks pour les PME — conçue pour fonctionner même sans Internet.**

UMOJA GESTION est une plateforme multi-établissements destinée notamment aux commerces, dépôts, entrepôts et pharmacies. Elle vise à réunir la caisse, les ventes, les achats, les stocks, les inventaires, la trésorerie et le pilotage dans un outil configurable par activité.

## Principes du produit

- **Multi-tenant :** chaque entreprise dispose d'un espace isolé, de ses utilisateurs, paramètres et données.
- **Modulaire :** activation des fonctionnalités selon le métier et le plan souscrit.
- **Offline-first :** opérations locales possibles sans connexion, puis synchronisation contrôlée au retour d'Internet.
- **Traçabilité :** mouvements de stock et opérations financières historisés; corrections par annulation ou contre-écriture autorisée, jamais par effacement silencieux.
- **Sécurité :** rôles et permissions, journal d'audit, séparation stricte des organisations.
- **Évolutif :** socle commun, extensions métier (dont lots et dates de péremption pour les pharmacies).

## Périmètre fonctionnel cible

1. Organisations, établissements, utilisateurs, rôles et permissions.
2. Catalogue produits, catégories, unités, codes-barres et tarifs.
3. Achats, fournisseurs et réceptions.
4. Ventes, caisse, tickets et retours.
5. Stocks, transferts et ajustements tracés.
6. Inventaires généraux, partiels, tournants et inopinés.
7. Trésorerie, sessions de caisse, dépenses et écarts.
8. Clients, fournisseurs, dettes et créances.
9. Rapports, exports et tableau de bord.
10. Console centrale UMOJA TECH : clients, licences, modules, versions, synchronisation et sauvegardes.
11. Extension pharmacie : lots, péremption et traçabilité.

## Architecture cible

Le dépôt accueillera un monorepo TypeScript :

- `apps/api` — API NestJS.
- `apps/web` — application web Angular installable (PWA).
- `packages/shared` — contrats, types et règles partagés.
- `prisma` — schéma de données et migrations PostgreSQL.
- `docs` — décisions d'architecture, sécurité, synchronisation et guides.

La stratégie offline sera conçue explicitement : stockage local, identifiants générés côté client, file d'opérations idempotentes, règles de résolution des conflits et reprise après interruption. Le mode multi-postes sur réseau local devra être validé séparément du mode mono-appareil.

## État du projet

Phase initiale : fondations du dépôt et définition du socle technique. Aucune donnée réelle de client ni aucun secret ne doit être ajouté au dépôt.

## Développement

Les commandes d'installation et de lancement seront documentées à mesure que les applications et leurs configurations seront ajoutées. Le projet privilégie des étapes petites, vérifiables et accompagnées de tests.

## Authentification et sécurité multi-entreprises

- Les routes commerciales exigent un jeton Bearer signé (HS256), valable 15 minutes.
- Les mots de passe sont dérivés avec scrypt et un sel aléatoire; ils ne sont jamais stockés en clair.
- `x-organization-id` sert uniquement à sélectionner une organisation; l'API vérifie à chaque requête l'appartenance active de l'utilisateur et l'état de l'organisation.
- Si le compte appartient à plusieurs organisations, l'en-tête `x-organization-id` est obligatoire. Il ne confère aucun droit à lui seul.
- Les rôles sont contrôlés côté API. Les identifiants d'opérateur de caisse et de vente sont désormais tirés du jeton authentifié, pas du corps HTTP.
- `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me` et `POST /api/auth/logout` constituent les premières routes d'identité.
- La déconnexion incrémente `tokenVersion`, ce qui révoque les jetons déjà émis pour ce compte.
- Le jeton d'accès ne dispose pas encore de mécanisme de renouvellement. L'ajout d'un refresh token HttpOnly, de limitation de débit et de vérification d'adresse email est requis avant une mise en production publique.

Configurer `JWT_ACCESS_SECRET` dans l'environnement API avec une valeur aléatoire unique d'au moins 32 caractères. Ne jamais utiliser la valeur d'exemple en production. Après mise à jour du schéma Prisma, exécuter `pnpm --filter @umoja/api exec prisma db push --schema prisma/schema.prisma` sur la base de développement, puis `pnpm db:generate`.

## Sécurité du dépôt

Ce dépôt est actuellement public. Ne jamais y publier de mots de passe, clés API, fichiers `.env`, données personnelles, sauvegardes de bases de données ou informations confidentielles. Les secrets doivent être fournis via des variables d'environnement ou un gestionnaire de secrets.
