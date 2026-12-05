/* Planche d'architecture animée Omni-Escrow — un cas d'usage par onglet.
   SVG + JavaScript sans dépendance. Respecte prefers-reduced-motion. */
(function () {
  "use strict";
  var racine = document.getElementById("archi-omni");
  if (!racine) return;
  var NS = "http://www.w3.org/2000/svg";
  var reduit = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  // Langue de la page : anglais si <html lang="en…">, sinon français.
  var EN = /^en\b/i.test(document.documentElement.lang || "");
  function T(fr, en) { return EN ? en : fr; }

  var C = {
    sepolia: "#7aa2ff", lasna: "#b48cff", ok: "#3ecf8e", accent: "#45a99c",
    ambre: "#f0b429", rouge: "#ff6b6b", gris: "#6b7891", bleu: "#5aa7ff"
  };
  var ETATS = {
    LOCKED: { txt: "LOCKED", c: C.ambre },
    VERIFIED: { txt: "VERIFIED", c: C.bleu },
    RELEASED: { txt: "RELEASED", c: C.ok },
    REFUNDED: { txt: "REFUNDED", c: C.accent },
    VIDE: { txt: "—", c: C.gris }
  };

  // Nœuds : x, y, largeur, hauteur, titre, sous-titre, couleur de chaîne.
  var NOEUDS = {
    client: [40, 50, 190, 84, T("Client (DAO)", "Client (DAO)"), T("verrouille le budget", "locks the budget"), C.sepolia],
    signataire: [40, 236, 190, 84, T("Signataire désigné", "Designated signer"), T("signe la preuve", "signs the proof"), C.sepolia],
    beneficiaire: [40, 422, 190, 84, T("Prestataire", "Provider"), T("est payé", "gets paid"), C.sepolia],
    verifier: [350, 70, 210, 96, "ProofVerifier", T("vérifie la signature EIP-712", "checks the EIP-712 signature"), C.sepolia],
    escrow: [350, 390, 210, 116, "DAOEscrow", T("détient les fonds", "holds the funds"), C.sepolia],
    cron: [740, 50, 220, 70, T("Horloge CRON", "CRON clock"), T("tic régulier", "regular tick"), C.lasna],
    relay: [740, 228, 220, 104, T("Contrat réactif", "Reactive contract"), T("écoute et décide", "listens and decides"), C.lasna]
  };

  // Chemins entre nœuds.
  var CHEMINS = {
    lock: "M230,92 C300,92 300,330 350,420",
    preuve: "M230,270 C290,270 290,118 350,118",
    evenement: "M560,118 C660,118 650,270 740,270",
    tic: "M850,120 L850,228",
    rappel: "M790,332 C790,440 660,448 560,448",
    paiement: "M350,476 C290,476 290,464 230,464",
    remboursement: "M350,404 C250,404 135,300 135,134",
    constat: "M230,300 C290,300 300,420 350,432",
    retrait: "M230,486 C290,486 300,492 350,492"
  };

  var CAS = [
    {
      id: "paiement", titre: T("Paiement sur preuve", "Payment on proof"),
      resume: T("La livraison est validée : le paiement part sans intervention.", "The delivery is validated: payment goes out with no intervention."),
      etapes: [
        { ch: "lock", lbl: "lock()", c: C.ambre, etat: "LOCKED", txt: T("Le client verrouille le budget, fixe l’échéance et désigne le signataire.", "The client locks the budget, sets the deadline and designates the signer.") },
        { ch: "preuve", lbl: T("preuve signée", "signed proof"), c: C.sepolia, txt: T("À la livraison, le signataire signe une preuve EIP-712, vérifiée on-chain.", "On delivery, the signer signs an EIP-712 proof, verified on-chain.") },
        { ch: "evenement", lbl: "MilestoneVerified", c: C.lasna, txt: T("Le contrat réactif, sur Lasna, capte l’événement émis sur Ethereum.", "The reactive contract, on Lasna, picks up the event emitted on Ethereum.") },
        { ch: "rappel", lbl: "releaseFunds()", c: C.lasna, etat: "RELEASED", txt: T("Il rappelle l’escrow, qui libère les fonds.", "It calls back the escrow, which releases the funds.") },
        { ch: "paiement", lbl: T("paiement", "payment"), c: C.ok, txt: T("Le prestataire est payé. Personne n’a eu à cliquer.", "The provider is paid. No one had to click.") }
      ]
    },
    {
      id: "echeance", titre: T("Remboursement à l’échéance", "Refund at the deadline"),
      resume: T("Aucune preuve avant l’échéance : le budget revient au client.", "No proof before the deadline: the budget returns to the client."),
      etapes: [
        { ch: "lock", lbl: "lock()", c: C.ambre, etat: "LOCKED", txt: T("Le client verrouille le budget avec une échéance.", "The client locks the budget with a deadline.") },
        { ch: "tic", lbl: T("tic CRON", "CRON tick"), c: C.lasna, txt: T("L’horloge CRON réveille le contrat réactif, qui constate l’échéance dépassée sans preuve.", "The CRON clock wakes the reactive contract, which finds the deadline passed with no proof.") },
        { ch: "rappel", lbl: "refundExpired()", c: C.lasna, etat: "REFUNDED", txt: T("Il rappelle l’escrow pour rembourser.", "It calls back the escrow to refund.") },
        { ch: "remboursement", lbl: T("remboursement", "refund"), c: C.accent, txt: T("Le budget revient au client qui l’a verrouillé, et à lui seul.", "The budget returns to the client who locked it, and to no one else.") }
      ]
    },
    {
      id: "fraude", titre: T("Quelqu’un triche", "Someone cheats"),
      resume: T("Une preuve qui ne vient pas du signataire désigné est rejetée on-chain.", "A proof that does not come from the designated signer is rejected on-chain."),
      etapes: [
        { ch: "lock", lbl: "lock()", c: C.ambre, etat: "LOCKED", txt: T("Le client verrouille le budget et désigne son signataire.", "The client locks the budget and designates its signer.") },
        { ch: "preuve", lbl: T("preuve d’un tiers", "third-party proof"), c: C.rouge, tiers: true, rejet: "InvalidSignature", txt: T("Un tiers soumet une preuve signée par une autre clé : le vérificateur la rejette.", "A third party submits a proof signed by another key: the verifier rejects it.") },
        { ch: null, etat: "LOCKED", txt: T("Rien ne bouge : les fonds restent verrouillés. Une preuve arrivée après l’échéance est rejetée de la même façon.", "Nothing moves: the funds stay locked. A proof that arrives after the deadline is rejected the same way.") }
      ]
    },
    {
      id: "panne", titre: T("Le réseau tombe", "The network goes down"),
      resume: T("Le rappel réactif n’arrive pas : un chemin de secours paie quand même, une seule fois.", "The reactive callback never arrives: a fallback path still pays, exactly once."),
      etapes: [
        { ch: "lock", lbl: "lock()", c: C.ambre, etat: "LOCKED", txt: T("Le client verrouille le budget.", "The client locks the budget.") },
        { ch: "preuve", lbl: T("preuve signée", "signed proof"), c: C.sepolia, txt: T("La preuve valide est vérifiée sur Ethereum.", "The valid proof is verified on Ethereum.") },
        { ch: "evenement", lbl: "MilestoneVerified", c: C.gris, silence: true, txt: T("Le contrat réactif reste muet : aucun rappel n’arrive.", "The reactive contract stays silent: no callback arrives.") },
        { ch: "constat", lbl: "recordVerification()", c: C.bleu, etat: "VERIFIED", txt: T("N’importe qui enregistre la vérification dans l’escrow.", "Anyone records the verification in the escrow.") },
        { ch: "retrait", lbl: "claimFallback()", c: C.ok, etat: "RELEASED", txt: T("Passé le délai de secours, le prestataire retire lui-même son paiement.", "Once the fallback delay has passed, the provider withdraws the payment directly.") },
        { ch: "rappel", lbl: T("rappel tardif ignoré", "late callback ignored"), c: C.gris, ignore: true, txt: T("Si le rappel arrive enfin, il est ignoré (CallbackSkipped) : jamais payé deux fois.", "If the callback finally arrives, it is ignored (CallbackSkipped): never paid twice.") }
      ]
    }
  ];

  function el(nom, attrs, parent) {
    var n = document.createElementNS(NS, nom);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  }

  // ---------- Construction du SVG ----------
  var svg = el("svg", { viewBox: "0 0 1000 540", role: "img", "aria-labelledby": "archi-titre archi-legende", class: "archi-svg" });
  el("title", { id: "archi-titre" }, svg).textContent = T("Architecture Omni-Escrow, animée par cas d’usage", "Omni-Escrow architecture, animated by use case");

  var defs = el("defs", {}, svg);
  var filtre = el("filter", { id: "archi-halo", x: "-50%", y: "-50%", width: "200%", height: "200%" }, defs);
  el("feGaussianBlur", { stdDeviation: "6", result: "b" }, filtre);
  var fm = el("feMerge", {}, filtre);
  el("feMergeNode", { in: "b" }, fm); el("feMergeNode", { in: "SourceGraphic" }, fm);

  // Zones de chaînes
  el("rect", { x: 10, y: 10, width: 690, height: 520, rx: 18, class: "archi-zone", stroke: C.sepolia }, svg);
  el("rect", { x: 715, y: 10, width: 275, height: 520, rx: 18, class: "archi-zone", stroke: C.lasna }, svg);
  el("text", { x: 30, y: 36, class: "archi-zone-titre", fill: C.sepolia }, svg).textContent = T("ETHEREUM SEPOLIA · FONDS ET PREUVE", "ETHEREUM SEPOLIA · FUNDS AND PROOF");
  el("text", { x: 735, y: 36, class: "archi-zone-titre", fill: C.lasna }, svg).textContent = T("REACTIVE LASNA · DÉCISION", "REACTIVE LASNA · DECISION");

  // Chemins (fond)
  var gChemins = el("g", {}, svg);
  var chemins = {};
  Object.keys(CHEMINS).forEach(function (k) {
    chemins[k] = el("path", { d: CHEMINS[k], class: "archi-chemin" }, gChemins);
  });

  // Nœuds
  var noeuds = {};
  Object.keys(NOEUDS).forEach(function (k) {
    var n = NOEUDS[k];
    var g = el("g", { class: "archi-noeud" }, svg);
    var r = el("rect", { x: n[0], y: n[1], width: n[2], height: n[3], rx: 12, class: "archi-boite" }, g);
    el("rect", { x: n[0], y: n[1], width: 5, height: n[3], rx: 2, fill: n[6] }, g);
    var t = el("text", { x: n[0] + 18, y: n[1] + 32, class: "archi-titre-noeud" }, g);
    t.textContent = n[4];
    var s = el("text", { x: n[0] + 18, y: n[1] + 56, class: "archi-sous-titre" }, g);
    s.textContent = n[5];
    noeuds[k] = { g: g, rect: r, titre: t, sous: s, def: n };
  });

  // Badge d'état de l'escrow
  var badge = el("g", {}, svg);
  var badgeRect = el("rect", { x: 368, y: 462, width: 120, height: 28, rx: 14 }, badge);
  var badgeTxt = el("text", { x: 428, y: 481, class: "archi-badge", "text-anchor": "middle" }, badge);

  // Étiquette mobile, jeton, croix de rejet
  var etiquette = el("g", { class: "archi-etiquette", opacity: 0 }, svg);
  var etiqRect = el("rect", { rx: 8, height: 30 }, etiquette);
  var etiqTxt = el("text", { class: "archi-etiq-txt", "text-anchor": "middle" }, etiquette);
  var trace = el("path", { class: "archi-trace", fill: "none" }, svg);
  var jeton = el("circle", { r: 9, filter: "url(#archi-halo)", opacity: 0 }, svg);
  var rejet = el("g", { opacity: 0 }, svg);
  el("circle", { cx: 350, cy: 118, r: 20, fill: C.rouge }, rejet);
  el("path", { d: "M341,109 L359,127 M359,109 L341,127", stroke: "#fff", "stroke-width": 4, "stroke-linecap": "round" }, rejet);
  var rejetTxt = el("text", { x: 455, y: 196, class: "archi-rejet", "text-anchor": "middle", fill: C.rouge }, rejet);

  // ---------- Interface ----------
  var onglets = racine.querySelector(".archi-onglets");
  var scene = racine.querySelector(".archi-scene");
  var legende = racine.querySelector(".archi-legende");
  var liste = racine.querySelector(".archi-etapes");
  var btnLecture = racine.querySelector(".archi-lecture");
  scene.appendChild(svg);

  var casCourant = 0, etape = -1, enPause = false, minuteur = null, anim = null, vu = false, enCours = false;

  CAS.forEach(function (cas, i) {
    var b = document.createElement("button");
    b.type = "button";
    b.className = "tag tag-filter-btn";
    b.setAttribute("role", "tab");
    b.textContent = cas.titre;
    b.addEventListener("click", function () { choisir(i, true); });
    onglets.appendChild(b);
  });

  function poserEtat(nom) {
    var e = ETATS[nom || "VIDE"];
    badgeRect.setAttribute("fill", e.c);
    badgeRect.setAttribute("fill-opacity", nom ? 1 : 0.25);
    badgeTxt.textContent = e.txt;
    badgeTxt.setAttribute("fill", nom ? "#0b1020" : "#a8b4c6");
  }

  function reinitialiser() {
    clearTimeout(minuteur); cancelAnimationFrame(anim); enCours = false;
    Object.keys(chemins).forEach(function (k) { chemins[k].setAttribute("class", "archi-chemin"); chemins[k].removeAttribute("style"); });
    Object.keys(noeuds).forEach(function (k) {
      var n = noeuds[k];
      n.g.setAttribute("class", "archi-noeud");
      n.titre.textContent = n.def[4]; n.sous.textContent = n.def[5];
    });
    trace.setAttribute("d", ""); jeton.setAttribute("opacity", 0);
    etiquette.setAttribute("opacity", 0); rejet.setAttribute("opacity", 0);
    poserEtat(null);
  }

  function choisir(i, manuel) {
    casCourant = i; etape = -1; enPause = false;
    Array.prototype.forEach.call(onglets.children, function (b, j) {
      b.classList.toggle("is-active", j === i);
      b.setAttribute("aria-selected", j === i ? "true" : "false");
    });
    var cas = CAS[i];
    legende.textContent = cas.resume;
    liste.innerHTML = "";
    cas.etapes.forEach(function (e) {
      var li = document.createElement("li");
      li.textContent = e.txt;
      liste.appendChild(li);
    });
    reinitialiser();
    majBouton();
    if (reduit) { toutAfficher(); return; }
    if (manuel || vu) suivante();
  }

  function marquerListe() {
    Array.prototype.forEach.call(liste.children, function (li, j) {
      li.classList.toggle("is-current", j === etape);
      li.classList.toggle("is-done", j < etape);
    });
  }

  function appliquer(e, fini) {
    if (e.etat) poserEtat(e.etat);
    if (e.tiers) { noeuds.signataire.titre.textContent = T("Tiers", "Third party"); noeuds.signataire.sous.textContent = T("clé non désignée", "non-designated key"); }
    if (e.silence) noeuds.relay.g.setAttribute("class", "archi-noeud is-muet");
    if (e.rejet) { rejetTxt.textContent = e.rejet; rejet.setAttribute("opacity", 1); }
    if (e.ch) {
      var p = chemins[e.ch];
      p.setAttribute("class", "archi-chemin is-actif" + (e.ignore ? " is-ignore" : ""));
      p.style.stroke = e.c;
    }
    if (fini && e.ch && !e.rejet) pulser(e.ch);
  }

  var CIBLES = { lock: "escrow", preuve: "verifier", evenement: "relay", tic: "relay", rappel: "escrow", paiement: "beneficiaire", remboursement: "client", constat: "escrow", retrait: "escrow" };
  function pulser(ch) {
    var n = noeuds[CIBLES[ch]];
    if (!n) return;
    n.g.classList.remove("is-pulse"); void n.g.getBBox(); n.g.classList.add("is-pulse");
  }

  function suivante() {
    var cas = CAS[casCourant];
    etape++;
    if (etape >= cas.etapes.length) {
      // Fin du cas : on passe au suivant après une pause.
      minuteur = setTimeout(function () { if (!enPause) choisir((casCourant + 1) % CAS.length, false); }, 3200);
      return;
    }
    marquerListe();
    var e = cas.etapes[etape];
    if (e.tiers) { noeuds.signataire.titre.textContent = T("Tiers", "Third party"); noeuds.signataire.sous.textContent = T("clé non désignée", "non-designated key"); }
    if (!e.ch) { appliquer(e, true); minuteur = setTimeout(continuer, 2600); return; }
    animer(e, function () { appliquer(e, true); minuteur = setTimeout(continuer, 1100); });
  }
  function continuer() { if (!enPause) suivante(); }

  function animer(e, fin) {
    var p = chemins[e.ch], L = p.getTotalLength(), duree = e.silence ? 1600 : 1300, t0 = null;
    enCours = true;
    var stopA = e.rejet ? L - 4 : L;
    if (e.silence) stopA = L * 0.55;
    trace.setAttribute("d", p.getAttribute("d"));
    trace.style.stroke = e.c;
    trace.style.strokeDasharray = L;
    trace.style.strokeDashoffset = L;
    trace.style.opacity = e.ignore ? 0.5 : 1;
    jeton.setAttribute("fill", e.c);
    jeton.setAttribute("opacity", 1);
    etiqTxt.textContent = e.lbl;
    var largeur = Math.max(90, e.lbl.length * 8.4 + 24);
    etiqRect.setAttribute("width", largeur);
    etiqRect.setAttribute("fill", "#0b1020");
    etiqRect.setAttribute("stroke", e.c);
    etiqTxt.setAttribute("fill", e.c);
    etiquette.setAttribute("opacity", 1);
    if (e.etat === "LOCKED" && e.ch === "lock") poserEtat("LOCKED");
    function pas(t) {
      if (enPause) { anim = requestAnimationFrame(pas); t0 = null; return; }
      if (t0 === null) t0 = t - (pas.avance || 0);
      var k = Math.min(1, (t - t0) / duree);
      pas.avance = t - t0;
      var ease = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      var d = ease * stopA;
      var pt = p.getPointAtLength(d);
      jeton.setAttribute("cx", pt.x); jeton.setAttribute("cy", pt.y);
      trace.style.strokeDashoffset = L - d;
      var mid = p.getPointAtLength(stopA * 0.5);
      etiqRect.setAttribute("x", mid.x - largeur / 2); etiqRect.setAttribute("y", mid.y - 34);
      etiqTxt.setAttribute("x", mid.x); etiqTxt.setAttribute("y", mid.y - 14);
      if (k < 1) { anim = requestAnimationFrame(pas); return; }
      pas.avance = 0;
      jeton.setAttribute("opacity", 0);
      enCours = false;
      if (e.silence) { etiqTxt.textContent = T("… aucun rappel", "… no callback"); }
      fin();
    }
    pas.avance = 0;
    anim = requestAnimationFrame(pas);
  }

  function toutAfficher() {
    var cas = CAS[casCourant];
    cas.etapes.forEach(function (e) { appliquer(e, false); });
    etape = cas.etapes.length; marquerListe();
    Array.prototype.forEach.call(liste.children, function (li) { li.classList.add("is-done"); });
  }

  function majBouton() {
    btnLecture.textContent = enPause ? T("Lecture", "Play") : "Pause";
    btnLecture.setAttribute("aria-pressed", enPause ? "true" : "false");
    btnLecture.hidden = reduit;
  }
  btnLecture.addEventListener("click", function () {
    enPause = !enPause; majBouton();
    if (!enPause && !enCours) { clearTimeout(minuteur); minuteur = setTimeout(continuer, 300); }
  });
  racine.querySelector(".archi-rejouer").addEventListener("click", function () { choisir(casCourant, true); });

  choisir(0, false);
  if (reduit) return;
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (entrees, obs) {
      if (entrees[0].isIntersecting) { vu = true; obs.disconnect(); suivante(); }
    }, { threshold: 0.35 }).observe(scene);
  } else { vu = true; suivante(); }
})();
