# alv67 Runtipi App Store

Personal [Runtipi](https://runtipi.io) app store for `alv67`.
Requires **Runtipi v4.0.0 or newer**.

## Add this store to Runtipi

1. Open Runtipi.
2. Go to **Settings → App Stores → Add App Store**.
3. Name: anything you like (e.g. `alv67`).
4. URL: `https://github.com/alv67/runtipi-appstore`
5. Save, then press **Update App Stores**.

After the store has been updated, the apps defined in `apps/` appear in the
Runtipi App Store next to the official store's apps.

## Apps in this store

| App | Host port | Internal port | Notes |
|---|---:|---:|---|
| `rackward` | `20473` | `20473` | Image pinned to `ghcr.io/bestbow35/rackward:v1.37.0`; data in `${APP_DATA_DIR}`; syslog `5514/tcp` and `5514/udp` |

> **Never use port `8080`** (nor `8443` or `3000`): those ports are used by
> Runtipi itself. Also avoid the range mainly used by the official app store
> (see “Port allocation” below).

---

## Port allocation

This store reserves the port range **`20000–20999`** for its apps.

Why:

- Runtipi's own stack uses `8080`, `8443` and `3000`.
- The official Runtipi app store (`runtipi/runtipi-appstore`) currently has
  about 265 numeric ports: **197 are in `8000–8999`**, 13 in `9000–9999`, 36
  below `8000` and 19 above `10000`. Some well-known examples:
  - `8081` is already used by `pihole`;
  - `8150` is already used by `firefly-iii-data-importer`;
  - the official store also uses `8100`, `8091`, `8098`, `8088`, `8112`,
    `8109`, `8133`, `8089`, `8666`, `8756`, `14333`, `5055`, etc.
- Ranges with **zero official apps** at the time of writing include
  `20000–20999`, `22000–22999`, `28000–28999` and `30000–30999`.

Rules for apps added here:

- Put the app's default **host port** inside `20000–20999` (field `port` in
  `config.json`).
- Do **not** use `8080`, `8443` or `3000` as host port or container listen
  port.
- For apps with a configurable listen port, move it out of the standard range
  too (e.g. Rackward uses `RACKWARD_SERVER_LISTEN=:20473` and
  `internal_port: 20473`).
- Use a **new, unused number** in the range for every app and record it in the
  table above.
- `scripts/validate.mjs` enforces the `20000–20999` host-port range and
  rejects port `8080` as the container internal port.

If a new port is assigned, update:

1. `port` in `apps/<app>/config.json`;
2. the app's internal listen port and `internal_port` in
   `apps/<app>/docker-compose.yml` (if applicable);
3. any app-specific check in `scripts/validate.mjs`;
4. the table in this README.

---

## Adding a new app

Create one directory per app under `apps/`; the directory name **must match**
`id` in `config.json`.

```
apps/<app-id>/
├── config.json
├── docker-compose.yml
└── metadata/
    ├── description.md
    └── logo.jpg
```

### 1. `config.json`

Fill in all metadata and Runtipi fields:

```json
{
  "name": "My App",
  "id": "my-app",
  "available": true,
  "short_desc": "One-line description shown in the store.",
  "author": "Upstream author or project",
  "port": 20474,
  "categories": ["utilities"],
  "description": "Longer description for the app card and store page.",
  "tipi_version": 1,
  "version": "v1.2.3",
  "source": "https://github.com/owner/repo",
  "website": "https://example.com",
  "exposable": true,
  "supported_architectures": ["arm64", "amd64"],
  "created_at": 1798764244259,
  "updated_at": 1798764244259,
  "dynamic_config": true,
  "form_fields": []
}
```

Notes:

- `id`: must match the folder name.
- `port`: default host port exposed by Runtipi — **must be in `20000–20999`**.
- `categories`: non-empty array using **only** Runtipi's allowed categories:
  `ai`, `automation`, `books`, `data`, `development`, `featured`, `finance`,
  `gaming`, `media`, `music`, `network`, `photography`, `security`, `social`,
  `utilities`.
  (For example, `monitoring` is **not** a valid Runtipi category; use
  `network` + `utilities`.)
- `tipi_version`: start at `1`; **increment by 1** for every change to the app
  definition (image, compose, config, description, metadata).
- `version`: the upstream version/tag, pinned exactly (avoid `latest`).
- `created_at` / `updated_at`: Unix timestamps in milliseconds.
- `form_fields`: optional inputs shown in the Runtipi installation form
  (`text`, `password`, `email`, `number`, `random`, `options`, etc.).
  See the Runtipi `config.json` reference.
- `exposable`: whether the app may be exposed through a domain. Keep in mind
  that sensitive apps should stay on the LAN/VPN even if exposable.
- `supported_architectures`: must include `arm64` and `amd64` for this store.

### 2. `docker-compose.yml`

Use the Runtipi dynamic compose format (schema version 2) and the main
service metadata:

