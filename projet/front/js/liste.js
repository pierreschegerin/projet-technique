document.addEventListener('DOMContentLoaded', () => {
  const container = document.getElementById('annoncesContainer');
  const countBadge = document.getElementById('annoncesCount');
  const searchInput = document.getElementById('searchInput');
  const sortSelect = document.getElementById('sortSelect');

  // Stocke les annonces en mémoire pour filtrer et trier instantanément côté client
  let toutesLesAnnonces = null;

  async function chargerAnnonces() {
    container.innerHTML = `<div class="loading-indicator">Chargement des annonces...</div>`;

    try {
      toutesLesAnnonces = await API.getAnnonces();
      appliquerFiltresEtAfficher();
    } catch (error) {
      countBadge.textContent = '';
      if (error instanceof ServeurIndisponible) {
        container.replaceChildren();
        afficherAideServeur(container);
        return;
      }

      container.innerHTML = `
        <div class="alert alert-error visible">
          <strong>Impossible de charger les annonces.</strong><br/>
          <small style="color: #64748b;">Détail : ${escapeHtml(error.message)}</small>
        </div>
      `;
    }
  }

  function appliquerFiltresEtAfficher() {
    if (toutesLesAnnonces === null) return;
    const recherche = searchInput ? searchInput.value.trim().toLowerCase() : '';
    const critereTri = sortSelect ? sortSelect.value : 'recent';

    // Filtrage par mot-clé dans le titre ou la description
    let resultat = toutesLesAnnonces.filter(annonce => {
      const titre = (annonce.titre || '').toLowerCase();
      const desc = (annonce.description || '').toLowerCase();
      return titre.includes(recherche) || desc.includes(recherche);
    });

    // Tri selon le critère sélectionné
    resultat.sort((a, b) => {
      if (critereTri === 'prix-asc') return Number(a.prix) - Number(b.prix);
      if (critereTri === 'prix-desc') return Number(b.prix) - Number(a.prix);
      return new Date(b.dateCreation) - new Date(a.dateCreation);
    });

    afficherGrille(resultat, recherche !== '');
  }

  function afficherGrille(annonces, estUneRecherche) {
    if (countBadge) {
      countBadge.textContent = `${annonces.length} annonce${annonces.length > 1 ? 's' : ''} disponible${annonces.length > 1 ? 's' : ''}`;
    }

    if (annonces.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <div class="empty-state-icon">${estUneRecherche ? '🔍' : '📦'}</div>
          <h2 class="empty-state-title">
            ${estUneRecherche ? 'Aucun résultat trouvé' : 'Aucune annonce pour le moment'}
          </h2>
          <p class="empty-state-text">
            ${estUneRecherche ? 'Essayez avec d\'autres mots-clés.' : 'Soyez le tout premier à mettre un objet en vente !'}
          </p>
          ${!estUneRecherche ? '<a href="creer.html" class="btn btn-primary">+ Déposer une annonce</a>' : ''}
        </div>
      `;
      return;
    }

    const grid = document.createElement('div');
    grid.className = 'annonces-grid';

    annonces.forEach(annonce => {
      const photoPrincipale = (annonce.photos && annonce.photos.length > 0)
        ? API.getImageUrl(annonce.photos[0])
        : 'assets/placeholder.svg';

      const nombrePhotos = (annonce.photos && annonce.photos.length) || 0;
      const prixFormate = API.formatPrix(annonce.prix);
      const dateFormatee = API.formatDate(annonce.dateCreation);

      const card = document.createElement('article');
      card.className = 'card-annonce';
      card.setAttribute('role', 'button');
      card.setAttribute('tabindex', '0');
      card.setAttribute('aria-label', `Voir le détail de l'annonce : ${annonce.titre}`);

      card.innerHTML = `
        <div class="card-image-wrap">
          <img 
            src="${photoPrincipale}" 
            alt="${escapeHtml(annonce.titre)}" 
            class="card-image"
            loading="lazy"
            onerror="this.src='assets/placeholder.svg';"
          />
          ${nombrePhotos > 1 ? `<span class="card-badge-photos">📷 ${nombrePhotos}</span>` : ''}
        </div>
        <div class="card-body">
          <h3 class="card-title">${escapeHtml(annonce.titre)}</h3>
          <div class="card-price">${prixFormate}</div>
          <div class="card-footer">
            <span>${dateFormatee ? 'Le ' + dateFormatee : 'Récemment'}</span>
            <span style="font-weight: 600; color: var(--primary);">Voir &rarr;</span>
          </div>
        </div>
      `;

      const allerAuDetail = () => {
        window.location.href = `annonce.html?id=${encodeURIComponent(annonce.id)}`;
      };

      card.addEventListener('click', allerAuDetail);
      card.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          allerAuDetail();
        }
      });

      grid.appendChild(card);
    });

    container.innerHTML = '';
    container.appendChild(grid);
  }

  function escapeHtml(texte) {
    if (!texte) return '';
    return String(texte)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  if (searchInput) searchInput.addEventListener('input', appliquerFiltresEtAfficher);
  if (sortSelect) sortSelect.addEventListener('change', appliquerFiltresEtAfficher);

  chargerAnnonces();
});
