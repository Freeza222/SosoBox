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
  { seuil: 3, nom: "Genres", valeur: f => f.genres.map(g => g.name).join(", ") || "—" },
  { seuil: 5, nom: "Un acteur", valeur: f => f.credits.cast[0]?.name || "—" },
  { seuil: 7, nom: "Réalisateur", valeur: f => f.credits.crew.find(p => p.job === "Director")?.name || "—" },
  { seuil: 10, nom: "Affiche floutée", image: true, valeur: f => f.poster_path },
];

module.exports = { annee, comparer, INDICES };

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
  console.log("jour.js : OK");
}