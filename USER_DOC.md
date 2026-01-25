# 📚 USER_DOC - Guide Utilisateur Inception

> **Documentation utilisateur complète pour le déploiement et la gestion de l'infrastructure Inception**

---

## 📋 Table des matières

1. [Vue d'ensemble](#-vue-densemble)
2. [Services fournis](#-services-fournis)
3. [Démarrage et arrêt](#-démarrage-et-arrêt)
4. [Accès aux services](#-accès-aux-services)
5. [Gestion des credentials](#-gestion-des-credentials)
6. [Vérification de l'état des services](#-vérification-de-létat-des-services)
7. [Dépannage](#-dépannage)

---

## 🎯 Vue d'ensemble

**Inception** est une infrastructure web complète basée sur Docker Compose qui fournit un site WordPress moderne avec tous les services nécessaires pour un environnement de production.

### Architecture

L'infrastructure utilise une architecture microservices où chaque composant est isolé dans son propre conteneur Docker :

```
┌─────────────────────────────────────────────────────────┐
│                    Internet / Réseau                     │
└────────────────────┬────────────────────────────────────┘
                     │
                     ▼
              ┌──────────────┐
              │    NGINX     │  Port 443 (HTTPS)
              │ (Reverse     │  Certificat TLS
              │  Proxy)      │
              └──────┬───────┘
                     │
        ┌────────────┼────────────┐
        ▼            ▼            ▼
   ┌─────────┐  ┌─────────┐  ┌─────────┐
   │WordPress│  │ Adminer │  │ Website │  (Services Web)
   │PHP-FPM  │  │  (DB)   │  │ Node.js │
   └────┬────┘  └────┬────┘  └─────────┘
        │            │
        └────────────┼──────────┐
                     ▼          ▼
              ┌──────────────────────┐
              │      MariaDB         │  Port 3306
              │  (Base de données)   │
              └──────────────────────┘
                     ▲
              ┌──────┴──────┐
              │    Redis    │  Port 6379 (Cache)
              └─────────────┘

   Bonus: FTP, Portainer (gestion Docker)
```

### Deux modes de fonctionnement

- **Mode Mandatory** : Services essentiels uniquement (Nginx, WordPress, MariaDB)
- **Mode Bonus** : Tous les services + outils supplémentaires

---

## 🔧 Services fournis

### Services principaux (Mandatory)

#### 1. **NGINX** - Serveur Web & Reverse Proxy
- **Rôle** : Point d'entrée unique de l'infrastructure
- **Fonctions** :
  - Sert les requêtes HTTPS (TLS/SSL)
  - Reverse proxy vers WordPress et autres services
  - Gestion des certificats SSL
- **Port** : 443 (HTTPS)
- **Protocoles** : TLSv1.2, TLSv1.3

#### 2. **WordPress** - CMS (Content Management System)
- **Rôle** : Plateforme de gestion de contenu web
- **Fonctions** :
  - Site web dynamique
  - Interface d'administration
  - Blog et pages personnalisables
- **Port interne** : 9000 (PHP-FPM)
- **Technologie** : PHP-FPM 8.2

#### 3. **MariaDB** - Base de données
- **Rôle** : Stockage persistant des données
- **Fonctions** :
  - Base de données WordPress
  - Stockage utilisateurs, posts, configurations
- **Port** : 3306
- **Version** : MariaDB 10.x

### Services bonus

#### 4. **Redis** - Cache en mémoire
- **Rôle** : Accélération des performances WordPress
- **Fonctions** :
  - Cache d'objets WordPress
  - Réduction de la charge base de données
- **Port** : 6379

#### 5. **Adminer** - Administration base de données
- **Rôle** : Interface web pour gérer MariaDB
- **Fonctions** :
  - Visualisation des tables
  - Exécution de requêtes SQL
  - Export/Import de données
- **Port** : 8080
- **Accès** : http://lomont.42.fr:8080

#### 6. **vsftpd** - Serveur FTP
- **Rôle** : Transfert de fichiers
- **Fonctions** :
  - Upload/download de fichiers WordPress
  - Accès direct aux fichiers du site
- **Ports** : 21 (contrôle), 21100-21110 (données)

#### 7. **Portainer** - Gestion Docker
- **Rôle** : Interface web pour administrer Docker
- **Fonctions** :
  - Visualisation des conteneurs
  - Logs et statistiques
  - Gestion des volumes et réseaux
- **Port** : 9001
- **Accès** : http://lomont.42.fr:9001

#### 8. **Website** - Site statique personnalisé
- **Rôle** : Showcase ou site vitrine
- **Fonctions** :
  - Démonstration d'un service additionnel
  - Site Node.js personnalisé
- **Accès** : https://lomont.42.fr/website

---

## 🚀 Démarrage et arrêt

### Prérequis système

Avant de démarrer, assurez-vous que :
- **Docker** et **Docker Compose** sont installés
- Vous avez les **droits sudo/root** (pour créer `/home/lomont/data`)
- Le domaine `lomont.42.fr` pointe vers votre machine (dans `/etc/hosts`)

### Configuration du domaine

Ajoutez cette ligne à `/etc/hosts` :
```bash
sudo echo "127.0.0.1 lomont.42.fr" >> /etc/hosts
```

### Démarrage - Mode Mandatory

Pour démarrer uniquement les services essentiels :

```bash
make up
# ou
make
```

**Ce qui se passe :**
1. Création des répertoires de données `/home/lomont/data/{wordpress,mariadb}`
2. Configuration de l'environnement (`.env` avec `BONUS="false"`)
3. Build des images Docker (si nécessaire)
4. Démarrage des conteneurs : nginx, wordpress, mariadb
5. Initialisation de la base de données
6. Installation de WordPress

**Temps estimé** : 1-3 minutes (première fois)

**Confirmation** :
```
✅ Inception is up and running!
🌐 URL: https://lomont.42.fr
```

### Démarrage - Mode Bonus

Pour démarrer avec tous les services bonus :

```bash
make bonus
```

**Services additionnels démarrés :**
- Redis (cache)
- Adminer (DB admin)
- vsftpd (FTP)
- Portainer (Docker UI)
- Website (site statique)

**Confirmation** :
```
✅ Inception (Bonus) is up and running!
🌐 Website: https://lomont.42.fr
📊 Adminer: http://lomont.42.fr:8080
🐳 Portainer: http://lomont.42.fr:9001
🌐 Static Site: https://lomont.42.fr/website
```

### Arrêt des services

```bash
make down
```

**Ce qui se passe :**
- Arrêt de tous les conteneurs (mandatory + bonus)
- Les données persistent dans `/home/lomont/data`
- Les conteneurs sont supprimés mais les images restent

### Nettoyage complet

```bash
# Nettoie les objets Docker inutilisés (images, cache build)
make clean

# Suppression TOTALE (images, volumes, données)
make fclean
```

⚠️ **ATTENTION** : `make fclean` supprime **toutes les données**, y compris :
- La base de données MariaDB
- Les fichiers WordPress uploadés
- Tous les posts et configurations

---

## 🌐 Accès aux services

### Configuration réseau

Tous les services sont accessibles via le domaine `lomont.42.fr`. Assurez-vous que `/etc/hosts` contient :

```
127.0.0.1 lomont.42.fr
```

### Site WordPress principal

**URL** : https://lomont.42.fr

**Accès visiteur :**
- Ouvrez votre navigateur
- Allez sur `https://lomont.42.fr`
- Acceptez le certificat SSL auto-signé (avertissement normal en dev)

**Page d'accueil** : Affiche le site WordPress avec le thème actif

### Panel d'administration WordPress

**URL** : https://lomont.42.fr/wp-admin

**Connexion administrateur :**
```
Utilisateur : (voir section Credentials - variable WP_ADMIN_USER)
Mot de passe : (voir section Credentials - variable WP_ADMIN_PASSWORD)
```

**Fonctionnalités disponibles :**
- 📝 Créer/modifier des posts et pages
- 🎨 Changer le thème
- 🔌 Installer des plugins
- 👥 Gérer les utilisateurs
- ⚙️ Configurer WordPress

### Adminer (Bonus) - Administration base de données

**URL** : http://lomont.42.fr:8080

**Connexion :**
```
Système     : MySQL
Serveur     : mariadb
Utilisateur : (voir MYSQL_USER dans .env)
Mot de passe: (voir MYSQL_PASSWORD dans .env)
Base        : (voir MYSQL_DATABASE dans .env)
```

**Utilisation :**
- Visualiser toutes les tables WordPress
- Exécuter des requêtes SQL
- Exporter la base de données
- Voir les utilisateurs et permissions

### Portainer (Bonus) - Administration Docker

**URL** : http://lomont.42.fr:9001

**Première connexion :**
1. Créez un compte admin (username + mot de passe)
2. Sélectionnez "Docker" comme environnement
3. Connectez-vous à l'environnement local

**Fonctionnalités :**
- 📊 Dashboard avec statistiques (CPU, RAM, stockage)
- 🐳 Liste des conteneurs avec statut
- 📜 Accès aux logs en temps réel
- 📈 Statistiques par conteneur
- 💾 Gestion des volumes
- 🌐 Gestion du réseau `inception`

### FTP (Bonus) - Transfert de fichiers

**Connexion :**
```bash
# En ligne de commande
ftp lomont.42.fr

# Ou utilisez un client FTP (FileZilla, Cyberduck...)
Hôte     : lomont.42.fr
Port     : 21
Utilisateur : (voir FTP_USER dans .env)
Mot de passe: (voir FTP_PASSWORD dans .env)
```

**Répertoires accessibles :**
- `/wordpress` : Tous les fichiers WordPress
  - `/wordpress/wp-content/uploads` : Médias uploadés
  - `/wordpress/wp-content/themes` : Thèmes
  - `/wordpress/wp-content/plugins` : Plugins

### Site statique personnalisé (Bonus)

**URL** : https://lomont.42.fr/website

Site de démonstration Node.js servant de showcase.

---

## 🔐 Gestion des credentials

### Localisation du fichier de configuration

Tous les credentials sont centralisés dans :

```
/Users/miniklar/42_miniklar/Inception/srcs/.env
```

⚠️ **Sécurité** : Ce fichier contient des informations sensibles et **ne doit jamais être versionné** (présent dans `.gitignore`).

### Structure du fichier .env

```bash
# Configuration du domaine
DOMAIN_NAME=lomont.42.fr

# Base de données MariaDB
MYSQL_ROOT_PASSWORD=root_password_secret123
MYSQL_DATABASE=wordpress_db
MYSQL_USER=wp_user
MYSQL_PASSWORD=wp_password_secure456

# WordPress - Administrateur principal
WP_ADMIN_USER=admin
WP_ADMIN_PASSWORD=admin_secure_pass789
WP_ADMIN_EMAIL=admin@lomont.42.fr

# WordPress - Utilisateur secondaire
WP_USER=user
WP_USER_PASSWORD=user_password123
WP_USER_EMAIL=user@lomont.42.fr

# FTP (Bonus)
FTP_USER=ftpuser
FTP_PASSWORD=ftp_secure_pass321

# Mode bonus
BONUS="false"  # "true" pour activer le mode bonus
```

### Tableau récapitulatif des credentials

| Service | Username | Variable mot de passe | Usage |
|---------|----------|----------------------|-------|
| **WordPress Admin** | `${WP_ADMIN_USER}` | `${WP_ADMIN_PASSWORD}` | Accès /wp-admin (admin complet) |
| **WordPress User** | `${WP_USER}` | `${WP_USER_PASSWORD}` | Utilisateur WordPress secondaire |
| **MariaDB Root** | `root` | `${MYSQL_ROOT_PASSWORD}` | Accès root base de données |
| **MariaDB WP** | `${MYSQL_USER}` | `${MYSQL_PASSWORD}` | Utilisateur WordPress DB |
| **FTP** | `${FTP_USER}` | `${FTP_PASSWORD}` | Accès FTP aux fichiers |
| **Adminer** | `${MYSQL_USER}` | `${MYSQL_PASSWORD}` | Interface web DB |

### Modifier les credentials

**Procédure sécurisée :**

1. **Arrêtez les services** :
   ```bash
   make down
   ```

2. **Éditez le fichier .env** :
   ```bash
   nano /Users/miniklar/42_miniklar/Inception/srcs/.env
   ```

3. **Modifiez les valeurs** (exemple) :
   ```bash
   WP_ADMIN_PASSWORD=nouveau_mot_de_passe_complexe
   MYSQL_PASSWORD=nouveau_mdp_base_de_donnees
   ```

4. **IMPORTANT** : Pour que les nouveaux mots de passe soient pris en compte, vous devez **nettoyer et reconstruire** :
   ```bash
   make fclean  # Supprime tout (y compris données)
   make bonus   # Redémarre avec nouveaux credentials
   ```

⚠️ **Note** : Changer les credentials après l'installation initiale nécessite une réinitialisation complète (`fclean`) car ils sont injectés lors de la première initialisation.

### Bonnes pratiques de sécurité

✅ **À faire :**
- Utiliser des mots de passe complexes (min. 16 caractères, alphanumériques + symboles)
- Ne jamais commiter le fichier `.env` sur Git
- Changer les mots de passe par défaut
- Utiliser des noms d'utilisateur non-standards (pas "admin")

❌ **À éviter :**
- Utiliser "password", "123456", ou des mots de passe simples
- Partager le fichier `.env` non chiffré
- Réutiliser les mots de passe entre services

---

## ✅ Vérification de l'état des services

### Méthode 1 : Via Docker Compose

```bash
cd /Users/miniklar/42_miniklar/Inception/srcs
docker compose ps
```

**Sortie attendue (mode mandatory) :**
```
NAME                IMAGE                    STATUS              PORTS
mariadb             srcs-mariadb             Up 5 minutes        0.0.0.0:3306->3306/tcp
nginx               srcs-nginx               Up 5 minutes        0.0.0.0:443->443/tcp
wordpress           srcs-wordpress           Up 5 minutes        9000/tcp
```

**Sortie attendue (mode bonus) :**
```
NAME                IMAGE                    STATUS              PORTS
adminer             srcs-adminer             Up 2 minutes        0.0.0.0:8080->8080/tcp
mariadb             srcs-mariadb             Up 5 minutes        0.0.0.0:3306->3306/tcp
nginx               srcs-nginx               Up 5 minutes        0.0.0.0:443->443/tcp
portainer           srcs-portainer           Up 2 minutes        0.0.0.0:9001->9000/tcp
redis               srcs-redis               Up 2 minutes        0.0.0.0:6379->6379/tcp
vsftpd              srcs-vsftpd              Up 2 minutes        0.0.0.0:21->21/tcp, ...
website             srcs-website             Up 2 minutes
wordpress           srcs-wordpress           Up 5 minutes        9000/tcp
```

**Indicateurs :**
- ✅ `Up X minutes` : Service en cours d'exécution
- ❌ `Exited (1)` : Service crashé
- ⚠️ `Restarting` : Redémarrage en boucle (problème)

### Méthode 2 : Via Docker CLI

```bash
# Lister tous les conteneurs
docker ps -a

# Vérifier uniquement les conteneurs actifs
docker ps

# Filtrer par nom
docker ps --filter "name=nginx"
```

### Méthode 3 : Via Portainer (Bonus)

1. Ouvrez http://lomont.42.fr:9001
2. Allez dans **Containers**
3. Vérifiez l'état de chaque conteneur (icône verte = running)

### Vérification des logs

#### Logs en temps réel

```bash
# Tous les services
cd /Users/miniklar/42_miniklar/Inception/srcs
docker compose logs -f

# Service spécifique
docker compose logs -f nginx
docker compose logs -f wordpress
docker compose logs -f mariadb
```

#### Logs d'un conteneur spécifique

```bash
docker logs nginx
docker logs mariadb
docker logs wordpress -f  # -f pour suivre en temps réel
```

#### Via Portainer

1. Containers → Cliquer sur le conteneur
2. **Logs** dans le menu
3. Toggle "Auto-refresh" pour mise à jour automatique

### Tests de connectivité

#### Test 1 : WordPress accessible

```bash
curl -k https://lomont.42.fr
# Doit retourner du HTML WordPress
```

Ou dans le navigateur : https://lomont.42.fr (doit afficher le site)

#### Test 2 : Base de données accessible

```bash
docker exec mariadb mysql -u ${MYSQL_USER} -p${MYSQL_PASSWORD} -e "SHOW DATABASES;"
# Doit lister wordpress_db
```

#### Test 3 : Redis cache (Bonus)

```bash
docker exec redis redis-cli ping
# Réponse attendue: PONG
```

#### Test 4 : FTP (Bonus)

```bash
ftp lomont.42.fr
# Connectez-vous avec FTP_USER / FTP_PASSWORD
# Commandes: ls, pwd, quit
```

### Vérification des volumes de données

```bash
# Lister les volumes
docker volume ls | grep inception

# Inspecter un volume
docker volume inspect srcs_wordpress_data
docker volume inspect srcs_mariadb_data
```

**Vérifier les données persistantes :**
```bash
# Données WordPress
ls -lah /home/lomont/data/wordpress

# Données MariaDB
sudo ls -lah /home/lomont/data/mariadb
```

### Vérification du réseau

```bash
# Inspecter le réseau inception
docker network inspect srcs_inception

# Vérifier la connectivité entre conteneurs
docker exec wordpress ping -c 3 mariadb
docker exec nginx ping -c 3 wordpress
```

### Dashboard de santé complet

Créez ce script `/tmp/health_check.sh` :

```bash
#!/bin/bash

echo "=== INCEPTION HEALTH CHECK ==="
echo ""

echo "📊 Status des conteneurs:"
docker compose -f /Users/miniklar/42_miniklar/Inception/srcs/docker-compose.yml ps
echo ""

echo "🌐 Test HTTPS WordPress:"
curl -ks https://lomont.42.fr > /dev/null && echo "✅ WordPress accessible" || echo "❌ WordPress inaccessible"
echo ""

echo "💾 Test MariaDB:"
docker exec mariadb mysqladmin ping -h localhost -u root -p${MYSQL_ROOT_PASSWORD} 2>/dev/null && echo "✅ MariaDB running" || echo "❌ MariaDB down"
echo ""

echo "🔴 Test Redis (bonus):"
docker exec redis redis-cli ping 2>/dev/null && echo "✅ Redis running" || echo "⚠️ Redis not available (bonus mode?)"
echo ""

echo "📁 Volumes de données:"
echo "WordPress: $(du -sh /home/lomont/data/wordpress 2>/dev/null | cut -f1) utilisé"
echo "MariaDB: $(sudo du -sh /home/lomont/data/mariadb 2>/dev/null | cut -f1) utilisé"
echo ""

echo "=== FIN ==="
```

**Utilisation :**
```bash
chmod +x /tmp/health_check.sh
bash /tmp/health_check.sh
```

---

## 🔧 Dépannage

### Problème : Les conteneurs ne démarrent pas

**Symptôme :**
```
Error response from daemon: driver failed programming external connectivity
```

**Solution :**
```bash
# 1. Vérifier qu'aucun service n'utilise les ports 443, 3306, etc.
sudo lsof -i :443
sudo lsof -i :3306

# 2. Arrêter les services conflictuels
sudo systemctl stop nginx  # Si Nginx local installé
sudo systemctl stop mysql  # Si MySQL local installé

# 3. Relancer Inception
make down
make up
```

### Problème : "Permission denied" sur les volumes

**Symptôme :**
```
mkdir: cannot create directory '/home/lomont/data': Permission denied
```

**Solution :**
```bash
# Créer les répertoires manuellement avec sudo
sudo mkdir -p /home/lomont/data/wordpress
sudo mkdir -p /home/lomont/data/mariadb

# Donner les permissions appropriées
sudo chown -R $USER:$USER /home/lomont/data
```

### Problème : Certificat SSL non accepté

**Symptôme :**
Le navigateur affiche "Your connection is not private"

**Solution :**
C'est **normal** en développement. Le certificat est auto-signé.

**Options :**
1. Cliquer sur "Advanced" → "Proceed to lomont.42.fr"
2. Ou ajouter une exception dans le navigateur

### Problème : "Database connection error" sur WordPress

**Symptôme :**
```
Error establishing a database connection
```

**Solutions :**
```bash
# 1. Vérifier que MariaDB est démarré
docker ps | grep mariadb

# 2. Vérifier les logs MariaDB
docker logs mariadb

# 3. Vérifier les credentials dans .env
cat srcs/.env | grep MYSQL

# 4. Tester la connexion manuellement
docker exec wordpress mysql -h mariadb -u ${MYSQL_USER} -p${MYSQL_PASSWORD}

# 5. Redémarrer les services
make down
make up
```

### Problème : Redis ne se connecte pas (Bonus)

**Symptôme :**
WordPress lent, Redis cache non fonctionnel

**Solution :**
```bash
# 1. Vérifier que Redis est démarré
docker ps | grep redis

# 2. Tester Redis
docker exec redis redis-cli ping
# Doit répondre: PONG

# 3. Vérifier la configuration WordPress
docker exec wordpress cat /var/www/html/wp-config.php | grep REDIS
```

### Problème : FTP refuse la connexion

**Symptôme :**
```
500 OOPS: vsftpd: refusing to run with writable root inside chroot()
```

**Solution :**
```bash
# Vérifier les permissions du volume WordPress
docker exec vsftpd ls -la /wordpress

# Reconstruire le conteneur FTP
docker compose -f srcs/docker-compose.yml up -d --force-recreate vsftpd
```

### Réinitialisation complète

Si tout échoue, réinitialisation totale :

```bash
# 1. Tout arrêter
make down

# 2. Supprimer les données
sudo rm -rf /home/lomont/data/*

# 3. Nettoyer Docker
docker system prune -af --volumes

# 4. Reconstruire from scratch
make bonus
```

### Logs de débogage

Pour un diagnostic complet :

```bash
# Sauvegarder tous les logs
docker compose -f srcs/docker-compose.yml logs > /tmp/inception_logs.txt

# Inspecter un conteneur spécifique
docker inspect nginx

# Exécuter une commande dans un conteneur
docker exec -it wordpress bash
docker exec -it mariadb bash
```

---

## 📞 Support et ressources

### Documentation officielle

- [Docker Documentation](https://docs.docker.com/)
- [Docker Compose Reference](https://docs.docker.com/compose/)
- [WordPress Codex](https://codex.wordpress.org/)
- [MariaDB Documentation](https://mariadb.com/kb/en/)
- [Nginx Documentation](https://nginx.org/en/docs/)

### Fichiers de configuration importants

| Fichier | Description |
|---------|-------------|
| [`Makefile`](Makefile) | Commandes de gestion du projet |
| [`srcs/docker-compose.yml`](srcs/docker-compose.yml) | Orchestration des services |
| [`srcs/.env`](srcs/.env) | Variables d'environnement et credentials |
| [`srcs/requirements/nginx/conf/`](srcs/requirements/nginx/conf/) | Configuration Nginx |
| [`srcs/requirements/wordpress/tools/`](srcs/requirements/wordpress/tools/) | Scripts d'initialisation WordPress |

### Commandes de référence rapide

```bash
# Démarrage
make              # Mode mandatory
make bonus        # Mode complet

# Arrêt
make down         # Arrêt simple
make clean        # Arrêt + nettoyage images
make fclean       # Suppression totale

# Monitoring
docker compose ps                    # Status
docker compose logs -f               # Logs temps réel
docker stats                         # Utilisation CPU/RAM

# Debug
docker exec -it nginx sh             # Shell dans nginx
docker exec -it wordpress bash       # Shell dans wordpress
docker exec mariadb mysql ...        # Commande SQL directe
```

---

## ✅ Checklist de vérification finale

Après le démarrage, vérifiez :

- [ ] `docker compose ps` affiche tous les conteneurs "Up"
- [ ] https://lomont.42.fr affiche WordPress
- [ ] https://lomont.42.fr/wp-admin permet la connexion admin
- [ ] http://lomont.42.fr:8080 affiche Adminer (bonus)
- [ ] http://lomont.42.fr:9001 affiche Portainer (bonus)
- [ ] Les volumes persistent après `make down` puis `make up`
- [ ] Les logs ne montrent pas d'erreurs critiques
- [ ] La base de données contient les tables WordPress

---

**Version** : 1.0
**Dernière mise à jour** : Janvier 2026
**Auteur** : lomont (42 Student)
**Projet** : Inception (42 Curriculum)

---
