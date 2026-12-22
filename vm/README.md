# ToBe sur le serveur gratuit Oracle Cloud

Pourquoi : sur Vercel, chaque appel de l'API recharge toute la base (`SELECT … FROM docs`),
ce qui a épuisé le quota gratuit de calcul. Sur un serveur à soi, pas de quota par requête.

Le code est le même que sur Vercel (`api/handler.ts`, `api/seo.ts`) ; `vm/server.ts` remplace
seulement les réécritures de `vercel.json`.

## 1. Créer le serveur (une fois)

Oracle Cloud → Compute → Instances → Create instance
- Image : Ubuntu 24.04
- Shape : VM.Standard.A1.Flex (Ampere), 2 OCPU, 12 Go (reste dans l'offre gratuite)
- Ajouter sa clé SSH
- Réseau : dans la « Security List » du sous-réseau, ouvrir les ports 80 et 443 (TCP, source 0.0.0.0/0)

## 2. Installer (sur le serveur, en SSH)

```bash
sudo apt update && sudo apt install -y docker.io docker-compose-v2 git
sudo usermod -aG docker $USER && newgrp docker
# Pare-feu Ubuntu d'Oracle : autoriser le web
sudo iptables -I INPUT 6 -p tcp --dport 80 -j ACCEPT
sudo iptables -I INPUT 6 -p tcp --dport 443 -j ACCEPT
sudo netfilter-persistent save
git clone https://github.com/SEMHAT/tobe.git && cd tobe/vm
nano .env        # coller les variables (voir plus bas)
docker compose up -d --build
```

## 3. Variables (`vm/.env`)

Les reprendre depuis Vercel → projet tobe → Settings → Environment Variables. Au minimum :
`ELEDJI_DATABASE_URL`, `BLOB_READ_WRITE_TOKEN`, `RESEND_API_KEY`, `ADMIN_EMAILS`.
Si utilisés : `SASPAY_SECRET_KEY`, `SASPAY_WEBHOOK_SECRET`, `SASPAY_PROXY_URL`, `PAYMENTS_ENABLED`,
`GOOGLE_CLIENT_ID`, `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `PUBLIC_URL=https://tobe.eledji.com`.

## 4. DNS

Chez Namecheap : remplacer le CNAME `tobe` (Vercel) par un enregistrement **A** `tobe` → adresse IP publique du serveur.
Caddy obtient le certificat HTTPS tout seul dans la minute.

## Mettre à jour

```bash
cd ~/tobe && git pull && cd vm && docker compose up -d --build
```
