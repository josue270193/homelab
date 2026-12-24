# homelab

Self-hosted Docker stack. Developed on a MacBook (arm64), runs 24/7 on a CachyOS PC (amd64),
published to the internet through Cloudflare Tunnel → Traefik v3 (no open router ports).

> **Canonical repo:** <https://git.josuedev.dpdns.org/josue/homelab> (self-hosted Forgejo): code,
> issues and PRs live there. The GitHub repo is a read-only push mirror kept for links; issues and
> PRs opened on GitHub are not read.

```
Internet ──> Cloudflare (DNS, TLS, Access)
               │  outbound tunnel
               ▼
         cloudflared ──> Traefik (routes from Docker labels) ──> services
         internal network only: postgres, docker-socket-proxy
```

## Quick links

Local links work on the PC itself (Traefik on `127.0.0.1:80`; `*.localhost` resolves to it without
any hosts file). Tailscale links work from any device on your tailnet (`<tailnet>` = your tailnet
name, e.g. `homelab-db.tail1234.ts.net`).

| Service | Public (internet) | Local (on the PC) | Tailscale |
|---|---|---|---|
| Portfolio | <https://josuedev.dpdns.org> | <http://portfolio.localhost> | |
| API health | <https://api.josuedev.dpdns.org/actuator/health> | <http://api.localhost/actuator/health> | |
| Forgejo (git) | <https://git.josuedev.dpdns.org> | <http://git.localhost> | `ssh://git@homelab-db.<tailnet>.ts.net/<owner>/<repo>.git` |
| whoami (test) | <https://whoami.josuedev.dpdns.org> | <http://whoami.localhost> | |
| Traefik dashboard | (never public) | <http://traefik.localhost/dashboard/> | `http://homelab-db.<tailnet>.ts.net:8080/dashboard/` |
| Dockge | (never public) | <http://dockge.localhost> | `http://homelab-db.<tailnet>.ts.net:5001` |
| Uptime Kuma | (never public) | <http://status.localhost> | `http://homelab-db.<tailnet>.ts.net:3001` |
| Postgres | (never public) | (no host port) | `homelab-db.<tailnet>.ts.net:5432` |
| Files (OpenCloud) | (never public) | | <https://files.josuedev.dpdns.org> (tailnet only, [docs/files.md](docs/files.md)) |
| Photos (Immich) | (never public) | | <https://photos.josuedev.dpdns.org> (tailnet only, [docs/photos.md](docs/photos.md)) |

On the Mac (dev), local links need `:8880`: `http://portfolio.localhost:8880`.

## Docs