```yaml
services:
  my-app:
    image: owner/my-app:v1.2.3
    environment:
      - LISTEN_PORT=:20474
    volumes:
      - ${APP_DATA_DIR}:/data
    ports:
      - "5514:5514/tcp"   # only for extra ports that must be reachable on the host
    x-runtipi:
      is_main: true
      internal_port: 20474

x-runtipi:
  schema_version: 2
```

Rules:

- Pin the image to an exact version tag (`v1.2.3`), not `latest`.
- Use `${APP_DATA_DIR}` for persistent data; Runtipi creates and manages this
  directory under `app-data/<store>/<app-id>/`.
- The main web service needs `x-runtipi.is_main: true` and
  `x-runtipi.internal_port` matching the port the container actually listens
  on.
- Do not publish the main web port manually: Runtipi maps `${APP_PORT}` to
  `internal_port` automatically.
- Extra ports can be published explicitly when needed (e.g. syslog `5514`).
- Do not use `network_mode: host` with Runtipi/Traefik; use bridge networking.
- Avoid secrets in the repository; use environment variables / Runtipi form
  fields.

### 3. `metadata/`

- `description.md`: full description shown on the app page (features,
  installation notes, security warnings, links).
- `logo.jpg`: square image (1:1, e.g. 512×512) used as the app icon.

### 4. Validate locally

```sh
node scripts/validate.mjs
```

The script checks required files, JSON fields, categories, port range,
compose `x-runtipi` metadata, data mount and pinned image/version consistency.
CI runs the same script on every push and pull request.

---

## Automation: upstream version checks and PRs

This repository uses GitHub Actions (no external GitHub App or bot secrets
required):

### `Validate` — `.github/workflows/ci.yml`

Runs on every push/PR to `main`:

```sh
node scripts/validate.mjs
```

### `Update Rackward` — `.github/workflows/update-rackward.yml`

Runs:

- every day at **04:20 UTC** (cron);
- manually from **Actions → Update Rackward → Run workflow**.

What it does:

1. `scripts/check-update.mjs` calls the GitHub API for the latest release of
   `Bestbow35/rackward`.
2. It compares the release tag against `version` in
   `apps/rackward/config.json` using semantic version ordering.
3. If the release is newer:
   - updates the image tag in `apps/rackward/docker-compose.yml`;
   - sets `version` to the new release tag;
   - increments `tipi_version`;
   - sets `updated_at` to the current timestamp;
   - writes GitHub Actions outputs (`updated`, `major`, `version`,
     `previous`);
   - runs `scripts/validate.mjs` before changing the repository.
4. If the update is **minor or patch** (same major version):
   - commits directly to `main` with
     `chore(rackward): update to <version>`.
5. If the update is **major** (different major version):
   - creates/updates branch `update/rackward-<version>`;
   - pushes it and opens a **pull request** (or reuses an existing open PR)
     for manual review; it does **not** auto-merge.

### What to do when a revision is major

Major PRs are intentionally not merged automatically. Before merging:

1. Read the upstream release notes/changelog and check for breaking changes
   (config format, removed flags, data/schema migrations, new environment
   variables or volumes, changed listen port, etc.).
2. Check Runtipi compatibility. If the new release requires a newer Runtipi
   feature, update `min_tipi_version` and update Runtipi before installing.
3. Update `docker-compose.yml` / `config.json` / `description.md` if needed.
4. Run `node scripts/validate.mjs` locally (or let CI run) and inspect the PR
   diff.
5. Test the app on a Runtipi instance if possible; back up app data
   (`app-data/<store>/<app-id>/`) before upgrading a real installation.
6. Merge the PR. The workflow already bumped `tipi_version`; if you make
   additional app-definition changes after merging (without a new workflow
   run), bump `tipi_version` manually so Runtipi sees a new version.

### How updates reach Runtipi

A commit in this repository does **not** update Runtipi automatically. The
user must:

1. open Runtipi → **Settings → App Stores**;
2. press **Update App Stores** (or update the single store);
3. open the app → **Update** (Runtipi shows **Update available** when
   `tipi_version`/version changed).

App data in `app-data/<store>/<app-id>/` is preserved across updates. For
additional apps, add a similar `check-update` script/workflow (or extend the
existing one) following the same minor/patch auto-commit and major-PR rules.

---

## Repository layout

```
apps/
  <app-id>/
    config.json            # metadata, port, version, categories, form fields
    docker-compose.yml     # Runtipi dynamic compose (schema_version: 2)
    metadata/
      description.md
      logo.jpg
scripts/
  validate.mjs             # local/CI validation
  check-update.mjs         # Rackward release checker used by the workflow
.github/workflows/
  ci.yml                   # Validate on push/PR
  update-rackward.yml      # daily upstream check + commit/PR automation
```

## Links

- Runtipi documentation: <https://runtipi.io/docs>
- Create your own app store: <https://runtipi.io/docs/guides/create-your-own-app-store>
- Dynamic compose reference: <https://runtipi.io/docs/reference/dynamic-compose>
- `config.json` reference: <https://runtipi.io/docs/reference/config-json>
