# Inception

> A small, production-like infrastructure built from scratch with **Docker** and **Docker Compose** — every service runs in its own container, built from its own Dockerfile, behind a single TLS entrypoint.
>
> Une petite infrastructure « comme en production », construite de zéro avec **Docker** et **Docker Compose** — chaque service tourne dans son propre conteneur, bâti depuis son propre Dockerfile, derrière un unique point d'entrée TLS.

*42 project — by lomont.*

---

## 🇬🇧 English

### Principle

The goal is to set up a multi-service web stack entirely with Docker, **without using any ready-made images from Docker Hub** for the core services: each container is built from a local `Dockerfile` based on `alpine:3.22`.

The mandatory stack is **NGINX + WordPress (php-fpm) + MariaDB**:

- **NGINX** is the only entrypoint, exposing port **443** over **TLS (TLSv1.3)**.
- It forwards PHP requests to **WordPress** running with **php-fpm** (listening on `:9000`).
- WordPress stores its data in **MariaDB**.

All services live on a dedicated **bridge network** (`inception`) and talk to each other by service name (e.g. WordPress connects to `mariadb`, NGINX forwards to `wordpress:9000`). Data is persisted through **volumes** so it survives container rebuilds. Configuration is **environment-driven** through a single `srcs/.env` file (`env_file:`).

Optional **bonus** services (Redis, vsftpd, a small Node.js website, Portainer, Adminer) are gated behind a Compose **profile** and started only in bonus mode.

### Architecture

Defined in [`srcs/docker-compose.yml`](srcs/docker-compose.yml). Every image is built from a local Dockerfile under `srcs/requirements/`.

#### Mandatory services

| Service | Role | Base image | Published port | Volume |
|---|---|---|---|---|
| **nginx** | Reverse proxy / single entrypoint, TLS termination | `alpine:3.22` | `443:443` | `wordpress_data` → `/var/www/html` |
| **wordpress** | Application layer (WordPress + php-fpm) | `alpine:3.22` | `9000:9000` | `wordpress_data` → `/var/www/html` |
| **mariadb** | Database backend | `alpine:3.22` | `3306:3306` | `mariadb_data` → `/var/lib/mysql` |

#### Bonus services (Compose profile `bonus`)

| Service | Role | Base image | Published port | Volume |
|---|---|---|---|---|
| **redis** | Cache for WordPress | `alpine:3.22` | `6379:6379` | — |
| **vsftpd** | FTP access to the WordPress files | `alpine:3.22` | `21:21`, `21100-21110` | `wordpress_data` → `/wordpress` |
| **website** | Small static site served by Node.js (port 3000) | `alpine:3.22` | — (proxied via NGINX) | — |
| **portainer** | Docker management UI | `alpine:3.22` | `9001:9000` | `/var/run/docker.sock` |
| **adminer** | Web-based database manager | `alpine:3.22` | `8080:8080` | — |

#### Network & volumes

- **Network:** `inception` — a `bridge` network shared by all services.
- **Volumes:** `mariadb_data` and `wordpress_data` are `local` volumes bound (`driver_opts: type: none, o: bind`) to host directories under `/home/lomont/data/` so the data is persistent and directly visible on the host.

### Requirements

- **Docker** and **Docker Compose v2** (`docker`, `docker compose`)
- **GNU Make** (`make`)
- A **hosts entry** so the domain resolves locally:

```bash
sudo sh -c 'echo "127.0.0.1 lomont.42.fr" >> /etc/hosts'
```

- An **environment file** at `srcs/.env` (not committed — it is git-ignored). It must define the values consumed by the services: the `BONUS` toggle, the domain, the MariaDB database/user/passwords, the WordPress admin and secondary user, and the FTP credentials for the bonus. **No secret is stored in this repository** — you provide your own `srcs/.env`.

### Build & Run

The [`Makefile`](Makefile) wraps `docker compose` and creates the host data directories automatically.

