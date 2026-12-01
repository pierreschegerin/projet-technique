import { API, afficherImage, ajouterCategories, formaterPrix, libelleCategorie, lienDetail, lireFiltres } from './js/api.js';

const formulaire = document.querySelector('#searchForm');
const grille = document.querySelector('#annoncesContainer');
const modele = document.querySelector('#annonceCard');
const compteur = document.querySelector('#annoncesCount');
const etatVide = document.querySelector('#emptyState');
const erreur = document.querySelector('#listError');
const filtres = lireFiltres(new URLSearchParams(window.location.search));
const prixMin = formulaire.elements.prixMin;
const prixMax = formulaire.elements.prixMax;

ajouterCategories(formulaire.elements.categorie);
for (const [nom, valeur] of filtres) {
  formulaire.elements.namedItem(nom).value = valeur;
}
document.querySelector('#resetFilters').hidden = filtres.size === 0;

for (const champ of [prixMin, prixMax]) {
  champ.addEventListener('input', () => prixMax.setCustomValidity(''));
}

formulaire.addEventListener('submit', (event) => {
  event.preventDefault();

  if (prixMin.valueAsNumber > prixMax.valueAsNumber) {
    prixMax.setCustomValidity('Le prix maximum doit être supérieur ou égal au prix minimum.');
    prixMax.reportValidity();
    return;
  }

  const valeurs = new FormData(formulaire);
  for (const champ of [prixMin, prixMax]) {
    if (champ.value) valeurs.set(champ.name, String(champ.valueAsNumber));
  }
  const url = new URL(formulaire.action);
  url.search = lireFiltres(valeurs).toString();
  window.location.assign(url);
});

function carteAnnonce(annonce) {
  const carte = modele.content.cloneNode(true);
  const nombrePhotos = annonce.photos?.length ?? 0;
  carte.querySelector('.card-link').href = lienDetail(annonce.id, filtres);
  carte.querySelector('.card-title').textContent = annonce.titre;
  carte.querySelector('.card-price').textContent = formaterPrix(annonce.prix);
  carte.querySelector('.card-ville').textContent = annonce.ville || 'Ville non renseignée';
  carte.querySelector('.card-categorie').textContent = libelleCategorie(annonce.categorie);
  afficherImage(carte.querySelector('.card-image'), annonce.photos?.[0], '');

  if (nombrePhotos > 1) {
    const badge = carte.querySelector('.card-badge-photos');
    badge.textContent = `${nombrePhotos} photos`;
    badge.hidden = false;
  }
  return carte;
}

try {
  const annonces = await API.getAnnonces(filtres);
  const pluriel = annonces.length > 1 ? 's' : '';
  compteur.textContent = `${annonces.length} annonce${pluriel}`;
  if (annonces.length) {
    grille.append(...annonces.map(carteAnnonce));
    grille.hidden = false;
  } else {
    etatVide.hidden = false;
  }
} catch (exception) {
  compteur.textContent = '';
  erreur.textContent = exception.message;
  erreur.hidden = false;
}
