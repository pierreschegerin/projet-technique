export const categories = new Map([
  ['sport', 'Sport et loisirs'],
  ['musique', 'Instruments de musique'],
  ['jeux-video', 'Jeux vidéo et consoles'],
  ['maison', 'Maison et jardin'],
  ['mode', 'Mode et accessoires'],
  ['informatique', 'Informatique'],
  ['autres', 'Autres']
]);

export const champsRecherche = ['q', 'categorie', 'ville', 'prixMin', 'prixMax'];
export const prixMaximum = 999999999.99;
export const nombrePhotosMax = 5;
export const taillePhotoMax = 5 * 1024 * 1024;

export const formatsPhoto = new Map([
  ['image/jpeg', 'jpg'],
  ['image/png', 'png'],
  ['image/webp', 'webp']
]);
