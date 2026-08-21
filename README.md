# Permis de travail — Usine

Application autonome (serveur + pages web) pour le signalement de travaux par QR code
et leur traitement par le responsable. Contrairement au prototype précédent, celle-ci
n'a besoin d'aucun lien avec Claude : elle tourne sur son propre petit serveur, que vous
installez où vous voulez (ordinateur local, VPS, service cloud).

## Installation (une seule fois)

Il faut Node.js installé (version 18 ou plus récente) : https://nodejs.org

```bash
cd permis-app
npm install
```

## Lancer le serveur

```bash
npm start
```

Par défaut, l'application est disponible sur `http://localhost:3000`.

- Page publique (à afficher en QR code dans l'usine) : `http://localhost:3000/`
- Page responsable (à ouvrir/enregistrer directement, pas de QR nécessaire) :
  `http://localhost:3000/responsable.html`

## Clé d'accès du responsable

Une clé simple protège la page responsable (elle est demandée une seule fois, puis
retenue par le navigateur). Par défaut, la clé est : `admin123`

**Changez-la avant toute utilisation réelle**, en lançant le serveur avec :

```bash
RESPONSABLE_KEY=votre-cle-secrete npm start
```

## Rendre l'application accessible depuis internet (pas seulement en local)

Le serveur ci-dessus n'est visible que depuis l'ordinateur qui le fait tourner. Pour
qu'un prestataire y accède depuis son téléphone (avec ou sans le Wi-Fi de l'usine), il
faut l'héberger quelque part d'accessible publiquement. Deux options simples,
sans changer une ligne de code :

**Option A — Hébergement cloud gratuit ou à petit prix** (le plus simple à maintenir) :
des services comme Render, Railway ou Fly.io permettent de déployer ce dossier tel
quel (ils détectent automatiquement `package.json` et lancent `npm start`). Vous
obtenez une adresse publique du type `https://permis-usine.onrender.com`, stable dans
le temps.

**Option B — Votre propre serveur/VPS** (par exemple OVH, Scaleway, DigitalOcean) : vous
installez Node.js dessus, copiez ce dossier, lancez `npm start` (idéalement avec un
gestionnaire comme `pm2` pour qu'il redémarre automatiquement), et pointez un nom de
domaine dessus.

Dans les deux cas, une fois l'adresse publique obtenue, générez le QR code à partir de
cette adresse (n'importe quel générateur de QR gratuit en ligne) et imprimez-le pour
l'afficher dans l'usine.

## Sauvegarde des données

Les demandes sont stockées dans `data/tickets.json`. Pensez à sauvegarder ce fichier
régulièrement (ou à migrer vers une vraie base de données si le volume de demandes
devient important).

## Limites actuelles à connaître

- L'accès responsable repose sur une clé simple, pas un vrai compte utilisateur —
  suffisant pour une seule personne/équipe restreinte, mais à faire évoluer si plusieurs
  responsables doivent avoir des accès distincts.
- Le stockage en fichier JSON convient à un usage à échelle d'une usine ; au-delà de
  quelques milliers de demandes, une base de données (SQLite, PostgreSQL) serait plus
  adaptée.
