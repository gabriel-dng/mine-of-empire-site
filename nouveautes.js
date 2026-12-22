// Remplace la liste de repli par le contenu de nouveautes.json.
(async () => {
  try {
    const reponse = await fetch('nouveautes.json', { cache: 'no-cache' });
    if (!reponse.ok) return;
    const entrees = await reponse.json();
    if (!Array.isArray(entrees) || !entrees.length) return;
    const creer = (balise, texte) => {
      const e = document.createElement(balise);
      if (texte) e.textContent = texte;
      return e;
    };
    const format = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'long', timeZone: 'UTC' });
    const articles = entrees.slice(0, 3).map(({ date, titre, points }) => {
      const article = creer('article');
      const jour = creer('time', format.format(new Date(date)));
      jour.dateTime = date;
      const liste = creer('ul');
      liste.append(...points.map((p) => creer('li', p)));
      article.append(jour, creer('h3', titre), liste);
      return article;
    });
    document.getElementById('liste').replaceChildren(...articles);
  } catch {
    // Fichier absent ou illisible : la liste de repli reste en place.
  }
})();
