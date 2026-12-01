import { API, ajouterCategories, lienDetail } from './api.js';
import { formatsPhoto, nombrePhotosMax, taillePhotoMax } from './config.js';

const formulaire = document.querySelector('#annonceForm');
const photos = document.querySelector('#photosInput');
const erreurPhotos = document.querySelector('#photosError');
const apercus = document.querySelector('#previewGrid');
const bouton = document.querySelector('#submitBtn');
const erreur = document.querySelector('#errorAlert');
let urlsApercus = [];

ajouterCategories(formulaire.elements.categorie);

function validerPhotos(fichiers) {
  if (fichiers.length > nombrePhotosMax) return 'Sélectionnez 5 photos au maximum.';
  if (fichiers.some((fichier) => fichier.size > taillePhotoMax)) {
    return 'Chaque photo doit peser au maximum 5 Mo.';
  }
  if (fichiers.some((fichier) => !formatsPhoto.has(fichier.type) || fichier.size === 0)) {
    return 'Sélectionnez des images au format JPG, PNG ou WebP.';
  }
  return '';
}

photos.addEventListener('change', () => {
  // Libérer les URL de la sélection précédente.
  urlsApercus.forEach((url) => URL.revokeObjectURL(url));
  urlsApercus = [];
  apercus.replaceChildren();

  const fichiers = Array.from(photos.files);
  const message = validerPhotos(fichiers);
  photos.setCustomValidity(message);
  erreurPhotos.textContent = message;
  erreurPhotos.hidden = !message;
  if (message) return;

  for (const [index, fichier] of fichiers.entries()) {
    const url = URL.createObjectURL(fichier);
    urlsApercus.push(url);

    const element = document.createElement('div');
    element.className = 'preview-item';
    const image = new Image();
    image.src = url;
    image.alt = `Aperçu de la photo ${index + 1}`;
    const badge = document.createElement('span');
    badge.className = 'preview-badge';
    badge.textContent = index === 0 ? 'Principale' : String(index + 1);
    element.append(image, badge);
    apercus.append(element);
  }
});

formulaire.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (bouton.disabled) return;

  erreur.hidden = true;
  bouton.disabled = true;
  bouton.textContent = 'Publication en cours…';

  const donnees = new FormData(formulaire);
  donnees.set('prix', String(formulaire.elements.prix.valueAsNumber));

  try {
    const annonce = await API.createAnnonce(donnees);
    window.location.assign(lienDetail(annonce.id));
  } catch (exception) {
    erreur.textContent = exception.message;
    erreur.hidden = false;
    erreur.focus();
    bouton.disabled = false;
    bouton.textContent = 'Publier l’annonce';
  }
});
