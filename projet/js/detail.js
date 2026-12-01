import { API, afficherImage, formaterDate, formaterPrix, libelleCategorie, lireFiltres } from './api.js';

const params = new URLSearchParams(window.location.search);
const id = params.get('id');
const backLink = document.querySelector('#backLink');
const retour = new URL(backLink.href);
retour.search = lireFiltres(params).toString();
backLink.href = retour;

function afficherGalerie(annonce) {
  const photos = annonce.photos ?? [];
  const image = document.querySelector('#mainImage');
  const galerie = document.querySelector('#gallery');
  const miniatures = document.querySelector('#thumbsContainer');
  const compteur = document.querySelector('#photoCount');
  let photoActive = 0;

  if (photos.length < 2) {
    afficherImage(image, photos[0], photos.length ? annonce.titre : 'Aucune photo disponible');
    return;
  }

  const boutons = photos.map((photo, index) => {
    const bouton = document.createElement('button');
    bouton.className = 'gallery-thumb';
    bouton.type = 'button';
    bouton.setAttribute('aria-label', `Afficher la photo ${index + 1}`);

    const miniature = document.createElement('img');
    afficherImage(miniature, photo, '');
    bouton.append(miniature);
    bouton.addEventListener('click', () => selectionner(index));
    return bouton;
  });

  function selectionner(index) {
    photoActive = (index + photos.length) % photos.length;
    afficherImage(image, photos[photoActive], `${annonce.titre}, photo ${photoActive + 1}`);
    compteur.textContent = `Photo ${photoActive + 1} sur ${photos.length}`;
    boutons.forEach((bouton, numero) => {
      bouton.setAttribute('aria-pressed', numero === photoActive);
    });
  }

  miniatures.append(...boutons);
  miniatures.hidden = false;
  document.querySelector('#galleryControls').hidden = false;
  document.querySelector('#previousPhoto').addEventListener('click', () => selectionner(photoActive - 1));
  document.querySelector('#nextPhoto').addEventListener('click', () => selectionner(photoActive + 1));

  galerie.addEventListener('keydown', (event) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    selectionner(photoActive + (event.key === 'ArrowRight' ? 1 : -1));
    if (miniatures.contains(event.target)) boutons[photoActive].focus();
  });

  selectionner(0);
}

function afficherDetail(annonce) {
  document.title = `${annonce.titre} – Bon coin`;
  document.querySelector('#detailTitle').textContent = annonce.titre;
  document.querySelector('#detailPrice').textContent = formaterPrix(annonce.prix);
  document.querySelector('#detailCategory').textContent = libelleCategorie(annonce.categorie);
  document.querySelector('#detailCity').textContent = annonce.ville || 'Non renseignée';
  document.querySelector('#detailDescription').textContent = annonce.description;
  document.querySelector('#detailSeller').textContent = annonce.vendeur || 'Particulier';

  const date = document.querySelector('#detailDate');
  date.textContent = formaterDate(annonce.dateCreation);
  if (annonce.dateCreation) date.dateTime = annonce.dateCreation;

  if (annonce.telephone) {
    const contact = document.querySelector('#showContact');
    const dialogue = document.querySelector('#contactDialog');
    document.querySelector('#contactNumber').textContent = annonce.telephone;
    contact.hidden = false;
    contact.addEventListener('click', () => dialogue.showModal());
  } else {
    document.querySelector('#noContact').hidden = false;
  }

  afficherGalerie(annonce);
  document.querySelector('#detailContainer').hidden = false;
}

try {
  if (!id) throw new Error('Choisissez une annonce dans la liste pour voir son détail.');
  afficherDetail(await API.getAnnonceById(id));
} catch (exception) {
  const erreur = document.querySelector('#detailError');
  erreur.textContent = exception.message;
  erreur.hidden = false;
} finally {
  document.querySelector('#loadingDetail').hidden = true;
}
