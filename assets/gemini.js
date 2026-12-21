/* Éléments communs à toutes les pages : palette de commandes (⌘K / Ctrl+K), notification, halo des cartes.
   Aucune dépendance. Le texte suit la langue de la page. */
(function () {
  "use strict";
  var EN = /^en\b/i.test(document.documentElement.lang || "");
  var T = function (fr, en) { return EN ? en : fr; };
  var base = EN ? "/en/" : "/";

  /* Halo qui suit le curseur (souris seulement, pas en mode « animations réduites ») */
  var fin = window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  var calme = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (fin && !calme) {
    document.querySelectorAll(".gx-card, .project-card").forEach(function (carte) {
      carte.addEventListener("pointermove", function (e) {
        var r = carte.getBoundingClientRect();
        carte.style.setProperty("--mx", e.clientX - r.left + "px");
        carte.style.setProperty("--my", e.clientY - r.top + "px");
      });
    });
  }

  /* Notification */
  var toast = document.createElement("div");
  toast.className = "gx-toast";
  toast.setAttribute("role", "status");
  toast.setAttribute("aria-live", "polite");
  document.body.appendChild(toast);
  var minuteur;
  window.gxNotifier = function (msg) {
    toast.textContent = msg;
    toast.classList.add("show");
    clearTimeout(minuteur);
    minuteur = setTimeout(function () { toast.classList.remove("show"); }, 2400);
  };

  /* Palette de commandes */
  function el(tag, cls, txt) { var n = document.createElement(tag); if (cls) n.className = cls; if (txt) n.textContent = txt; return n; }
  var fond = el("div", "cmd-backdrop");
  fond.setAttribute("role", "dialog");
  fond.setAttribute("aria-modal", "true");
  fond.setAttribute("aria-label", T("Palette de commandes", "Command palette"));
  var boite = el("div", "cmd-dialog");
  var entree = el("div", "cmd-input-wrap");
  entree.appendChild(el("span", "cmd-prompt", ">"));
  var champ = el("input", "cmd-input");
  champ.type = "text";
  champ.placeholder = T("Aller à un projet, filtrer un domaine ou exécuter une action…", "Go to a project, filter a domain or run an action…");
  champ.autocomplete = "off";
  champ.spellcheck = false;
  entree.appendChild(champ);
  entree.appendChild(el("kbd", "gx-kbd", "ESC"));
  var liste = el("ul", "cmd-list");
  liste.setAttribute("role", "listbox");
  var pied = el("div", "cmd-footer");
  pied.appendChild(el("span", "", "↑ ↓ " + T("naviguer", "navigate") + " · ↵ " + T("valider", "confirm")));
  pied.appendChild(el("span", "", "~/FredericAtlan.lab"));
  boite.appendChild(entree); boite.appendChild(liste); boite.appendChild(pied);
  fond.appendChild(boite);
  document.body.appendChild(fond);

  function aller(href) { return function () { window.location.href = href; }; }
  function externe(url) { return function () { window.open(url, "_blank", "noopener"); }; }
  function filtre(domaine, fr, en) {
    return { g: T("Filtres", "Filters"), l: T("Filtrer : ", "Filter: ") + T(fr, en), m: T("filtre", "filter"), k: domaine + " " + fr + " " + en, a: function () { window.gxFiltrer(domaine); window.gxNotifier(T("Filtre : ", "Filter: ") + T(fr, en)); } };
  }
  function commandes() {
    var liste = [
      { g: T("Projets", "Projects"), l: T("Le marché de l’espace en décembre 2026", "The space market in December 2026"), m: "article", k: "espace space marche market new space lanceurs launchers satellites constellations europe ariane starlink etude study", a: aller(base + "blog/etude-marche-espace-2026.html") },
      { g: T("Projets", "Projects"), l: T("Souveraineté des données et de l’IA en Europe", "Data and AI sovereignty in Europe"), m: "article", k: "souverainete souveraineté sovereignty cloud data act dora ai act secnumcloud resilience europe ia données", a: aller(base + "blog/souverainete-donnees-ia-europe.html") },
      { g: T("Projets", "Projects"), l: T("Projet Fusée — un Falcon 9 complet dans votre navigateur", "Projet Fusée — a full Falcon 9 in your browser"), m: "article", k: "fusee fusée rocket falcon 9 lanceur launcher simulateur simulator 6-dof retour propulsif landing physique physics", a: aller(base + "blog/projet-fusee-simulateur-lanceur.html") },
      { g: T("Projets", "Projects"), l: T("Omni-Escrow — étude d’architecture", "Omni-Escrow — architecture study"), m: "article", k: "escrow web3 solidity reactive sepolia", a: aller(base + "blog/omni-escrow.html") },
      { g: T("Projets", "Projects"), l: T("Omni-Escrow — code et revues de sécurité", "Omni-Escrow — code and security reviews"), m: "GitHub ↗", k: "code foundry github audit", a: externe("https://github.com/FredericAtlan/omni-escrow") },
      { g: T("Projets", "Projects"), l: T("Application locale à plusieurs", "Locally run team application"), m: "article", k: "veille git staging postgres supabase architecture scenarios trading marketing", a: aller(base + "blog/application-locale-a-plusieurs.html") },
      { g: T("Projets", "Projects"), l: "STTNS — " + T("décider ce qu’on code", "deciding what gets coded"), m: "article", k: "sttns persona produit decision", a: aller(base + "blog/sttns-decision-os.html") },
      { g: T("Projets", "Projects"), l: "CycleGen — " + T("cycles de conduite", "driving cycles"), m: "article", k: "cyclegen python vehicule simulation", a: aller(base + "blog/cyclegen-architecture-pipeline.html") }
    ];
    if (typeof window.gxFiltrer === "function") {
      liste.push(filtre("all", "tous", "all"), filtre("web3", "Web3", "Web3"), filtre("security", "Sécurité", "Security"), filtre("ia", "IA", "AI"), filtre("data", "Données", "Data"), filtre("architecture", "Architecture", "Architecture"), filtre("produit", "Produit", "Product"), filtre("map", "Map", "Map"), filtre("physics", "modélisation 0D/1D/3D", "0D/1D/3D modelling"));
    }
    var autre = document.querySelector(".nav-lang a:not([aria-current])");
    liste.push({ g: "Actions", l: T("Accueil", "Home"), m: base, k: "accueil home", a: aller(base) });
    if (autre) liste.push({ g: "Actions", l: T("Passer en anglais", "Switch to French"), m: EN ? "FR" : "EN", k: "langue language fr en", a: aller(autre.getAttribute("href")) });
    liste.push({ g: T("Liens externes", "External links"), l: T("Ouvrir GitHub", "Open GitHub"), m: "github.com ↗", k: "github code repos", a: externe("https://github.com/FredericAtlan") });
    liste.push({ g: T("Liens externes", "External links"), l: T("Ouvrir LinkedIn", "Open LinkedIn"), m: "linkedin.com ↗", k: "linkedin profil", a: externe("https://www.linkedin.com/in/frederic-atlan-97200/") });
    return liste;
  }

  var toutes = [], filtrees = [], actif = 0;
  function dessiner() {
    liste.innerHTML = "";
    if (!filtrees.length) { liste.appendChild(el("li", "cmd-empty", T("Aucune commande trouvée.", "No command found."))); return; }
    var dernier = "";
    filtrees.forEach(function (c, i) {
      if (c.g !== dernier) { liste.appendChild(el("li", "cmd-group", c.g)); dernier = c.g; }
      var li = el("li", "cmd-item");
      li.setAttribute("role", "option");
      li.setAttribute("aria-selected", i === actif ? "true" : "false");
      li.appendChild(el("span", "", c.l));
      li.appendChild(el("span", "cmd-item-meta", c.m));
      li.addEventListener("mouseenter", function () { actif = i; surligner(); });
      li.addEventListener("click", function () { lancer(i); });
      liste.appendChild(li);
    });
  }
  function surligner() {
    liste.querySelectorAll(".cmd-item").forEach(function (n, i) {
      n.setAttribute("aria-selected", i === actif ? "true" : "false");
      if (i === actif) n.scrollIntoView({ block: "nearest" });
    });
  }
  function lancer(i) { var c = filtrees[i]; if (!c) return; fermer(); c.a(); }
  function ouvrir() {
    toutes = commandes();
    filtrees = toutes.slice();
    actif = 0;
    champ.value = "";
    fond.classList.add("open");
    dessiner();
    requestAnimationFrame(function () { champ.focus(); });
  }
  function fermer() { fond.classList.remove("open"); }

  var bouton = document.getElementById("openCmdBtn");
  if (bouton) bouton.addEventListener("click", ouvrir);
  fond.addEventListener("click", function (e) { if (e.target === fond) fermer(); });
  champ.addEventListener("input", function () {
    var q = champ.value.trim().toLowerCase();
    filtrees = toutes.filter(function (c) { return (c.l + " " + c.g + " " + c.k).toLowerCase().indexOf(q) !== -1; });
    actif = 0;
    dessiner();
  });
  document.addEventListener("keydown", function (e) {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      if (fond.classList.contains("open")) fermer(); else ouvrir();
      return;
    }
    if (!fond.classList.contains("open")) return;
    if (e.key === "Escape") { e.preventDefault(); fermer(); }
    else if (e.key === "ArrowDown") { e.preventDefault(); if (filtrees.length) { actif = (actif + 1) % filtrees.length; surligner(); } }
    else if (e.key === "ArrowUp") { e.preventDefault(); if (filtrees.length) { actif = (actif - 1 + filtrees.length) % filtrees.length; surligner(); } }
    else if (e.key === "Enter") { e.preventDefault(); lancer(actif); }
  });
})();

