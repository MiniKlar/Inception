# 🛠️ DEV_DOC - Documentation Développeur Inception

> **Guide technique complet pour développer, build, déployer et maintenir l'infrastructure Inception**

---

## 📋 Table des matières

1. [Introduction](#-introduction)
2. [Setup de l'environnement](#-setup-de-lenvironnement)
3. [Architecture technique](#-architecture-technique)
4. [Build et lancement](#-build-et-lancement)
5. [Gestion des conteneurs](#-gestion-des-conteneurs)
6. [Gestion des volumes](#-gestion-des-volumes)
7. [Persistance des données](#-persistance-des-données)
8. [Développement et debugging](#-développement-et-debugging)
9. [Workflows et bonnes pratiques](#-workflows-et-bonnes-pratiques)

---

## 🎯 Introduction

### Objectif du projet

Inception est un projet d'infrastructure containerisée utilisant Docker et Docker Compose pour orchestrer un stack LEMP (Linux, Nginx, MariaDB, PHP) avec WordPress comme application principale. Le projet met l'accent sur :

- **Containerisation custom** : Chaque service utilise un Dockerfile personnalisé basé sur Alpine Linux
- **Orchestration déclarative** : Docker Compose gère les dépendances et la communication inter-services
- **Persistence des données** : Volumes bind-mounted pour garantir la durabilité
- **Sécurité** : TLS/SSL, isolation réseau, credentials via variables d'environnement
- **Extensibilité** : Architecture modulaire permettant l'ajout de services bonus

### Technologies utilisées

| Composant | Technologie | Version | Justification |
|-----------|-------------|---------|---------------|
| **OS Base** | Alpine Linux | 3.22 | Ultra-léger (~5MB), sécurisé, rapide |
| **Web Server** | Nginx | Latest | Performance, reverse proxy, TLS |
| **Database** | MariaDB | 10.x | Fork MySQL, compatible, open-source |
| **PHP** | PHP-FPM | 8.2 | FastCGI Process Manager, performances |
| **CMS** | WordPress | Latest | WP-CLI pour automation |
| **Cache** | Redis | Latest | In-memory cache, performances |
| **Orchestration** | Docker Compose | v2+ | Multi-container management |
| **Build** | Make | GNU Make | Automation, simplicité |

### Prérequis de lecture

Ce document suppose que vous avez des connaissances en :
- Docker & containerisation
- Shell scripting (bash/sh)
- Réseaux (TCP/IP, DNS, ports)
- Linux/Unix (filesystem, permissions)
- Makefile et automation

---

## 🚀 Setup de l'environnement

### Prérequis système

#### 1. Système d'exploitation

**Compatible :**
- ✅ Linux (Ubuntu 20.04+, Debian 11+, Fedora 35+)
- ✅ macOS (11+, Intel ou Apple Silicon)
- ⚠️ Windows (via WSL2 uniquement)

**Configuration minimale :**
```
CPU   : 2 cores minimum (4+ recommandé)
RAM   : 4 GB minimum (8+ recommandé)
Disque: 20 GB libres
```

#### 2. Logiciels requis

**Docker Engine**

```bash
# Linux (Ubuntu/Debian)
curl -fsSL https://get.docker.com -o get-docker.sh
sudo sh get-docker.sh
sudo usermod -aG docker $USER
newgrp docker

# macOS
brew install --cask docker
# Ou télécharger Docker Desktop depuis docker.com

# Vérifier l'installation
docker --version   # >= 20.10.0
docker compose version  # >= 2.0.0
```

**Make**

```bash
# Linux
sudo apt install make  # Debian/Ubuntu
sudo dnf install make  # Fedora

# macOS (préinstallé ou via Xcode)
xcode-select --install

# Vérifier
make --version
```

**Git** (optionnel, pour versionning)

```bash
# Linux
sudo apt install git

# macOS
brew install git
```

#### 3. Permissions et accès

```bash
# Ajouter votre user au groupe docker (Linux)
sudo usermod -aG docker $USER

# Se déconnecter/reconnecter ou :
newgrp docker

# Tester les permissions
docker ps  # Ne doit pas demander sudo
```

### Installation from scratch

#### Étape 1 : Cloner ou créer le projet

```bash
# Si vous partez de zéro
mkdir -p ~/projects/inception
cd ~/projects/inception

# Structure de base
mkdir -p srcs/requirements/{nginx,wordpress,mariadb,bonus/{redis,adminer,portainer,vsftpd,website}}/{conf,tools}
```

#### Étape 2 : Configuration du fichier .env

**Localisation** : `srcs/.env`

**Template complet** :

```bash
# ============================================================================
# INCEPTION ENVIRONMENT VARIABLES
# ============================================================================

# --- Network & Domain ---
DOMAIN_NAME=lomont.42.fr

# --- MariaDB Configuration ---
MYSQL_ROOT_PASSWORD=secure_root_password_123_CHANGE_ME
MYSQL_DATABASE=wordpress_db
MYSQL_USER=wp_database_user
MYSQL_PASSWORD=secure_db_password_456_CHANGE_ME

# --- WordPress Admin User ---
WP_ADMIN_USER=admin
WP_ADMIN_PASSWORD=secure_admin_password_789_CHANGE_ME
WP_ADMIN_EMAIL=admin@lomont.42.fr

# --- WordPress Regular User ---
WP_USER_LOGIN=user
WP_USER=user@lomont.42.fr
WP_USER_EMAIL=user@lomont.42.fr
WP_USER_PASSWORD=secure_user_password_012_CHANGE_ME

# --- WordPress Site Info ---
WEBSITE_NAME="Inception Project"
DOMAIN=https://lomont.42.fr

# --- FTP Configuration (Bonus) ---
FTP_USER=ftpuser
FTP_PASSWORD=secure_ftp_password_345_CHANGE_ME

# --- Bonus Mode Toggle ---
BONUS="false"  # "true" to enable bonus services
```

**⚠️ Sécurité** :

```bash
# Permissions strictes
chmod 600 srcs/.env

# Ajouter au .gitignore
echo "srcs/.env" >> .gitignore
```

**Génération de mots de passe sécurisés** :

```bash
# Générer un mot de passe fort
openssl rand -base64 24

# Ou avec /dev/urandom
cat /dev/urandom | tr -dc 'a-zA-Z0-9' | fold -w 32 | head -n 1
```

#### Étape 3 : Configuration DNS locale

**Modifier /etc/hosts** :

```bash
# Ajouter l'entrée
echo "127.0.0.1 lomont.42.fr" | sudo tee -a /etc/hosts

# Vérifier
ping -c 3 lomont.42.fr
# Doit pinger 127.0.0.1
```

**Pour un domaine custom** :

```bash
# Remplacer lomont.42.fr par votre domaine
sudo sed -i 's/lomont.42.fr/votredomaine.42.fr/g' /etc/hosts
```

#### Étape 4 : Création des répertoires de données

Les volumes Docker mappent vers `/home/lomont/data` :

```bash
# Créer les répertoires
sudo mkdir -p /home/lomont/data/{wordpress,mariadb}

# Donner les permissions appropriées
sudo chown -R $USER:$USER /home/lomont/data

# Vérifier
ls -la /home/lomont/data
```

**Structure attendue** :

```
/home/lomont/data/
├── wordpress/          # Fichiers WordPress (themes, plugins, uploads)
└── mariadb/           # Données base de données (tables, indexes)
```

#### Étape 5 : Vérification de l'environnement

**Script de check** :

```bash
#!/bin/bash
# check_env.sh

echo "=== Inception Environment Check ==="
echo ""

# Docker
command -v docker >/dev/null 2>&1 && echo "✅ Docker installed" || echo "❌ Docker missing"
docker ps >/dev/null 2>&1 && echo "✅ Docker running" || echo "❌ Docker not running"

# Docker Compose
docker compose version >/dev/null 2>&1 && echo "✅ Docker Compose installed" || echo "❌ Docker Compose missing"

# Make
command -v make >/dev/null 2>&1 && echo "✅ Make installed" || echo "❌ Make missing"

# .env file
[ -f srcs/.env ] && echo "✅ .env file exists" || echo "❌ .env file missing"

# Hosts file
grep -q "lomont.42.fr" /etc/hosts && echo "✅ DNS entry in /etc/hosts" || echo "⚠️ lomont.42.fr not in /etc/hosts"

# Data directories
[ -d /home/lomont/data/wordpress ] && echo "✅ WordPress data dir exists" || echo "⚠️ WordPress data dir missing"
[ -d /home/lomont/data/mariadb ] && echo "✅ MariaDB data dir exists" || echo "⚠️ MariaDB data dir missing"

echo ""
echo "=== End of Check ==="
```

**Exécution** :

```bash
chmod +x check_env.sh
./check_env.sh
```

---

## 🏗️ Architecture technique

### Vue d'ensemble du stack

```
┌──────────────────────────────────────────────────────────────────┐
│                         HOST MACHINE                              │
│                                                                   │
│  /home/lomont/data/    ┌─────────────────────────────┐           │
│  ├── wordpress/ ◄──────┤   Docker Volumes (bind)     │           │
│  └── mariadb/   ◄──────┤                             │           │
│                        └─────────────────────────────┘           │
│                                                                   │
│  ┌────────────────────────────────────────────────────────────┐  │
│  │              Docker Network: inception (bridge)            │  │
│  │                                                            │  │
│  │  ┌──────────┐   ┌──────────┐   ┌──────────┐             │  │
│  │  │  nginx   │   │wordpress │   │ mariadb  │             │  │
│  │  │  :443    │──▶│  :9000   │──▶│  :3306   │             │  │
│  │  └──────────┘   └──────────┘   └──────────┘             │  │
│  │       │              │               │                    │  │
│  │       │              └───────┬───────┘                    │  │
│  │       │                      │                            │  │
│  │       │         ┌────────────▼─────────────┐             │  │
│  │       │         │  Bonus Services:         │             │  │
│  │       │         │  - redis :6379           │             │  │
│  │       └────────▶│  - adminer :8080         │             │  │
│  │                 │  - portainer :9001       │             │  │
│  │                 │  - vsftpd :21            │             │  │
│  │                 │  - website               │             │  │
│  │                 └──────────────────────────┘             │  │
│  └────────────────────────────────────────────────────────────┘  │
│                                                                   │
│  Exposed Ports:                                                  │
│  443 (HTTPS) ──▶ nginx                                           │
│  3306 (MySQL) ──▶ mariadb                                        │
│  8080 (HTTP) ──▶ adminer [bonus]                                │
│  9001 (HTTP) ──▶ portainer [bonus]                              │
│  21, 21100-21110 ──▶ vsftpd [bonus]                             │
└──────────────────────────────────────────────────────────────────┘
```

### Détail des conteneurs

#### Nginx Container

**Dockerfile** : `srcs/requirements/nginx/Dockerfile`

```dockerfile
FROM alpine:3.22

# Installation nginx + openssl pour TLS
RUN apk update && apk add nginx openssl && \
    mkdir -p /run/nginx && \
    mv /etc/nginx/http.d/default.conf /etc/nginx/http.d/default.conf.disabled

# Copie des configurations
COPY ./conf/lomont.42.fr* /etc/nginx/http.d/
COPY ./tools/nginx_script.sh /tmp/

RUN mkdir -p /etc/nginx/ssl && chmod +x /tmp/nginx_script.sh

EXPOSE 443

ENTRYPOINT [ "/tmp/nginx_script.sh" ]
```

**Script d'entrypoint** : `nginx_script.sh`

- Génère un certificat SSL auto-signé si inexistant
- Vérifie la validité du certificat existant
- Sélectionne la configuration (bonus ou mandatory)
- Lance nginx en foreground (`daemon off`)

**Configuration Nginx** : `lomont.42.fr.conf`

```nginx
server {
    listen 443 ssl;
    server_name lomont.42.fr;

    ssl_certificate     /etc/nginx/ssl/inception.crt;
    ssl_certificate_key /etc/nginx/ssl/inception.key;
    ssl_protocols       TLSv1.2 TLSv1.3;

    root /var/www/html;
    index index.php index.html;

    # Reverse proxy vers PHP-FPM
    location ~ \.php$ {
        include fastcgi_params;
        try_files $uri =404;
        fastcgi_pass  wordpress:9000;  # Service name DNS
        fastcgi_param SCRIPT_FILENAME /var/www/html$fastcgi_script_name;
    }
}
```

#### WordPress Container

**Dockerfile** : `srcs/requirements/wordpress/Dockerfile`

```dockerfile
FROM alpine:3.22

# Installation PHP-FPM + extensions
RUN apk update && apk add \
    php82 php82-fpm php82-mysqli php82-curl php82-dom \
    php82-mbstring php82-xml php82-zip php82-pecl-redis \
    # ... autres extensions

# Installation WP-CLI
RUN wget https://raw.githubusercontent.com/wp-cli/builds/gh-pages/phar/wp-cli.phar && \
    chmod +x wp-cli.phar && \
    mv wp-cli.phar /usr/local/bin/wp

COPY ./conf/www.conf /etc/php82/php-fpm.d/
COPY ./tools/wp_config_script.sh /tmp

WORKDIR /var/www/html

ENTRYPOINT [ "/tmp/wp_config_script.sh" ]
```

**Script d'initialisation** : `wp_config_script.sh`

```bash
#!/bin/sh

sleep 10  # Attendre que MariaDB soit ready

if [ ! -f "/var/www/html/wp-config.php" ]; then
    # Téléchargement WordPress
    wp core download

    # Création wp-config.php
    wp config create \
        --dbname=$MYSQL_DATABASE \
        --dbuser=$MYSQL_USER \
        --dbpass=$MYSQL_PASSWORD \
        --dbhost=mariadb

    # Installation WordPress
    wp core install \
        --url=$DOMAIN \
        --title=$WEBSITE_NAME \
        --admin_user=$WP_ADMIN_USER \
        --admin_password=$WP_ADMIN_PASSWORD \
        --admin_email=$WP_ADMIN_EMAIL

    # Création d'un utilisateur secondaire
    wp user create $WP_USER_LOGIN $WP_USER_EMAIL \
        --user_pass=$WP_USER_PASSWORD \
        --role=author

    # Permissions
    chown -R nobody:nobody /var/www/html
fi

# Si mode bonus : activer Redis
if [ $BONUS = "true" ]; then
    wp plugin install redis-cache --activate
    wp config set WP_REDIS_HOST redis
    wp config set WP_REDIS_PORT 6379
    wp redis enable
fi

exec /usr/sbin/php-fpm82 -F
```

#### MariaDB Container

**Dockerfile** : `srcs/requirements/mariadb/Dockerfile`

```dockerfile
FROM alpine:3.22

RUN apk update && apk add mariadb mariadb-client

COPY ./conf/mariadb-server.cnf /etc/my.cnf.d/
COPY ./tools/mariadb_startup.sh /tmp

RUN mkdir -p /var/lib/mysql /run/mysqld && \
    chown -R mysql:mysql /var/lib/mysql /run/mysqld && \
    chmod +x /tmp/mariadb_startup.sh

EXPOSE 3306

ENTRYPOINT [ "/tmp/mariadb_startup.sh" ]
```

**Script d'initialisation** : `mariadb_startup.sh`

```bash
#!/bin/sh

if [ ! -d "/var/lib/mysql/$MYSQL_DATABASE" ]; then
    # Initialisation du datadir
    mysql_install_db --user=mysql --datadir=/var/lib/mysql

    # Lancement temporaire pour setup
    /usr/bin/mysqld --user=mysql --datadir=/var/lib/mysql &
    sleep 5

    # Création base de données et utilisateur
    mysql -e "CREATE DATABASE IF NOT EXISTS \`${MYSQL_DATABASE}\`;"
    mysql -e "CREATE USER IF NOT EXISTS \`${MYSQL_USER}\`@'%' IDENTIFIED BY '${MYSQL_PASSWORD}';"
    mysql -e "GRANT ALL PRIVILEGES ON \`${MYSQL_DATABASE}\`.* TO \`${MYSQL_USER}\`@'%';"
    mysql -e "ALTER USER 'root'@'localhost' IDENTIFIED BY '${MYSQL_ROOT_PASSWORD}';"
    mysql -e "FLUSH PRIVILEGES;"

    # Arrêt du serveur temporaire
    mysqladmin -u root -p${MYSQL_ROOT_PASSWORD} shutdown
fi

# Lancement en foreground avec bind 0.0.0.0
exec /usr/bin/mysqld --user=mysql --datadir=/var/lib/mysql --bind-address=0.0.0.0
```

### Docker Compose

**Fichier** : `srcs/docker-compose.yml`

**Concepts clés** :

1. **Services** : Définition de chaque conteneur
2. **Networks** : Réseau bridge `inception` pour l'isolation
3. **Volumes** : Bind mounts vers `/home/lomont/data`
4. **Depends_on** : Ordre de démarrage (MariaDB → WordPress → Nginx)
5. **Profiles** : Services bonus activés uniquement avec `--profile bonus`

**Extrait analysé** :

```yaml
services:
  nginx:
    container_name: nginx
    build: ./requirements/nginx/
    depends_on:
      - wordpress
    env_file:
      - .env
    volumes:
      - wordpress_data:/var/www/html  # Partagé avec WordPress
    ports:
      - "443:443"
    networks:
      - inception
    restart: always

volumes:
  wordpress_data:
    driver: local
    driver_opts:
      type: none      # Bind mount (pas un volume Docker géré)
      o: bind
      device: /home/lomont/data/wordpress

networks:
  inception:
    driver: bridge    # Réseau isolé avec DNS interne
```

### Makefile

**Fichier** : `Makefile`

**Règles principales** :

```makefile
# Variables
SRCS_DIR    = ./srcs
COMPOSE     = docker compose -f $(SRCS_DIR)/docker-compose.yml
DATA_DIR    = /home/lomont/data

# Démarrage mandatory
up: setup_dirs set_bonus_false
    @$(COMPOSE) up -d --remove-orphans

# Démarrage bonus
bonus: setup_dirs set_bonus_true
    @$(COMPOSE) --profile bonus up -d --remove-orphans

# Arrêt
down:
    @$(COMPOSE) --profile bonus down

# Nettoyage complet
fclean: down
    @$(COMPOSE) down -v --rmi all --remove-orphans
    @docker system prune -af --volumes
    @sudo rm -rf $(DATA_DIR)/*

# Helpers
setup_dirs:
    @mkdir -p $(DATA_DIR)/wordpress $(DATA_DIR)/mariadb

set_bonus_false:
    @sed -i 's/^BONUS=.*/BONUS="false"/' $(SRCS_DIR)/.env
```

---

## 🔨 Build et lancement

### Build process

#### Build manuel (Docker)

```bash
# Build d'une image spécifique
docker build -t inception-nginx ./srcs/requirements/nginx

# Build avec no-cache (force rebuild)
docker build --no-cache -t inception-wordpress ./srcs/requirements/wordpress

# Build avec arguments
docker build --build-arg PHP_VERSION=8.2 -t inception-wordpress ./srcs/requirements/wordpress
```

#### Build via Docker Compose

```bash
cd /Users/miniklar/42_miniklar/Inception/srcs

# Build tous les services
docker compose build

# Build avec no-cache
docker compose build --no-cache

# Build un service spécifique
docker compose build nginx

# Build et démarrage en une commande
docker compose up --build -d
```

#### Build via Makefile (recommandé)

```bash
# Build implicite au premier lancement
make up

# Forcer un rebuild
make fclean
make up

# Rebuild après modification d'un Dockerfile
make down
docker compose build --no-cache
make up
```

### Lancement du projet

#### Démarrage mandatory (services de base)

```bash
make up
# ou simplement
make
```

**Services démarrés** :
- nginx (port 443)
- wordpress (port 9000 interne)
- mariadb (port 3306)

**Processus** :
1. Création des répertoires `/home/lomont/data/{wordpress,mariadb}`
2. Modification de `.env` : `BONUS="false"`
3. Build des images (si nécessaire)
4. Création du réseau `inception`
5. Démarrage de `mariadb`
   - Initialisation de la base de données
   - Création de l'utilisateur WordPress
6. Démarrage de `wordpress`
   - Téléchargement de WordPress
   - Configuration wp-config.php
   - Installation de WordPress
   - Création des utilisateurs
7. Démarrage de `nginx`
   - Génération du certificat SSL
   - Configuration du reverse proxy

**Temps d'initialisation** : 1-3 minutes (première fois)

**Vérification** :

```bash
# Status des conteneurs
docker compose -f srcs/docker-compose.yml ps

# Logs temps réel
docker compose -f srcs/docker-compose.yml logs -f

# Test de connectivité
curl -k https://lomont.42.fr
```

#### Démarrage bonus (tous les services)

```bash
make bonus
```

**Services additionnels** :
- redis (cache WordPress)
- adminer (interface DB)
- portainer (UI Docker)
- vsftpd (serveur FTP)
- website (site statique Node.js)

**Différences** :
- Flag `--profile bonus` active les conteneurs avec `profiles: [bonus]`
- WordPress installe et active le plugin `redis-cache`
- Nginx utilise la configuration bonus (routes additionnelles)

**Commande équivalente** :

```bash
cd srcs
sed -i 's/^BONUS=.*/BONUS="true"/' .env
docker compose --profile bonus up -d --remove-orphans
```

### Options de lancement avancées

#### Mode détaché vs foreground

```bash
# Détaché (background) - par défaut
docker compose up -d

# Foreground (voir logs en direct)
docker compose up

# Suivre les logs après lancement détaché
docker compose logs -f
```

#### Rebuild sélectif

```bash
# Rebuild et restart un service
docker compose up -d --build wordpress

# Force recreate sans rebuild
docker compose up -d --force-recreate nginx
```

#### Scaling (non applicable ici car services uniques)

```bash
# Exemple si on voulait 3 instances de WordPress
docker compose up -d --scale wordpress=3
```

---

## 🐳 Gestion des conteneurs

### Commandes de base

#### Lister les conteneurs

```bash
# Tous les conteneurs en cours
docker ps

# Tous les conteneurs (y compris arrêtés)
docker ps -a

# Filtrer par nom
docker ps --filter "name=nginx"

# Format personnalisé
docker ps --format "table {{.Names}}\t{{.Status}}\t{{.Ports}}"

# Via Compose
docker compose ps
```

#### Démarrer/Arrêter

```bash
# Arrêter tous les services
docker compose down

# Arrêter un service spécifique
docker compose stop nginx

# Démarrer un service arrêté
docker compose start nginx

# Redémarrer un service
docker compose restart wordpress

# Pause/Unpause (suspend sans tuer)
docker compose pause mariadb
docker compose unpause mariadb
```

#### Supprimer des conteneurs

```bash
# Supprimer les conteneurs arrêtés
docker compose down

# Supprimer avec les volumes
docker compose down -v

# Supprimer avec les images
docker compose down --rmi all

# Forcer la suppression d'un conteneur
docker rm -f nginx
```

### Inspection et debugging

#### Logs

```bash
# Logs de tous les services
docker compose logs

# Logs d'un service spécifique
docker compose logs nginx
docker compose logs -f wordpress  # Follow

# Limiter le nombre de lignes
docker compose logs --tail=50 mariadb

# Timestamps
docker compose logs -t

# Depuis un moment donné
docker compose logs --since 5m
docker compose logs --since 2025-01-25T10:00:00

# Logs via Docker CLI
docker logs nginx
docker logs --tail=100 -f wordpress
```

#### Inspection

```bash
# Détails complets du conteneur
docker inspect nginx

# Extraire une info spécifique (avec jq)
docker inspect nginx | jq '.[0].NetworkSettings.IPAddress'

# État d'un conteneur
docker inspect --format='{{.State.Status}}' wordpress

# Variables d'environnement
docker inspect --format='{{range .Config.Env}}{{println .}}{{end}}' wordpress

# Via Compose
docker compose config  # Affiche la config résolue
```

#### Ressources et statistiques

```bash
# Stats temps réel (CPU, RAM, I/O)
docker stats

# Stats d'un conteneur spécifique
docker stats nginx

# Snapshot unique
docker stats --no-stream

# Processus dans un conteneur
docker top nginx
docker top wordpress

# Événements Docker
docker events  # Temps réel
docker events --since 10m
```

### Exécution de commandes

#### Shell interactif

```bash
# Alpine Linux (sh)
docker exec -it nginx sh
docker exec -it wordpress sh
docker exec -it mariadb sh

# Debian/Ubuntu (bash)
docker exec -it portainer bash

# En tant que root
docker exec -it -u root wordpress sh
```

#### Commandes one-shot

```bash
# Test réseau
docker exec nginx ping -c 3 wordpress
docker exec wordpress ping -c 3 mariadb

# MySQL queries
docker exec mariadb mysql -u root -p${MYSQL_ROOT_PASSWORD} -e "SHOW DATABASES;"
docker exec mariadb mysqldump -u root -p${MYSQL_ROOT_PASSWORD} wordpress_db > backup.sql

# WordPress WP-CLI
docker exec wordpress wp user list
docker exec wordpress wp plugin list
docker exec wordpress wp cache flush

# Redis
docker exec redis redis-cli ping
docker exec redis redis-cli INFO stats

# Vérifier un fichier
docker exec nginx cat /etc/nginx/http.d/lomont.42.fr.conf
docker exec wordpress cat /var/www/html/wp-config.php

# Tester PHP
docker exec wordpress php -v
docker exec wordpress php -m  # Modules installés
```

### Gestion du réseau

#### Inspecter le réseau

```bash
# Lister les réseaux
docker network ls

# Détails du réseau inception
docker network inspect srcs_inception

# Conteneurs connectés
docker network inspect srcs_inception --format='{{range .Containers}}{{.Name}} {{.IPv4Address}}{{println}}{{end}}'
```

#### Connectivité inter-services

```bash
# Test DNS interne
docker exec wordpress getent hosts mariadb
docker exec nginx getent hosts wordpress

# Test port
docker exec wordpress nc -zv mariadb 3306
docker exec nginx nc -zv wordpress 9000

# Curl entre services
docker exec nginx wget -O- http://website:3000
```

### Gestion des images

```bash
# Lister les images
docker images

# Filtrer les images Inception
docker images | grep srcs

# Supprimer une image
docker rmi srcs-nginx

# Supprimer toutes les images non utilisées
docker image prune -a

# Taille des images
docker images --format "table {{.Repository}}\t{{.Tag}}\t{{.Size}}"

# Historique d'une image (layers)
docker history srcs-wordpress

# Rebuild sans cache
docker compose build --no-cache wordpress
```

### Automatisation via Makefile

```bash
# Status formaté
make status

# Logs en follow
make logs

# Rebuild complet
make re  # = make fclean + make up
```

---

## 💾 Gestion des volumes

### Types de volumes

Dans ce projet, on utilise des **bind mounts** (pas des volumes Docker gérés) :

```yaml
volumes:
  wordpress_data:
    driver: local
    driver_opts:
      type: none       # Bind mount explicite
      o: bind
      device: /home/lomont/data/wordpress  # Chemin host
```

**Avantages** :
- ✅ Accès direct depuis l'host
- ✅ Backup facile
- ✅ Édition directe des fichiers
- ❌ Moins portable entre OS
- ❌ Permissions peuvent être complexes

### Commandes de base

#### Lister les volumes

```bash
# Via Docker
docker volume ls

# Filtrer les volumes du projet
docker volume ls | grep srcs

# Inspecter un volume
docker volume inspect srcs_wordpress_data
docker volume inspect srcs_mariadb_data
```

**Output exemple** :

```json
[
  {
    "Name": "srcs_wordpress_data",
    "Driver": "local",
    "Mountpoint": "/home/lomont/data/wordpress",
    "Options": {
      "device": "/home/lomont/data/wordpress",
      "o": "bind",
      "type": "none"
    }
  }
]
```

#### Vérifier l'utilisation

```bash
# Taille des volumes
docker system df -v

# Taille des répertoires bind
du -sh /home/lomont/data/wordpress
du -sh /home/lomont/data/mariadb

# Détail récursif
du -h --max-depth=2 /home/lomont/data/wordpress
```

#### Supprimer des volumes

```bash
# Via Compose (supprime volumes définis dans docker-compose.yml)
docker compose down -v

# Supprimer tous les volumes non utilisés
docker volume prune

# Forcer la suppression d'un volume spécifique
docker volume rm srcs_wordpress_data

# Attention : cela supprime les DONNÉES !
```

### Manipulation des données

#### Accès direct aux fichiers

```bash
# WordPress
ls -lah /home/lomont/data/wordpress/
ls -lah /home/lomont/data/wordpress/wp-content/uploads/
ls -lah /home/lomont/data/wordpress/wp-content/themes/

# MariaDB (nécessite sudo)
sudo ls -lah /home/lomont/data/mariadb/
```

#### Backup

**WordPress** :

```bash
# Backup complet
tar -czf wordpress_backup_$(date +%Y%m%d).tar.gz /home/lomont/data/wordpress

# Backup uniquement uploads
tar -czf uploads_backup.tar.gz /home/lomont/data/wordpress/wp-content/uploads

# Sync vers un autre serveur
rsync -avz /home/lomont/data/wordpress user@remote:/backups/
```

**MariaDB** :

```bash
# Dump SQL
docker exec mariadb mysqldump -u root -p${MYSQL_ROOT_PASSWORD} \
    wordpress_db > wordpress_db_backup_$(date +%Y%m%d).sql

# Dump avec compression
docker exec mariadb mysqldump -u root -p${MYSQL_ROOT_PASSWORD} \
    wordpress_db | gzip > wordpress_db_backup.sql.gz

# Dump de toutes les databases
docker exec mariadb mysqldump -u root -p${MYSQL_ROOT_PASSWORD} \
    --all-databases > full_backup.sql

# Backup du datadir (arrêter MariaDB avant)
docker compose stop mariadb
sudo tar -czf mariadb_datadir_backup.tar.gz /home/lomont/data/mariadb
docker compose start mariadb
```

#### Restauration

**WordPress** :

```bash
# Restaurer depuis archive
tar -xzf wordpress_backup.tar.gz -C /

# Restaurer les permissions
sudo chown -R 65534:65534 /home/lomont/data/wordpress  # UID nobody
```

**MariaDB** :

```bash
# Restaurer un dump SQL
docker exec -i mariadb mysql -u root -p${MYSQL_ROOT_PASSWORD} \
    wordpress_db < wordpress_db_backup.sql

# Avec gzip
gunzip < wordpress_db_backup.sql.gz | \
    docker exec -i mariadb mysql -u root -p${MYSQL_ROOT_PASSWORD} wordpress_db

# Restaurer toutes les databases
docker exec -i mariadb mysql -u root -p${MYSQL_ROOT_PASSWORD} < full_backup.sql
```

### Permissions

#### Problèmes courants

```bash
# "Permission denied" lors de l'écriture
sudo chown -R 65534:65534 /home/lomont/data/wordpress  # nobody:nobody

# MariaDB ne démarre pas (permissions datadir)
sudo chown -R 100:101 /home/lomont/data/mariadb  # mysql:mysql

# Vérifier les UIDs/GIDs
docker exec wordpress id nobody
docker exec mariadb id mysql
```

#### Bonnes pratiques

```bash
# Permissions WordPress recommandées
sudo find /home/lomont/data/wordpress -type d -exec chmod 755 {} \;
sudo find /home/lomont/data/wordpress -type f -exec chmod 644 {} \;

# MariaDB (datadir doit être restrictif)
sudo chmod 700 /home/lomont/data/mariadb
```

---

## 💿 Persistance des données

### Où sont stockées les données ?

#### Localisation physique

```
/home/lomont/data/
├── wordpress/
│   ├── wp-admin/              # Core WordPress (admin)
│   ├── wp-content/
│   │   ├── themes/            # Thèmes installés
│   │   ├── plugins/           # Plugins installés
│   │   └── uploads/           # 📸 Médias uploadés (IMPORTANT)
│   ├── wp-includes/           # Core WordPress (librairies)
│   ├── wp-config.php          # 🔑 Configuration (DB credentials)
│   └── index.php
│
└── mariadb/
    ├── mysql/                 # Tables système MySQL
    ├── wordpress_db/          # 💾 Base de données WordPress
    │   ├── wp_posts.ibd       # Articles et pages
    │   ├── wp_users.ibd       # Utilisateurs
    │   ├── wp_options.ibd     # Configurations
    │   └── ...                # Autres tables
    ├── ib_logfile0            # Transaction logs
    └── ibdata1                # Tablespace système
```

#### Mapping conteneur ↔ host

| Conteneur | Chemin conteneur | Chemin host | Volume |
|-----------|------------------|-------------|--------|
| **nginx** | `/var/www/html` | `/home/lomont/data/wordpress` | `wordpress_data` |
| **wordpress** | `/var/www/html` | `/home/lomont/data/wordpress` | `wordpress_data` |
| **mariadb** | `/var/lib/mysql` | `/home/lomont/data/mariadb` | `mariadb_data` |

**Note** : Nginx et WordPress partagent le même volume pour servir les fichiers PHP.

### Cycle de vie des données

#### Premier démarrage (données vides)

```bash
make up
```

**Ce qui se passe** :

1. **MariaDB** :
   - `mariadb_startup.sh` vérifie si `/var/lib/mysql/wordpress_db` existe
   - Si non : initialisation avec `mysql_install_db`
   - Création de la database, utilisateurs, permissions
   - Shutdown temporaire puis démarrage en production

2. **WordPress** :
   - `wp_config_script.sh` vérifie si `/var/www/html/wp-config.php` existe
   - Si non : téléchargement WordPress avec WP-CLI
   - Création de `wp-config.php` (connexion DB)
   - Installation WordPress (tables créées dans MariaDB)
   - Création des utilisateurs admin et author

**Durée** : ~2-3 minutes

#### Redémarrage (données existantes)

```bash
make down
make up
```

**Ce qui se passe** :

1. **MariaDB** :
   - Détecte que `/var/lib/mysql/wordpress_db` existe
   - Skip l'initialisation
   - Démarre directement en mode production
   - Charge les tables existantes

2. **WordPress** :
   - Détecte que `/var/www/html/wp-config.php` existe
   - Skip le téléchargement et l'installation
   - Démarre PHP-FPM directement
   - WordPress se connecte à la DB existante

**Durée** : ~10-30 secondes

#### Suppression des conteneurs (données préservées)

```bash
make down
```

- ✅ Conteneurs supprimés
- ✅ Réseau supprimé
- ✅ **Données PRÉSERVÉES** dans `/home/lomont/data`
- ✅ Images préservées

**Résultat** : Prochain `make up` réutilise les données existantes.

#### Suppression complète (reset)

```bash
make fclean
```

- ❌ Conteneurs supprimés
- ❌ Images supprimées
- ❌ Volumes supprimés
- ❌ **Données SUPPRIMÉES** (`rm -rf /home/lomont/data/*`)

**Résultat** : Prochain `make up` refait une installation complète.

### Durabilité et intégrité

#### Test de persistence

```bash
# 1. Créer du contenu dans WordPress
# Aller sur https://lomont.42.fr/wp-admin
# Créer un post "Test Persistence"

# 2. Arrêter tout
make down

# 3. Vérifier que les fichiers existent encore
ls /home/lomont/data/wordpress/wp-content/
sudo ls /home/lomont/data/mariadb/wordpress_db/

# 4. Redémarrer
make up

# 5. Vérifier que le post existe toujours
curl -k https://lomont.42.fr | grep "Test Persistence"
```

#### Backup automatisé

**Script** : `backup.sh`

```bash
#!/bin/bash

BACKUP_DIR="/backups/inception"
DATE=$(date +%Y%m%d_%H%M%S)

# Créer le répertoire de backup
mkdir -p $BACKUP_DIR

# Backup WordPress files
echo "Backing up WordPress files..."
tar -czf $BACKUP_DIR/wordpress_$DATE.tar.gz /home/lomont/data/wordpress

# Backup MariaDB
echo "Backing up MariaDB..."
docker exec mariadb mysqldump -u root -p${MYSQL_ROOT_PASSWORD} \
    --all-databases | gzip > $BACKUP_DIR/mariadb_$DATE.sql.gz

# Cleanup old backups (garder 7 jours)
find $BACKUP_DIR -name "*.tar.gz" -mtime +7 -delete
find $BACKUP_DIR -name "*.sql.gz" -mtime +7 -delete

echo "Backup completed: $BACKUP_DIR"
```

**Cron job** :

```bash
# Backup quotidien à 2h du matin
0 2 * * * /path/to/backup.sh >> /var/log/inception_backup.log 2>&1
```

### Migration des données

#### Vers un autre serveur

**Export** :

```bash
# Sur le serveur source
tar -czf inception_data_export.tar.gz /home/lomont/data
docker exec mariadb mysqldump -u root -p${MYSQL_ROOT_PASSWORD} \
    --all-databases > inception_db_export.sql
```

**Import** :

```bash
# Sur le serveur destination
# 1. Copier les archives
scp inception_data_export.tar.gz user@destination:/tmp/
scp inception_db_export.sql user@destination:/tmp/

# 2. Extraire les fichiers
sudo tar -xzf /tmp/inception_data_export.tar.gz -C /

# 3. Démarrer les services
make up

# 4. Restaurer la DB
docker exec -i mariadb mysql -u root -p${MYSQL_ROOT_PASSWORD} < /tmp/inception_db_export.sql
```

#### Changement de domaine

```bash
# 1. Modifier .env
sed -i 's/lomont.42.fr/nouveau-domaine.com/g' srcs/.env

# 2. Update WordPress dans la DB
docker exec mariadb mysql -u root -p${MYSQL_ROOT_PASSWORD} wordpress_db -e \
    "UPDATE wp_options SET option_value='https://nouveau-domaine.com' WHERE option_name='siteurl' OR option_name='home';"

# 3. Update /etc/hosts
sudo sed -i 's/lomont.42.fr/nouveau-domaine.com/g' /etc/hosts

# 4. Rebuild
make down
make up
```

---

## 🐛 Développement et debugging

### Environnement de développement

#### Hot-reload des configurations

**Nginx** :

```bash
# Modifier la config
nano srcs/requirements/nginx/conf/lomont.42.fr.conf

# Recharger nginx (sans rebuild)
docker exec nginx nginx -s reload

# Ou redémarrer le conteneur
docker compose restart nginx
```

**WordPress PHP** :

```bash
# Modifier un fichier
nano /home/lomont/data/wordpress/wp-content/themes/twentytwentyfour/functions.php

# Pas besoin de restart (PHP-FPM recharge automatiquement)
# Juste refresh la page dans le navigateur
```

#### Logs de développement

**Activer le debug WordPress** :

```bash
docker exec wordpress wp config set WP_DEBUG true --raw
docker exec wordpress wp config set WP_DEBUG_LOG true --raw
docker exec wordpress wp config set WP_DEBUG_DISPLAY false --raw

# Voir les logs
docker exec wordpress tail -f /var/www/html/wp-content/debug.log
```

**Logs Nginx** :

```bash
# Access log
docker exec nginx tail -f /var/log/nginx/access.log

# Error log
docker exec nginx tail -f /var/log/nginx/error.log
```

**Logs MariaDB** :

```bash
# General log (activer d'abord)
docker exec mariadb mysql -u root -p${MYSQL_ROOT_PASSWORD} -e \
    "SET GLOBAL general_log = 'ON';"

# Voir le log
docker exec mariadb tail -f /var/lib/mysql/$(hostname).log
```

### Debugging Docker

#### Build debugging

```bash
# Build avec output détaillé
docker compose build --progress=plain --no-cache nginx

# Inspecter les layers
docker history srcs-nginx

# Tester un Dockerfile interactivement
docker run -it --rm alpine:3.22 sh
# Puis exécuter les commandes du Dockerfile manuellement
```

#### Runtime debugging

```bash
# Vérifier les variables d'environnement
docker exec wordpress env | grep MYSQL

# Inspecter les processus
docker exec wordpress ps aux

# Vérifier les ports écoutés
docker exec nginx netstat -tuln

# Test de connectivité
docker exec wordpress telnet mariadb 3306
docker exec nginx wget -O- http://wordpress:9000/index.php
```

#### Réseau debugging

```bash
# Inspecter le réseau
docker network inspect srcs_inception

# Tester la résolution DNS
docker exec wordpress nslookup mariadb
docker exec nginx ping -c 3 wordpress

# Capturer le traffic (si tcpdump installé)
docker exec nginx tcpdump -i any port 443
```

### Outils de debugging

#### WP-CLI (WordPress CLI)

```bash
# Infos générales
docker exec wordpress wp core version
docker exec wordpress wp core check-update

# Gestion des plugins
docker exec wordpress wp plugin list
docker exec wordpress wp plugin activate akismet
docker exec wordpress wp plugin deactivate akismet

# Gestion des thèmes
docker exec wordpress wp theme list
docker exec wordpress wp theme activate twentytwentyfour

# Gestion des users
docker exec wordpress wp user list
docker exec wordpress wp user meta get 1 --keys

# Cache
docker exec wordpress wp cache flush
docker exec wordpress wp transient delete --all

# Database
docker exec wordpress wp db check
docker exec wordpress wp db optimize
docker exec wordpress wp db export

# Search/replace (ex: après migration)
docker exec wordpress wp search-replace 'old-domain.com' 'new-domain.com'
```

#### MySQL/MariaDB CLI

```bash
# Connexion interactive
docker exec -it mariadb mysql -u root -p${MYSQL_ROOT_PASSWORD}

# Requêtes directes
docker exec mariadb mysql -u root -p${MYSQL_ROOT_PASSWORD} wordpress_db -e \
    "SELECT * FROM wp_users;"

# Vérifier les tables
docker exec mariadb mysql -u root -p${MYSQL_ROOT_PASSWORD} -e \
    "USE wordpress_db; SHOW TABLES;"

# Taille des tables
docker exec mariadb mysql -u root -p${MYSQL_ROOT_PASSWORD} -e \
    "SELECT table_name, ROUND(((data_length + index_length) / 1024 / 1024), 2) AS 'Size (MB)' \
     FROM information_schema.TABLES WHERE table_schema = 'wordpress_db';"
```

#### Redis CLI (Bonus)

```bash
# Test connexion
docker exec redis redis-cli ping

# Infos
docker exec redis redis-cli INFO

# Voir les clés
docker exec redis redis-cli KEYS '*'

# Stats cache WordPress
docker exec redis redis-cli INFO stats

# Flush cache
docker exec redis redis-cli FLUSHALL
```

### Problèmes courants

#### "Database connection error"

**Diagnostic** :

```bash
# 1. Vérifier que MariaDB est running
docker ps | grep mariadb

# 2. Tester la connexion
docker exec wordpress mysql -h mariadb -u $MYSQL_USER -p$MYSQL_PASSWORD -e "SELECT 1;"

# 3. Vérifier les credentials dans wp-config.php
docker exec wordpress grep DB_ /var/www/html/wp-config.php

# 4. Vérifier les logs MariaDB
docker logs mariadb | tail -50
```

**Solution** :

```bash
# Recréer la DB
make down
sudo rm -rf /home/lomont/data/mariadb/*
make up
```

#### "502 Bad Gateway"

**Diagnostic** :

```bash
# 1. Vérifier que WordPress (PHP-FPM) est running
docker ps | grep wordpress

# 2. Vérifier que PHP-FPM écoute sur le port 9000
docker exec wordpress netstat -tuln | grep 9000

# 3. Tester la connexion depuis Nginx
docker exec nginx wget -O- http://wordpress:9000

# 4. Logs Nginx et WordPress
docker logs nginx
docker logs wordpress
```

**Solution** :

```bash
# Redémarrer WordPress
docker compose restart wordpress
```

#### Certificat SSL expiré

```bash
# Vérifier la validité
docker exec nginx openssl x509 -in /etc/nginx/ssl/inception.crt -noout -dates

# Regénérer
docker exec nginx rm /etc/nginx/ssl/inception.{crt,key}
docker compose restart nginx
```

---

## 📚 Workflows et bonnes pratiques

### Workflow de développement

#### 1. Modifier du code

```bash
# Clone du repo (si nouveau)
git clone <repo> inception
cd inception

# Créer une branche
git checkout -b feature/nouvelle-fonctionnalite

# Modifier les fichiers
nano srcs/requirements/wordpress/Dockerfile
nano srcs/requirements/nginx/conf/lomont.42.fr.conf
```

#### 2. Tester localement

```bash
# Rebuild et relancer
make down
docker compose build --no-cache
make up

# Vérifier les logs
docker compose logs -f

# Tester manuellement
curl -k https://lomont.42.fr
```

#### 3. Commit et push

```bash
git add .
git commit -m "feat: ajout de la configuration X"
git push origin feature/nouvelle-fonctionnalite
```

### Bonnes pratiques Docker

#### Dockerfile

✅ **À faire** :

```dockerfile
# Utiliser des versions spécifiques
FROM alpine:3.22

# Combiner les RUN pour réduire les layers
RUN apk update && apk add nginx openssl && \
    rm -rf /var/cache/apk/*

# Nettoyer le cache
RUN apk add --no-cache nginx

# User non-root quand possible
USER nobody

# COPY vs ADD : préférer COPY
COPY ./conf /etc/nginx/

# Healthcheck
HEALTHCHECK --interval=30s --timeout=3s \
  CMD wget -q --spider http://localhost || exit 1
```

❌ **À éviter** :

```dockerfile
# Version "latest" (non déterministe)
FROM alpine:latest

# Layers multiples inutiles
RUN apk update
RUN apk add nginx
RUN apk add openssl

# Secrets dans les images
ENV MYSQL_PASSWORD=secret123

# Root user par défaut
# (pas de USER défini)
```

#### Docker Compose

✅ **À faire** :

```yaml
# Noms de conteneurs explicites
container_name: nginx

# Healthchecks
healthcheck:
  test: ["CMD", "nginx", "-t"]
  interval: 30s
  timeout: 5s

# Restart policies
restart: unless-stopped

# Limits de ressources
deploy:
  resources:
    limits:
      cpus: '0.5'
      memory: 512M

# Depends_on avec conditions
depends_on:
  mariadb:
    condition: service_healthy
```

#### Sécurité

```bash
# Ne JAMAIS commit le .env
echo "srcs/.env" >> .gitignore

# Utiliser des secrets complexes
openssl rand -base64 32

# Scanner les images pour vulnérabilités
docker scan srcs-nginx

# Limiter les capabilities
docker run --cap-drop=ALL --cap-add=NET_BIND_SERVICE nginx

# Read-only filesystem quand possible
docker run --read-only nginx
```

### Checklist avant production

- [ ] **Secrets** : Mots de passe forts (>16 chars), rotations régulières
- [ ] **Backup** : Script automatisé, testé, offsite
- [ ] **Monitoring** : Logs centralisés, alertes sur erreurs
- [ ] **SSL** : Certificat valide (Let's Encrypt), renouvellement auto
- [ ] **Updates** : Images à jour, scan de vulnérabilités
- [ ] **Resources** : Limits CPU/RAM, healthchecks
- [ ] **Firewall** : Ports minimaux exposés (443 uniquement en prod)
- [ ] **Documentation** : README, runbook, procédures d'urgence

### Commandes de référence rapide

```bash
# === BUILD ===
make                    # Build + start mandatory
make bonus              # Build + start bonus
docker compose build    # Build all services
docker compose build --no-cache nginx  # Force rebuild

# === START/STOP ===
make up                 # Start
make down               # Stop
docker compose restart nginx  # Restart one service

# === LOGS ===
make logs               # All logs
docker compose logs -f wordpress  # Follow one service
docker logs nginx --tail=100      # Last 100 lines

# === EXEC ===
docker exec -it nginx sh          # Interactive shell
docker exec wordpress wp user list  # Run command

# === INSPECT ===
docker ps               # Running containers
docker compose ps       # Compose services
docker inspect nginx    # Full details
docker stats            # Resource usage

# === VOLUMES ===
docker volume ls        # List volumes
du -sh /home/lomont/data/*  # Check sizes

# === CLEANUP ===
make clean              # Prune unused
make fclean             # Full reset
docker system prune -af --volumes  # Nuclear option

# === DEBUG ===
docker compose config   # Validate compose file
docker exec wordpress php -v  # Check PHP version
docker exec mariadb mysql -V  # Check MariaDB version
```

---

## 📞 Ressources et support

### Documentation officielle

- **Docker** : https://docs.docker.com/
- **Docker Compose** : https://docs.docker.com/compose/
- **Alpine Linux** : https://wiki.alpinelinux.org/
- **Nginx** : https://nginx.org/en/docs/
- **MariaDB** : https://mariadb.com/kb/en/
- **WordPress** : https://wordpress.org/support/
- **WP-CLI** : https://wp-cli.org/
- **PHP-FPM** : https://www.php.net/manual/en/install.fpm.php
- **Redis** : https://redis.io/documentation

### Outils utiles

- **Portainer** : Interface web pour gérer Docker
- **Adminer** : Interface DB légère
- **Docker Dive** : Analyser les layers d'images
- **ctop** : Top pour containers Docker
- **Lazydocker** : TUI pour gérer Docker

### Fichiers de configuration clés

| Fichier | Description |
|---------|-------------|
| [Makefile](Makefile) | Automation du projet |
| [docker-compose.yml](srcs/docker-compose.yml) | Orchestration services |
| [.env](srcs/.env) | Variables d'environnement |
| [nginx.conf](srcs/requirements/nginx/conf/nginx.conf) | Config Nginx globale |
| [lomont.42.fr.conf](srcs/requirements/nginx/conf/lomont.42.fr.conf) | Vhost Nginx |
| [www.conf](srcs/requirements/wordpress/conf/www.conf) | Config PHP-FPM |
| [mariadb-server.cnf](srcs/requirements/mariadb/conf/mariadb-server.cnf) | Config MariaDB |

---

## ✅ Checklist développeur

### Setup initial

- [ ] Docker et Docker Compose installés
- [ ] Make installé
- [ ] Fichier `srcs/.env` créé et configuré
- [ ] `/etc/hosts` contient `127.0.0.1 lomont.42.fr`
- [ ] Répertoires `/home/lomont/data/{wordpress,mariadb}` créés
- [ ] Permissions correctes sur les répertoires
- [ ] Première build réussie (`make up`)
- [ ] Site accessible sur https://lomont.42.fr
- [ ] Connexion admin WordPress fonctionnelle

### Développement quotidien

- [ ] Branch Git créée pour la feature
- [ ] Modifications testées localement
- [ ] Logs vérifiés (pas d'erreurs)
- [ ] Build sans warnings
- [ ] Tests manuels OK
- [ ] Commit avec message descriptif
- [ ] Push sur le repo

### Avant merge/production

- [ ] Code review effectué
- [ ] Build clean (`make fclean && make bonus`)
- [ ] Tous les services démarrent
- [ ] Healthchecks OK
- [ ] Backup testé et fonctionnel
- [ ] Documentation mise à jour
- [ ] Secrets renouvelés si nécessaire

---

**Version** : 1.0
**Dernière mise à jour** : Janvier 2026
**Auteur** : lomont (42 Student)
**Projet** : Inception (42 Curriculum)
**License** : MIT

---

*Happy containerizing! 🐳*
