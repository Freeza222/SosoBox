// Réponses TMDB gardées en mémoire 6 h : revenir sur un film ou un acteur ne refait pas d'appel réseau.
// ponytail: cache en mémoire vidé d'un coup au-delà de 2000 entrées ; un vrai LRU si la mémoire compte un jour
const cache = new Map();
const DUREE = 6 * 3600 * 1000;

async function tmdb(chemin) {
  chemin += (chemin.includes("?") ? "&" : "?") + "include_adult=false";
  const c = cache.get(chemin);
  if (c && Date.now() - c.quand < DUREE) return structuredClone(c.data);
  const r = await fetch("https://api.themoviedb.org/3" + chemin, {
    headers: { Authorization: `Bearer ${process.env.TMDB_TOKEN}` },
  });
  if (!r.ok) throw new Error("TMDB " + r.status);
  const data = await r.json();
  if (cache.size > 2000) cache.clear();
  cache.set(chemin, { quand: Date.now(), data });
  return structuredClone(data);
}

module.exports = { tmdb };
