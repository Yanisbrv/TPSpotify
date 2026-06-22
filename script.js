function playlistApp() {
  return {
    morceaux: [],
    recherche: '',
    morceauActif: null,

    async init() {
      const reponse = await fetch('tracks.json');
      this.morceaux = await reponse.json();

      // On attend que le DOM des canvas soit prêt avant de dessiner les graphiques
      this.$nextTick(() => {
        this.dessinerGraphiqueArtistes();
        this.dessinerGraphiqueGenres();
      });
    },

    // Renvoie les noms des artistes d'un morceau, séparés par une virgule
    nomsArtistes(morceau) {
      const noms = morceau.artists.map(artiste => artiste.name);
      // On retire les doublons (un même artiste peut apparaître plusieurs fois)
      return [...new Set(noms)].join(', ');
    },

    // Liste des genres uniques pour un morceau (cumul des genres de ses artistes)
    genresDuMorceau(morceau) {
      const genres = new Set();
      morceau.artists.forEach(artiste => {
        (artiste.genres || []).forEach(g => genres.add(g));
      });
      return [...genres];
    },

    // Morceaux filtrés selon la recherche (titre ou artiste)
    get morceauxFiltres() {
      const terme = this.recherche.trim().toLowerCase();
      if (!terme) return this.morceaux;

      return this.morceaux.filter(morceau => {
        const titre = morceau.name.toLowerCase();
        const artistes = this.nomsArtistes(morceau).toLowerCase();
        return titre.includes(terme) || artistes.includes(terme);
      });
    },

    // Albums populaires : un album par morceau, triés par popularité de l'album
    get albumsPopulaires() {
      const albumsVus = new Map();

      this.morceaux.forEach(morceau => {
        const album = morceau.album;
        if (!albumsVus.has(album.id)) {
          albumsVus.set(album.id, {
            id: album.id,
            name: album.name,
            artiste: this.nomsArtistes(morceau),
            popularity: album.popularity,
            cover: album.images[1] ? album.images[1].url : album.images[0].url
          });
        }
      });

      return [...albumsVus.values()]
        .sort((a, b) => b.popularity - a.popularity)
        .slice(0, 12);
    },

    ouvrirDetail(morceau) {
      this.morceauActif = morceau;
      const modalEl = document.getElementById('modalDetail');
      const modal = bootstrap.Modal.getOrCreateInstance(modalEl);
      modal.show();
    },

    formatDuree(ms) {
      const minutes = Math.floor(ms / 60000);
      const secondes = Math.floor((ms % 60000) / 1000);
      return `${minutes}:${secondes.toString().padStart(2, '0')}`;
    },

    formatFollowers(nombre) {
      if (nombre >= 1000000) return (nombre / 1000000).toFixed(1) + 'M';
      if (nombre >= 1000) return (nombre / 1000).toFixed(1) + 'K';
      return nombre.toString();
    },

    // Graphique en barres : top 10 des artistes par popularité moyenne
    dessinerGraphiqueArtistes() {
      const artistesMap = new Map();

      this.morceaux.forEach(morceau => {
        morceau.artists.forEach(artiste => {
          if (!artistesMap.has(artiste.name)) {
            artistesMap.set(artiste.name, artiste.popularity);
          }
        });
      });

      const top10 = [...artistesMap.entries()]
        .sort((a, b) => b[1] - a[1])
        .slice(0, 10);

      const ctx = document.getElementById('chartArtistes');
      new Chart(ctx, {
        type: 'bar',
        data: {
          labels: top10.map(a => a[0]),
          datasets: [{
            label: 'Popularité moyenne',
            data: top10.map(a => a[1]),
            backgroundColor: '#2f6fed'
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          indexAxis: 'y',
          plugins: {
            legend: { display: false }
          },
          scales: {
            x: { beginAtZero: true, max: 100 }
          }
        }
      });
    },

    // Camembert : répartition des genres (1 occurrence par morceau et par genre)
    dessinerGraphiqueGenres() {
      const compteurGenres = new Map();

      this.morceaux.forEach(morceau => {
        const genresUniques = this.genresDuMorceau(morceau);
        genresUniques.forEach(genre => {
          compteurGenres.set(genre, (compteurGenres.get(genre) || 0) + 1);
        });
      });

      const genresTries = [...compteurGenres.entries()].sort((a, b) => b[1] - a[1]);

      const palette = [
        '#2f6fed', '#f78da7', '#ffd166', '#06d6a0', '#ef476f',
        '#8338ec', '#118ab2', '#ff9f1c', '#a3a3a3', '#3a86ff',
        '#c1121f', '#3d348b', '#80ed99'
      ];

      const ctx = document.getElementById('chartGenres');
      new Chart(ctx, {
        type: 'pie',
        data: {
          labels: genresTries.map(g => g[0]),
          datasets: [{
            data: genresTries.map(g => g[1]),
            backgroundColor: palette
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: {
              position: 'bottom',
              labels: { boxWidth: 12, font: { size: 11 } }
            }
          }
        }
      });
    }
  };
}
