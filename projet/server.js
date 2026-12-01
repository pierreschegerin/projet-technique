import { randomUUID } from 'node:crypto';
import { mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import multer from 'multer';
import {
  categories, champsRecherche, formatsPhoto, nombrePhotosMax, prixMaximum, taillePhotoMax
} from './js/config.js';

const racine = dirname(fileURLToPath(import.meta.url));
const fichierAnnonces = join(racine, 'data', 'annonces.json');
const dossierPhotos = join(racine, 'uploads');
const port = Number(process.env.PORT ?? 3000);
const hote = '127.0.0.1';

mkdirSync(dossierPhotos, { recursive: true });

const app = express();
app.disable('x-powered-by');
app.use((req, res, next) => {
  res.set('X-Content-Type-Options', 'nosniff');
  res.set('Content-Security-Policy', "default-src 'self'; img-src 'self' blob:; object-src 'none'; base-uri 'none'; form-action 'self'");
  next();
});

const recevoirPhotos = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: taillePhotoMax + 1, fields: 7, fieldSize: 16384 }
}).array('photos', nombrePhotosMax);

class ErreurRequete extends Error {}

function lireAnnonces() {
  const annonces = JSON.parse(readFileSync(fichierAnnonces, 'utf8'));
  if (!Array.isArray(annonces)) {
    throw new Error("Le fichier d'annonces doit contenir un tableau.");
  }
  return annonces;
}

function sauvegarderAnnonces(annonces) {
  // Le fichier temporaire évite d'écraser la base avec une écriture incomplète.
  const temporaire = `${fichierAnnonces}.${randomUUID()}.tmp`;
  try {
    writeFileSync(temporaire, JSON.stringify(annonces, null, 2) + '\n');
    renameSync(temporaire, fichierAnnonces);
  } finally {
    rmSync(temporaire, { force: true });
  }
}

function lireTexte(valeur, libelle, longueur, obligatoire = false) {
  if (valeur === undefined && !obligatoire) return '';
  if (typeof valeur !== 'string') {
    throw new ErreurRequete(`${libelle} est obligatoire ou invalide.`);
  }

  const texte = valeur.trim().replace(/\r\n?/g, '\n');
  if (obligatoire && !texte) {
    throw new ErreurRequete(`${libelle} est obligatoire.`);
  }
  if (texte.length > longueur) {
    throw new ErreurRequete(`${libelle} est limité à ${longueur} caractères.`);
  }
  return texte;
}

function lirePrix(valeur, libelle) {
  const prix = Number(valeur.replace(',', '.'));
  if (!/^\d+(?:[.,]\d{1,2})?$/.test(valeur) || prix > prixMaximum) {
    throw new ErreurRequete(`${libelle} doit être positif ou nul, avec deux décimales au maximum.`);
  }
  return prix;
}

function normaliser(texte) {
  return texte.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
}

function typePhoto({ buffer }) {
  // Utiliser la signature binaire pour déterminer l'extension et le type servi.
  if (buffer.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))) return 'image/jpeg';
  if (buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) return 'image/png';
  if (buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP') {
    return 'image/webp';
  }
  throw new ErreurRequete('Sélectionnez des images au format JPG, PNG ou WebP.');
}

app.use('/api', (req, res, next) => {
  res.set('Cache-Control', 'no-store');
  next();
});

app.get('/api/annonces', (req, res) => {
  const limites = { q: 100, categorie: 50, ville: 80, prixMin: 12, prixMax: 12 };
  const filtres = Object.fromEntries(champsRecherche.map((champ) => [
    champ, lireTexte(req.query[champ], 'Le filtre ' + champ, limites[champ])
  ]));
  const min = filtres.prixMin ? lirePrix(filtres.prixMin, 'Le prix minimum') : 0;
  const max = filtres.prixMax ? lirePrix(filtres.prixMax, 'Le prix maximum') : Infinity;

  if (min > max) {
    throw new ErreurRequete('Le prix maximum doit être supérieur ou égal au prix minimum.');
  }
  if (filtres.categorie && !categories.has(filtres.categorie)) {
    throw new ErreurRequete('Choisissez une catégorie de la liste.');
  }

  const ville = normaliser(filtres.ville);
  const mots = filtres.q ? normaliser(filtres.q).split(/\s+/) : [];
  const annonces = lireAnnonces().filter((annonce) => {
    const texte = normaliser(`${annonce.titre} ${annonce.description}`);
    return mots.every((mot) => texte.includes(mot))
      && (!filtres.categorie || annonce.categorie === filtres.categorie)
      && (!ville || normaliser(annonce.ville ?? '').includes(ville))
      && annonce.prix >= min && annonce.prix <= max;
  });

  // Le numéro de téléphone est communiqué uniquement dans la vue détail.
  res.json(annonces.sort((a, b) => b.dateCreation.localeCompare(a.dateCreation))
    .map(({ id, titre, prix, categorie, ville, photos, dateCreation }) => ({
      id, titre, prix, categorie, ville, photos, dateCreation
    })));
});

