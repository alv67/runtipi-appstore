# alv67 Runtipi App Store

Personal [Runtipi](https://runtipi.io) app store for `alv67`.

## Add the store

In Runtipi: **Settings → App Stores → Add App Store**, use:

```
https://github.com/alv67/runtipi-appstore
```

Then press **Update App Stores**.

## Apps

| App | Port | Description |
|---|---:|---|
| `rackward` | 20473 | Self-hosted homelab discovery: live network map, racks, change tracking, service checks, health, backups and alerts. |

Rackward listens on internal port **20473** (8080 is occupied by Runtipi); the host port exposed by Runtipi is **20473**.

Port range: the official Runtipi store mainly uses **8000–8999** (plus scattered ports elsewhere), so this store reserves the **20000–20999** range. Currently `20473` is used by Rackward.

## Automatic updates

A GitHub Actions workflow (`.github/workflows/update-rackward.yml`) runs every
day and can also be started by hand:

- it reads the latest release of `Bestbow35/rackward`;
- updates the pinned image tag in `apps/rackward/docker-compose.yml`;
- updates `version`, `updated_at` and increments `tipi_version` in
  `apps/rackward/config.json`;
- validates the app definition;
- commits minor/patch updates directly to `main`;
- opens a pull request for major updates, to be reviewed before merging.

After the workflow has updated this repository, press **Update App Stores** in
Runtipi: the app shows **Update available** and can be updated with one click
(data in `app-data` is preserved).

## Repository layout

```
apps/<app-id>/
  config.json
  docker-compose.yml
  metadata/
    description.md
    logo.jpg
.github/workflows/
  ci.yml                 # validates the app definition
  update-rackward.yml    # daily upstream release check
scripts/
  validate.mjs
  check-update.mjs
```

## Local validation

```sh
node scripts/validate.mjs
```
