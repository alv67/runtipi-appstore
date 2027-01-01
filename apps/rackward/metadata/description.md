# Rackward

Keeps watch over your rack, and charts every port in it.

Rackward is a self-hosted homelab discovery tool. Add routers, switches,
access points, servers and NAS with read-only accounts and it draws the
network map, keeps a history of every change, checks services, watches disks,
backups, updates and power, and sends alerts when something breaks. Its Home
page is a start page for the whole lab with every web app it finds.

## Features

- Live network map down to the switch port, racks and floor plans
- Change tracking, service checks and health monitoring
- Disks, pools, storage, backups, updates and UPS/power
- Alerts through ntfy, Telegram, Discord, Slack, email, webhooks and more
- Home start page with discovered apps and widgets
- Self-hosted single binary with its web UI built in
- Supports `amd64` and `arm64`

## Installation notes

- Open the app after installation and **create the admin account immediately**:
  the first visitor creates it.
- Data (database and `secret.key`) lives in Runtipi's app data directory,
  mounted at `/var/lib/rackward`. Back up both files together.
- The container runs on Runtipi's internal bridge network. Rackward listens on
  internal port `20473` (port `8080` is used by Runtipi), and the web UI is
  reachable through the host port assigned by Runtipi (default `20473`).
- Syslog is exposed on TCP/UDP port `5514`. Remove those mappings from the app
  definition if you do not need syslog.
- Because Rackward stores read-only credentials for network devices, keep it
  on the local network or behind Tailscale/VPN. If you expose it publicly, use
  strong authentication and a reverse proxy/access control in front of it.
- Network map discovery works automatically with supported controllers,
  hypervisors and SNMP switches; devices without an API or SNMP can be added
  by hand from the Map page.

## Links

- Source: <https://github.com/Bestbow35/rackward>
- Documentation: <https://github.com/Bestbow35/rackward/tree/main/docs>
- License: AGPL-3.0
