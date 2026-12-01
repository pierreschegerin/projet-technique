import { categories, champsRecherche } from './config.js';

const prixEuros = new Intl.NumberFormat('fr-FR', {
  style: 'currency',
  currency: 'EUR',
  minimumFractionDigits: 0,
  maximumFractionDigits: 2
});
const dateFrancaise = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium' });
const imageParDefaut = './images/placeholder.svg';

async function requete(chemin, options) {
  let reponse;
  try {
    reponse = await fetch('./api/annonces' + chemin, options);
  } catch {
    throw new Error('Impossible de joindre le serveur. Vérifiez qu’il est démarré, puis réessayez.');
  }

  if (!reponse.ok) {
    const corps = await reponse.json().catch(() => null);
    throw new Error(corps?.error ?? 'Le serveur n’a pas pu traiter la demande.');
  }
  return reponse.json();
}

export const API = {
  getAnnonces(filtres) {
    const recherche = filtres.toString();
    return requete(recherche ? '?' + recherche : '');
  },

  getAnnonceById(id) {
    return requete('/' + encodeURIComponent(id));
  },

  createAnnonce(formData) {
    // Le navigateur fournit la frontière multipart pour le formulaire.
    return requete('', { method: 'POST', body: formData });
  }
};

export function lireFiltres(parametres) {
  const filtres = new URLSearchParams();
  for (const champ of champsRecherche) {
    const valeur = parametres.get(champ)?.trim();
    if (valeur) filtres.set(champ, valeur);
  }
  return filtres;
}

export function ajouterCategories(select) {
  for (const [valeur, libelle] of categories) {
    select.add(new Option(libelle, valeur));
  }
}

export function lienDetail(id, filtres) {
  const parametres = new URLSearchParams(filtres);
  parametres.set('id', id);
  return './annonce.html?' + parametres;
}

export function libelleCategorie(categorie) {
  return categories.get(categorie) ?? 'Non renseignée';
}

export function formaterPrix(prix) {
  return prixEuros.format(prix);
}

export function formaterDate(dateIso) {
  const date = new Date(dateIso);
  return dateIso && Number.isFinite(date.getTime()) ? dateFrancaise.format(date) : 'Date non renseignée';
}

export function afficherImage(image, chemin, alt) {
  // Les annonces servent exclusivement des images locales.
  image.alt = alt;
  image.onerror = () => {
    image.onerror = null;
    image.src = imageParDefaut;
  };
  image.src = /^\/(?:uploads|images\/demo)\/[\w.-]+$/.test(chemin ?? '') ? chemin : imageParDefaut;
}
