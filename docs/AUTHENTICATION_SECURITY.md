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
- `ACCOUNTANT`, `VIEWER`: lecture des routes qui leur sont ouvertes; les permissions fines seront étendues avec les modules.

## Configuration locale

1. Copier `.env.example` vers `.env`.
2. Définir `DATABASE_URL` et un `JWT_ACCESS_SECRET` aléatoire d'au moins 32 caractères.
3. Appliquer le schéma sur la base de développement avec `pnpm --filter @umoja/api exec prisma db push --schema prisma/schema.prisma`.
4. Générer le client avec `pnpm db:generate`.
5. Lancer l'API avec `pnpm dev:api`.

## Limites avant production

Cette première tranche n'implémente pas encore le renouvellement des sessions, la limitation de débit des tentatives de connexion, la vérification email, l'invitation des collaborateurs ni les tests d'intrusion. Ne pas exposer l'inscription publique sans protections complémentaires. Le frontend devra conserver le jeton en mémoire et gérer les erreurs 401/403; ne pas placer de jeton de session durable dans localStorage.
