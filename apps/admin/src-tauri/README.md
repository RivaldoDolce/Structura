# Shell Tauri du back-office — notice d'intégration

> Tranche 30 de `Progression/plan_backoffice.md`. Le code Rust et le pont
> TypeScript sont écrits ; les suites n'ont pas encore été relancées faute
> d'espace disque. Voir « Prochaines commandes ».

## Ce que fait le shell

| Module | Rôle |
|---|---|
| `configuration.rs` | Lit `STRUCTURA_API_URL`, `STRUCTURA_SUPABASE_URL` et `STRUCTURA_SUPABASE_PUBLISHABLE_KEY` compilées par `build.rs`, refuse toute origine ambiguë, connaît les origines de navigation autorisées |
| `stockage_secret.rs` | Jeton de rafraîchissement dans le trousseau du système (Keychain, Credential Manager, Secret Service, keyutils) |
| `transport.rs` | `reqwest` en TLS Rust, sans redirection, sans proxy implicite, corps borné à 2 Mo |
| `authentification.rs` | Mot de passe, challenge TOTP plafonné à cinq essais, rotation du refresh, bootstrap, déconnexion locale prioritaire |
| `api_admin.rs` | Passerelle `/api/…` authentifiée : méthode, chemin, idempotence et corps validés, une seule relance après 401 |
| `commandes.rs` | Huit commandes IPC, aucune ne rend un jeton |
| `securite.rs` | Fenêtre unique, navigation restreinte aux origines internes, nouvelles fenêtres refusées |
| `pont.ts` / `session.ts` / `index.ts` | Pont TypeScript, sans import direct de `@tauri-apps/api` ailleurs |

## Frontières

- Le WebView ne reçoit **jamais** `access_token`, `refresh_token`, ni secret.
- L'API reste seule juge des droits : le shell n'accorde aucun pouvoir
  implicite et n'interprète pas les rôles.
- Aucun accès Prisma, R2, `service_role` ou clé serveur n'existe dans ce crate.
- `tauri.conf.json` : CSP stricte, `withGlobalTauri: false`, protocole d'assets
  désactivé, `freezePrototype`, fenêtres statiques vides (construites par le
  Rust), bundle sans devtools hors développement.
- `capabilities/default.json` : `core:default` plus les huit autorisations
  générées par `build.rs` (`AppManifest::commands`).
- `vite.config.ts` : `envPrefix` restreint à `VITE_`, `strictPort` pour que
  l'URL de développement de `tauri.conf.json` reste exacte.

## Préparation

```bash
cd apps/admin
cp .env.example .env        # puis renseigner les trois STRUCTURA_*
npm install
```

`tauri.conf.json` pointe sur `../dist` : `npm run build` doit avoir produit le
bundle avant `tauri build`.

## Prochaines commandes (à lancer avec de l'espace libre)

```bash
cd apps/admin
npm run typecheck           # ponts TypeScript
npm run lint
npx vitest run src-tauri    # pont, session et garde-fous de configuration
npm run build               # bundle Vite sans sourcemap

cd src-tauri
cargo fmt --check
cargo clippy --all-targets -- -D warnings
cargo test
cargo build                 # vérifie la génération ACL et le lien GTK/WebKit
```

Le premier `cargo build` reconstruit `target/` (environ 3,5 Go). Pour ne pas
recréer cet espace, lancer ensuite `cargo clean` avant un `tauri build`.

## Limites connues

- `npm run tauri dev` suppose que le serveur Vite écoute sur `5173` ; le port
  est désormais fixe.
- L'écran de connexion du front n'est pas encore branché sur `session.ts` :
  c'est la tranche suivante, une fois la compilation validée.
- L'updater automatique n'est pas activé : il exigera des artefacts signés et
  une clé publique dans la configuration.
