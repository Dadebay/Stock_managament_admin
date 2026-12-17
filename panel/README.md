# Kümüş Stock Admin (Vue)

Vue 3 version of the admin panel. The Flutter panel in the repository root is unchanged.

The server shows this panel. `deploy/deploy_panel.sh` publishes it; `deploy/deploy_web.sh` would replace it with the Flutter one.

```bash
npm install
npm run mock       # fake API on :5960, sign in with admin/admin or worker/worker
npm run dev:mock   # panel on :5173 against the fake API
npm run dev        # panel against the real API
npm test
npm run build      # type check + build into dist/
```

- `VITE_API_ORIGIN` sets the API address at build time (see `.env.example`). Never put secrets in it.
- `dist/` is plain static files with `#/` addresses, so the web server needs no rewrite rule and any folder works.
- The panel only hides admin pages. Permissions have to be enforced by the API.
