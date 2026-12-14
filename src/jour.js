// Film du jour : comparaison d'un essai avec le film mystère
const annee = f => Number((f.release_date || "").slice(0, 4)) || 0;
const ANIMATION = 16; // id TMDB du genre « Animation »
const anime = f => f.genres.some(g => g.id === ANIMATION);

// → { temp: 0..100, cases: Année, Type, Réal., Casting, puis { lab: "Acteurs"|"Genres", pastilles: [...] } }
function comparer(cible, essai) {
  const trouve = cible.id === essai.id;
  const reals = f => f.credits.crew.filter(p => p.job === "Director");
  const acteurs = f => f.credits.cast.slice(0, 10); // les 10 premiers rôles
  const idsReal = new Set(reals(cible).map(p => p.id));
  const idsActeurs = new Set(acteurs(cible).map(p => p.id));
  const idsGenres = new Set(cible.genres.map(g => g.id));

  const memeReal = reals(essai).some(p => idsReal.has(p.id));
  const acteursCommuns = acteurs(essai).filter(p => idsActeurs.has(p.id));
  const genresCommuns = essai.genres.filter(g => idsGenres.has(g.id));
  const ecart = annee(cible) - annee(essai); // > 0 : le film mystère est plus récent
  const saga = cible.belongs_to_collection;
  const memeSaga = !!saga && saga.id === essai.belongs_to_collection?.id;

  const temp = trouve ? 100 : Math.min(99,
    (memeReal ? 35 : 0)
    + Math.min(24, 8 * acteursCommuns.length)
    + Math.min(18, 6 * genresCommuns.length)
    + Math.max(0, 15 - Math.abs(ecart))
    + (memeSaga ? 8 : 0));

  const etat = (oui, mi) => (trouve || oui ? "oui" : mi ? "mi" : "non");
  const nom = p => p ? p.name.split(" ").pop() : "—"; // juste le nom de famille, ça tient dans la case
  const cases = [
    { lab: "Année", val: annee(essai) + (ecart > 0 ? " ↑" : ecart < 0 ? " ↓" : ""), etat: etat(ecart === 0, Math.abs(ecart) <= 5) },
    { lab: "Type", val: anime(essai) ? "Animé" : "Réel", etat: etat(anime(essai) === anime(cible), false) },
    { lab: "Réal.", val: nom(reals(essai)[0]), etat: etat(memeReal, false) },
    { lab: "Casting", val: acteursCommuns.length ? acteursCommuns.length + " commun" + (acteursCommuns.length > 1 ? "s" : "") : "—",
      etat: etat(acteursCommuns.length >= 3, acteursCommuns.length > 0) },
    // les 3 acteurs en commun les plus connus (popularité TMDB), en entier ; la case Casting a le compte total
    { lab: "Acteurs", pastilles: [...acteursCommuns].sort((a, b) => (b.popularity || 0) - (a.popularity || 0))
      .slice(0, 3).map(p => ({ nom: p.name, ok: true })) },
    // genres un par un : doré si le film mystère l'a aussi (l'animation est déjà dans « Type »)
    { lab: "Genres", pastilles: essai.genres.filter(g => g.id !== ANIMATION).map(g => ({ nom: g.name, ok: trouve || idsGenres.has(g.id) })) },
  ];
  return { temp, cases };
}

// Indices : débloqués après N essais, ouverts à la demande (un indice ouvert compte dans le classement)
const INDICES = [
  { seuil: 3, cout: 5, nom: "Genres", valeur: f => f.genres.map(g => g.name).join(", ") || "—" },
  { seuil: 5, cout: 10, nom: "Un acteur", valeur: f => f.credits.cast[0]?.name || "—" },
  { seuil: 7, cout: 15, nom: "Réalisateur", valeur: f => f.credits.crew.find(p => p.job === "Director")?.name || "—" },
  { seuil: 10, cout: 25, nom: "Affiche floutée", image: true, valeur: f => f.poster_path },
];

// Points d'un film trouvé : 100, −8 par essai en plus, −coût de chaque indice (10 minimum),
// puis +5 par jour de série d'affilée avant celui-ci (+30 maximum)
function points(nbEssais, indices, serie) {
  const essais = 8 * (nbEssais - 1);
  const ind = indices.reduce((s, n) => s + (INDICES[n]?.cout || 0), 0);
  const bonus = Math.min(30, 5 * (serie - 1));
  return { essais, indices: ind, serie, bonus, total: Math.max(10, 100 - essais - ind) + bonus };
}

// Nombre de jours trouvés d'affilée jusqu'à `jour` inclus (jours au format AAAA-MM-JJ)
const veille = j => new Date(Date.parse(j + "T00:00:00Z") - 864e5).toISOString().slice(0, 10);
function serie(trouves, jour) {
  let n = 0;
  for (let j = jour; trouves.has(j); j = veille(j)) n++;
  return n;
}