- [ROADMAP.md](ROADMAP.md) – epics, issues and acceptance criteria.
- [CLAUDE.md](CLAUDE.md) – working agreement for Claude Code (branching, rules).
- [docs/mcp.md](docs/mcp.md) – MCP servers for Claude Code (GitHub, Firefox/Zen) and the `GITHUB_PAT` they need; vendored agent skills (`gt`, Safari).
- [docs/network.md](docs/network.md) – home network check: IPv4 is behind CGNAT, hence Cloudflare Tunnel.
- [docs/forgejo.md](docs/forgejo.md) – Forgejo (self-hosted git, E10): first admin, SSH over Tailscale, backups, limits.
- [docs/files.md](docs/files.md) – Files: OpenCloud + Euro-Office (E10), tailnet only; Android/desktop setup, backups.
- [docs/photos.md](docs/photos.md) – Photos: Immich (E10), tailnet only; phone backup, disk usage alert, moving the library.
- [docs/tunnel.md](docs/tunnel.md) – Cloudflare Tunnel `homelab` (CLI-managed, routes in `cloudflared/config.yml`).
- [docs/host.md](docs/host.md) – CachyOS production PC: Docker + Compose install, enabled on boot.
- [docs/writeup.md](docs/writeup.md) – write-up: self-hosting Java + AI projects behind CGNAT with Docker, Traefik and Cloudflare Tunnel.
- [docs/domain.md](docs/domain.md) – `josuedev.dpdns.org` on Cloudflare: nameservers, **manual renewal before 2027-11-02**.
- [apps/api](apps/api/README.md) – Spring Boot API (Java 21): build, run, image layout.
- [apps/portfolio](apps/portfolio/README.md) – portfolio website (Next.js), epic E9.
- Work is tracked in [Forgejo issues](https://git.josuedev.dpdns.org/josue/homelab/issues):
  `gt issue list`. Everything up to #132 was imported from GitHub with its numbers (#120).
- The old [GitHub project board](https://github.com/users/josue270193/projects/2) and
  `./create-issues.sh` (uses `gh`) are from before the move and are no longer updated.

## Getting started

Prerequisites on the Mac and the PC: the [`gt` CLI](https://gitea.com/gitea/cli) (works with
Forgejo) logged in with a Forgejo access token (`write:repository`, `write:issue`), your SSH key in
Forgejo (**Settings → SSH / GPG keys**), and your GPG key there too, because `main` only accepts
signed commits:

```bash
gt auth login            # host https://git.josuedev.dpdns.org, paste the token
gt issue list            # should list the repo's issues
git config commit.gpgsign true
```

Docker runtime on the Mac: **Docker Desktop** (Compose v2 plugin and buildx included; free for
personal use). It runs amd64 images under emulation, so both target architectures can be tested locally:

```bash
docker compose version                                   # Docker Compose version v5.x
docker run --rm --platform linux/amd64 alpine:3.20 uname -m   # x86_64
docker run --rm --platform linux/arm64 alpine:3.20 uname -m   # aarch64
```

Then:

```bash
# SSH over Tailscale (see docs/forgejo.md)
git clone ssh://git@homelab-db.<tailnet>.ts.net/josue/homelab.git
cd homelab
cp .env.example .env   # fill in real values; .env is git-ignored
# set a real POSTGRES_PASSWORD, e.g.:
sed -i '' "s/^POSTGRES_PASSWORD=.*/POSTGRES_PASSWORD=$(openssl rand -hex 24)/" .env
```

`.env` is required: without `POSTGRES_PASSWORD`, `docker compose` refuses to run.

The Compose stack lives in `compose.yaml` (services are added through epic E1, see ROADMAP.md):

```bash
docker compose config   # validate
docker compose up -d
```

### Public vs local

> Local URLs in this README use port 80 (the PC, production). On the Mac, `TRAEFIK_HTTP_PORT=8880`
> (CryptoMate owns `:80`), so add `:8880`, e.g. `http://whoami.localhost:8880`.

| URL | Reachable from | Entry |
|---|---|---|
| `https://whoami.josuedev.dpdns.org` | internet (Cloudflare Tunnel) | Traefik entrypoint `public` |
| `https://api.josuedev.dpdns.org/actuator/health` | internet (Cloudflare Tunnel) | Traefik entrypoint `public` |
| `https://josuedev.dpdns.org` (portfolio; `www.` → 301 to it) | internet (Cloudflare Tunnel) | Traefik entrypoint `public` |
| `https://git.josuedev.dpdns.org` (Forgejo) | internet (Cloudflare Tunnel) | Traefik entrypoint `public` |
| `http://<name>.localhost:${TRAEFIK_HTTP_PORT}` | this machine only | Traefik entrypoint `web` |

Only routers on `public` are on the internet; admin UIs stay local (details in [docs/tunnel.md](docs/tunnel.md)).

### Dev (Mac) vs production (PC)

| | Mac (dev) | CachyOS PC (prod) |
|---|---|---|
| Files loaded | `compose.yaml` + `compose.override.yaml` (automatic) | `compose.yaml` only |
| How | default | `COMPOSE_FILE=compose.yaml` in that machine's `.env` |
| `api` image | built from `apps/api` → `homelab-api:dev` | pulled from `git.<domain>/josue/homelab-api:${API_TAG:-latest}` (Forgejo registry) |
| `portfolio` image | built from `apps/portfolio` → `homelab-portfolio:dev` | pulled from `git.<domain>/josue/homelab-portfolio:${PORTFOLIO_TAG:-latest}` |

```bash
# Mac: rebuild and restart the API after a code change
docker compose up -d --build api

# PC: deploy what is on main and what CI published (see "Deploy" below)
scripts/deploy.sh

# Check which mode you're in
docker compose config --format json | grep -q '"build"' && echo dev || echo prod
```

`compose.override.yaml` is committed, so forgetting `COMPOSE_FILE` on the PC means it builds from
source instead of running the CI-tested image.

### Deploy (PC)

After a PR merges to `main` **and** its image workflow (`api-image` / `portfolio-image`) has
finished publishing to the Forgejo registry, run on the PC:

```bash
scripts/deploy.sh            # git pull --ff-only origin main, compose pull, up -d --wait, prune dangling images
scripts/deploy.sh --no-pull  # same without git, e.g. after changing .env
```

It refuses to run unless the checkout is on `main` (override: `DEPLOY_BRANCH`), has no uncommitted
changes to tracked files, is in prod mode (no `build`), and `origin` is Forgejo (never the GitHub
mirror). The whole path PR → CI → registry → deploy runs without GitHub (#122,
[docs/forgejo.md](docs/forgejo.md#deploying-without-github-122)). Only containers whose image or config
changed are recreated. It exits non-zero and prints `docker compose ps` if anything is not healthy
within 180 s (`DEPLOY_TIMEOUT`). To pin a build instead of `latest`, set `API_TAG` /
`PORTFOLIO_TAG=sha-<short sha>` in `.env` and run `scripts/deploy.sh --no-pull`.

Chosen over Watchtower: Watchtower needs the raw Docker socket (we only expose it through
docker-socket-proxy) and would update containers without a matching git change.

The **portfolio** doesn't need this step for image-only changes: CI deploys it after publishing
(#151), via `scripts/deploy-portfolio.sh` behind a restricted SSH key
([setup](docs/forgejo.md#portfolio-auto-deploy-151)). Run `scripts/deploy.sh` when the change also
touches `compose.yaml` or `.env`.

The **IG DM tester** (own repo, Dockge stack) deploys itself the same way via
`scripts/deploy-ig-dm-tester.sh` (#167, [setup](docs/forgejo.md#ig-dm-tester-auto-deploy-167)).

## Networks

| Network    | Purpose                                              | Internet egress |
|------------|------------------------------------------------------|-----------------|
| `proxy`    | Traefik and every service it routes to               | yes             |
| `internal` | Databases, docker-socket-proxy (`internal: true`)    | **no**          |

- Both have fixed names, so other stacks (Dockge, `services/*`) join them with `external: true`.
- A service on `internal` only cannot reach the internet. If it needs to (e.g. an API calling
  external APIs), it also joins `proxy`; add that on purpose, not by default.

## Services

| Service               | Network    | Notes |
|-----------------------|------------|-------|
| `traefik`             | `proxy`, `internal` | Reverse proxy, entrypoint `web` (:80) published on `127.0.0.1` only. Dashboard at <http://traefik.localhost/dashboard/> (no auth, so loopback only; Cloudflare Access in #16). Reads Docker via `docker-socket-proxy`, never the socket. `exposedbydefault=false`: a container is routed only with `traefik.enable=true`. Entrypoint `tailnet` (:443, not published) serves tailnet-only HTTPS with Let's Encrypt DNS-01 certs ([docs/files.md](docs/files.md)). |
| `dockge`              | `proxy`    | Stack manager UI at <http://dockge.localhost> (`louislam/dockge:1.5.0`). Manages the stacks in `services/`. Mounts the raw Docker socket (exception, see below). |
| `api`                 | `proxy`, `internal` | Spring Boot API ([apps/api](apps/api/README.md)). Forgejo registry image in prod, built locally on the Mac (see Dev vs production). Uses Postgres (`internal`), Flyway migrates on start. Public at `https://api.<domain>`, local at `api.localhost`. |
| `portfolio`           | `proxy`    | Next.js portfolio ([apps/portfolio](apps/portfolio/README.md)). Forgejo registry image in prod, built locally on the Mac. Public at the apex `https://<domain>` (`www.` redirects there), local at <http://portfolio.localhost>. |
| `cloudflared`         | `proxy`    | Cloudflare Tunnel connector (`cloudflare/cloudflared:2026.10.4`), outbound only. Routes in `cloudflared/config.yml`; see [docs/tunnel.md](docs/tunnel.md). |
| `uptime-kuma`         | `proxy`    | Uptime monitoring at <http://status.localhost> (`louislam/uptime-kuma:2.5.8-slim-rootless`). Monitors and notifications are configured in its UI (see Monitoring). |
| `whoami`              | `proxy`    | Test service at <http://whoami.localhost>; echoes the request. Route defined only by its labels (`traefik.enable`, router rule, service port). |
| `postgres`            | `internal` | Shared Postgres 18 for every app: Immich's image (`ghcr.io/immich-app/postgres:18-vectorchord1.1.1-pgvector0.8.7`, official Postgres + VectorChord/pgvector, [docs/photos.md](docs/photos.md#shared-postgres-and-redis)). No published ports, no internet egress. Named volume `postgres18-data`, `pg_isready` healthcheck. Password required from `.env`. See below. |
| `redis`               | `internal` | Shared Valkey (`valkey/valkey:9.2.1-alpine3.24`), one DB number per app (0 = Immich). Volume `redis-data`. |
| `postgres-backup`     | `internal` | Daily `pg_dump` of every app DB (`BACKUP_DATABASES`: homelab, forgejo, immich) to `./backups/postgres`, 7-day retention. See below. |
| `forgejo-db-init`     | `internal` | One-shot: creates the `forgejo` role + DB on Postgres ([`scripts/pg-create-db.sh`](scripts/pg-create-db.sh), idempotent), then exits. |
| `forgejo`             | `proxy`, `internal` | Self-hosted git ([docs/forgejo.md](docs/forgejo.md), `codeberg.org/forgejo/forgejo:17.0.1-rootless`). Public at `https://git.<domain>`, local at `git.localhost`; SSH only over Tailscale. Registration disabled. |
| `opencloud`           | `proxy`    | File storage + sync ([docs/files.md](docs/files.md), `opencloudeu/opencloud-rolling:9.1.0`). Tailnet only at `https://files.<domain>` (Traefik entrypoint `tailnet`). No database. |
| `euro-office`         | `proxy`    | Office editor for OpenCloud (WOPI), `ghcr.io/euro-office/documentserver:v9.3.7-1`. Tailnet only at `https://office.<domain>`. Stateless. |
| `immich-server`       | `proxy`, `internal` | Photo/video backup ([docs/photos.md](docs/photos.md), `ghcr.io/immich-app/immich-server:v3.4.2`). Tailnet only at `https://photos.<domain>`. Library in `IMMICH_LIBRARY_DIR`. Video transcoding on the GPU (VAAPI, `/dev/dri/renderD128`). |
| `immich-machine-learning` | `proxy` | Faces + smart search for Immich (CPU). Egress only to download models; no route. |
| `immich-db-init`      | `internal` | One-shot: creates the `immich` role + DB and its extensions (`vchord`, `earthdistance`) on Postgres, then exits. |
| `disk-alert`          | `proxy`    | Every 5 min pushes disk usage of `/` and the photo library to an Uptime Kuma Push monitor; down at 80% ([docs/photos.md](docs/photos.md#disk-usage-alert)). |
| `tailscale`           | `internal`, `proxy` | Joins your tailnet as `homelab-db`; forwards only Postgres, the admin UIs and HTTPS for files and photos (see Private access). |
| `docker-socket-proxy` | `internal` | Read-only Docker API at `tcp://docker-socket-proxy:2375` for Traefik. Allows containers, networks, events, version, ping; denies everything else and all writes (HTTP 403). Socket mounted `:ro`, no published ports. |

Only `docker-socket-proxy` (read-only) and `dockge` (read-write, see below) mount
`/var/run/docker.sock`. If a new service needs another Docker API section, enable only that
variable on the proxy (see
[tecnativa/docker-socket-proxy](https://github.com/Tecnativa/docker-socket-proxy#grant-or-revoke-access-to-certain-api-sections)).

### Postgres

- Reachable only as `postgres:5432` from containers on `internal`; no host or LAN port.
- Data in the named volume `homelab_postgres18-data` (mounted at `/var/lib/postgresql/data`; the image keeps the cluster in `18/` under it).
  Until #124 it was `postgres:18.6-alpine3.24` on `homelab_postgres-data` (moved by dump + restore, old volume
  removed on 2026-11-28; [one-off move](docs/photos.md#one-off-moving-postgres-to-the-new-image-this-pr)).
- `POSTGRES_*` from `.env` are applied **only when the volume is first created**. Changing the
  password later in `.env` does nothing; change it inside the DB (`ALTER USER ...`) instead.
- Shell into it: `docker compose exec postgres psql -U homelab -d homelab`.

### Private access: DB and admin UIs (Tailscale)

The `tailscale` service joins your tailnet as **`homelab-db`** and forwards only these ports
([`tailscale/serve.json`](tailscale/serve.json), all "tailnet only"):

| URL / address (from any device on your tailnet) | Goes to | Login |
|---|---|---|
| `homelab-db.<tailnet>.ts.net:5432` | Postgres | DB password |
| `http://homelab-db.<tailnet>.ts.net:5001` | Dockge | Dockge account |
| `http://homelab-db.<tailnet>.ts.net:3001` | Uptime Kuma | Kuma account |
| `http://homelab-db.<tailnet>.ts.net:8080/dashboard/` | Traefik dashboard (entrypoint `admin`) | none: tailnet membership is the gate |
| `ssh://git@homelab-db.<tailnet>.ts.net/<owner>/<repo>.git` | Forgejo git over SSH (`forgejo:2222`) | your SSH key in Forgejo |
| `https://files.<domain>`, `https://office.<domain>` (port 443) | Traefik entrypoint `tailnet` → OpenCloud / Euro-Office ([docs/files.md](docs/files.md)) | OpenCloud account |
| `https://photos.<domain>` (port 443) | Traefik entrypoint `tailnet` → Immich ([docs/photos.md](docs/photos.md)) | Immich account |

None of these are published on the host, the LAN or the internet (the tunnel only reaches Traefik's
`public` entrypoint). Traffic is encrypted by WireGuard, so plain `http://` is fine here. This replaces
Cloudflare Access (#16), which needs a Zero Trust signup with a card.

Setup (once per machine):

1. Tailscale account (free Personal plan), Tailscale installed and logged in on the Mac.
2. Admin console → Settings → Keys → generate an auth key (not reusable, not ephemeral).
   Put it in `.env` as `TS_AUTHKEY=...` and keep `.env` private (`chmod 600 .env`).
   Without a key, the container waits and prints a login URL in `docker compose logs tailscale`.
3. `docker compose up -d tailscale`. State persists in `data/tailscale/` (git-ignored), so the key is
   only used on first login; you can revoke it afterwards.

Connect from the Mac with any client (DBeaver, pgAdmin, `psql`):
`host=homelab-db.<tailnet>.ts.net port=5432 user=homelab dbname=homelab` (password from `.env`).

Notes:
- Userspace mode forwards tailnet traffic to the container's `127.0.0.1`, so nothing else may listen
  there (that's why its healthcheck uses the CLI socket, not `TS_LOCAL_ADDR_PORT`).
- Tailscale's own `peerapi` port (random, e.g. 57019) is also reachable by your tailnet devices, as
  on every Tailscale node.
- Device keys expire (180 days by default). To avoid it, tag the device: define `tag:homelab` in the
  ACL and set `TS_EXTRA_ARGS=--advertise-tags=tag:homelab`. Optionally restrict the ACL to
  `homelab-db:5432`.
- Funnel (public exposure) is **not** enabled. Never enable it for the DB.

### Postgres backups

`postgres-backup` runs [`scripts/pg-backup.sh`](scripts/pg-backup.sh) in the same Postgres image:
one `pg_dump -Fc` per day at `BACKUP_TIME` (default 03:00, `TZ` from `.env`) into
`./backups/postgres/` (git-ignored), deleting dumps older than `BACKUP_KEEP_DAYS` (default 7).
A failed dump leaves no file and is logged as `backup FAILED`; the container turns **unhealthy**
when the last successful dump is older than 26 h.

```bash
docker compose logs postgres-backup                          # schedule + results
docker compose exec postgres-backup sh /pg-backup.sh --once  # backup now
ls -lh backups/postgres/
```

**Restore** (tested: 1000/1000 rows recovered into a fresh DB). Restore into a new DB first, check it,
then swap. Never restore over the live DB blindly:

```bash
DUMP=homelab-YYYYmmdd-HHMMSS.dump                       # pick one from backups/postgres/
docker compose exec postgres createdb -U homelab homelab_restore
docker compose exec postgres-backup pg_restore -d homelab_restore --no-owner /backups/$DUMP
docker compose exec postgres psql -U homelab -d homelab_restore -c '\dt'   # check
```

To replace the live DB with it: stop the apps using it, then in `psql -U homelab -d postgres`:
`DROP DATABASE homelab; ALTER DATABASE homelab_restore RENAME TO homelab;`

Backups live on the same disk as the DB, so they protect against mistakes, not disk loss
(off-site copies are in "Later" in ROADMAP.md).

Notes:
- Traefik ignores a container until its healthcheck passes; a labeled service with a healthcheck
  returns 404 while `health: starting`.
- Traefik listens on `127.0.0.1:${TRAEFIK_HTTP_PORT:-80}`. If another local stack uses :80, set e.g.
  `TRAEFIK_HTTP_PORT=8880` in `.env` and open `http://whoami.localhost:8880` (the tunnel is unaffected).

### Restart and health policy

Every service has `restart: unless-stopped` (comes back after a crash or reboot, but not after
`docker compose stop` / `docker kill`) and a health check:

| Service | Health check |
|---|---|
| `traefik` | `traefik healthcheck --ping` |
| `docker-socket-proxy` | `wget /_ping` (checks proxy **and** Docker daemon) |
| `postgres` | `pg_isready` |
| `postgres-backup` | last successful dump < 26 h old |
| `dockge` | image's `extra/healthcheck` |
| `tailscale` | `tailscale status` via local socket: `BackendState` is `Running` |
| `api` | image `HEALTHCHECK` on `/actuator/health` |
| `portfolio` | image `HEALTHCHECK` on `/api/health` |
| `cloudflared` | `cloudflared tunnel ready` (≥1 edge connection) |
| `uptime-kuma` | image's `extra/healthcheck` |
| `forgejo` | `curl /api/healthz` (checks Forgejo **and** its database) |
| `immich-server`, `immich-machine-learning` | images' own `HEALTHCHECK` |
| `redis` | `valkey-cli ping` |
| `disk-alert` | last check < 15 min old **and** every disk below the threshold |
| `whoami` | **Traefik** probes `/health` every 10 s (image is `FROM scratch`, no Docker healthcheck possible); on failure Traefik returns 503 |

New services: add a Docker `healthcheck` with `start_interval: 2s` (Traefik won't route to a
container until it is healthy). Images without a shell use Traefik's
`loadbalancer.healthcheck.path` label instead. Both options are in `services/_template`.
`docker compose ps` shows the state of each.

## Monitoring

Uptime Kuma runs at <http://status.localhost> locally and over Tailscale (see Private access). Its monitors
and notification settings live in its own database (volume `homelab_uptime-kuma-data`), not in git,
so the list below is the source of truth to recreate them.

First run:

1. Open <http://status.localhost>, choose **SQLite** (the `slim` image has no embedded MariaDB).
2. Create the admin account (yours; use a password manager).

Monitors (Add New Monitor; interval 60 s, retries 2):

| Name | Type | Target | Covers |
|---|---|---|---|
| API | HTTP(s) - Keyword | `http://api:8080/actuator/health`, keyword `"UP"` | API **and** Postgres (health includes the DB) |
| Traefik → whoami | HTTP(s) | `http://traefik:80/health` with header `{"Host": "whoami.localhost"}` | Traefik routing end to end |
| Dockge | HTTP(s) | `http://dockge:5001/` | Dockge UI |
| Portfolio (public) | HTTP(s) - Keyword | `https://josuedev.dpdns.org/api/health`, keyword `"UP"` | portfolio through Cloudflare → tunnel → Traefik `public` |
| Forgejo (public) | HTTP(s) - Keyword | `https://git.josuedev.dpdns.org/api/healthz`, keyword `"pass"` | Forgejo + its DB through Cloudflare → tunnel → Traefik `public` |
| Photos (tailnet) | HTTP(s) - Keyword | `https://photos.<domain>/api/server/ping`, keyword `pong` | Immich + Traefik `tailnet` + its certificate |
| Disk usage | Push, heartbeat 600 s, retries 0 | URL in `DISK_ALERT_PUSH_URL` (host `uptime-kuma:3001`) | `/` and the photo library below 80% ([docs/photos.md](docs/photos.md#disk-usage-alert)) |
| Dead-man's switch | HTTP(s), interval 60 s, retries 2 | the healthchecks.io ping URL (`https://hc-ping.com/<uuid>`) | sends the heartbeat to the external check below; red here = Kuma can't reach the internet |
| Postgres backups | Push (later) | — | daily backup heartbeat; not wired yet (needs the push URL in `pg-backup.sh`) |

Kuma is only on `proxy`: it can't reach `postgres` or `docker-socket-proxy` directly, on purpose.
Public monitors (`https://<sub>.<domain>`) are added once the domain and tunnel exist (#13, #33).

Notifications (Settings → Notifications → Setup Notification → Telegram):

1. In Telegram, talk to **@BotFather** → `/newbot` → copy the bot token.
2. Send any message to your new bot, then in Kuma paste the token and click **Auto Get** for the Chat ID.
3. **Test**, then enable **Default enabled / Apply on all existing monitors**.

The bot token is stored only in Kuma's database, never in `.env` or git.

### When the PC itself is down (dead-man's switch, #159)

Kuma runs on the PC it watches: if the PC loses power, crashes, loses internet, or Docker or Kuma
stops, Kuma can't send anything. So a check **outside** the homelab watches for Kuma's heartbeat:

```
uptime-kuma ──every 60 s── GET https://hc-ping.com/<uuid> ──> healthchecks.io
                                                               no ping for 1 min + 5 min grace
                                                               └─> Telegram (healthchecks.io's own bot)
```

Kuma pings only while its scheduler runs, so "Kuma dead or stuck" alerts too, with no extra container.
The alert goes through healthchecks.io's own Telegram bot, not Kuma's, so it arrives when the
homelab is completely offline. A recovery message follows when pings resume.

Setup (once, free *Hobbyist* plan, 20 checks):

1. <https://healthchecks.io> → sign up (email login link, no card).
2. **Integrations → Telegram → Add Integration**: it opens a chat with **@HealthchecksBot**;
   press **Start**, then follow the link it sends back to confirm. Optional: also keep **Email**.
3. **Checks → Add Check**: name `homelab (Uptime Kuma)`, schedule **Simple**, **Period 1 minute**,
   **Grace time 5 minutes**. Under *Integrations* of the check, enable Telegram. Copy its **ping
   URL** (`https://hc-ping.com/<uuid>`).
4. Kuma → **Add New Monitor**: type **HTTP(s)**, name `Dead-man's switch`, URL = the ping URL,
   interval 60 s, retries 2. Save: healthchecks.io shows the check as **up** within a minute.

The ping URL is the check's only secret: anyone with it can keep the check green. It lives only in
healthchecks.io and Kuma's database, never in `.env` or git. To rotate it: check → *Settings* →
*Change ping URL*, then update the Kuma monitor.

Test: `docker compose stop uptime-kuma` → Telegram alert from @HealthchecksBot
within ~6 min (period + grace) → `docker compose start uptime-kuma` → recovery message within a minute.

## If `data/` is lost

`data/` (git-ignored) is **not backed up**; only Postgres is (`backups/postgres`). Named volumes
(`homelab_postgres18-data`, `homelab_redis-data`, `homelab_uptime-kuma-data`) live in Docker, not in `data/`, and survive.
If `data/` is deleted, `docker compose up` recreates empty folders, and the bind-mounted tunnel
credentials *file* comes back as an empty **directory**. Recovery (done for real on 2026-11-03):

| Lost | Symptom | Recover |
|---|---|---|
| `data/cloudflared/<id>.json` | public URLs → Cloudflare **530**; `cloudflared` logs "credentials file … is not a file" | `docker compose stop cloudflared`, `rmdir` the empty dir, `cf tunnel login` (browser: pick the zone, **Authorize**), then `cf tunnel token --cred-file /home/nonroot/.cloudflared/<id>.json homelab >/dev/null` (same tunnel, no DNS change), then `docker compose up -d --force-recreate cloudflared` |
| `data/tailscale/` | `homelab-db` "Logged out" / crash-loops every ~60 s | Tailscale admin: **remove** the old offline `homelab-db` (or the new one becomes `homelab-db-1`); new single-use auth key in `.env` as `TS_AUTHKEY`; `docker compose up -d --force-recreate tailscale`; delete the line afterwards. Login links don't work: `containerboot` gives up after ~60 s and each restart makes a new link. |
| `data/dockge/` | Dockge opens on `/setup` | create the admin account again (stacks in `services/` are untouched) |

`cf` is the helper defined in [docs/tunnel.md](docs/tunnel.md).

## Logs

Every container logs to Docker's `json-file` driver, **capped at 3 × 10 MB** per container
(`x-logging` anchor at the top of `compose.yaml`; new services must use `logging: *default-logging`).
Older lines are discarded automatically, so a 24/7 host can't fill its disk with logs.

```bash
docker compose logs -f api                      # follow one service
docker compose logs --tail=100 traefik          # last 100 lines
docker compose logs --since 1h -t postgres      # last hour, with timestamps
docker compose logs -f traefik api              # several services, interleaved
docker compose logs --no-color api | grep -i error
docker compose ps                               # what is running / healthy
```

From another stack in `services/<name>/`: `docker compose logs -f` inside its folder, or open it in
Dockge, which shows each stack's logs in the browser.

Where to look first:

| Symptom | Service | Look for |
|---|---|---|
| URL returns 404 / 502 / 503 | `traefik` | router errors; then the target service's health |
| API won't start | `api` | `Flyway`, `HikariPool`, `Schema-validation` |
| No DB over tailnet | `tailscale` | login / `serve proxy` lines |
| Missing backup | `postgres-backup` | `backup ok` / `backup FAILED` |

No Dozzle: a log UI would need the Docker socket, a second exception after Dockge. Logs stay on
the host and rotate; nothing is shipped elsewhere.

## Expose a new image

Each extra service is its own stack under `services/<name>/`, joined to the shared `proxy` network.
You only decide two things: the **host** (subdomain) and the **container port** the app listens on.

```bash
cp -r services/_template services/myapp
```

Edit `services/myapp/compose.yaml` (lines marked `CHANGE`):

| Field | Example | Notes |
|---|---|---|
| `name:` | `myapp` | Stack name, unique. |
| `image:` | `ghcr.io/me/myapp:1.2.3` | Pinned tag with amd64 + arm64. |
| router rule | `traefik.http.routers.myapp.rule: Host(\`myapp.${DOMAIN:-localhost}\`)` | The host. Router name (`myapp`) must be unique across all stacks. |
| service port | `traefik.http.services.myapp.loadbalancer.server.port: "8080"` | Port **inside** the container, not a host port. |

Start it (main stack must already be up, it owns the `proxy` network):

```bash
cd services/myapp
docker compose --env-file ../../.env up -d
curl -I http://myapp.localhost
```

- `--env-file ../../.env` gives it `DOMAIN` and secrets; without it the host falls back to `*.localhost`.
- Never add `ports:`; Traefik is the only way in.
- Needs a database? Also join `internal` (uncomment it in both places).
- `network proxy declared as external, but could not be found` → start the main stack first.

### From the UI (Dockge)

Open Dockge locally (<http://dockge.localhost>, port = `TRAEFIK_HTTP_PORT`) or over Tailscale
(`http://homelab-db.<tailnet>.ts.net:5001`). The first visit asks you to create the admin account.

**Publish any image at `https://<name>.josuedev.dpdns.org` (≈ 2 minutes):**

1. **+ Compose**, stack name, e.g. `myapp` (lowercase, unique).
2. Paste this into the compose editor, then use find & replace to change **every** `myapp` (9 places)
   to your stack name, and set the image and the container port:

   ```yaml
   services:
     app:
       image: nginxdemos/hello:0.4-plain-text      # pinned image (amd64 + arm64)
       restart: unless-stopped
       networks: [proxy]
       labels:
         traefik.enable: "true"
         traefik.http.routers.myapp.rule: Host(`myapp.localhost`)
         traefik.http.routers.myapp.entrypoints: web
         traefik.http.routers.myapp.service: myapp
         traefik.http.routers.myapp-public.rule: Host(`myapp.${DOMAIN:-localhost}`)
         traefik.http.routers.myapp-public.entrypoints: public
         traefik.http.routers.myapp-public.service: myapp
         traefik.http.services.myapp.loadbalancer.server.port: "80"   # port INSIDE the container
   networks:
     proxy:
       external: true
   ```

   Replace it in the router and service **names** too, not only in the hosts: Traefik needs them
   unique across all stacks. Missing one is easy to spot: the app answers on `https://myapp.<domain>`
   (or on whatever name was left) instead of yours.
3. In the stack's **.env** editor add `DOMAIN=josuedev.dpdns.org`. Without it the public router becomes
   `myapp.localhost` and the internet gets **404** (Dockge doesn't read the root `.env`).
4. **Deploy**, then open `https://<name>.josuedev.dpdns.org`. No DNS or tunnel change is needed (wildcard).

Troubleshooting a public 404: `curl -s http://traefik.localhost/api/http/routers` lists every
router with its rule; the public one must say `Host(<name>.josuedev.dpdns.org)` on entrypoint `public`.

To keep it **local only**, delete the three `myapp-public` lines. To remove it: **Stop** → **Delete** in Dockge.
Tested end to end: 16 s by script (image download included), and by hand from the Dockge UI with
`springcommunity/spring-petclinic-rest:4.0.2` (port `9966`, served under `/petclinic`).

Dockge lists every folder in `services/` as a stack (`_template` included) and can create, edit,
deploy and stop them. Stacks created in the UI are written to `services/<name>/compose.yaml`, so
they show up in `git status`: commit them through a PR like anything else.

- If a stack's `compose.yaml` sets `name:`, the folder must have the same name. Otherwise Dockge shows
  the folder as **inactive**, and **Update** pulls the images but never recreates the containers.
- Dockge does not load the root `.env` (no `--env-file ../../.env`). Put the variables a stack
  needs in its own `services/<name>/.env` (git-ignored), or rely on defaults such as `${DOMAIN:-localhost}`.
- The main stack (repo root `compose.yaml`: Traefik, Postgres, Dockge itself) is **not** in
  `services/`, so it can't be stopped from the UI by mistake. Manage it from the terminal.

**Security exception.** Dockge mounts the Docker socket read-write: it has to create, stop and
remove containers, which is root-equivalent on the host whether or not a proxy sits in between.
Mitigations: only Dockge has it (Traefik keeps the read-only proxy), its own login, and it's reachable
only on `127.0.0.1` until Cloudflare Access protects it (#16). `STACKS_DIR` in `.env` must be the
absolute path to `services/`, because Dockge mounts it at the same path inside the container.
Dockge's last release is 1.5.0 (Mar 2025); revisit if it stays unmaintained.

## Repository rules

- Secrets only in `.env` (git-ignored). Keep `.env.example` in sync when adding variables.
- Service data (bind mounts under `data/`, `volumes/`, `backups/`) is git-ignored.
- Databases are never published; they live only on the `internal` network.
- Services are exposed only through Traefik labels.
- `main` only changes through PRs on Forgejo and only accepts signed commits, enforced by its
  branch protection rule (admins included). Merges made in the Forgejo UI are signed by Forgejo's
  own key ([docs/forgejo.md](docs/forgejo.md#commit-signing-138)). Every push to `main` is mirrored to GitHub.
- Each issue is worked in its own git worktree under `.worktrees/` (git-ignored), never by switching
  branches in the main checkout; the worktree and local branch are removed once the PR is merged.
  Details and commands in CLAUDE.md. `docker compose up` only runs from the main checkout.

## CI checks

Workflows live in `.forgejo/workflows/` and run on Forgejo Actions with our own runner
(`forgejo-runner` + its `runner-dind` Docker daemon, see [docs/forgejo.md](docs/forgejo.md#ci-forgejo-actions-121)).
The GitHub mirror has no workflows, so nothing runs there.

| Workflow | Check | Runs on | What it does |
|---|---|---|---|
| `compose-validate` | `compose` | every PR + push to `main` | `docker compose config` for dev, prod and every `services/*` stack |
| `api-image` | `build` | PRs/pushes touching `apps/api/**` | builds amd64 + arm64, smoke test with Postgres, publishes to the Forgejo registry on `main` |
| `portfolio-image` | `build` | PRs/pushes touching `apps/portfolio/**` | lint, builds amd64 + arm64, smoke test on `/api/health`, publishes to the Forgejo registry on `main` |
| `portfolio-image` | `deploy` | pushes to `main` touching `apps/portfolio/**` | after the publish, SSHes to the PC and runs `scripts/deploy-portfolio.sh` (key restricted to that command, [setup](docs/forgejo.md#portfolio-auto-deploy-151)) |

Run the compose check locally before opening a PR (it uses `.env.example` with dummy secrets, never
your `.env`). Every `${VAR:?}` in a Compose file that `.env.example` leaves empty gets a dummy value
automatically, so a new required secret only needs its line in `.env.example`:

```bash
./scripts/validate-compose.sh
```

`compose` runs on every PR, so it can be a **required** check in the ruleset. `build` must not be
required: PRs that don't touch `apps/api/` never get it and would wait forever.
