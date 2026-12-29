# Périmètre produit — UMOJA GESTION

## Positionnement
UMOJA GESTION est un logiciel de gestion commerciale modulaire pour petits commerces et établissements de restauration, extensible vers des entreprises et institutions ayant des besoins de contrôle plus avancés.

## Profils d'activité
- **Commerce de détail** : boutique, alimentation, supérette, dépôt.
- **Restauration** : restaurant, bar, snack et service à table.
- **Mixte** : organisation qui combine vente au comptoir et restauration.

Le profil d'activité propose une configuration initiale. Il ne verrouille pas le logiciel : les modules peuvent être activés ou désactivés selon les droits et les besoins de l'organisation.

## Socle commun — première version
1. Organisation, établissements, utilisateurs et rôles.
2. Catalogue : produits, catégories, unités, codes-barres et prix.
3. Stocks : entrées, sorties, ajustements, inventaires et transferts.
4. Ventes : panier, remises autorisées, paiements, rendu monnaie, tickets et retours.
5. Caisse : ouverture, clôture, dépenses de caisse et écarts.
6. Clients, fournisseurs, achats et dettes.
7. Rapports journaliers : ventes, marges estimées, dépenses, stock et caisse.

## Extensions métier
### Commerce
- Vente rapide au comptoir et scan code-barres.
- Rayons, familles, tarifs et promotions.
- Réapprovisionnement et inventaires tournants.

### Restauration
- Tables et plans de salle.
- Commandes ouvertes et additions.
- Envoi des commandes en cuisine / bar.
- États de préparation et service.
- Division et regroupement d'addition, avec journal des changements.

### Institutions et entreprises
- Multi-sites, permissions avancées et piste d'audit renforcée.
- Exports comptables et rapports avancés.
- Module de facturation normalisée DGI, séparé de la facture commerciale ordinaire et activé uniquement après intégration officielle et homologation requise.

## Principes de conception
- Les ventes, paiements et mouvements de stock sont historisés.
- Les opérations confirmées ne sont pas effacées silencieusement : elles sont annulées ou compensées.
- Les montants sont stockés en Decimal, jamais en nombres flottants.
- Devise, fuseau horaire, langues et paramètres d'impression sont configurables par organisation.
- Les fonctions fiscales ne sont jamais simulées : aucun QR ou code DGI fictif.

## Priorité de livraison
1. Fiabiliser le socle catalogue / stock / caisse / vente.
2. Ajouter clients, fournisseurs, achats et dépenses.
3. Ajouter les flux restaurant (tables, commandes, cuisine).
4. Démontrer la synchronisation hybride sur réseau local et cloud.
5. Ajouter le module DGI après accès aux spécifications opérationnelles, environnement de test et processus d'homologation.