```bash
# Mandatory stack: NGINX + WordPress + MariaDB
make up        # or simply: make

# Bonus stack: also starts Redis, vsftpd, website, Portainer, Adminer
make bonus

# Stop all containers (mandatory + bonus)
make down

# Follow logs / show container status
make logs
make status

# Prune unused Docker objects (implies down)
make clean

# Full reset: remove images, volumes, networks and wipe /home/lomont/data/*
make fclean

# fclean then rebuild
make re
```

Equivalent without Make:

```bash
docker compose -f srcs/docker-compose.yml up -d                  # mandatory
docker compose -f srcs/docker-compose.yml --profile bonus up -d  # bonus
```

Once up, access the site over HTTPS (self-signed certificate, so accept the browser warning):

- **WordPress:** https://lomont.42.fr
- **Static website (bonus):** https://lomont.42.fr/website
- **Adminer (bonus):** http://lomont.42.fr:8080
- **Portainer (bonus):** http://lomont.42.fr:9001

### What I learned

- **Containerization** — isolating each service into its own lightweight container instead of one monolithic machine.
- **Docker & Dockerfiles** — building custom images from `alpine`, installing and configuring services, and writing entrypoint scripts to start them cleanly.
- **Docker Compose** — declaratively orchestrating multiple services, with `depends_on`, `env_file`, `restart`, and Compose **profiles** for the optional bonus.
- **Volumes & persistence** — keeping database and WordPress data alive across rebuilds with host-bound volumes.
- **Docker networking** — using a dedicated bridge network and service-name DNS resolution instead of hardcoded IPs.
- **TLS & NGINX** — terminating HTTPS (TLSv1.3) at a single reverse proxy and forwarding PHP traffic to php-fpm via FastCGI.
- **Service separation** — splitting NGINX, the application, and the database into independent, replaceable units (each its own image, its own responsibility).

---

## 🇫🇷 Français

### Principe

L'objectif est de mettre en place une stack web multi-services entièrement avec Docker, **sans utiliser d'images toutes faites de Docker Hub** pour les services principaux : chaque conteneur est construit depuis un `Dockerfile` local basé sur `alpine:3.22`.

La stack obligatoire est **NGINX + WordPress (php-fpm) + MariaDB** :

