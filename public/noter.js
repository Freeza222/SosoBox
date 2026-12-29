// fenêtre "Noter" du + : chercher un film, puis le noter sans quitter la page
// tout dans un bloc : ses variables ne doivent pas croiser celles des pages (champ, liste…)
{
const fen = document.getElementById("noter-vite");
const champ = fen.querySelector(".nv-champ"), liste = fen.querySelector(".nv-resultats");
const etapeChercher = fen.querySelector(".nv-chercher"), form = fen.querySelector(".nv-noter");

function etape(noter) {
  etapeChercher.hidden = noter;
  form.hidden = !noter;
}

// sur téléphone, le clavier ne s'ouvre que quand on touche le champ
const tactile = matchMedia("(pointer: coarse)").matches;

for (const lien of document.querySelectorAll("[data-noter]")) lien.addEventListener("click", e => {
  e.preventDefault();
  etape(false);
  fen.showModal();
  if (tactile) document.activeElement.blur(); // sinon « Annuler » reçoit le focus et s'affiche encadré
  else champ.focus();
});
fen.querySelector("[data-fermer]").onclick = () => fermerFenetre(fen);
fen.querySelector("[data-retour]").onclick = () => { etape(false); if (!tactile) champ.focus(); };

let derniere = 0;
champ.addEventListener("input", async () => {
  const n = ++derniere, q = champ.value.trim();
  if (q.length < 3) return;
  let films;
  try { ({ films } = await (await fetch("/api/suggestions?noter=1&q=" + encodeURIComponent(q))).json()); } catch { return; }
  if (n !== derniere) return;
  if (!films.length) {
    const p = document.createElement("p");
    p.className = "nv-aide";
    p.textContent = "Aucun film trouvé.";
    return liste.replaceChildren(p);
  }
  liste.replaceChildren(...films.map(f => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "nv-res";
    const img = document.createElement("img");
    img.alt = "";
    img.src = "https://image.tmdb.org/t/p/w92" + f.poster;
    const t = document.createElement("span");
    t.textContent = f.title;
    const a = document.createElement("small");
    a.textContent = f.year + (f.deja ? " · déjà noté" : "");
    t.append(a);
    b.append(img, t);
    // déjà noté : on ouvre sa fiche, pour modifier l'avis sans écraser la critique
    b.onclick = () => f.deja ? location.href = "/films/" + f.id + "?noter=1" : choisir(f);
    return b;
  }));
});

function choisir(f) {
  form.action = "/films/" + f.id + "/review";
  form.reset();
  form.querySelector(".nv-film img").src = "https://image.tmdb.org/t/p/w154" + f.poster;
  form.querySelector(".nv-film b").textContent = f.title;
  form.querySelector(".nv-film span").textContent = f.year;
  form.querySelector(".nv-mot").textContent = "Touche les étoiles pour noter";
  etape(true);
}

form.addEventListener("change", e => {
  if (e.target.name === "rating") form.querySelector(".nv-mot").textContent = String(e.target.value / 2).replace(".", ",") + " / 5";
});
}

// Téléphone : on glisse le doigt sur les étoiles (comme une réglette) au lieu de viser chaque demi-étoile
document.addEventListener("pointerdown", e => {
  const zone = e.target.closest(".etoiles-note");
  if (!zone || e.pointerType === "mouse") return;
  const choisir = ev => {
    const ls = zone.querySelectorAll("label"), d = ls[0].getBoundingClientRect(), g = ls[ls.length - 1].getBoundingClientRect();
    const x = Math.min(Math.max(ev.clientX, g.left + 1), d.right - 1); // hors des étoiles : on reste sur la première/dernière
    const l = document.elementFromPoint(x, d.top + d.height / 2)?.closest(".etoiles-note label");
    const i = l && document.getElementById(l.htmlFor);
    if (!i || i.checked) return;
    i.checked = true;
    i.dispatchEvent(new Event("change", { bubbles: true }));
    navigator.vibrate?.(6);
  };
  choisir(e);
  const fin = () => { removeEventListener("pointermove", choisir); removeEventListener("pointerup", fin); removeEventListener("pointercancel", fin); };
  addEventListener("pointermove", choisir);
  addEventListener("pointerup", fin);
  addEventListener("pointercancel", fin);
});
