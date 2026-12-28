# Self-host StarMint

Use a single Linux host with Docker Engine and the Compose plugin. SQLite and rate counters assume one application process. Back up the volume and keep the database outside the web root.

## Local smoke test

Run from the repository root. Each command uses the same Compose project name so upgrades reuse its volume.

```sh
docker compose -p starmint up --build --wait
curl -fsS http://127.0.0.1:3000/api/health
docker compose -p starmint ps
```

Expect `{"ok":true}`. Open [the local site](http://127.0.0.1:3000/). The container runs as the unprivileged Node user. The only writable application path is the named volume mounted at `/data`.

## Publish with HTTPS

1. Point a domain at the host and provision a valid TLS certificate. Choose a free loopback port. Save the following settings in an untracked `.env` file, substituting your own domain.

```dotenv
APP_ORIGIN=https://market.example.com
BIND_PORT=3000
TRUST_PROXY=1
```

2. Run `docker compose -p starmint up --build --wait` again. Verify the loopback health check. The origin must exactly match the public URL, including any nonstandard port, with no path. An HTTPS origin enables Secure cookies. Direct Node deployments use `HOST`, `PORT` and `DB_PATH` instead of the Compose port mapping and volume.
3. The server uses `APP_ORIGIN` for share links and preview images. The `?lang=en`, `?lang=zh-CN`, `?lang=ja` and `?lang=ko` links carry localized metadata. For a fork, update the GitHub links in `public/app.js` and `public/home.js` before building. Back up your current proxy configuration outside all enabled configuration directories. Add a dedicated virtual host like this one. Adjust the certificate paths to match your provider.

```nginx
server {
    listen 80;
    server_name market.example.com;
    return 308 https://market.example.com$request_uri;
}

server {
    listen 443 ssl;
    server_name market.example.com;
    ssl_certificate /etc/letsencrypt/live/market.example.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/market.example.com/privkey.pem;
    location / {
        client_max_body_size 40k;
        proxy_pass http://127.0.0.1:3000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

4. Keep the certificate issuer's challenge route if required. Run `nginx -t` before reloading Nginx. Check `curl -fsS https://market.example.com/api/health`, TLS, language switching and the two directories from outside the host. Verify staging sign-in and write requests against the intended origin before inviting users.

Keep the app port private. Enable `TRUST_PROXY=1` only behind a proxy that **overwrites** `X-Real-IP`. The app accepts same-origin JSON writes up to 32 KiB. Default per-IP limits are 10 registrations and 30 logins per 15 minutes, 600 reads and 120 writes per minute. Sessions expire after 14 days. Directory search covers up to 500 real entries in each directory. Plan for moderation and recovery before admitting a large community.

## Backup, rollback and updates

Save the running commit ID with `git rev-parse HEAD`. For a consistent offline snapshot, stop writes first. The following example is for the Compose service above. Keep backups private and move them to encrypted storage outside the repository.

```sh
set -eu
umask 077
archive="$HOME/starmint-$(date -u +%Y%m%dT%H%M%SZ).tar"
docker compose -p starmint stop marketplace
docker compose -p starmint run --rm --no-deps -T marketplace tar -C /data -cf - . > "$archive"
tar -tf "$archive"
docker compose -p starmint start marketplace
```

Test restores on an isolated host or an empty, separate volume. Restore the entire data directory, including any SQLite sidecar files, with the Node user's ownership. Never use `down -v` on data you intend to keep. For upgrades, test the new revision using a copy of the snapshot first, then rebuild using the same project name. If validation fails, restore the previous proxy configuration and reload after `nginx -t`. Keep the failed volume intact. Bring up the prior revision against compatible data or restore the snapshot to a fresh volume before switching back. Reconcile any writes since the snapshot.
