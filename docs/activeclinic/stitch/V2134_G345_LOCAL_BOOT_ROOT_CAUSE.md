# G345 local boot root cause

## What failed in G344

`node index.js` was started on `127.0.0.1:4194` against `getpro_v13_e2e_g78d2301`. The process logged the correct database, printed `GetPro listening on 127.0.0.1:4194`, then exited with:

`Startup error: relation "public.tenants" does not exist`

## Cause

`index.js` only loads `server.js`. With no `PLATFORM_DEPLOYMENT_CODE`, `resolveDeploymentConfiguration()` returns `runtimeMode: null`. `server.js` then loads `server.legacy.js`. That legacy bootstrap queries `public.tenants`.

The isolated database does not have `public.tenants`. That is expected. V5 foundation mode lists `createAttachTenantByHost / public.tenants` as a skipped legacy module, and migration tests assert that foundation startup must not create that table.

The connection target was already correct (`127.0.0.1:55432` / `getpro_v13_e2e_g78d2301`). This was not a wrong database, a wrong `search_path`, or a missing foundation table.

## Working browser path

ActiveClinic browser runs start `scripts/ci/observe-v13-local-server.cjs`, which starts `server.js` only after the isolation guard. The testing profile `moovex-platform-testing` has `runtimeMode: v5-foundation` and `productSelection: hostname`. That path uses the platform runtime and does not query `public.tenants`.

G344 omitted `PLATFORM_DEPLOYMENT_CODE` and `DATABASE_IDENTITY_EXPECTED`. The first profiled attempt stopped with `DATABASE_IDENTITY_EXPECTED is required for moovex-platform-testing (expected moovex-platform-v7)`.

## Repair

No application source was changed. No `public.tenants` table was created. The local process was started as `node server.js` with:

- `PLATFORM_DEPLOYMENT_CODE=moovex-platform-testing`
- `DATABASE_IDENTITY_EXPECTED=moovex-platform-v7`
- `HOST=127.0.0.1`
- `PORT=4195`
- isolation flags for `getpro_v13_e2e_g78d2301` only

The log then showed platform identity `moovex-platform-v7` and `platform runtime listening on 127.0.0.1:4195`. `GET /healthz` returned 200.
