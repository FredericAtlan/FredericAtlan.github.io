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