/* Changement de langue (FR ↔ EN) : rester à l'endroit où l'on lit.
   Les deux versions ont la même structure : on retient la section (son id), le rang du bloc lu dans cette
   section et la part déjà passée, plutôt qu'une hauteur en pixels (le texte n'a pas la même longueur). */
(function () {
  "use strict";
  var CLE = "gx-langue";
  var BLOCS = "h1,h2,h3,h4,p,li,figure,table,pre,blockquote,summary,.gx-card";
  var principal = document.querySelector("main") || document.body;
  function chemin(p) { return p.replace(/index\.html$/, ""); }
  function bordHaut() {
    var h = document.querySelector(".site-header");
    return h ? Math.max(0, h.getBoundingClientRect().bottom) : 0;
  }
  function lire() {
    if (window.scrollY < 40) return null;              // en haut de page : on y reste
    var haut = bordHaut(), blocs = principal.querySelectorAll(BLOCS), bloc = null, i;
    for (i = 0; i < blocs.length; i++) {
      if (bloc && !bloc.contains(blocs[i])) break;
      var r = blocs[i].getBoundingClientRect();
      if (r.height > 0 && r.bottom > haut + 8 && window.getComputedStyle(blocs[i]).position !== "fixed") bloc = blocs[i];
    }
    if (!bloc) return null;
    var section = bloc.parentElement.closest("[id]");
    if (!section || !principal.contains(section)) section = principal;
    var rect = bloc.getBoundingClientRect(), ouverts = [];
    principal.querySelectorAll("details").forEach(function (d, n) { if (d.open) ouverts.push(n); });
    return {
      section: section === principal ? "" : section.id,
      rang: Array.prototype.indexOf.call(section.querySelectorAll(BLOCS), bloc),
      ecart: rect.top - haut,                          // > 0 : le bloc commence sous l'en-tête
      part: (haut - rect.top) / rect.height,           // > 0 : part du bloc déjà passée
      ouverts: ouverts
    };
  }
  document.addEventListener("click", function (e) {
    var lien = e.target.closest && e.target.closest(".nav-lang a");
    if (!lien || lien.getAttribute("aria-current") === "true") return;
    try {
      var lieu = lire();
      if (!lieu) return sessionStorage.removeItem(CLE);
      lieu.vers = chemin(new URL(lien.href, window.location.href).pathname);
      sessionStorage.setItem(CLE, JSON.stringify(lieu));
    } catch (err) { /* stockage refusé : le lien fonctionne comme avant */ }
  });

  var lieu = null;
  try {
    lieu = JSON.parse(sessionStorage.getItem(CLE));
    if (!lieu || lieu.vers !== chemin(window.location.pathname)) return;
    sessionStorage.removeItem(CLE);
  } catch (err) { return; }

  /* sections affichées d'emblée : leur animation d'apparition décalerait le texte après le replacement */
  principal.querySelectorAll('section[data-spy="true"]').forEach(function (s) {
    s.style.transition = "none";
    s.classList.add("visible");
  });
  var volets = principal.querySelectorAll("details");
  lieu.ouverts.forEach(function (n) { if (volets[n]) volets[n].open = true; });
  function placer() {
    var section = (lieu.section && document.getElementById(lieu.section)) || principal;
    var bloc = section.querySelectorAll(BLOCS)[lieu.rang] || section;
    var rect = bloc.getBoundingClientRect();
    var decalage = lieu.part > 0 ? -lieu.part * rect.height : lieu.ecart;
    window.scrollTo({ top: window.scrollY + rect.top - bordHaut() - decalage, behavior: "instant" });
  }
  /* Les images et les polices arrivent après coup et déplacent le texte : on replace pendant le chargement,
     jusqu'au premier geste du lecteur. */
  var fini = false, veille = window.ResizeObserver ? new ResizeObserver(function () { if (!fini) placer(); }) : null;
  function lacher() { fini = true; if (veille) veille.disconnect(); }
  ["wheel", "touchstart", "keydown", "mousedown"].forEach(function (t) {
    window.addEventListener(t, lacher, { once: true, passive: true });
  });
  placer();
  if (veille) veille.observe(document.body);
  window.addEventListener("load", function () { if (!fini) placer(); window.setTimeout(lacher, 1500); });
})();