- **NGINX** est l'unique point d'entrée, exposé sur le port **443** en **TLS (TLSv1.3)**.
- Il transmet les requêtes PHP à **WordPress** lancé avec **php-fpm** (à l'écoute sur `:9000`).
- WordPress stocke ses données dans **MariaDB**.

Tous les services partagent un **réseau bridge** dédié (`inception`) et se joignent par nom de service (ex. WordPress se connecte à `mariadb`, NGINX redirige vers `wordpress:9000`). Les données sont conservées grâce à des **volumes** qui survivent aux reconstructions de conteneurs. La configuration est **pilotée par l'environnement** via un unique fichier `srcs/.env` (`env_file:`).

Les services **bonus** optionnels (Redis, vsftpd, un petit site Node.js, Portainer, Adminer) sont placés derrière un **profil** Compose et ne démarrent qu'en mode bonus.

### Architecture

Définie dans [`srcs/docker-compose.yml`](srcs/docker-compose.yml). Chaque image est construite depuis un Dockerfile local sous `srcs/requirements/`.

#### Services obligatoires

| Service | Rôle | Image de base | Port publié | Volume |
|---|---|---|---|---|
| **nginx** | Reverse proxy / point d'entrée unique, terminaison TLS | `alpine:3.22` | `443:443` | `wordpress_data` → `/var/www/html` |
| **wordpress** | Couche applicative (WordPress + php-fpm) | `alpine:3.22` | `9000:9000` | `wordpress_data` → `/var/www/html` |
| **mariadb** | Base de données | `alpine:3.22` | `3306:3306` | `mariadb_data` → `/var/lib/mysql` |

#### Services bonus (profil Compose `bonus`)

| Service | Rôle | Image de base | Port publié | Volume |
|---|---|---|---|---|
| **redis** | Cache pour WordPress | `alpine:3.22` | `6379:6379` | — |
| **vsftpd** | Accès FTP aux fichiers WordPress | `alpine:3.22` | `21:21`, `21100-21110` | `wordpress_data` → `/wordpress` |
| **website** | Petit site statique servi par Node.js (port 3000) | `alpine:3.22` | — (proxifié par NGINX) | — |
| **portainer** | Interface de gestion Docker | `alpine:3.22` | `9001:9000` | `/var/run/docker.sock` |
| **adminer** | Gestionnaire de base de données web | `alpine:3.22` | `8080:8080` | — |

#### Réseau et volumes

- **Réseau :** `inception` — un réseau `bridge` partagé par tous les services.
- **Volumes :** `mariadb_data` et `wordpress_data` sont des volumes `local` montés (`driver_opts: type: none, o: bind`) sur des répertoires hôtes sous `/home/lomont/data/`, pour que les données soient persistantes et directement visibles sur la machine hôte.

### Prérequis

- **Docker** et **Docker Compose v2** (`docker`, `docker compose`)
- **GNU Make** (`make`)
- Une **entrée hosts** pour que le domaine résolve en local :

```bash
sudo sh -c 'echo "127.0.0.1 lomont.42.fr" >> /etc/hosts'
```

- Un **fichier d'environnement** `srcs/.env` (non versionné — il est ignoré par git). Il doit définir les valeurs utilisées par les services : le booléen `BONUS`, le domaine, la base/l'utilisateur/les mots de passe MariaDB, l'admin et l'utilisateur secondaire WordPress, et les identifiants FTP du bonus. **Aucun secret n'est stocké dans ce dépôt** — vous fournissez votre propre `srcs/.env`.

### Compilation & Lancement

Le [`Makefile`](Makefile) encapsule `docker compose` et crée automatiquement les répertoires de données sur l'hôte.

```bash
# Stack obligatoire : NGINX + WordPress + MariaDB
make up        # ou simplement : make

# Stack bonus : démarre aussi Redis, vsftpd, website, Portainer, Adminer
make bonus

# Arrêter tous les conteneurs (obligatoire + bonus)
make down

# Suivre les logs / afficher l'état des conteneurs
make logs
make status

# Nettoyer les objets Docker inutilisés (implique down)
make clean

# Réinitialisation complète : supprime images, volumes, réseaux et vide /home/lomont/data/*
make fclean

# fclean puis reconstruction
make re
```

Équivalent sans Make :

```bash
docker compose -f srcs/docker-compose.yml up -d                  # obligatoire
docker compose -f srcs/docker-compose.yml --profile bonus up -d  # bonus
```

Une fois lancé, accédez au site en HTTPS (certificat auto-signé, acceptez l'avertissement du navigateur) :

- **WordPress :** https://lomont.42.fr
- **Site statique (bonus) :** https://lomont.42.fr/website
- **Adminer (bonus) :** http://lomont.42.fr:8080
- **Portainer (bonus) :** http://lomont.42.fr:9001

### Ce que ça m'a apporté

- **La conteneurisation** — isoler chaque service dans son propre conteneur léger plutôt qu'une seule machine monolithique.
- **Docker & les Dockerfiles** — construire des images sur mesure depuis `alpine`, installer et configurer les services, écrire des scripts d'entrypoint pour les démarrer proprement.
- **Docker Compose** — orchestrer plusieurs services de façon déclarative, avec `depends_on`, `env_file`, `restart`, et les **profils** Compose pour le bonus optionnel.
- **Volumes & persistance** — garder les données de la base et de WordPress en vie à travers les reconstructions grâce à des volumes montés sur l'hôte.
- **Les réseaux Docker** — utiliser un réseau bridge dédié et la résolution DNS par nom de service au lieu d'IP en dur.
- **TLS & NGINX** — terminer le HTTPS (TLSv1.3) sur un unique reverse proxy et transmettre le trafic PHP au php-fpm via FastCGI.
- **La séparation des services** — découper NGINX, l'application et la base en unités indépendantes et remplaçables (chacune son image, chacune sa responsabilité).
