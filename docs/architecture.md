# Architecture technique — UMOJA GESTION

## 1. Objectif

Construire une application de gestion commerciale multi-tenant, modulaire et offline-first. Le socle doit rester commun aux différents métiers; les fonctions spécifiques sont activées par configuration et modules.

## 2. Découpage logique

| Couche | Responsabilité |
|---|---|
| Angular PWA | Interface caisse, gestion, administration et fonctionnement local |
| Stockage local | Cache métier et file d'opérations à synchroniser |
| API NestJS | Authentification, autorisation, règles métier et synchronisation |
| PostgreSQL | Source centrale de vérité après synchronisation |
| Prisma | Modèle de données et migrations |
| Console UMOJA TECH | Gestion des organisations, licences, modules et versions |

## 3. Isolation multi-tenant

- Toute donnée métier appartient à une organisation via `organizationId`.
- Les opérations sont autorisées à partir de l'appartenance de l'utilisateur à l'organisation et de ses permissions.
- Les requêtes métier doivent toujours être filtrées par le contexte d'organisation côté serveur.
- Les contraintes uniques importantes incluent l'identifiant de l'organisation.
- Ne jamais faire confiance à un `organizationId` envoyé par le navigateur sans le vérifier dans le contexte authentifié.
- Ajouter des tests automatisés qui tentent explicitement d'accéder aux données d'une autre organisation.

## 4. Traçabilité et intégrité

- Les mouvements de stock sont des événements métier historisés.
- Une correction se fait par une opération compensatoire autorisée, avec motif et auteur.
- Les ventes, paiements, sessions de caisse et inventaires conservent leur historique.
- Les événements d'audit enregistrent l'acteur, l'action, la cible, la date et le contexte utile.
- Les suppressions physiques sont réservées aux données techniques ou aux cas légalement autorisés; les documents métier validés sont annulés ou archivés.

## 5. Offline-first et synchronisation

Le fonctionnement sans Internet n'est pas un simple cache d'écran. Toute opération locale doit être persistée durablement avant confirmation à l'utilisateur.

Chaque opération synchronisable possède au minimum :
- un identifiant global généré côté client;
- l'organisation, l'établissement et l'appareil d'origine;
- un type et une version de schéma;
- une date locale de création;
- une clé d'idempotence;
- une charge utile validable;
- un état de synchronisation et, en cas d'échec, une information exploitable.

L'API doit pouvoir recevoir plusieurs fois la même opération sans la comptabiliser deux fois. Les conflits sensibles (stock, caisse, numérotation) suivent des règles métier explicites; ils ne sont pas résolus par un simple « dernier écrit gagnant ».

## 6. Réseau local multi-postes

Le mode hors ligne multi-postes dans un même commerce nécessite une autorité locale partagée ou un service local centralisé. Le mode hors ligne d'un appareil isolé et le mode LAN multi-postes sont deux scénarios distincts. Ils seront spécifiés et testés avant de promettre leur disponibilité.

## 7. Sécurité

- Authentification et sessions sécurisées.
- Autorisation par rôle et permission, avec portée organisation/établissement.
- Validation stricte des entrées côté API.
- Journal d'audit pour les opérations sensibles.
- Secrets exclusivement dans l'environnement d'exécution.
- Sauvegardes chiffrées et procédures de restauration testées.
- Tests d'isolation tenant et de rejeu/idempotence.

## 8. Décisions à confirmer avant production

- Mode d'hébergement central et stratégie de sauvegarde.
- Fournisseur d'identité et politique de récupération des comptes.
- Stratégie de numérotation des factures et conformité fiscale applicable.
- Topologie LAN retenue pour les installations multi-postes.
- Règles de valorisation du stock activables (CUMP, FIFO) et traitement des retours.
