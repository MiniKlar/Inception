# Inception

This project has been created as part of the 42 curriculum by lomont.

## Description

**Inception** is a 42 system administration / DevOps project focused on building a small, production-like infrastructure using **Docker** and **Docker Compose**.

The goal is to understand how services are containerized, configured, and connected together: you create a dedicated Docker network, persistent volumes, environment-driven configuration, and you orchestrate multiple containers so they work as a cohesive stack.

In this implementation, the core stack typically includes:

- **Nginx** as the entrypoint (reverse proxy) serving the website over **TLS/HTTPS**
- **WordPress** running with **PHP-FPM** for the application layer
- **MariaDB** as the database backend

Depending on the “bonus” setup, additional services can be provided (e.g. Redis caching, Adminer, Portainer, vsftpd, and a small website), all still managed through Compose and isolated via the project network.

### Project sources (what’s included)

- `Makefile`: developer entrypoints (`make up`, `make bonus`, `make down`, …) and local data directory creation under `/home/lomont/data`.
- `srcs/docker-compose.yml`: service orchestration, network definition (`inception`), and volume definitions.
- `srcs/requirements/*`: one build context per service, each containing a `Dockerfile` plus:
	- `conf/`: runtime configuration (e.g. Nginx virtual host, MariaDB config, PHP-FPM pool config)
	- `tools/`: container startup scripts (e.g. DB init, WordPress install via WP-CLI, TLS certificate generation)

### Main design choices

- **Custom images per service**: each container is built from a local `Dockerfile` (Alpine-based), rather than using only prebuilt images.
- **Single reverse proxy entrypoint**: Nginx exposes `443` and routes requests to WordPress (and to the bonus website when enabled).
- **Isolated internal network**: services communicate through the Docker bridge network (`inception`) using service names (e.g. WordPress connects to `mariadb`).
- **Persistence through volumes**: database and WordPress files are persisted via volumes bound to `/home/lomont/data/...` so data survives container rebuilds.
- **Environment-driven configuration**: runtime values (DB credentials, domain, WP users, bonus toggle) are injected from `srcs/.env` via Compose `env_file`.
- **Bonus services behind a Compose profile**: optional containers are started only in bonus mode (`--profile bonus`).

### Comparisons (and what is used here)

#### Virtual Machines vs Docker

- **Virtual Machines (VMs)** virtualize *hardware* and run a full guest OS per VM: stronger isolation boundaries, but heavier (boot time, RAM/disk usage, slower iteration).
- **Docker containers** virtualize at the *OS level* (process isolation): lighter and faster to build/run, ideal for composing small services.
- **Choice in this project**: Docker/Compose is used to reproduce a “mini-infra” quickly and deterministically (rebuildable images + declarative orchestration).

#### Secrets vs Environment Variables

- **Environment variables** are simple and portable for local/dev setups, but can leak via logs, process listings, shell history, or misconfigured exports.
- **Docker secrets** (or an external secret manager) are designed for sensitive data: scoped access, not baked into images, typically mounted as files with tighter controls.
- **Choice in this project**: credentials are provided through `srcs/.env` (env vars). This matches the project’s educational scope; in production, prefer secrets.

#### Docker Network vs Host Network

- **Docker bridge networks** provide service isolation and internal DNS (service-name discovery), and let you expose only the ports you need to the host.
- **Host networking** puts containers directly on the host network stack: fewer layers, but less isolation and higher risk of port conflicts / accidental exposure.
- **Choice in this project**: a dedicated bridge network (`inception`) is used; only the entrypoints are published (e.g. `443`, and bonus ports like `8080`/`9001`).

#### Docker Volumes vs Bind Mounts

- **Docker volumes** are managed by Docker (lifecycle, drivers) and are generally the default choice for persistence.
- **Bind mounts** map a specific host path into the container: transparent and easy to inspect, but host-path dependent and can cause permission/ownership issues.
- **Choice in this project**: volumes are configured with `driver_opts` to bind to fixed host directories (`/home/lomont/data/mariadb` and `/home/lomont/data/wordpress`) so data is persistent and directly visible on the host.

## Instructions

### Prerequisites

- Docker and Docker Compose (v2): `docker`, `docker compose`
- GNU Make: `make`

### Hostname

This setup expects the domain `lomont.42.fr` (also used in the generated TLS certificate). Add it to your hosts file:

```bash
sudo sh -c 'echo "127.0.0.1 lomont.42.fr" >> /etc/hosts'
```

### Environment file

Create `srcs/.env` and fill in the variables used by MariaDB/WordPress (and bonus services). Minimal example:

```dotenv
BONUS="false"

DOMAIN="lomont.42.fr"
WEBSITE_NAME="Inception"

MYSQL_DATABASE="wordpress"
MYSQL_USER="wp_user"
MYSQL_PASSWORD="wp_password"
MYSQL_ROOT_PASSWORD="root_password"

WP_ADMIN_USER="admin"
WP_ADMIN_PASSWORD="admin_password"
WP_ADMIN_EMAIL="admin@example.com"

WP_USER_LOGIN="author"
WP_USER_PASSWORD="author_password"
WP_USER_EMAIL="author@example.com"

# Bonus (only required if you use `make bonus`)
FTP_USER="ftpuser"
FTP_PASSWORD="ftppassword"
```

### Build & run

- Mandatory stack (Nginx + WordPress + MariaDB): `make up`
- Bonus stack (adds Redis, Adminer, Portainer, vsftpd, website): `make bonus`

URLs after startup:

- WordPress: `https://lomont.42.fr`
- Bonus: Adminer `http://lomont.42.fr:8080`, Portainer `http://lomont.42.fr:9001`, website `https://lomont.42.fr/website`

### Stop / clean

- Stop containers: `make down`
- Follow logs: `make logs`
- Show status: `make status`
- Prune Docker objects: `make clean`
- Full reset (removes images/volumes and deletes `/home/lomont/data/*`): `make fclean`

## Resources

### Documentation / references

- Docker (official docs): https://docs.docker.com/
- Docker Compose (official docs): https://docs.docker.com/compose/
- Compose file specification: https://compose-spec.io/
- Docker volumes (bind mounts vs named volumes): https://docs.docker.com/storage/
- Docker networking: https://docs.docker.com/network/

- Nginx (official docs): https://nginx.org/en/docs/
- Nginx TLS/SSL termination basics: https://nginx.org/en/docs/http/configuring_https_servers.html

- WordPress (official docs): https://wordpress.org/documentation/
- WP-CLI (official docs): https://developer.wordpress.org/cli/commands/

- MariaDB (official docs): https://mariadb.com/kb/en/documentation/

- OpenSSL command reference (man pages): https://www.openssl.org/docs/manmaster/man1/

- Alpine Linux (official website): https://alpinelinux.org/
- Alpine package repositories (wiki/docs): https://wiki.alpinelinux.org/wiki/Repositories

### How AI was used

This project may have used AI assistance during development. For transparency, here is what was done with AI in this repository:

- Documentation: AI (GitHub Copilot / GPT-5.2) was used to draft and refine parts of this `README.md` (Description, Instructions, and Resources) based on the actual `Makefile` and `docker-compose.yml` present in the project.
- Validation: All commands, URLs, and environment variables documented here were cross-checked against the project files and should be validated by running `make up` / `make bonus`.
