# Plan — Projection publique (site public lit l'admin)

> Objectif : le site Next.js (`src/app/(public)`) lit les données de l'admin
> (sections, catégories, plans, ébénisterie, immobilier, portfolio) au lieu
> des données statiques de `src/frontend/data/`.
> Contrainte : pas encore de backend API (Phase 6). On utilise un magasin en
> mémoire partagé côté Next.js, interchangeable plus tard par des routes API.
> TDD : tests écrits avant implémentation.

## 1. Périmètre

| Bloc | Contenu |
|------|---------|
| Magasin partagé | `src/lib/data/magasin-public.ts` — lectures seules des sections, catégories, plans, biens, projets |
| Routes API (optionnel) | `src/app/api/sections`, `src/app/api/plans`, etc. — servant le magasin |
| Pages publiques | `src/app/(public)/plans/[slug]`, `src/app/(public)/immobilier/[slug]`, etc. |
| Données statiques à remplacer | `src/frontend/data/plans.ts`, `src/frontend/data/portfolio.ts`, etc. |
| Tests | Vitest sur le magasin + tests d'intégration sur les pages |

## 2. Architecture

Le site public importe un magasin en mémoire (`MagasinPublic`) qui expose les mêmes types que l'admin (`SectionMetier`, `Plan`, `BienImmobilier`, `ProjetPortfolio`, `Contenu`). Les fixtures sont importées depuis `apps/admin/src/fixtures/` via un lien ou dupliquées.

Principe : une seule source de vérité pour les données de démo. Le magasin est en lecture seule côté public (pas d'API d'écriture).

## 3. Définition of Done

- [ ] Plan écrit et validé
- [ ] Tests écrits avant implémentation (TDD)
- [ ] Magasin public avec lectures seules : sections, catégories, plans, biens, projets, contenus
- [ ] Pages publiques mises à jour pour lire depuis le magasin (plans, immobilier, ebenisterie, portfolio)
- [ ] `tsc` racine : 0 erreur
- [ ] `npm test` (suite racine) : tous les tests verts
- [ ] `etat_frontend.md` et `evolution_frontend.md` mis à jour
