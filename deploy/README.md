# Deployment

The panel is served by nginx (`/etc/nginx/sites-available/webstock`) from `/home/ubuntu/web` on `216.250.11.255`.

```sh
./deploy/deploy_panel.sh
```

It stops at the first failed test or build step. Files get a new name in every build and `index.html` is uploaded last, so a panel that is open in a browser keeps working. Older files stay on the server.

With a VPN on, reach the server through the real network card (`ifconfig` shows its name):

```sh
STOCK_SSH="ssh -B en0" ./deploy/deploy_panel.sh
```

To publish elsewhere, set `STOCK_SSH_TARGET` and `STOCK_REMOTE_DIR`.

nginx needs `gzip_static on;`, and `location = /index.html { expires -1; }` so browsers always ask for the newest build.

## Going back

Check out an older commit and run the script again. For the Flutter panel use the `flutter` branch and its `deploy/deploy_web.sh`.

## Database backup

The server copies the database every night with `~/backups/daily.sh` (cron) and keeps the last 7 copies in `~/backups/daily`. To restore one: `pg_restore --clean --if-exists -d kumush <file>`.
