/* Accueil : filtres par domaine, avec animation (les cartes se replient derrière leur thème,
   celles du thème en sortent et remplissent la grille). Aucune dépendance. */
(function () {
  "use strict";
  var cards = document.querySelectorAll(".gx-card");
  var calme = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* 2. Filtres par domaine : les cartes se replient derrière leur thème, celles du thème en sortent
        et occupent toute la largeur (technique FLIP, sans dépendance) */
  var boutons = document.querySelectorAll(".gx-filter");
  var jeton = 0;
  var anims = [];

  function spanDe(c) { var m = /gx-span-(\d+)/.exec(c.className); return m ? parseInt(m[1], 10) : 6; }
  // Répartit les cartes visibles en lignes de 12 colonnes et étire chaque ligne pour qu'elle soit pleine.
  function ajuster(visibles) {
    var lignes = [], courante = [], somme = 0;
    visibles.forEach(function (c) {
      var n = spanDe(c);
      if (somme + n > 12 && courante.length) { lignes.push(courante); courante = []; somme = 0; }
      courante.push([c, n]);
      somme += n;
    });
    if (courante.length) lignes.push(courante);
    lignes.forEach(function (ligne) {
      var total = ligne.reduce(function (a, x) { return a + x[1]; }, 0);
      var reste = 12;
      ligne.forEach(function (x, i) {
        var n = i === ligne.length - 1 ? reste : Math.max(3, Math.round(x[1] * 12 / total));
        reste -= n;
        x[0].classList.add("gx-fit");
        x[0].style.setProperty("--gx-fit", n);
      });
    });
  }
  // Thèmes actifs (sélection multiple) : aucun actif = « Tous ». Une carte reste si elle porte au moins un thème actif.
  var actifs = [];
  var CLE = "gx-themes";
  var valides = Array.prototype.map.call(document.querySelectorAll(".gx-filter"), function (b) { return b.dataset.filter; }).filter(function (k) { return k !== "all"; });
  function correspond(c) {
    if (!actifs.length) return true;
    var ds = (c.dataset.domain || "").split(" ");
    return actifs.some(function (a) { return ds.indexOf(a) !== -1; });
  }
  var puces = document.querySelectorAll(".gx-chip");
  function marquerPuces() {
    puces.forEach(function (a) { a.classList.toggle("is-on", actifs.indexOf(a.dataset.tag) !== -1); });
  }
  function memoriser() {
    marquerPuces();
    try { localStorage.setItem(CLE, actifs.join(",")); } catch (e) {}
    try {
      var u = new URL(window.location.href);
      if (actifs.length) u.searchParams.set("t", actifs.join(",")); else u.searchParams.delete("t");
      window.history.replaceState(null, "", u.pathname + (u.search ? u.search : "") + u.hash);
    } catch (e) {}
  }
  function lireMemoire() {
    var brut = "";
    try { brut = new URL(window.location.href).searchParams.get("t") || ""; } catch (e) {}
    if (!brut) { try { brut = localStorage.getItem(CLE) || ""; } catch (e) {} }
    return brut.split(",").filter(function (k) { return valides.indexOf(k) !== -1; });
  }
  function centre(r) { return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }

  function appliquer(bouton, instantane) {
    var cible = bouton;
    boutons.forEach(function (b) {
      var k = b.dataset.filter;
      var on = k === "all" ? actifs.length === 0 : actifs.indexOf(k) !== -1;
      b.classList.toggle("is-active", on);
      b.setAttribute("aria-pressed", on ? "true" : "false");
      if (!cible && on) cible = b;
    });
    memoriser();
    var visibles = Array.prototype.filter.call(cards, function (c) { return !c.hidden; });
    var avant = new Map();
    visibles.forEach(function (c) { avant.set(c, c.getBoundingClientRect()); });
    var gardees = Array.prototype.filter.call(cards, function (c) { return correspond(c); });
    var sortantes = visibles.filter(function (c) { return gardees.indexOf(c) === -1; });
    var entrantes = gardees.filter(function (c) { return c.hidden; });
    anims.forEach(function (a) { a.cancel(); });
    anims = [];
    var mon = ++jeton;

    function finaliser() {
      sortantes.forEach(function (c) { c.hidden = true; });
      entrantes.forEach(function (c) { c.hidden = false; });
      ajuster(gardees);
    }
    if (instantane || calme || !cible || !cards[0].animate) { finaliser(); return; }

    var o = centre(cible.getBoundingClientRect());
    // Étape A : les cartes qui s'en vont se replient derrière le bouton du thème
    var sorties = sortantes.map(function (c) {
      var p = centre(avant.get(c));
      var a = c.animate(
        [{ opacity: 1, transform: "none" }, { opacity: 0, transform: "translate(" + (o.x - p.x) + "px," + (o.y - p.y) + "px) scale(0.2)" }],
        { duration: 260, easing: "ease-in", fill: "forwards" }
      );
      anims.push(a);
      return a.finished;
    });
    Promise.all(sorties).then(function () {
      if (mon !== jeton) return;
      anims.forEach(function (a) { a.cancel(); });
      anims = [];
      finaliser();
      // Étape B : les cartes du thème sortent du bouton et remplissent la grille
      gardees.forEach(function (c, i) {
        var r = c.getBoundingClientRect();
        var a;
        if (avant.has(c)) {
          var p = avant.get(c);
          a = c.animate(
            [{ transformOrigin: "0 0", transform: "translate(" + (p.left - r.left) + "px," + (p.top - r.top) + "px) scale(" + (p.width / r.width) + "," + (p.height / r.height) + ")" },
             { transformOrigin: "0 0", transform: "none" }],
            { duration: 380, easing: "cubic-bezier(.2,.7,.2,1)" }
          );
        } else {
          var q = centre(r);
          a = c.animate(
            [{ opacity: 0, transform: "translate(" + (o.x - q.x) + "px," + (o.y - q.y) + "px) scale(0.2)" },
             { opacity: 1, transform: "none" }],
            { duration: 440, delay: i * 45, easing: "cubic-bezier(.2,.7,.2,1)", fill: "backwards" }
          );
        }
        anims.push(a);
      });
    });
  }
  boutons.forEach(function (b) {
    b.addEventListener("click", function () {
      var k = b.dataset.filter;
      if (k === "all") actifs = [];
      else if (actifs.indexOf(k) !== -1) actifs = actifs.filter(function (x) { return x !== k; });
      else actifs = actifs.concat(k);
      appliquer(b);
    });
  });
  // Une pastille de tag, sur une carte, active le filtre du même nom.
  puces.forEach(function (a) {
    a.addEventListener("click", function (e) {
      e.preventDefault();
      actifs = [a.dataset.tag];
      appliquer(null);
    });
  });
  // Au chargement : on retrouve la sélection précédente (adresse ou mémoire du navigateur), sans animation.
  actifs = lireMemoire();
  appliquer(null, true);
  ajuster(Array.prototype.filter.call(cards, function (c) { return !c.hidden; }));

  window.gxFiltrer = function (domaine) {
    actifs = domaine === "all" ? [] : [domaine];
    appliquer(null);
  };
})();
