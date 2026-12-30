# Revue de sécurité initiale — UMOJA GESTION

Date : 30 décembre 2026  
Branche examinée : `feat/auth-multitenant-security`  
Périmètre : code API NestJS, schéma Prisma, interface Angular, workflow CI.  
Nature : revue statique du code et tests unitaires ciblés. Ce document ne constitue pas un test d'intrusion ni une certification de sécurité.

## Corrections intégrées sur cette branche

| Sujet | Correction |
|---|---|
| Identité | Les routes métier utilisent un jeton Bearer vérifié; les identifiants opérateur ne sont plus fournis par le navigateur pour les opérations de caisse et de vente. |
| Isolation multi-entreprises | L'API vérifie l'utilisateur actif, la version du jeton et l'appartenance active à l'organisation sélectionnée. |
| Permissions d'écriture | Des rôles sont exigés pour les créations de produits, ajustements de stock, ventes et opérations de caisse. |
| Mots de passe | Hachage scrypt avec sel aléatoire, vérification en temps constant et paramètres de coût contrôlés. |
| Énumération de comptes | Une vérification scrypt factice est effectuée lorsque l'adresse e-mail n'existe pas afin de réduire les différences de temps de réponse. |
| Tentatives de connexion | Un limiteur basique renvoie HTTP 429 après 10 tentatives de connexion par IP sur 15 minutes et 3 inscriptions par IP sur une heure. |
| Entrées API | Les DTO produits, stocks, ventes et caisse imposent des limites de taille et de précision aux valeurs numériques. |
| Concurrence de caisse | L'ouverture est sérialisée par verrou transactionnel PostgreSQL; la clôture utilise une mise à jour conditionnelle. |
| Traçabilité des stocks | Les mouvements de stock enregistrent l'identifiant de l'utilisateur authentifié. |
| Réponses HTTP | Ajout d'en-têtes de sécurité de base et de HSTS en environnement de production. |
| Tests | Tests unitaires pour les mots de passe, les jetons, le limiteur et la sélection d'organisation. |

## Risques restant à traiter avant toute mise en production

| Gravité | Constat | Conséquence / action nécessaire |
|---|---|---|
| Bloquant | Aucune baseline ni migration Prisma versionnée n'est présente dans le dépôt; le champ `User.tokenVersion` a été ajouté au schéma. | Générer et vérifier une baseline/migration sur une copie de la base réelle. Ne pas déployer avec `db push` en production. |
| Élevée | Le limiteur est en mémoire dans un seul processus et se réinitialise au redémarrage. | Le remplacer par un stockage partagé comme Redis, et configurer correctement l'adresse IP réelle derrière le reverse proxy. |
| Élevée | L'inscription publique reste ouverte; aucune vérification email, protection anti-robot ou invitation de collaborateurs n'est mise en place. | Définir le parcours d'ouverture de compte, vérifier l'adresse email et protéger l'inscription avant exposition publique. |
| Élevée | Les tests sont unitaires; il n'existe pas encore de tests d'intégration contre une vraie base pour prouver l'isolation des données entre organisations. | Ajouter des tests API/DB avec deux organisations, plusieurs rôles et des tentatives d'accès croisé. |
| Moyenne | Les permissions de lecture sont encore larges pour les membres d'une organisation. | Définir une matrice de permissions par rôle, ressource et établissement, puis la faire respecter par l'API. |
| Moyenne | Aucun renouvellement de session n'est implémenté. | Les utilisateurs doivent se reconnecter à l'expiration du jeton de 15 minutes; concevoir un renouvellement sûr si l'expérience le nécessite. |
| Moyenne | Le modèle `AuditEvent` existe, mais les opérations métier ne produisent pas encore un journal d'audit complet et systématique. | Enregistrer les événements sensibles (authentification, prix, stock, ventes, caisse, rôles) avec acteur, date et contexte minimal. |
| Moyenne | Les en-têtes HTTP ajoutés ne remplacent pas une politique CSP ni une revue de sécurité du déploiement. | Définir une CSP compatible avec Angular, imposer HTTPS au niveau du proxy et vérifier les paramètres CORS/proxy en production. |
| Moyenne | Aucun test d'intrusion ni audit indépendant n'a été réalisé. | Organiser une revue externe avant d'utiliser le logiciel avec des données financières réelles. |

## Conditions de sortie

Ne pas fusionner vers la branche de production et ne pas déployer sur une base réelle tant que :
1. la migration Prisma n'a pas été produite, testée sur une copie et accompagnée d'une stratégie de retour arrière;
2. le CI final (validation Prisma, génération, build et tests) n'est pas vert sur le dernier commit;
3. les tests d'intégration multi-tenant et les scénarios de permissions n'ont pas été exécutés;
4. le limiteur distribué et les protections d'inscription publique ne sont pas en place;
5. les sauvegardes, HTTPS, secrets et journaux d'audit de l'environnement cible ne sont pas vérifiés.

Une compilation réussie ne prouve pas l'absence de vulnérabilités.
