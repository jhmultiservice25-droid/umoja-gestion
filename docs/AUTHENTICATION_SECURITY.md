# Authentification et isolation multi-entreprises

## Routes

- `POST /api/auth/register`: crée un compte propriétaire et une nouvelle organisation.
- `POST /api/auth/login`: retourne un jeton Bearer de 15 minutes et les organisations accessibles.
- `GET /api/auth/me`: retourne l'identité authentifiée.
- `POST /api/auth/logout`: révoque les jetons du compte en incrémentant `tokenVersion`.

## Sélection d'organisation

Pour chaque route métier, envoyer `Authorization: Bearer <accessToken>`. Pour un utilisateur membre d'une seule organisation, celle-ci est sélectionnée automatiquement. Pour un utilisateur membre de plusieurs organisations, envoyer aussi `x-organization-id: <organization UUID>`. Le garde d'authentification vérifie que cette organisation est une appartenance active de l'utilisateur et que l'organisation est active. Ne jamais utiliser le header comme preuve d'identité.

## Rôles de départ

- `OWNER`, `ADMIN`, `MANAGER`: administration commerciale et catalogue.
- `CASHIER`: ventes et opérations de caisse.
- `STOCK_MANAGER`: ajustements de stock.
- `ACCOUNTANT`, `VIEWER`: lecture des routes qui leur sont ouvertes.
- Les permissions de lecture restent volontairement larges dans cette première version; une matrice d'autorisations détaillée par ressource et établissement reste à définir et tester.

## Protections actuellement présentes

- Mots de passe hachés avec scrypt et comparaison en temps constant.
- Jetons HS256 de 15 minutes, vérification de signature, expiration et version de révocation.
- Vérification de l'appartenance active à l'organisation sur chaque route métier.
- Validation globale des DTO avec rejet des propriétés non déclarées.
- Limitation rudimentaire des tentatives d'inscription et de connexion par adresse IP.
- En-têtes HTTP de sécurité de base; HSTS est activé lorsque `NODE_ENV=production`.

## Limites et conditions avant production

1. Le limiteur actuel est stocké en mémoire du processus. Il ne résiste pas aux redémarrages, ne partage pas son état entre plusieurs instances et n'est pas suffisant derrière une architecture distribuée. Le remplacer par un limiteur partagé (Redis ou service équivalent), configuré avec l'adresse IP réelle du client derrière le proxy.
2. L'inscription publique reste ouverte. Avant exposition publique, ajouter une vérification email, un mécanisme anti-automatisation et un parcours d'invitation des collaborateurs.
3. Aucun refresh token n'est fourni. À expiration du jeton, l'utilisateur doit se reconnecter.
4. Aucune migration Prisma versionnée n'est encore fournie pour le champ `User.tokenVersion`. Ne pas appliquer cette branche sur une base de production avec `db push`. Il faut établir une baseline de migrations, générer une migration vérifiée sur une copie de la base et préparer une procédure de retour arrière.
5. Les tests automatisés d'autorisation multi-tenant, de concurrence de caisse/stock, de révocation de session et les tests d'intrusion ne sont pas encore disponibles.
6. Les accès de lecture et les permissions par établissement doivent être formalisés et testés avant mise en production.

## Configuration locale

1. Copier `.env.example` vers `.env`.
2. Définir `DATABASE_URL` et un `JWT_ACCESS_SECRET` aléatoire d'au moins 32 caractères.
3. Pour une base de développement jetable uniquement, appliquer le schéma avec `pnpm --filter @umoja/api exec prisma db push --schema prisma/schema.prisma`.
4. Générer le client avec `pnpm db:generate`.
5. Lancer l'API avec `pnpm dev:api`.

Le frontend conserve le jeton uniquement en mémoire. Un rechargement de la page nécessite donc une nouvelle connexion. Ne pas placer de jeton de session durable dans `localStorage`.