// Badges d'un joueur, tirés de ses films trouvés : parties = [{ jour, essais, indices: [n…] }]
function badges(parties) {
  const jours = new Set(parties.map(p => p.jour));
  let pts = 0, record = 0, premier = 0, sansIndice = 0;
  for (const p of parties) {
    const s = serie(jours, p.jour);
    pts += points(p.essais, p.indices, s).total;
    record = Math.max(record, s);
    if (p.essais === 1) premier++;
    if (p.indices.length === 0) sansIndice++;
  }
  const b = (nom, desc, val, but) => ({ nom, desc, ok: val >= but, val: Math.min(val, but), but });
  return {
    pts, record, trouves: parties.length,
    liste: [
      b("Premier film", "Trouver un film du jour", parties.length, 1),
      b("Habitué", "Trouver 10 films", parties.length, 10),
      b("Cinéphile", "Trouver 50 films", parties.length, 50),
      b("Légende", "Trouver 100 films", parties.length, 100),
      b("Du premier coup", "Trouver un film en 1 essai", premier, 1),
      b("Voyant", "Trouver 5 films en 1 essai", premier, 5),
      b("Sans filet", "Trouver 10 films sans indice", sansIndice, 10),
      b("Une semaine", "Série de 7 jours", record, 7),
      b("Un mois", "Série de 30 jours", record, 30),
      b("Mille points", "Gagner 1 000 points", pts, 1000),
      b("Cinq mille", "Gagner 5 000 points", pts, 5000),
    ],
  };
}

module.exports = { annee, comparer, INDICES, points, serie, badges };

// Auto-test : node src/jour.js
if (require.main === module) {
  const assert = require("assert");
  const film = (id, an, genres, real, cast, saga) => ({
    id, release_date: an + "-01-01", genres: genres.map(g => ({ id: g, name: "G" + g })),
    credits: { crew: [{ id: real, job: "Director", name: "Réal " + real }], cast: cast.map(c => ({ id: c, name: "Acteur " + c })) },
    belongs_to_collection: saga ? { id: saga } : null,
  });
  const etats = r => r.cases.filter(c => c.etat).map(c => c.etat);
  const pastilles = (r, lab = "Genres") => r.cases.find(c => c.lab === lab).pastilles;

  const interstellar = film(1, 2014, [878, 18], 10, [100, 101, 102]);
  const inception = film(2, 2010, [878, 28], 10, [101, 200]);
  const titanic = film(3, 1997, [18, 10749], 20, [300]);
  const roiLion = film(4, 1994, [16, 10751, 18], 30, [400]);

  const ok = comparer(interstellar, interstellar);
  assert.strictEqual(ok.temp, 100);
  assert.ok(etats(ok).every(e => e === "oui") && pastilles(ok).every(p => p.ok));

  const i = comparer(interstellar, inception); // 35 réal + 8 acteur + 6 genre + 11 année = 60
  assert.strictEqual(i.temp, 60);
  assert.deepStrictEqual(etats(i), ["mi", "oui", "oui", "mi"]);              // Année, Type, Réal., Casting
  assert.deepStrictEqual(pastilles(i), [{ nom: "G878", ok: true }, { nom: "G28", ok: false }]);
  assert.strictEqual(i.cases[3].val, "1 commun");
  assert.deepStrictEqual(pastilles(i, "Acteurs"), [{ nom: "Acteur 101", ok: true }]);

  const t = comparer(interstellar, titanic);
  assert.strictEqual(t.temp, 6);
  assert.deepStrictEqual(etats(t), ["non", "oui", "non", "non"]);
  assert.deepStrictEqual(pastilles(t, "Acteurs"), []);

  const pop = (id, p) => ({ id, name: "Acteur " + id, popularity: p });
  const a = film(5, 2000, [], 1, []), b = film(6, 2000, [], 2, []);
  a.credits.cast = b.credits.cast = [pop(1, 5), pop(2, 50), pop(3, 1), pop(4, 20)];
  const ab = comparer(a, b);
  assert.strictEqual(ab.cases[3].val, "4 communs");
  assert.deepStrictEqual(pastilles(ab, "Acteurs").map(p => p.nom), ["Acteur 2", "Acteur 4", "Acteur 1"]);

  const l = comparer(interstellar, roiLion);                                   // animé contre réel
  assert.strictEqual(l.cases[1].val, "Animé");
  assert.strictEqual(l.cases[1].etat, "non");
  assert.ok(!pastilles(l).some(p => p.nom === "G16"));                         // l'animation n'est pas en pastille

  assert.strictEqual(INDICES[0].valeur(interstellar), "G878, G18");
  assert.strictEqual(INDICES[2].valeur(inception), "Réal 10");

  assert.strictEqual(points(1, [], 1).total, 100);
  assert.strictEqual(points(4, [0, 1], 5).total, 100 - 24 - 15 + 20);      // 81
  assert.strictEqual(points(20, [0, 1, 2, 3], 1).total, 10);               // plancher
  assert.strictEqual(points(1, [], 30).bonus, 30);                         // bonus plafonné
  const jours = new Set(["2026-02-27", "2026-02-28", "2026-03-01", "2026-03-03"]);
  assert.strictEqual(serie(jours, "2026-03-01"), 3);                       // passe le changement de mois
  assert.strictEqual(serie(jours, "2026-03-03"), 1);
  assert.strictEqual(serie(jours, "2026-03-02"), 0);

  const bg = badges([{ jour: "2026-03-01", essais: 1, indices: [] }, { jour: "2026-03-02", essais: 3, indices: [0] }]);
  assert.strictEqual(bg.pts, 100 + (100 - 16 - 5 + 5));
  assert.strictEqual(bg.record, 2);
  const parNom = Object.fromEntries(bg.liste.map(x => [x.nom, x]));
  assert.ok(parNom["Premier film"].ok && parNom["Du premier coup"].ok);
  assert.deepStrictEqual([parNom["Habitué"].ok, parNom["Habitué"].val], [false, 2]);
  assert.strictEqual(parNom["Sans filet"].val, 1);
  assert.strictEqual(badges([]).liste.filter(x => x.ok).length, 0);
  console.log("jour.js : OK");
}