app.get('/api/annonces/:id', (req, res) => {
  const annonce = lireAnnonces().find((element) => element.id === req.params.id);
  if (!annonce) {
    return res.status(404).json({ error: 'Cette annonce est introuvable.' });
  }
  res.json(annonce);
});

app.post('/api/annonces', (req, res, next) => {
  if (!req.is('multipart/form-data')) {
    return res.status(415).json({ error: "Utilisez le formulaire de dépôt pour envoyer l'annonce et ses photos." });
  }
  recevoirPhotos(req, res, (erreur) => {
    if (erreur && !(erreur instanceof multer.MulterError)) {
      return next(new ErreurRequete("Le formulaire reçu n'a pas pu être lu."));
    }
    next(erreur);
  });
}, (req, res) => {
  const titre = lireTexte(req.body.titre, 'Le titre', 100, true);
  const description = lireTexte(req.body.description, 'La description', 3000, true);
  const categorie = lireTexte(req.body.categorie, 'La catégorie', 50, true);
  const ville = lireTexte(req.body.ville, 'La ville', 80, true);
  const vendeur = lireTexte(req.body.vendeur, 'Le nom du vendeur', 80);
  const telephone = lireTexte(req.body.telephone, 'Le numéro de téléphone', 30);
  const prix = lirePrix(lireTexte(req.body.prix, 'Le prix', 12, true), 'Le prix');

  if (!categories.has(categorie)) {
    throw new ErreurRequete('Choisissez une catégorie de la liste.');
  }
  if (telephone && (!/^\+?[\d ().-]+$/.test(telephone) || telephone.replace(/\D/g, '').length < 6)) {
    throw new ErreurRequete('Le numéro de téléphone est invalide.');
  }
  if (!req.files.length) {
    throw new ErreurRequete('Ajoutez au moins une photo.');
  }

  const id = randomUUID();
  const fichiers = req.files.map((photo, index) => ({
    nom: `${id}-${index + 1}.${formatsPhoto.get(typePhoto(photo))}`,
    contenu: photo.buffer
  }));
  const annonce = {
    id, titre, description, prix, categorie, ville,
    vendeur: vendeur || 'Particulier', telephone,
    photos: fichiers.map(({ nom }) => '/uploads/' + nom),
    dateCreation: new Date().toISOString()
  };

  // La lecture et les écritures synchrones gardent les créations sérialisées.
  const annonces = lireAnnonces();
  try {
    for (const { nom, contenu } of fichiers) {
      writeFileSync(join(dossierPhotos, nom), contenu);
    }
    sauvegarderAnnonces([...annonces, annonce]);
  } catch (erreur) {
    for (const { nom } of fichiers) {
      rmSync(join(dossierPhotos, nom), { force: true });
    }
    throw erreur;
  }

  res.location('/api/annonces/' + id).status(201).json(annonce);
});

app.use('/api', (req, res) => res.status(404).json({ error: 'Route API introuvable.' }));

// Seuls les pages et dossiers publics sont servis par Express.
app.get('/', (req, res) => res.sendFile('index.html', { root: racine }));
for (const fichier of ['index.html', 'annonce.html', 'creer.html', 'style.css', 'main.js']) {
  app.get('/' + fichier, (req, res) => res.sendFile(fichier, { root: racine }));
}
for (const dossier of ['js', 'images', 'uploads']) {
  app.use('/' + dossier, express.static(join(racine, dossier), { index: false, redirect: false }));
}

app.use((erreur, req, res, next) => {
  if (res.headersSent) return next(erreur);
  if (erreur instanceof ErreurRequete) {
    return res.status(400).json({ error: erreur.message });
  }
  if (erreur instanceof multer.MulterError) {
    const messages = {
      LIMIT_FILE_SIZE: 'Chaque photo doit peser au maximum 5 Mo.',
      LIMIT_UNEXPECTED_FILE: 'Ajoutez jusqu’à 5 photos dans le champ prévu.',
      LIMIT_FIELD_VALUE: 'Un des champs du formulaire est trop long.'
    };
    return res.status(400).json({ error: messages[erreur.code] ?? 'Le formulaire reçu est invalide.' });
  }
  if (erreur.status === 400) {
    return res.status(400).json({ error: 'La requête est invalide.' });
  }
  console.error(erreur);
  res.status(500).json({ error: "L'opération a échoué. Réessayez dans quelques instants." });
});

lireAnnonces();
const serveur = app.listen(port, hote, () => {
  console.log(`Bon coin est disponible sur http://${hote}:${serveur.address().port}`);
});
serveur.on('error', (erreur) => {
  console.error(`Impossible de démarrer le serveur sur le port ${port}.`, erreur.message);
  process.exitCode = 1;
});
