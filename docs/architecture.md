# Architecture technique — UMOJA GESTION

## 1. Objectif
Construire une application de gestion commerciale multi-tenant, modulaire et hybride (Local Hub + Cloud), adaptée aux commerces de détail et à la restauration. Le socle reste commun; les fonctions métier sont activées par organisation.

## 2. Découpage logique
| Couche | Responsabilité |
|---|---|
| Angular PWA | Interface caisse, gestion, administration et file locale |
| Hub local | API NestJS + PostgreSQL sur le réseau de l'établissement |
| Synchronisation | Outbox/inbox idempotente entre hub local et cloud |
| Cloud UMOJA | Sauvegarde distante, supervision et accès distant autorisé |
| Prisma | Modèle de données et migrations |
| Console UMOJA TECH | Organisations, licences, modules, versions et statut de synchronisation |

## 3. Profils et modules
Le profil BusinessType décrit l'activité principale : RETAIL, RESTAURANT ou MIXED. Il sert de configuration initiale, pas de restriction permanente. Les modules sont activés par organisation dans OrganizationModule. Le socle prévu comprend catalogue, stock, ventes, caisse, clients, fournisseurs, achats, dépenses et rapports. Les extensions comprennent service à table, cuisine et facturation fiscale.

La facturation normalisée DGI reste un module distinct. Il ne peut être présenté comme conforme qu'après intégration du mécanisme officiel DEF/MCF/e-DEF et les démarches d'homologation applicables.

## 4. Isolation multi-tenant
- Toute donnée métier appartient à une organisation via organizationId.
- Les opérations sont autorisées à partir de l'appartenance de l'utilisateur à l'organisation et de ses permissions.
- Les requêtes métier doivent toujours être filtrées par le contexte d'organisation côté serveur.
- Les contraintes uniques importantes incluent l'identifiant de l'organisation.
- Ne jamais faire confiance à un organizationId envoyé par le navigateur sans le vérifier dans le contexte authentifié.
- Ajouter des tests automatisés d'accès inter-organisations.

## 5. Traçabilité et intégrité
- Les mouvements de stock sont des événements métier historisés.
- Une correction se fait par une opération compensatoire autorisée, avec motif et auteur.
- Les ventes, paiements, sessions de caisse et inventaires conservent leur historique.
- Les événements d'audit enregistrent l'acteur, l'action, la cible, la date et le contexte utile.

## 6. Offline-first et synchronisation
Toute opération locale doit être persistée durablement avant confirmation à l'utilisateur. Chaque opération possède un UUID, l'organisation, l'établissement, l'appareil, un type/version de schéma, une date de création, une clé d'idempotence et une charge utile validable. L'API accepte les répétitions sans double comptabilisation. Les conflits de stock, caisse et numérotation suivent des règles métier explicites.

## 7. Réseau local multi-postes
Le mode multi-postes sans Internet s'appuie sur le hub local de l'établissement. Un terminal isolé conserve une file locale, mais ne devient pas une autorité concurrente sur la caisse ou le stock. Les opérations sensibles hors hub sont marquées comme à réconcilier.

## 8. Sécurité
- Authentification et sessions sécurisées.
- Autorisation par rôle et permission, avec portée organisation/établissement.
- Validation stricte des entrées côté API.
- Journal d'audit pour les opérations sensibles.
- Secrets exclusivement dans l'environnement d'exécution.
- Sauvegardes chiffrées et procédures de restauration testées.

## 9. Décisions à confirmer avant production
- Matériel recommandé pour le hub local.
- Protocole et fréquence de synchronisation cloud.
- Fournisseur d'identité et politique de récupération des comptes.
- Politique de sauvegarde/restauration.
- Règles de valorisation du stock et traitement des retours.
