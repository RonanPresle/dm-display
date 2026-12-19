# {{WORLD_TITLE}}

## Récapitulatif et introduction

- **Pitch** : _Résumé en une ou deux phrases de l'aventure ou de l'arc narratif._
- **Thème et ton** : _Ex. enquête sombre, exploration héroïque, survie tendue._
- **Point de départ** : _Situation initiale des PJ au début de la session._

## Description du monde

- **Cadre général** : _Géographie, époque, atmosphère visuelle et sonore._
- **Factions et pouvoirs** : _Groupes influents, tensions politiques ou sociales._
- **Particularités d'univers** : _Magie, technologie, lois ou tabous importants._

## Enjeux et objectifs

- **Objectif principal** : _Ce que les PJ cherchent à accomplir ou empêcher._
- **Menace / Compte à rebours** : _Ce qui se produit si les PJ n'interviennent pas._
- **Conséquences** : _Impact durable en cas de réussite, de compromis ou d'échec._

## Teaser / Accroche

> _Texte d'ambiance court à lire à voix haute aux joueurs pour lancer la partie._

## Scènes et actes

### Acte I — Mise en place

- **Déclencheur** : _Événement qui met les PJ en mouvement._
- **Indices / Pistes** : _Informations accessibles pour orienter la suite._
- **Transition** : _Comment basculer vers l'Acte II._

### Acte II — Développement

- **Complications** : _Rebondissements, fausses pistes ou dilemmes._
- **Scènes clés** : _Enquête, négociation, infiltration ou voyage._
- **Montée en tension** : _Révélation majeure avant le final._

### Acte III — Climax et dénouement

- **Confrontation finale** : _Lieu, opposition et enjeu décisif._
- **Résolutions possibles** : _Issues selon les choix des PJ et ouvertures pour la suite._

## Lieux

> _Citer une illustration du catalogue avec `[[illustrations:<id>]]` ou `[[illustrations:<id>|texte]]`._

- **Lieu 1** : _Ambiance, détails sensoriels, points d'intérêt et dangers._
- **Lieu 2** : _Ambiance, détails sensoriels, points d'intérêt et secrets._

## PNJ clés

> _Citer un PNJ du monde (`npcs/<nom>.json`) avec `[[npcs:<nom>]]` ou `[[npcs:<nom>|texte]]` : sa fiche apparaît dans la colonne Références._

| PNJ          | Rôle / Faction                  | Motivation              | Secret / Accroche                        |
| ------------ | ------------------------------- | ----------------------- | ---------------------------------------- |
| _Nom du PNJ_ | _Allié, contact ou antagoniste_ | _Ce qu'il veut obtenir_ | _Information cachée ou lien avec les PJ_ |

## Obstacles et rencontres

- **Rencontre sociale** : _Interlocuteur, objectif, levier de négociation, alternative._
- **Défi ou piège** : _Nature de l'obstacle, indices préalables, conséquences d'un échec._
- **Rencontre de combat** : _Adversaires (`npcs/*.json`), terrain, objectif autre que l'élimination._

## TODOs

- [ ] Compléter les fiches PNJ dans `npcs/` et valider avec `pnpm validate:data "<DATA_DIR>/worlds/<monde>/npcs"`
- [ ] Ajouter les portraits et illustrations dans `images/`
- [ ] Finaliser les indices clés et aides de jeu
- [ ] Relire le rythme des scènes et le compte à rebours
