# Déploiement hybride et synchronisation

## Architecture retenue
UMOJA GESTION vise un fonctionnement **Local Hub + Cloud**.

- **Hub local de l'établissement** : petit ordinateur ou serveur local sur le réseau Wi-Fi/LAN, hébergeant l'API et la base PostgreSQL de l'établissement. Il permet aux postes de caisse et de gestion de continuer à travailler lorsque l'accès Internet est coupé.
- **Terminaux** : application web installable (PWA) utilisée depuis les ordinateurs, tablettes ou téléphones. Chaque terminal conserve une file locale persistante pour les opérations qui doivent être reprises après une interruption.
- **Cloud UMOJA** : reçoit les synchronisations du hub, assure la sauvegarde distante et permet le pilotage autorisé à distance.

## Comportement attendu
1. Internet disponible : les terminaux utilisent le hub local; le hub synchronise avec le cloud.
2. Internet indisponible : les terminaux du commerce continuent à utiliser le hub local; la synchronisation cloud attend.
3. Hub local indisponible : les terminaux peuvent conserver certaines opérations dans leur file locale, mais les opérations concurrentes sensibles (stock, caisse, clôture, commandes) doivent être signalées et réconciliées avant confirmation définitive.
4. Retour de connexion : envoi par lots, reprise automatique et accusé de réception par opération.

## Règles de synchronisation
- UUID généré à la création et clé d'idempotence stable.
- Envoi au moins une fois, traitement serveur idempotent.
- Version de schéma sur chaque enveloppe.
- Horodatages UTC et conservation de l'heure locale d'affichage.
- Les données de référence sont versionnées.
- Pas de résolution « dernier écrit gagnant » pour le stock, les ventes ou la caisse.
- Les conflits deviennent visibles et traçables; aucune opération financière n'est perdue ou écrasée.

## Limites à ne pas masquer
Le mode PWA hors ligne sur un appareil et le mode multi-postes sans Internet ne sont pas identiques. Le mode multi-postes sans Internet repose sur le hub local. La disponibilité lorsque le hub lui-même est arrêté nécessite une stratégie de reprise et des règles métier spécifiques; elle ne doit pas être annoncée comme une synchronisation transparente avant les tests.

## Scénarios de validation obligatoires
- Coupure Internet pendant une vente.
- Redémarrage du hub local.
- Redémarrage d'un terminal avec opérations en attente.
- Réémission d'une même opération (idempotence).
- Deux terminaux vendant simultanément le dernier article.
- Clôture de caisse avec opérations en attente.
- Restauration d'une sauvegarde locale puis reprise cloud.
