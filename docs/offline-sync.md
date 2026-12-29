# Contrat initial de synchronisation offline

## Principes non négociables

1. Persister une opération sur l'appareil avant d'afficher qu'elle est enregistrée.
2. Attribuer un UUID à chaque opération sur le client.
3. Utiliser une clé d'idempotence stable lors de chaque nouvelle tentative.
4. Ne jamais écraser silencieusement une opération financière ou un mouvement de stock.
5. Distinguer « enregistré localement », « en attente », « synchronisé » et « rejeté / à résoudre ».
6. Conserver le motif et les détails techniques d'un rejet sans exposer de données sensibles dans les journaux.

## Enveloppe d'opération proposée

```json
{
  "operationId": "UUID",
  "organizationId": "UUID",
  "siteId": "UUID",
  "deviceId": "UUID",
  "operationType": "stock.movement.create",
  "schemaVersion": 1,
  "idempotencyKey": "UUID",
  "occurredAt": "ISO-8601",
  "payload": {},
  "clientSequence": 1
}
```

Les valeurs ci-dessus illustrent le contrat; elles ne sont pas des identifiants ou des données réelles.

## Réponse attendue du serveur

Pour chaque opération, l'API devra retourner un résultat individualisé : acceptée, déjà traitée, rejetée pour validation ou mise en conflit. Le client doit pouvoir reprendre l'envoi après coupure sans perdre l'état des opérations précédentes.

## Conflits métier

- Stock : appliquer des règles de disponibilité et de concurrence; conserver les mouvements d'origine.
- Caisse : empêcher la clôture incohérente et signaler les opérations tardives.
- Documents : préserver les identifiants et numéros attribués; la numérotation fiscale doit suivre la règle réglementaire retenue.
- Référentiels : versionner les changements de produits, tarifs, unités et permissions.

## Hors périmètre de la première preuve de concept

La synchronisation temps réel multi-maître entre plusieurs appareils isolés n'est pas présumée acquise. Elle doit être démontrée par des tests de coupure réseau, reprise, doublons, concurrence et restauration.
