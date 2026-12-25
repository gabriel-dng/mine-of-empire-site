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
    const liste = (points) => {
      const ul = creer('ul');
      ul.append(...points.map((p) => creer('li', p)));
      return ul;
    };
    // Les notes numérotées ont une accroche, des rubriques et un mot de la fin ; les anciennes, une simple liste.
    const articles = entrees.slice(0, 3).map(({ date, titre, points, numero, accroche, rubriques, fin }) => {
      const article = creer('article');
      const jour = creer('time', format.format(new Date(date)) + (numero ? ` · mise à jour ${numero}` : ''));
      jour.dateTime = date;
      article.append(jour, creer('h3', titre));
      if (rubriques) {
        article.append(creer('p', accroche));
        for (const r of rubriques) article.append(creer('h4', r.titre), liste(r.points));
        article.append(creer('p', fin));
      } else {
        article.append(liste(points));
      }
      return article;
    });
    document.getElementById('liste').replaceChildren(...articles);
  } catch {
    // Fichier absent ou illisible : la liste de repli reste en place.
  }
})();
