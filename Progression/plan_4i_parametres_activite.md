# Lot 4I — Paramètres et Activité

Statut : livré le 2026-11-28

## Objectif

Livrer les deux derniers modules du groupe Système : les **paramètres de la
plateforme** (cahier §30, permissions `settings.read` / `settings.update`) et
le **journal d'activité** (cahier §37, permission `audit.read`). Les deux
entrées existent déjà dans la navigation, désactivées ; elles deviennent des
écrans réels, alimentés par le contrat `AdminRepository`.

## Périmètre

### Paramètres

- Lire et modifier l'identité de la plateforme : nom commercial, adresse
  électronique de contact, téléphone, adresse postale, ville et pays.
- Régler l'exploitation : délai de réponse promis (heures), seuil d'alerte
  des paiements en attente (heures), mode maintenance et son message.
- Régler les alertes opérationnelles : nouveau lead, paiement en attente,
  dépassement de budget, adresse de copie facultative.
- Une seule écriture atomique : le formulaire enregistre l'objet complet,
  validé par Zod et revérifié par le dépôt (`settings.update`).

### Activité

- Journal en lecture seule : date, acteur, action, entité, identifiant de la
  cible, résumé, adresse IP et différences avant/après.
- Filtres dans l'adresse : recherche, action, entité, période (24 h, 7 jours,
  30 jours).
- Groupement lisible par jour et détail dépliable, sans mutation possible.
- Les écritures des modules Paramètres et Utilisateurs alimentent le journal
  (rôle, révocation, réactivation, identité, paramètres). Les événements
  antérieurs sont des fixtures représentatives (publication, archivage,
  paiement, média, connexion).

## Hors périmètre

- Connecteurs externes (WhatsApp Business, Resend, CinetPay) : aucun service
  à interroger avant la Phase 6 ; les afficher sans test de connectivité
  serait un mensonge d'interface.
- Barèmes du simulateur et taux de conversion : aucune surface publique ne
  les consomme encore ; les figer maintenant créerait une vérité parallèle.
- Création, suppression ou export du journal : il est append-only et ne
  s'administre pas depuis l'écran.
- Pagination serveur : le mock rend tout, le service la recevra en Phase 6.

## Architecture

```text
domaine/parametres.ts          règles et libellés
domaine/activite.ts            filtres, tri et mesures du journal
schemas/parametres.ts          DTO et saisie strictes
schemas/activite.ts            événement, actions, entités, filtres
fixtures/parametres.ts         réglages de démonstration
fixtures/activite.ts           journal de démonstration
repositories/parametres-en-memoire.ts
repositories/journal-audit-en-memoire.ts
features/parametres/           capacités, formulaire, écran
features/activite/             capacités, filtres URL, barre, liste, écran
```

Le magasin `UtilisateursEnMemoire` gagne un callback d'écriture facultatif :
le dépôt mock y branche le journal, sans que les tests unitaires du magasin
aient à connaître l'audit. Un callback absent ne change rien au comportement.

## Contrat du dépôt

```ts
lireParametres(): Promise<ParametresPlateforme>;
enregistrerParametres(saisie: SaisieParametres): Promise<ParametresPlateforme>;
listerActivite(): Promise<EvenementAudit[]>;
```

`lireParametres` exige `settings.read`, `enregistrerParametres` exige
`settings.update` et `listerActivite` exige `audit.read`. Un refus est un
`FORBIDDEN`, une saisie invalide un `VALIDATION_ERROR`.

## Règles structurantes

- **Un seul objet de paramètres** : pas de clés libres. Le schéma ferme les
  champs ; un champ inconnu est refusé, pas ignoré.
- **La maintenance exige un message** : cocher le mode sans dire pourquoi
  laisserait le site public muet. Le message est borné et obligatoire.
- **Le téléphone est normalisé** au stockage, comme dans l'annuaire.
- **Aucune donnée financière** dans les paramètres : les montants restent
  dans les modules qui les calculent.
- **Le journal ne se modifie pas** : aucune méthode de mise à jour ou de
  suppression, tri décroissant, copie à la lecture.
- **La période est calculée à l'affichage** : le domaine reçoit `maintenant`
  en paramètre, ce qui rend les tests déterministes.
- **Le journal est signé** : l'acteur vient de la session, jamais du
  formulaire ; l'écran ne propose aucun choix d'auteur.

## Tests prévus

- Domaine : validité d'un téléphone, comparaison de brouillon, filtres
  d'activité (recherche, action, entité, période), tri, mesures.
- Schémas : champs requis, maintenance cohérente, e-mail de copie, événement
  strict, JSON avant/après.
- Magasins : permissions, validation, horodatage, copie, ordre du journal,
  callback d'audit des utilisateurs.
- Écrans : chargement, lecture, modification, erreurs de champ, annonce,
  permission refusée, filtres URL, détail, états vides.
- Routeur et navigation : les deux entrées sont actives et leurs routes
  rendent les écrans.

## Critères de sortie

- `npm test`, `npm run typecheck`, `npm run lint`, `npm run build` verts
  dans `apps/admin` ; suite racine et `typecheck` racine verts.
- Aucune régression sur les lots précédents.
- `etat_backoffice.md` §17 et `evolution_backoffice.md` tranche 26 mis à jour
  avec les nombres réels.

## Vérifications

```bash
cd apps/admin && npm test
cd apps/admin && npm run typecheck
cd apps/admin && npm run lint
cd apps/admin && npm run build
cd ../.. && npx vitest run
npm run typecheck
```

## Résultat

- Suite admin : **1729 tests verts (189 fichiers)**, dont **69 tests** pour ce
  lot et deux tests de routeur ajoutés aux tests existants.
- Suite racine : **356 tests verts (75 fichiers)** ; `tsc` racine sans erreur.
- `npm run typecheck`, `npm run lint` et `npm run build` admin : 0 erreur.
  Le lint racine conserve six avertissements `no-console` antérieurs dans
  `scripts/` ; le build conserve l'alerte de chunk supérieure à 500 Ko.
- Les deux entrées Système sont actives et leurs routes rendent les écrans.
- Le message de maintenance saisi puis masqué est écarté de la charge utile :
  un champ caché ne peut plus bloquer l'enregistrement.
- La barre latérale garde le sceau et le profil fixes ; seule la liste des
  groupes défile, y compris sur un écran de 800 px de haut.
