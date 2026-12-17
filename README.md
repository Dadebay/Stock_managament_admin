# Kümüş Stock Admin

The web panel Kümüş staff use for orders, clients, expenses, products, purchases and reports, in Turkmen and Russian. It is a Vue 3 + TypeScript app in [`panel/`](panel). The backend is a separate Django project and is not in this repository; it enforces permissions and all financial values.

The earlier Flutter Web panel is kept on the [`flutter`](../../tree/flutter) branch.

## Run locally

```sh
cd panel
npm ci
npm run mock       # sample API on port 5960, sign in with admin / admin
npm run dev:mock   # the panel on port 5173, in a second terminal
```

## Check and build

```sh
cd panel
npm test
npm run build
```

The API address is compiled into the build from `VITE_API_ORIGIN` (default `http://216.250.11.255:9000`). It is public, never use it for secrets.

## Publish

`./deploy/deploy_panel.sh` tests, builds and uploads to the live site. See [deploy/README.md](deploy/README.md).

The site and the API answer over plain HTTP, so passwords travel unencrypted until HTTPS is set up.
