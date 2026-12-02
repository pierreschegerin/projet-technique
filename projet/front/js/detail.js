document.addEventListener('DOMContentLoaded', async () => {
  const container = document.getElementById('detailContainer');
  const params = new URLSearchParams(window.location.search);
  const annonceId = params.get('id');

  try {
    if (!annonceId) {
      await API.verifierDisponibilite();
      afficherErreur("Aucun identifiant d'annonce n'a été spécifié dans l'URL.");
      return;
    }

    const annonce = await API.getAnnonceById(annonceId);
    afficherDetail(annonce);
  } catch (error) {
    if (error instanceof ServeurIndisponible) {
      container.replaceChildren();
      afficherAideServeur(container);
      return;
    }

    afficherErreur(error.message);
  }

  function afficherDetail(annonce) {
    document.title = `${annonce.titre} - LA BONNE AFFAIRE`;

    const photos = (annonce.photos && annonce.photos.length > 0) ? annonce.photos : [];
    const photoPrincipale = photos.length > 0 ? API.getImageUrl(photos[0]) : 'assets/placeholder.svg';
    const prixFormate = API.formatPrix(annonce.prix);
    const dateFormatee = API.formatDate(annonce.dateCreation);

    container.innerHTML = `
      <div class="nav-back">
        <a href="index.html" class="link-back">&larr; Retour à la liste des annonces</a>
      </div>

      <div class="detail-layout">
        <div class="detail-main">
          <div class="gallery-container">
            <div class="gallery-main-image-wrap">
              <img 
                id="mainImage" 
                src="${photoPrincipale}" 
                alt="${escapeHtml(annonce.titre)}" 
                class="gallery-main-image"
                onerror="this.src='assets/placeholder.svg';"
              />
            </div>

            ${photos.length > 1 ? `
              <div class="gallery-thumbs" id="thumbsContainer">
                ${photos.map((p, index) => `
                  <img 
                    src="${API.getImageUrl(p)}" 
                    alt="Photo ${index + 1}" 
                    class="gallery-thumb ${index === 0 ? 'active' : ''}" 
                    data-full-src="${API.getImageUrl(p)}"
                  />
                `).join('')}
              </div>
            ` : ''}
          </div>

          <h2 class="detail-section-title">Description</h2>
          <div class="detail-description">${escapeHtml(annonce.description)}</div>
        </div>

        <aside class="detail-sidebar">
          <div class="detail-summary-card">
            <h1 class="detail-ad-title">${escapeHtml(annonce.titre)}</h1>
            <div class="detail-price">${prixFormate}</div>

            <ul class="detail-meta-list">
              <li><strong>Mise en ligne :</strong> ${dateFormatee ? 'Le ' + dateFormatee : 'Non renseignée'}</li>
              <li><strong>Référence annonce :</strong> #${escapeHtml(annonce.id)}</li>
            </ul>

            <div class="detail-notice-box">
              <strong>Remise en main propre :</strong><br/>
              Pensez à vérifier l'état de l'article lors de la rencontre avec le vendeur.
            </div>

            <div style="margin-top: 18px;">
              <a href="creer.html" class="btn btn-outline" style="width: 100%; text-align: center;">
                + Déposer une autre annonce
              </a>
            </div>
          </div>
        </aside>
      </div>
    `;

    // Changement de photo au clic sur une miniature ou avec les flèches gauche/droite
    if (photos.length > 1) {
      const thumbs = Array.from(container.querySelectorAll('.gallery-thumb'));
      const mainImage = document.getElementById('mainImage');
      let currentIndex = 0;

      const changerPhoto = (index) => {
        currentIndex = (index + thumbs.length) % thumbs.length;
        mainImage.src = thumbs[currentIndex].getAttribute('data-full-src');
        thumbs.forEach(t => t.classList.remove('active'));
        thumbs[currentIndex].classList.add('active');
      };

      thumbs.forEach((thumb, idx) => {
        thumb.addEventListener('click', () => changerPhoto(idx));
      });

      document.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowRight') changerPhoto(currentIndex + 1);
        if (e.key === 'ArrowLeft') changerPhoto(currentIndex - 1);
      });
    }
  }

  function afficherErreur(message) {
    container.innerHTML = `
      <div class="nav-back">
        <a href="index.html" class="link-back">&larr; Retour à la liste des annonces</a>
      </div>
      <div class="empty-state">
        <div class="empty-state-icon">⚠️</div>
        <h2 class="empty-state-title">Annonce introuvable</h2>
        <p class="empty-state-text">${escapeHtml(message)}</p>
        <a href="index.html" class="btn btn-primary">Voir toutes les annonces</a>
      </div>
    `;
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
});
