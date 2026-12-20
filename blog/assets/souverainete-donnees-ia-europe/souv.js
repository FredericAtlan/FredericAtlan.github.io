/* Article « Souveraineté des données et de l’IA en Europe » : simulateur de diagnostic, modèle de coût, point mort GPU/API, checklist.
   Aucune dépendance, aucun stockage navigateur. Les valeurs par défaut sont des exemples, pas des données. */
(function () {
  "use strict";
  var NS = "http://www.w3.org/2000/svg";
  /* Langue de la page : le français est la langue de référence, t(fr, en) choisit la chaîne affichée. */
  var EN = (document.documentElement.lang || "fr").slice(0, 2) === "en";
  var LOC = EN ? "en-US" : "fr-FR";
  function t(fr, en) { return EN ? en : fr; }
  // numéro affiché d’une section, lu dans la page : il suit les fusions et les déplacements
  function numSec(id) { var k = document.querySelector("#" + id + " .sec-kicker"); return k ? (k.textContent.match(/\d+/) || [""])[0] : ""; }
  var PCT = t(" %", "%");

  function el(tag, attrs, children) {
    var e = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      if (k === "text") e.textContent = attrs[k]; else e.setAttribute(k, attrs[k]);
    });
    (children || []).forEach(function (c) { e.appendChild(typeof c === "string" ? document.createTextNode(c) : c); });
    return e;
  }
  function fr(n, d) {
    return Number(n).toLocaleString(LOC, { minimumFractionDigits: d || 0, maximumFractionDigits: d == null ? 0 : d });
  }
  function svg(tag, attrs) {
    var e = document.createElementNS(NS, tag);
    if (attrs) Object.keys(attrs).forEach(function (k) { if (k === "text") e.textContent = attrs[k]; else e.setAttribute(k, attrs[k]); });
    return e;
  }

  /* ============ 1. Simulateur de diagnostic (6 dimensions, règle du maillon faible) ============ */
  var DIMS = [t("Juridiction", "Jurisdiction"), t("Localisation", "Location"), t("Opérations", "Operations"), t("Cryptographie", "Cryptography"), t("Technologie", "Technology"), t("Résilience", "Resilience")];
  var PRESETS = {
    sante: { nom: t("Entrepôt de données de santé", "Health data warehouse"), biz: 3, reg: 3, rep: 2, s: [3, 3, 3, 3, 2, 2], c: [3, 3, 3, 3, 3, 3] },
    rd: { nom: t("Assistant de recherche", "Research assistant"), biz: 3, reg: 2, rep: 2, s: [1, 3, 2, 2, 1, 1], c: [3, 3, 3, 3, 3, 3] },
    compta: { nom: t("Comptabilité et finance", "Accounting and finance"), biz: 3, reg: 3, rep: 3, s: [2, 3, 2, 2, 2, 2], c: [2, 2, 2, 2, 2, 2] },
    mail: { nom: t("Messagerie et bureautique", "Email and office suite"), biz: 3, reg: 2, rep: 3, s: [2, 2, 2, 1, 2, 2], c: [2, 2, 2, 2, 2, 2] },
    usine: { nom: t("Supervision des usines", "Plant supervision"), biz: 3, reg: 1, rep: 3, s: [3, 3, 3, 2, 1, 2], c: [3, 3, 3, 3, 3, 3] },
    X: { nom: t("Votre cas", "Your case"), biz: 2, reg: 2, rep: 2, s: [2, 2, 2, 2, 2, 2], c: [3, 3, 3, 3, 3, 3] }
  };

  function initDiagnostic(root) {
    var st = { biz: 2, reg: 2, rep: 2, s: [], c: [], k: [] };
    var barre = el("div", { "class": "sv-sim-barre", role: "group", "aria-label": t("Cas à charger", "Case to load") });
    var gauche = el("div");
    var droite = el("div");
    var grille = el("div", { "class": "sv-sim-grille" }, [gauche, droite]);

    var triage = el("div");
    function select(id, label, opts) {
      var s = el("select", { id: id });
      opts.forEach(function (o, i) { s.appendChild(el("option", { value: String(i + 1), text: o })); });
      s.addEventListener("change", maj);
      return [el("div", { "class": "sv-champ" }, [el("label", { "for": id, text: label }), s]), s];
    }
    var a1 = select("sv-ax-biz", t("Exposition métier", "Business exposure"), [t("1 · une panne gêne sans bloquer", "1 · an outage is a nuisance, not a blocker"), t("2 · l’activité ralentit", "2 · activity slows down"), t("3 · une activité essentielle s’arrête", "3 · an essential activity stops")]);
    var a2 = select("sv-ax-reg", t("Pression réglementaire", "Regulatory pressure"), [t("1 · aucune exigence particulière", "1 · no specific requirement"), t("2 · exigences générales (données personnelles)", "2 · general requirements (personal data)"), t("3 · exigences sectorielles strictes", "3 · strict sector requirements")]);
    var a3 = select("sv-ax-rep", t("Difficulté de repli européen", "Difficulty of European fallback"), [t("1 · offres mûres, reprise en moins de six mois", "1 · mature offerings, recovery in under six months"), t("2 · solutions émergentes, six à douze mois", "2 · emerging solutions, six to twelve months"), t("3 · aucune alternative mûre, plus de douze mois", "3 · no mature alternative, more than twelve months")]);
    triage.appendChild(el("p", { "class": "sv-champ-t", text: t("Étape 1 · triage sur trois axes, de 1 à 3", "Step 1 · triage on three axes, from 1 to 3") }));
    [a1, a2, a3].forEach(function (x) { triage.appendChild(x[0]); });
    gauche.appendChild(triage);

    gauche.appendChild(el("p", { "class": "sv-champ-t", style: "margin:.9rem 0 .2rem", text: t("Étape 2 · notation de 0 à 4, actuel et cible, par dimension", "Step 2 · score from 0 to 4, current and target, per dimension") }));
    var lignes = DIMS.map(function (nom, i) {
      var cur = el("input", { type: "range", min: "0", max: "4", step: "1", value: "2", "aria-label": nom + t(", niveau actuel", ", current level") });
      var tgt = el("input", { type: "range", min: "0", max: "4", step: "1", value: "3", "aria-label": nom + t(", niveau cible", ", target level") });
      var crit = el("input", { type: "checkbox", checked: "checked", "aria-label": nom + t(", dimension critique", ", critical dimension") });
      var bc = el("b"); var bt = el("b");
      var row = el("div", { "class": "sv-dim" }, [
        el("span", { "class": "sv-dim-nom", text: nom }),
        el("label", {}, [el("span", { text: t("Actuel ", "Current ") }), bc, cur]),
        el("label", {}, [el("span", { text: t("Cible ", "Target ") }), bt, tgt]),
        el("label", { "class": "sv-crit" }, [crit, document.createTextNode(t("critique", "critical"))])
      ]);
      [cur, tgt, crit].forEach(function (x) { x.addEventListener("input", maj); x.addEventListener("change", maj); });
      gauche.appendChild(row);
      return { cur: cur, tgt: tgt, crit: crit, bc: bc, bt: bt };
    });

    var radar = svg("svg", { viewBox: "0 0 340 250", role: "img", "aria-label": t("Radar des six dimensions : niveau actuel et niveau cible", "Radar of the six dimensions: current level and target level") });
    var verdict = el("div", { "class": "sv-verdict", "aria-live": "polite" });
    var mesures = el("ul", { "class": "sv-mesures" });
    var copier = el("button", { type: "button", "class": "sv-btn", text: t("Copier la fiche pour le comité exécutif", "Copy the executive-committee sheet") });
    var zoneFiche = el("textarea", { readonly: "readonly", rows: "11", "aria-label": t("Fiche pour le comité exécutif, en Markdown", "Executive-committee sheet, in Markdown") });
    droite.appendChild(radar); droite.appendChild(mesures); droite.appendChild(verdict);
    droite.appendChild(el("div", { style: "margin-top:.7rem" }, [copier]));
    droite.appendChild(el("details", { "class": "sv-fiche" }, [el("summary", { text: t("Voir la fiche (Markdown)", "View the sheet (Markdown)") }), zoneFiche]));

    var boutons = {};
    Object.keys(PRESETS).forEach(function (k) {
      var b = el("button", { type: "button", "class": "sv-btn", text: PRESETS[k].nom });
      b.addEventListener("click", function () { charger(k); });
      boutons[k] = b; barre.appendChild(b);
    });
    root.appendChild(barre); root.appendChild(grille);

    function lire() {
      st.biz = +a1[1].value; st.reg = +a2[1].value; st.rep = +a3[1].value;
      st.s = lignes.map(function (l) { return +l.cur.value; });
      st.c = lignes.map(function (l) { return +l.tgt.value; });
      st.k = lignes.map(function (l) { return l.crit.checked; });
    }
    function charger(k) {
      var p = PRESETS[k];
      a1[1].value = String(p.biz); a2[1].value = String(p.reg); a3[1].value = String(p.rep);
      lignes.forEach(function (l, i) { l.cur.value = String(p.s[i]); l.tgt.value = String(p.c[i]); l.crit.checked = true; });
      Object.keys(boutons).forEach(function (b) { boutons[b].classList.toggle("is-active", b === k); });
      maj();
    }
    function pt(i, v, cx, cy, r) {
      var ang = -Math.PI / 2 + i * (2 * Math.PI / 6);
      return [cx + (v / 4) * r * Math.cos(ang), cy + (v / 4) * r * Math.sin(ang)];
    }
    function dessin() {
      while (radar.firstChild) radar.removeChild(radar.firstChild);
      var cx = 170, cy = 122, r = 84, i, lv;
      for (lv = 1; lv <= 4; lv++) {
        var pts = DIMS.map(function (_, j) { return pt(j, lv, cx, cy, r).join(","); }).join(" ");
        radar.appendChild(svg("polygon", { points: pts, "class": "sv-grille" }));
      }
      DIMS.forEach(function (nom, j) {
        var p = pt(j, 4, cx, cy, r);
        radar.appendChild(svg("line", { x1: cx, y1: cy, x2: p[0], y2: p[1], "class": "sv-axe" }));
        var l = pt(j, 4.75, cx, cy, r);
        radar.appendChild(svg("text", { x: l[0].toFixed(1), y: (l[1] + 4).toFixed(1), "text-anchor": "middle", "class": "sv-t2", text: nom }));
      });
      function poly(vals, cls, fill) {
        var pts = vals.map(function (v, j) { return pt(j, v, cx, cy, r).join(","); }).join(" ");
        var p = svg("polygon", { points: pts, "class": cls }); p.setAttribute("fill", fill); radar.appendChild(p);
      }
      poly(st.c, "sv-s-emerald", "rgba(52,211,153,0.10)"); radar.lastChild.setAttribute("stroke-dasharray", "5 4"); radar.lastChild.setAttribute("stroke-width", "2");
      poly(st.s, "sv-s-accent", "rgba(56,189,248,0.25)"); radar.lastChild.setAttribute("stroke-width", "2.2");
      radar.appendChild(svg("rect", { x: 40, y: 232, width: 10, height: 8, "class": "sv-c-accent" }));
      radar.appendChild(svg("text", { x: 56, y: 240, "class": "sv-t2", text: t("Niveau actuel", "Current level") }));
      radar.appendChild(svg("line", { x1: 170, y1: 236, x2: 186, y2: 236, "class": "sv-s-emerald", "stroke-width": 2, "stroke-dasharray": "4 3" }));
      radar.appendChild(svg("text", { x: 192, y: 240, "class": "sv-t2", text: t("Niveau cible", "Target level") }));
    }
    var PAS = {
      ok: t("Garder la plateforme actuelle et la réexaminer régulièrement.", "Keep the current platform, with a regular review."),
      stab: t("Désactiver l’envoi des requêtes d’IA hors de l’UE et faire écrire au contrat ce que couvre le zéro rétention.", "Disable by default the routing of inference outside the EU and have the scope of zero retention written down."),
      all: t("Mettre en place une passerelle entre les applications et les modèles, pour qu’aucun modèle ne soit inscrit directement dans le code, et essayer un modèle de remplacement ; passer aux formats ouverts (Apache Iceberg, Parquet) ; essayer l’export chaque année.", "Set up a gateway between applications and models that forbids any hard-coded model identifier and keeps a tested fallback; move to open formats (Apache Iceberg, Parquet); run an export test every year."),
      rec: t("Isoler le noyau qui doit être souverain, puis migrer par vagues.", "Isolate the core that must be sovereign, then migrate in waves.")
    };
    function trajectoireDe(sc, k, c, biz, rep) {
      // Règle de la section 08, qui tranche dans tous les cas : sans écart, rien ; sans écart d’au moins 2 en technologie
      // ou en résilience, stabiliser ; sinon, exposition 3 et repli noté 1 ou 2, reconfigurer ; sinon, alléger.
      // Le quatrième élément est la clé de la trajectoire.
      var ecarts = sc.map(function (v, i) { return Math.max(0, c[i] - v); });
      var gap = Math.max.apply(null, ecarts);
      if (gap === 0) return ["is-ok", t("Écart nul : maintenir et surveiller", "No gap: maintain and monitor"), t("La cible est atteinte sur les six dimensions : rien à renforcer. Garder la plateforme actuelle et la réexaminer régulièrement.", "The target is met on all six dimensions: nothing to strengthen. Keep the current platform, with a regular review."), "ok"];
      if (ecarts[4] < 2 && ecarts[5] < 2) return ["", t("Stabiliser", "Stabilize"), t("Aucun écart d’au moins deux niveaux en technologie ou en résilience : garder le fournisseur actuel et traiter les retards par le contrat, les réglages et des tests.", "No gap of two levels or more in technology or resilience: keep the current provider and address the shortfalls through the contract, the settings and tests."), "stab"];
      if (biz === 3 && rep < 3) return ["is-bad", t("Reconfigurer", "Reconfigure"), t("Application très exposée, écart d’au moins deux niveaux en technologie ou en résilience et solution européenne existante ou émergente : migrer par vagues, en isolant d’abord le noyau critique.", "Highly exposed application, a gap of at least two levels in technology or resilience, and a European solution that exists or is emerging: migrate in waves, isolating the critical core first."), "rec"];
      return ["is-warn", t("Alléger", "Lighten"), t("Écart d’au moins deux niveaux en technologie ou en résilience, sans les conditions d’une reconfiguration : redonner une liberté de sortie sans encore sortir, avec des formats standard, des couches séparées et une portabilité testée.", "A gap of at least two levels in technology or resilience, without the conditions for reconfiguring: restore freedom of exit without yet leaving, with standard formats, separated layers and tested portability."), "all"];
    }
    // Cas frontière : une seule note qui bouge d’un point change-t-elle la trajectoire ? (passer de « maintenir » à « stabiliser » n’est pas signalé)
    function frontiere(traj) {
      var trouves = [];
      DIMS.forEach(function (nom, i) {
        [-1, 1].forEach(function (d) {
          var v = st.s[i] + d;
          if (v < 0 || v > 4) return;
          var s2 = st.s.slice(); s2[i] = v;
          var t2 = trajectoireDe(s2, st.k, st.c, st.biz, st.rep);
          var banal = (traj[3] === "ok" || traj[3] === "stab") && (t2[3] === "ok" || t2[3] === "stab");
          if (t2[3] !== traj[3] && !banal) trouves.push({ nom: nom, d: d, vers: t2[1] });
        });
      });
      return trouves;
    }
    function fiche(i) {
      var actif = root.querySelector(".sv-btn.is-active");
      var L = [];
      L.push(t("# Fiche d’arbitrage · diagnostic de souveraineté", "# Arbitration sheet · sovereignty diagnostic"));
      L.push("");
      L.push("- **" + t("Application", "Application") + t(" :** ", ":** ") + (actif ? actif.textContent : t("cas libre", "free case")));
      L.push("- **" + t("Niveau effectif", "Effective level") + t(" :** ", ":** ") + i.eff + " / 4" + " · **" + t("Écart maximal", "Maximum gap") + t(" :** ", ":** ") + i.gap + " · **" + t("Moyenne", "Mean") + t(" :** ", ":** ") + fr(i.moy, 2) + " / 4 " + t("(indicative)", "(indicative)"));
      L.push("- **" + t("Trajectoire indicative", "Indicative trajectory") + t(" :** ", ":** ") + i.traj[1]);
      L.push("");
      L.push(i.traj[2]);
      L.push("");
      L.push("| " + t("Dimension | Actuel | Cible | Écart | Critique", "Dimension | Current | Target | Gap | Critical") + " |");
      L.push("|---|---|---|---|---|");
      DIMS.forEach(function (nom, j) { L.push("| " + nom + " | " + st.s[j] + " | " + st.c[j] + " | " + i.ecarts[j] + " | " + (st.k[j] ? t("oui", "yes") : t("non", "no")) + " |"); });
      L.push("");
      L.push("- **" + t("Triage (1 à 3)", "Triage (1 to 3)") + t(" :** exposition ", ":** business exposure ") + st.biz + t(", réglementation ", ", regulatory pressure ") + st.reg + t(", repli ", ", fallback difficulty ") + st.rep);
      if (i.front.length) L.push("- **" + t("Cas frontière", "Borderline case") + t(" :** ", ":** ") + i.frontTxt);
      L.push("");
      L.push("## " + t("Premiers pas indicatifs", "Indicative first steps"));
      L.push("- " + PAS[i.traj[3]]);
      L.push("");
      L.push("## " + t("Réserves", "Caveats"));
      L.push(t("Règle indicative proposée par les auteurs (section " + numSec("trajectoires") + "), non éprouvée sur des cas réels. Les notes sont à faire valider par deux évaluations indépendantes. Ne remplace ni l’analyse juridique ni la décision du responsable métier.", "Indicative rule proposed by the authors (section " + numSec("trajectoires") + "), not tested on real cases. The scores should be validated by two independent assessments. It replaces neither legal analysis nor the business owner’s decision."));
      L.push(t("Source : ", "Source: ") + location.origin + location.pathname);
      return L.join("\n");
    }
    function maj() {
      lire();
      lignes.forEach(function (l, i) { l.bc.textContent = st.s[i]; l.bt.textContent = st.c[i]; });
      var crit = st.s.filter(function (_, i) { return st.k[i]; });
      var effBase = crit.length ? Math.min.apply(null, crit) : Math.min.apply(null, st.s);
      var eff = effBase;
      var moy = st.s.reduce(function (a, b) { return a + b; }, 0) / 6;
      var ecarts = st.s.map(function (v, i) { return Math.max(0, st.c[i] - v); });
      var gap = Math.max.apply(null, ecarts);
      var bloq = DIMS.filter(function (_, i) { return st.k[i] && st.s[i] === effBase; });
      var gapDims = DIMS.filter(function (_, i) { return gap > 0 && ecarts[i] === gap; }).map(function (n, _) { return n; });
      mesures.innerHTML = "";
      [[t("Niveau effectif", "Effective level"), eff + " / 4"], [t("Moyenne", "Mean"), fr(moy, 2) + " / 4"], [t("Écart maximal", "Maximum gap"), gap === 0 ? "0" : String(gap)]].forEach(function (m) {
        mesures.appendChild(el("li", {}, [document.createTextNode(m[0] + t(" : ", ": ")), el("strong", { text: m[1] })]));
      });
      var traj = trajectoireDe(st.s, st.k, st.c, st.biz, st.rep);
      verdict.className = "sv-verdict " + traj[0];
      verdict.innerHTML = "";
      verdict.appendChild(el("p", { "class": "sv-verdict-titre", text: traj[1] }));
      verdict.appendChild(el("p", { text: traj[2] }));
      verdict.appendChild(el("p", { text: t("Dimension(s) qui fixent le niveau effectif : ", "Dimension(s) setting the effective level: ") + (bloq.join(", ") || t("aucune", "none")) + (gap > 0 ? t(". Plus grand écart à la cible : ", ". Largest gap to target: ") + gapDims.join(", ") + "." : ".") }));
      var front = frontiere(traj);
      var frontTxt = "";
      if (front.length) {
        frontTxt = front.slice(0, 2).map(function (f) { return t("si « " + f.nom + " » " + (f.d < 0 ? "baisse" : "monte") + " d’un point, la règle indique « " + f.vers + " »", "if “" + f.nom + "” " + (f.d < 0 ? "drops" : "rises") + " by one point, the rule indicates “" + f.vers + "”"); }).join(t(" ; ", "; ")) + t(". Deux évaluateurs indépendants peuvent différer d’un point : arbitrer sur les preuves, non sur le calcul.", ". Two independent assessors can differ by one point: decide on the evidence, not on the calculation.");
        verdict.appendChild(el("p", { "class": "sv-alerte", text: t("Cas frontière : ", "Borderline case: ") + frontTxt }));
      }
      zoneFiche.value = fiche({ eff: eff, gap: gap, moy: moy, traj: traj, ecarts: ecarts, front: front, frontTxt: frontTxt });
      verdict.appendChild(el("p", { "class": "sv-champ-t", style: "color:var(--faint);font-size:.78rem", text: t("Règle indicative de la section " + numSec("trajectoires") + ", que nous proposons : elle oriente la discussion, elle ne la remplace pas.", "Indicative rule of section " + numSec("trajectoires") + ", which we propose: it guides the discussion, it does not replace it.") }));
      dessin();
    }
    copier.addEventListener("click", function () {
      var txt = zoneFiche.value;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(txt).then(function () { copier.textContent = t("Fiche copiée", "Sheet copied"); setTimeout(function () { copier.textContent = t("Copier la fiche pour le comité exécutif", "Copy the executive-committee sheet"); }, 1800); }, function () { zoneFiche.closest("details").open = true; zoneFiche.select(); });
      } else { zoneFiche.closest("details").open = true; zoneFiche.select(); }
    });
    charger("sante");
  }

  /* ============ 2. Modèle de coût espéré sur trois ans ============ */
  function champNombre(id, label, val, min, max, step, suffixe, parent, onchange, dec) {
    var out = el("output", { "for": id });
    var inp = el("input", { type: "range", id: id, min: String(min), max: String(max), step: String(step), value: String(val) });
    var d = dec == null ? 0 : dec;
    function sync() { out.textContent = fr(inp.value, d) + (suffixe || ""); }
    inp.addEventListener("input", function () { sync(); onchange(); });
    sync();
    parent.appendChild(el("div", { "class": "sv-champ" }, [el("label", { "for": id }, [document.createTextNode(label), out]), inp]));
    return inp;
  }

  function initFinops(root) {
    var gauche = el("div"), droite = el("div");
    root.appendChild(el("div", { "class": "sv-sim-grille" }, [gauche, droite]));
    var tab = el("div", { "class": "table-defile" });
    root.appendChild(tab);
    var reset = el("button", { type: "button", "class": "sv-btn", text: t("Valeurs d’exemple", "Example values") });
    gauche.appendChild(el("p", { "class": "sv-champ-t", text: t("Paramètres du périmètre", "Scope parameters") }));
    var iSpend = champNombre("sv-f-spend", t("Dépense annuelle du périmètre critique", "Annual spend on the critical scope"), 2, 0.5, 10, 0.1, t(" M€/an", " €M/yr"), gauche, maj, 1);
    var iProb = champNombre("sv-f-prob", t("Probabilité annuelle d’un choc majeur", "Annual probability of a major shock"), 15, 1, 40, 1, PCT, gauche, maj);
    var iCrit = champNombre("sv-f-crit", t("Part du périmètre à reconfigurer", "Share of the scope to reconfigure"), 35, 10, 70, 5, PCT, gauche, maj);
    var iPrem = champNombre("sv-f-prem", t("Surcoût de la plateforme qualifiée sur cette part", "Extra cost of the qualified platform on that share"), 20, 0, 50, 5, PCT, gauche, maj);
    gauche.appendChild(el("p", { "class": "sv-champ-t", style: "margin-top:.9rem", text: t("Hypothèses du modèle (à remplacer par les vôtres)", "Model assumptions (replace with your own)") }));
    var iImpA = champNombre("sv-f-ia", t("Impact d’un choc, statu quo", "Shock impact, status quo"), 4.8, 0, 12, 0.1, t(" M€", " €M"), gauche, maj, 2);
    var iImpC = champNombre("sv-f-ic", t("Impact d’un choc, reconfiguration évitant 95 % (pour 35 %)", "Shock impact, reconfiguration avoiding 95% (for 35%)"), 0.25, 0, 6, 0.05, t(" M€", " €M"), gauche, maj, 2);
    gauche.appendChild(el("div", {}, [reset]));
    var barres = svg("svg", { viewBox: "0 0 460 190", role: "img", "aria-label": t("Coût de base et coût espéré sur trois ans : statu quo et reconfiguration", "Base cost and expected cost over three years: status quo and reconfiguration") });
    var seuils = el("div", { "class": "sv-verdict", "aria-live": "polite" });
    droite.appendChild(barres); droite.appendChild(seuils);

    reset.addEventListener("click", function () {
      [[iSpend, 2], [iProb, 15], [iCrit, 35], [iPrem, 20], [iImpA, 4.8], [iImpC, 0.25]].forEach(function (p) {
        p[0].value = String(p[1]); p[0].dispatchEvent(new Event("input"));
      });
    });

    function modele(p3) {
      var spend = +iSpend.value, crit = +iCrit.value / 100, prem = +iPrem.value / 100;
      var sc = spend / 2;
      var baseA = spend * 3, impA = +iImpA.value * sc;
      var capexC = 0.65 * sc * (crit / 0.35);
      var runC = spend * (crit * (1 + prem) + (1 - crit));
      var baseC = capexC + runC * 3, impC = +iImpC.value * sc * ((1 - crit) / 0.65);
      var impL = impA - crit * Math.max(0, impA - impC);
      var nomC = t("Reconfigurer ", "Reconfigure ") + fr(crit * 100) + PCT;
      return [
        { nom: t("Statu quo couplé", "Coupled status quo"), base: baseA, imp: impA, exp: baseA + p3 * impA, pire: baseA + impA, cls: "sv-c-grey" },
        { nom: nomC + t(", 95 % évités", ", 95% avoided"), base: baseC, imp: impC, exp: baseC + p3 * impC, pire: baseC + impC, cls: "sv-c-emerald" },
        { nom: nomC + t(", gain limité", ", limited gain"), base: baseC, imp: impL, exp: baseC + p3 * impL, pire: baseC + impL, cls: "sv-c-accent" }
      ];
    }
    function bascule(a, b) {
      // probabilité sur 3 ans où l'espérance de b égale celle de a ; renvoie la probabilité annuelle équivalente
      var d = a.imp - b.imp;
      if (d <= 0) return null;
      var p3 = (b.base - a.base) / d;
      if (p3 <= 0) return 0;
      if (p3 >= 1) return Infinity;
      return 1 - Math.pow(1 - p3, 1 / 3);
    }
    function maj() {
      var p = +iProb.value / 100, p3 = 1 - Math.pow(1 - p, 3);
      var m = modele(p3);
      var maxV = Math.max.apply(null, m.map(function (x) { return x.pire; })) * 1.06;
      while (barres.firstChild) barres.removeChild(barres.firstChild);
      m.forEach(function (x, i) {
        var y = 14 + i * 58, W = 250, k = W / maxV;
        barres.appendChild(svg("text", { x: 0, y: y + 12, "class": "sv-t1", text: x.nom }));
        barres.appendChild(svg("rect", { x: 0, y: y + 20, width: (x.base * k).toFixed(1), height: 12, "class": "sv-barre " + x.cls, opacity: "0.55" }));
        barres.appendChild(svg("rect", { x: (x.base * k).toFixed(1), y: y + 20, width: Math.max(1, (x.exp - x.base) * k).toFixed(1), height: 12, "class": "sv-barre " + x.cls }));
        barres.appendChild(svg("text", { x: (x.pire * k + 8).toFixed(1), y: y + 31, "class": "sv-val", text: t("espéré " + fr(x.exp, 2) + " M€", "expected " + fr(x.exp, 2) + " €M") }));
        barres.appendChild(svg("line", { x1: (x.pire * k).toFixed(1), x2: (x.pire * k).toFixed(1), y1: y + 17, y2: y + 35, "class": "sv-s-rose", "stroke-width": 2 }));
      });
      barres.appendChild(svg("text", { x: 0, y: 186, "class": "sv-tz", text: t("base · risque espéré · trait rose : pire cas", "base · expected risk · pink line: worst case") }));
      tab.innerHTML = "";
      var tbl = el("table", { "class": "sv-table" });
      tbl.appendChild(el("caption", { text: t("Trois ans, en M€ : coût de base, impact si choc, coût espéré (P(3 ans) = " + fr(p3 * 100, 1) + " %)", "Three years, in €M: base cost, impact if shock, expected cost (P(3 years) = " + fr(p3 * 100, 1) + "%)") }));
      var thead = el("thead"), tr = el("tr");
      [t("Stratégie", "Strategy"), t("Base", "Base"), t("Impact si choc", "Impact if shock"), t("Espéré", "Expected"), t("Pire cas", "Worst case"), t("Écart espéré au statu quo", "Expected gap vs status quo")].forEach(function (h, i) { tr.appendChild(el("th", { scope: "col", "class": i ? "num" : "", text: h })); });
      thead.appendChild(tr); tbl.appendChild(thead);
      var tb = el("tbody");
      m.forEach(function (x, i) {
        var d = x.exp - m[0].exp;
        var row = el("tr");
        row.appendChild(el("th", { scope: "row", text: x.nom }));
        [fr(x.base, 2), fr(x.imp, 2), fr(x.exp, 2), fr(x.pire, 2), i === 0 ? t("référence", "reference") : (d <= 0 ? "" : "+") + fr(d, 2) + " (" + fr(d / m[0].exp * 100, 1) + PCT + ")"].forEach(function (c) { row.appendChild(el("td", { "class": "num", text: c })); });
        tb.appendChild(row);
      });
      tbl.appendChild(tb); tab.appendChild(tbl);
      var s95 = bascule(m[0], m[1]), sLim = bascule(m[0], m[2]);
      function fmt(s) {
        if (EN) return s === null ? "not applicable" : (s === 0 ? "from 0% annual shock probability" : (s === Infinity ? "never, in this model" : "above roughly " + fr(s * 100, 1) + "% annual shock probability"));
        return s === null ? "sans objet" : (s === 0 ? "dès 0 %" : (s === Infinity ? "jamais (dans ce modèle)" : "au-dessus d’environ " + fr(s * 100, 1) + " % de probabilité annuelle de choc"));
      }
      seuils.innerHTML = "";
      seuils.appendChild(el("p", { "class": "sv-verdict-titre", text: t("Seuil à partir duquel migrer coûte moins cher, avec ces hypothèses", "Break-even threshold, with these assumptions") }));
      seuils.appendChild(el("p", { text: t("Si la reconfiguration évite 95 % de l’impact, elle coûte moins cher en espérance que le statu quo " + fmt(s95) + ".", "If reconfiguration avoids 95% of the impact, it costs less in expectation than the status quo: " + fmt(s95) + ".") }));
      seuils.appendChild(el("p", { text: t("Si ce gain se limite à la part reconfigurée, elle coûte moins " + fmt(sLim) + ".", "If the gain is limited to the reconfigured share: " + fmt(sLim) + ".") }));
      seuils.appendChild(el("p", { style: "color:var(--faint);font-size:.78rem", text: t("Les impacts, l’investissement (0,65 M€ pour 2 M€/an) et la prime sont nos hypothèses d’exemple, pas des mesures. La stabilisation et l’allègement ne sont pas chiffrés. Le résultat utile est le seuil, pas le point.", "The impacts, the investment (€0.65M for €2M/yr) and the premium are our example assumptions, not measurements. Stabilizing and lightening are not costed. The useful result is the threshold, not the point estimate.") }));
    }
    maj();
  }

  /* ============ 3. Point mort : API à l’usage ou GPU auto-hébergé ============ */
  function initInference(root) {
    var gauche = el("div"), droite = el("div");
    root.appendChild(el("div", { "class": "sv-sim-grille" }, [gauche, droite]));
    function nombre(id, label, val, step, min) {
      var inp = el("input", { type: "number", id: id, value: String(val), step: String(step), min: String(min == null ? 0 : min) });
      inp.addEventListener("input", maj);
      gauche.appendChild(el("div", { "class": "sv-champ" }, [el("label", { "for": id, text: label }), inp]));
      return inp;
    }
    gauche.appendChild(el("p", { "class": "sv-champ-t", text: t("GPU auto-hébergé (valeurs d’exemple, à remplacer par vos devis)", "Self-hosted GPU (example values, replace with your quotes)") }));
    var nGpu = nombre("sv-i-n", t("Nombre de GPU", "Number of GPUs"), 2, 1, 1);
    var pH = nombre("sv-i-h", t("Prix par GPU et par heure (€ HT)", "Price per GPU per hour (€ excl. VAT)"), 2.8, 0.1);
    var ops = nombre("sv-i-o", t("Exploitation mensuelle (MLOps, supervision), € HT", "Monthly operations (MLOps, monitoring), € excl. VAT"), 0, 100);
    gauche.appendChild(el("p", { "class": "sv-champ-t", style: "margin-top:.9rem", text: t("API à l’usage (valeurs d’exemple)", "Pay-per-use API (example values)") }));
    var pIn = nombre("sv-i-pi", t("Prix d’entrée, $ par million de tokens", "Input price, $ per million tokens"), 2, 0.1);
    var pOut = nombre("sv-i-po", t("Prix de sortie, $ par million de tokens", "Output price, $ per million tokens"), 10, 0.1);
    var ratio = nombre("sv-i-r", t("Tokens d’entrée pour 1 de sortie", "Input tokens per 1 output token"), 3, 0.5, 0.5);
    var fx = nombre("sv-i-fx", t("Taux de change, € par $", "Exchange rate, € per $"), 0.924, 0.001);
    var vol = champNombre("sv-i-v", t("Volume mensuel étudié", "Monthly volume studied"), 1500, 100, 8000, 100, " M tokens", gauche, maj);
    var sortie = el("div", { "class": "sv-verdict", "aria-live": "polite" });
    droite.appendChild(sortie);
    function maj() {
      var fixe = (+nGpu.value) * (+pH.value) * 730 + (+ops.value);
      var r = +ratio.value;
      var tarif = ((r * (+pIn.value) + (+pOut.value)) / (r + 1)) * (+fx.value);
      var pm = tarif > 0 ? fixe / tarif : Infinity;
      var v = +vol.value, api = v * tarif;
      sortie.className = "sv-verdict " + (api > fixe ? "is-ok" : "is-warn");
      sortie.innerHTML = "";
      sortie.appendChild(el("p", { "class": "sv-verdict-titre", text: t("Point mort : " + (isFinite(pm) ? fr(pm) + " M tokens par mois (≈ " + fr(pm / 30, 1) + " M par jour)" : "sans objet"), "Break-even point: " + (isFinite(pm) ? fr(pm) + " M tokens per month (≈ " + fr(pm / 30, 1) + " M per day)" : "not applicable")) }));
      sortie.appendChild(el("p", { text: t("Coût fixe du GPU : " + fr(fixe) + " € par mois (730 h). Tarif d’API pondéré : " + fr(tarif, 2) + " € par million de tokens.", "Fixed GPU cost: €" + fr(fixe) + " per month (730 h). Weighted API rate: €" + fr(tarif, 2) + " per million tokens.") }));
      sortie.appendChild(el("p", { text: t("À " + fr(v) + " M tokens par mois, l’API coûte " + fr(api) + " € par mois contre " + fr(fixe) + " € pour le GPU : " + (api > fixe ? "au-delà du point mort, l’auto-hébergement est moins cher sur le papier." : "en deçà du point mort, l’API à l’usage est moins chère."),
        "At " + fr(v) + " M tokens per month, the API costs €" + fr(api) + " per month versus €" + fr(fixe) + " for the GPU: " + (api > fixe ? "above the break-even point, self-hosting is cheaper on paper." : "below the break-even point, the pay-per-use API is cheaper.")) }));
      sortie.appendChild(el("p", { style: "color:var(--faint);font-size:.78rem", text: t("Limites : ce calcul ignore la capacité de débit du GPU, la taille du modèle servi (un modèle de classe frontier ne tient pas sur deux GPU), la latence, le taux d’utilisation et le coût des équipes. Il sert à poser la bonne question, pas à y répondre.", "Limits: this calculation ignores the GPU’s throughput capacity, the size of the model served (a frontier-class model does not fit on two GPUs), latency, utilisation rate and staffing costs. It is meant to frame the right question, not to answer it.") }));
    }
    maj();
  }

  /* ============ 4. Checklist de leviers contractuels ============ */
  function initChecklist(root) {
    var data = [];
    var src = document.getElementById("sv-check-data");
    try { data = JSON.parse(src ? src.textContent : "[]"); } catch (e) { data = []; }
    var barre = el("div", { "class": "sv-progress" }, [el("i")]);
    var compteur = el("p", { "class": "sv-champ-t", "aria-live": "polite" });
    var ul = el("ul", { "class": "sv-check" });
    var boites = data.map(function (d, i) {
      var cb = el("input", { type: "checkbox", id: "sv-c-" + i });
      cb.addEventListener("change", maj);
      var texte = el("span", {}, [el("strong", { text: d.t }), document.createTextNode(" " + d.d)]);
      ul.appendChild(el("li", {}, [el("label", { "for": "sv-c-" + i }, [cb, texte])]));
      return cb;
    });
    root.appendChild(compteur); root.appendChild(barre); root.appendChild(ul);
    function maj() {
      var n = boites.filter(function (b) { return b.checked; }).length;
      compteur.textContent = t(n + " levier" + (n > 1 ? "s" : "") + " sur " + boites.length + " déjà inscrit" + (n > 1 ? "s" : "") + " dans vos contrats types",
        n + " of " + boites.length + " levers already in your standard contracts");
      barre.firstChild.style.width = (boites.length ? n / boites.length * 100 : 0) + "%";
    }
    maj();
  }


  /* Un lien d'ancre vers un renvoi caché dans une bulle ou un tableau replié ouvre ce bloc et centre la cible. */
  function ouvrirCible() {
    var id = decodeURIComponent((location.hash || "").slice(1));
    var cible = id ? document.getElementById(id) : null;
    if (!cible) return;
    if (cible.tagName === "DETAILS") cible.open = true;
    for (var p = cible.parentElement; p; p = p.parentElement) { if (p.tagName === "DETAILS") p.open = true; }
    /* Une section ou un titre se cale en haut de l'écran (sous l'en-tête) ; seule une petite cible, souvent dans un bloc replié, est centrée. */
    var haut = /^(SECTION|H1|H2|H3|H4)$/.test(cible.tagName) || cible.getBoundingClientRect().height > window.innerHeight * 0.6;
    setTimeout(function () { cible.scrollIntoView({ block: haut ? "start" : "center" }); }, 30);
  }
  window.addEventListener("hashchange", ouvrirCible);
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", ouvrirCible); else ouvrirCible();

  /* Export PDF : impression du navigateur (« Enregistrer au format PDF »), avec toutes les bulles dépliées et les images chargées. */
  (function exportPdf() {
    var boutons = document.querySelectorAll(".js-export-pdf");
    if (!boutons.length || !window.print) return;
    var ouverts = [];
    var canon = document.querySelector('link[rel="canonical"]'), adresse = canon ? canon.href : location.href.split("#")[0];
    function avecLien(balise, classe, texte) {
      return el(balise, { class: classe }, [texte, el("a", { href: adresse, text: adresse })]);
    }
    function retirerLienEnLigne() { document.querySelectorAll(".sv-lien-enligne").forEach(function (n) { n.remove(); }); }
    function preparer() {
      // en première page, complet comme court : où lire l'article en ligne
      retirerLienEnLigne();
      var tete = document.querySelector(".hero-wrap");
      if (tete) tete.appendChild(avecLien("p", "sv-lien-enligne", (document.documentElement.classList.contains("sv-court") ? t("Version courte. ", "Short version. ") : "") + t("Article complet en ligne : ", "Full article online: ")));
      ouverts = [];
      document.querySelectorAll("details").forEach(function (d) { if (!d.open) { d.open = true; ouverts.push(d); } });
      document.querySelectorAll("img[loading=lazy]").forEach(function (i) { i.loading = "eager"; });
    }
    function restaurer() { ouverts.forEach(function (d) { d.open = false; }); ouverts = []; retirerLienEnLigne(); versionLongue(); }
    /* Version courte : texte principal et sources les plus citées ; sans glossaire, annexes, détails repliés ni bibliographie complète.
       Les masquages sont dans souv-print.css (html.sv-court) ; ici, on ajoute ce qui n'existe que dans cette version. */
    var renumerotes = [];
    function versionLongue() {
      document.documentElement.classList.remove("sv-court");
      document.querySelectorAll(".sv-court-ajout").forEach(function (n) { n.remove(); });
      renumerotes.forEach(function (r) { r[0].textContent = r[1]; });
      renumerotes = [];
    }
    function versionCourte() {
      document.documentElement.classList.add("sv-court");
      var avis = avecLien("p", "sv-court-ajout sv-court-note", t("Version courte. Les annexes, les fiches de lecture, le glossaire et la bibliographie complète sont dans la version en ligne : ", "Short version. The appendices, reading notes, glossary and full bibliography are in the online version: "));
      var sommaire = document.querySelector(".sv-toc-print-titre");
      if (sommaire) sommaire.parentNode.insertBefore(avis, sommaire.nextSibling);
      // le glossaire est retiré : les sources prennent son numéro, au sommaire comme en tête de section
      var numero = numSec("abreviations");
      if (numero) document.querySelectorAll('#sources .sec-kicker, .sv-toc-print a[href="#sources"] .sv-toc-print-n').forEach(function (n) {
        renumerotes.push([n, n.textContent]);
        n.textContent = n.textContent.replace(/\d+/, numero);
      });
      var piliers = document.querySelector(".sv-bib-piliers"), biblio = document.getElementById("bibliographie");
      if (!piliers || !biblio) return;
      var liste = el("ol");
      piliers.querySelectorAll('a[href^="#ref-"]').forEach(function (a) {
        var fiche = document.getElementById(a.getAttribute("href").slice(1));
        if (!fiche) return;
        var item = el("li", {}, [el("strong", { text: a.querySelector("strong").textContent })]);
        // référence complète et adresse, pour la retrouver en ligne
        fiche.querySelectorAll(".sv-src-corps > p:not([class])").forEach(function (p) { item.appendChild(p.cloneNode(true)); });
        liste.appendChild(item);
      });
      biblio.parentNode.insertBefore(el("div", { class: "sv-court-ajout sv-refs-courtes" }, [el("h3", { text: piliers.querySelector("h3").textContent }), liste]), biblio);
    }
    window.addEventListener("beforeprint", preparer);
    window.addEventListener("afterprint", restaurer);
    /* window.print() photographie la page sans attendre : au clic, on charge d'abord les images différées (15 s au plus). */
    var enAttente = false;
    var tous = [];
    function signaler(oui) {
      enAttente = oui;
      tous.forEach(function (b) { b.style.opacity = oui ? "0.5" : ""; b.style.cursor = oui ? "progress" : ""; b.setAttribute("aria-busy", oui); });
    }
    function imprimer(courte) {
      if (enAttente) return;
      versionLongue();
      if (courte) versionCourte();
      var attentes = [];
      Array.prototype.forEach.call(document.images, function (i) {
        i.loading = "eager";
        if (!i.complete) attentes.push(new Promise(function (fini) {
          i.addEventListener("load", fini, { once: true });
          i.addEventListener("error", fini, { once: true });
        }));
      });
      if (!attentes.length) { window.print(); return; }
      signaler(true);
      Promise.race([Promise.all(attentes), new Promise(function (fini) { setTimeout(fini, 15000); })])
        .then(function () { signaler(false); window.print(); });
    }
    function brancher(b, courte) {
      tous.push(b);
      b.hidden = false;
      b.addEventListener("click", function (e) { e.preventDefault(); imprimer(courte); });
    }
    // à côté de chaque bouton d'export, son jumeau « version courte »
    boutons.forEach(function (b) {
      var court = b.cloneNode(true), libelle = court.querySelector("span") || court;
      libelle.textContent = t("PDF version courte", "Short PDF");
      b.parentNode.insertBefore(court, b.nextSibling);
      brancher(b, false);
      brancher(court, true);
    });
  })();

  /* Bibliographie : recherche, filtres (nature, type, section, piliers), tri, compteur. Sans JavaScript, les accordéons restent utilisables. */
  function initBibliographie() {
    var racine = document.getElementById("bibliographie");
    if (!racine) return;
    var outils = racine.querySelector(".sv-bib-outils");
    if (!outils) return;
    outils.hidden = false;
    var norm = function (s) { return (s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, ""); };
    var entrees = Array.prototype.slice.call(racine.querySelectorAll("li.sv-src"));
    var piliers = Array.prototype.slice.call(racine.querySelectorAll("li.sv-pil"));
    entrees.concat(piliers).forEach(function (li) { li.setAttribute("data-n", norm(li.textContent)); });
    var champ = outils.querySelector("input[type=search]");
    var selSection = outils.querySelector("[data-filtre-section]");
    var casePilier = outils.querySelector("[data-filtre-pilier]");
    var selTri = outils.querySelector("[data-tri]");
    var compteur = outils.querySelector(".sv-bib-compteur");
    var vide = racine.querySelector(".sv-bib-vide");
    var groupes = Array.prototype.slice.call(racine.querySelectorAll("details.sv-bib-groupe"));
    var etat = { natures: {}, types: {} };
    function actifs(o) { return Object.keys(o).filter(function (k) { return o[k]; }); }
    function filtreActif() { return !!(norm(champ.value).trim() || actifs(etat.natures).length || actifs(etat.types).length || selSection.value || casePilier.checked); }
    function convient(li) {
      var q = norm(champ.value).trim().split(/\s+/).filter(Boolean);
      var n = li.getAttribute("data-n");
      for (var i = 0; i < q.length; i++) { if (n.indexOf(q[i]) < 0) return false; }
      var an = actifs(etat.natures); if (an.length && an.indexOf(li.getAttribute("data-nature")) < 0) return false;
      var at = actifs(etat.types); if (at.length && at.indexOf(li.getAttribute("data-type")) < 0) return false;
      if (selSection.value && (" " + li.getAttribute("data-secs") + " ").indexOf(" " + selSection.value + " ") < 0) return false;
      if (casePilier.checked && li.getAttribute("data-pilier") !== "1") return false;
      return true;
    }
    function trier() {
      var mode = selTri.value;
      racine.querySelectorAll("ul.sv-bib-liste").forEach(function (ul) {
        var lis = Array.prototype.slice.call(ul.children);
        lis.sort(function (a, b) {
          var ua = +a.getAttribute("data-uses"), ub = +b.getAttribute("data-uses");
          var ya = +a.getAttribute("data-annee"), yb = +b.getAttribute("data-annee");
          var na = a.getAttribute("data-nom"), nb = b.getAttribute("data-nom");
          if (mode === "alpha") return na < nb ? -1 : na > nb ? 1 : 0;
          if (mode === "recent") return yb - ya || ub - ua || (na < nb ? -1 : 1);
          return ub - ua || yb - ya || (na < nb ? -1 : 1);
        });
        lis.forEach(function (li) { ul.appendChild(li); });
      });
    }
    function appliquer() {
      var actif = filtreActif(), total = entrees.length, vus = 0;
      entrees.forEach(function (li) { var ok = convient(li); li.hidden = !ok; if (ok) vus++; });
      piliers.forEach(function (li) { li.hidden = !convient(li); });
      var blocP = racine.querySelector(".sv-bib-piliers");
      if (blocP) blocP.hidden = piliers.every(function (li) { return li.hidden; });
      racine.querySelectorAll(".sv-bib-sous").forEach(function (b) {
        b.hidden = !Array.prototype.some.call(b.querySelectorAll("li.sv-src"), function (li) { return !li.hidden; });
      });
      groupes.forEach(function (g) {
        var a = Array.prototype.some.call(g.querySelectorAll("li.sv-src"), function (li) { return !li.hidden; });
        g.hidden = !a;
        if (actif && a) g.open = true;
        if (!actif && g.getAttribute("data-ouvert-filtre")) { g.open = false; }
        if (actif) g.setAttribute("data-ouvert-filtre", "1"); else g.removeAttribute("data-ouvert-filtre");
      });
      compteur.textContent = actif ? t(vus + " source" + (vus > 1 ? "s" : "") + " sur " + total, vus + " of " + total + " sources") : total + " sources";
      if (vide) vide.hidden = !(actif && vus === 0);
    }
    outils.querySelectorAll("[data-filtre-nature]").forEach(function (b) {
      b.addEventListener("click", function () {
        var k = b.getAttribute("data-filtre-nature"); etat.natures[k] = !etat.natures[k];
        b.setAttribute("aria-pressed", etat.natures[k] ? "true" : "false"); appliquer();
      });
    });
    outils.querySelectorAll("[data-filtre-type]").forEach(function (b) {
      b.addEventListener("click", function () {
        var k = b.getAttribute("data-filtre-type"); etat.types[k] = !etat.types[k];
        b.setAttribute("aria-pressed", etat.types[k] ? "true" : "false"); appliquer();
      });
    });
    champ.addEventListener("input", appliquer);
    selSection.addEventListener("change", appliquer);
    casePilier.addEventListener("change", appliquer);
    selTri.addEventListener("change", function () { trier(); });
    outils.querySelector("[data-reinit]").addEventListener("click", function () {
      champ.value = ""; selSection.value = ""; casePilier.checked = false; etat = { natures: {}, types: {} };
      outils.querySelectorAll("button[aria-pressed]").forEach(function (b) { b.setAttribute("aria-pressed", "false"); });
      selTri.value = "importance"; trier(); appliquer();
    });
    var tout = outils.querySelector("[data-tout-ouvrir]"), ouvert = false;
    tout.addEventListener("click", function () {
      ouvert = !ouvert;
      groupes.forEach(function (g) { if (!g.hidden) g.open = ouvert; });
      tout.textContent = ouvert ? t("Tout replier", "Collapse all") : t("Tout déplier", "Expand all");
    });
    appliquer();
  }

  function demarrer() {
    initBibliographie();
    var m = { diagnostic: initDiagnostic, finops: initFinops, inference: initInference, checklist: initChecklist };
    document.querySelectorAll("[data-sv-sim]").forEach(function (r) {
      var f = m[r.getAttribute("data-sv-sim")];
      if (f) { try { f(r); } catch (e) { r.appendChild(el("p", { text: t("Le simulateur n’a pas pu démarrer.", "The simulator could not start.") })); } }
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", demarrer); else demarrer();
})();

/* Graphiques en barres HTML : animation à l'apparition (la version imprimée est toujours complète) */
(function () {
  function init() {
    try { document.documentElement.classList.add("sv-js"); } catch (e) {}
    var els = document.querySelectorAll(".sv-hbars, .sv-hstack");
    if (!els.length) return;
    function tout() { for (var i = 0; i < els.length; i++) els[i].classList.add("sv-in"); }
    if (!("IntersectionObserver" in window)) { tout(); return; }
    var io = new IntersectionObserver(function (en) {
      en.forEach(function (x) { if (x.isIntersecting) { x.target.classList.add("sv-in"); io.unobserve(x.target); } });
    }, { threshold: 0.25 });
    for (var i = 0; i < els.length; i++) io.observe(els[i]);
    window.addEventListener("beforeprint", tout);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();

/* Frise : filtres par statut. Courbes de coût : repère vertical, info-bulle au survol ou au clavier, légende cliquable. */
(function () {
  var EN = (document.documentElement.lang || "fr").indexOf("en") === 0;
  function t(fr, en) { return EN ? en : fr; }
  function nb(v) { var s = v.toFixed(3); if (s.charAt(s.length - 1) === "0") s = s.slice(0, -1); return EN ? s : s.replace(".", ","); }

  function frise() {
    var fig = document.getElementById("fig-frise");
    if (!fig) return;
    var btns = fig.querySelectorAll(".sv-fr-filtre"), rows = fig.querySelectorAll(".sv-fr-row");
    function maj() {
      var actifs = {};
      for (var i = 0; i < btns.length; i++) if (btns[i].getAttribute("aria-pressed") === "true") actifs[btns[i].getAttribute("data-g")] = 1;
      for (var j = 0; j < rows.length; j++) rows[j].hidden = !actifs[rows[j].getAttribute("data-g")];
    }
    for (var k = 0; k < btns.length; k++) btns[k].addEventListener("click", function () {
      this.setAttribute("aria-pressed", this.getAttribute("aria-pressed") === "true" ? "false" : "true"); maj();
    });
    window.addEventListener("beforeprint", function () { for (var i = 0; i < rows.length; i++) rows[i].hidden = false; });
    window.addEventListener("afterprint", maj);
  }

  function courbes() {
    var svg = document.querySelector("svg[data-sv-courbes]");
    if (!svg) return;
    var fig = svg.closest("figure"), cross = svg.querySelector(".sv-cross"), series = svg.querySelectorAll(".sv-serie"), hits = svg.querySelectorAll(".sv-hit");
    var tip = document.createElement("div"); tip.className = "sv-tip"; tip.setAttribute("aria-hidden", "true"); fig.appendChild(tip);
    var noms = [], cols = [], vals = [];
    series.forEach(function (g) {
      noms.push(g.querySelector(".sv-leg").textContent);
      cols.push(getComputedStyle(g.querySelector("circle")).fill);
      vals.push(g.getAttribute("data-vals").split(",").map(parseFloat));
    });
    function montrer(h) {
      var i = +h.getAttribute("data-i"), p = h.getAttribute("data-p"), x = +h.getAttribute("data-x");
      cross.setAttribute("x1", x); cross.setAttribute("x2", x); cross.style.display = "";
      var min = Infinity, nmin = -1;
      series.forEach(function (g, k) { if (!g.classList.contains("off") && vals[k][i] < min) { min = vals[k][i]; nmin = k; } });
      var html = "<b>" + t("Probabilité annuelle de choc : ", "Annual shock probability: ") + p + (EN ? "%" : " %") + "</b>";
      series.forEach(function (g, k) {
        if (g.classList.contains("off")) return;
        html += "<div class='" + (k === nmin ? "min" : "") + "'><span><i style='background:" + cols[k] + "'></i>" + noms[k] + "</span><span>" + nb(vals[k][i]) + (EN ? " €m" : " M€") + (k === nmin ? " ✓" : "") + "</span></div>";
      });
      html += "<div style='margin-top:.3rem;color:#666;font-size:.74rem'>" + t("✓ : le moins coûteux (hypothèses d’exemple)", "✓: lowest cost (example assumptions)") + "</div>";
      tip.innerHTML = html;
      var rf = fig.getBoundingClientRect(), rs = svg.getBoundingClientRect(), vb = svg.viewBox.baseVal;
      var px = rs.left - rf.left + x / vb.width * rs.width, py = rs.top - rf.top + 40 / vb.height * rs.height;
      var largeur = tip.offsetWidth || 220;
      tip.style.left = Math.max(4, Math.min(px + 14, rf.width - largeur - 4)) + "px"; tip.style.top = py + "px";
      tip.classList.add("on");
    }
    function cacher() { cross.style.display = "none"; tip.classList.remove("on"); }
    hits.forEach(function (h) {
      h.addEventListener("mouseenter", function () { montrer(h); });
      h.addEventListener("focus", function () { montrer(h); });
      h.addEventListener("blur", cacher);
    });
    svg.addEventListener("mouseleave", cacher);
    function bascule(g, lab) {
      var off = g.classList.toggle("off"); lab.setAttribute("aria-pressed", off ? "false" : "true");
    }
    series.forEach(function (g) {
      var lab = g.querySelector(".sv-leg");
      lab.addEventListener("click", function () { bascule(g, lab); });
      lab.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); bascule(g, lab); } });
    });
    window.addEventListener("beforeprint", function () { series.forEach(function (g) { g.classList.remove("off"); }); cacher(); });
  }

  function demarrer() { frise(); courbes(); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", demarrer); else demarrer();
})();

/* Renvois de sources : un premier clic sur le point affiche le nom et la date ; un second clic mène à la référence, dans la liste des sources. */
(function () {
  var EN = (document.documentElement.lang || "fr").indexOf("en") === 0;
  var pop = null, actif = null;
  function fermer() { if (pop) { pop.parentNode.removeChild(pop); pop = null; } actif = null; }
  function ouvrir(a) {
    var d = document.createElement("div"); d.className = "sv-pop"; d.setAttribute("role", "status");
    var b = document.createElement("b"); b.textContent = a.textContent.replace(/\s+/g, " ").trim();
    var h = document.createElement("small"); h.textContent = EN ? "Click again for the reference" : "Cliquer à nouveau pour la référence";
    d.appendChild(b); d.appendChild(h);
    try { d.style.setProperty("--pt", getComputedStyle(a, "::before").backgroundColor); } catch (e) {}
    document.body.appendChild(d);
    var r = a.getBoundingClientRect(), W = document.documentElement.clientWidth, w = d.offsetWidth;
    d.style.top = (window.pageYOffset + r.bottom + 6) + "px";
    d.style.left = Math.max(8, Math.min(window.pageXOffset + r.left - 10, window.pageXOffset + W - w - 8)) + "px";
    pop = d; actif = a;
  }
  function init() {
    var chips = document.querySelectorAll(".article-main p a.sv-ref, .article-main li a.sv-ref");
    for (var i = 0; i < chips.length; i++) {
      var c = chips[i];
      if (c.closest("figcaption, td, th, summary")) continue;
      c.setAttribute("data-collapsible", "1");
      c.removeAttribute("title");   /* l'info-bulle native serait redondante avec le clic */
    }
  }
  document.addEventListener("click", function (e) {
    var cible = e.target;
    var a = cible.closest ? cible.closest("a.sv-ref[data-collapsible]") : null;
    if (!a) { fermer(); return; }
    if (actif === a) { fermer(); return; }   /* second clic : on laisse le lien suivre sa cible */
    e.preventDefault(); fermer(); ouvrir(a);
  });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") fermer(); });
  window.addEventListener("beforeprint", fermer);
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();

/* Glossaire : infobulle au survol (ou au focus, ou au toucher) des sigles et des termes techniques. */
(function () {
  var bulle = null, courant = null;
  function fermer() { if (bulle) { bulle.parentNode.removeChild(bulle); bulle = null; } courant = null; }
  function ouvrir(el) {
    if (courant === el) return;
    fermer();
    var def = el.getAttribute("data-def"); if (!def) return;
    var d = document.createElement("div"); d.className = "sv-def"; d.setAttribute("role", "tooltip");
    var b = document.createElement("b"); b.textContent = el.textContent.replace(/\s+/g, " ").trim();
    var s = document.createElement("span"); s.textContent = def;
    d.appendChild(b); d.appendChild(s); document.body.appendChild(d);
    var r = el.getBoundingClientRect(), W = document.documentElement.clientWidth, w = d.offsetWidth;
    d.style.top = (window.pageYOffset + r.bottom + 6) + "px";
    d.style.left = Math.max(8, Math.min(window.pageXOffset + r.left, window.pageXOffset + W - w - 8)) + "px";
    bulle = d; courant = el;
  }
  function cible(e) { return e.target && e.target.closest ? e.target.closest(".sv-abbr[data-def], .sv-terme[data-def]") : null; }
  function init() {
    var els = document.querySelectorAll(".sv-abbr[title], .sv-terme[title]");
    for (var i = 0; i < els.length; i++) { els[i].setAttribute("data-def", els[i].getAttribute("title")); els[i].removeAttribute("title"); }
  }
  document.addEventListener("mouseover", function (e) { var c = cible(e); if (c) ouvrir(c); });
  document.addEventListener("mouseout", function (e) { var c = cible(e); if (c && !(e.relatedTarget && c.contains(e.relatedTarget))) fermer(); });
  document.addEventListener("focusin", function (e) { var c = cible(e); if (c) ouvrir(c); });
  document.addEventListener("focusout", function (e) { if (cible(e)) fermer(); });
  document.addEventListener("click", function (e) { var c = cible(e); if (c) { if (courant === c && e.detail !== 0 && window.matchMedia && window.matchMedia("(hover: none)").matches) fermer(); else ouvrir(c); } else if (bulle) fermer(); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") fermer(); });
  window.addEventListener("beforeprint", fermer);
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();

/* Sommaire : défilement de la section active (colonne) et feuille coulissante (téléphone) */
(function () {
  var EN = (document.documentElement.lang || "fr").slice(0, 2) === "en";
  function t(fr, en) { return EN ? en : fr; }
  var liste = document.getElementById("tocList");
  if (!liste) return;
  var corps = document.body;

  function actif() { return liste.querySelector("a.active"); }
  // 1. la section en cours reste visible dans la colonne, sans faire défiler la page
  function suivre() {
    var a = actif(); if (!a) return;
    var zone = liste.getBoundingClientRect(), r = a.getBoundingClientRect();
    if (liste.scrollHeight > liste.clientHeight + 2 && (r.top < zone.top + 8 || r.bottom > zone.bottom - 8)) {
      liste.scrollTop += (r.top - zone.top) - (liste.clientHeight - r.height) / 2;
    }
    majBouton(a);
  }

  // 2. feuille coulissante (affichée en CSS sous 1041 px)
  var fab = document.createElement("button"), voile = document.createElement("div"), feuille = document.createElement("div");
  fab.type = "button"; fab.className = "sv-toc-fab"; fab.setAttribute("aria-haspopup", "dialog"); fab.setAttribute("aria-expanded", "false");
  voile.className = "sv-toc-voile";
  feuille.className = "sv-toc-sheet"; feuille.setAttribute("role", "dialog"); feuille.setAttribute("aria-modal", "true"); feuille.setAttribute("aria-label", t("Sommaire", "Contents"));
  var tete = document.createElement("div"); tete.className = "sv-toc-tete";
  var titre = document.createElement("span"); titre.textContent = t("Sommaire", "Contents");
  var fermerB = document.createElement("button"); fermerB.type = "button"; fermerB.setAttribute("aria-label", t("Fermer", "Close")); fermerB.textContent = "×";
  tete.appendChild(titre); tete.appendChild(fermerB);
  var zoneListe = document.createElement("div"); zoneListe.className = "sv-toc-corps";
  var ul = liste.cloneNode(true); ul.removeAttribute("id"); ul.className = ""; zoneListe.appendChild(ul);
  var rapides = document.createElement("div"); rapides.className = "sv-toc-rapides";
  var src = document.querySelectorAll(".toc-sidebar .sidebar-box a:not(.js-export-pdf)");
  for (var i = 0; i < src.length; i++) {
    var l = document.createElement("a"); l.href = src[i].getAttribute("href");
    var sp = src[i].querySelector("span"); l.textContent = sp ? sp.textContent : src[i].textContent;
    rapides.appendChild(l);
  }
  feuille.appendChild(tete); feuille.appendChild(zoneListe); feuille.appendChild(rapides);
  document.body.appendChild(voile); document.body.appendChild(feuille); document.body.appendChild(fab);

  function majBouton(a) {
    a = a || actif(); if (!a) return;
    var num = a.querySelector(".toc-num"), txt = a.textContent.replace(num ? num.textContent : "", "").trim();
    fab.innerHTML = "";
    var n = document.createElement("b"); n.textContent = "☰ " + (num ? num.textContent : ""); var s = document.createElement("span"); s.textContent = txt;
    fab.appendChild(n); fab.appendChild(s);
    var h = ul.querySelectorAll("a");
    for (var k = 0; k < h.length; k++) h[k].classList.toggle("active", h[k].getAttribute("href") === a.getAttribute("href"));
  }
  function ouvrir() {
    majBouton(); corps.classList.add("sv-toc-ouvert"); fab.setAttribute("aria-expanded", "true");
    var a = ul.querySelector("a.active");
    if (a) zoneListe.scrollTop = a.offsetTop - zoneListe.clientHeight / 2 + a.offsetHeight / 2;
    fermerB.focus();
  }
  function fermer() { if (!corps.classList.contains("sv-toc-ouvert")) return; corps.classList.remove("sv-toc-ouvert"); fab.setAttribute("aria-expanded", "false"); fab.focus(); }
  fab.addEventListener("click", ouvrir);
  voile.addEventListener("click", fermer);
  fermerB.addEventListener("click", fermer);
  ul.addEventListener("click", function (e) { if (e.target.closest && e.target.closest("a")) { corps.classList.remove("sv-toc-ouvert"); fab.setAttribute("aria-expanded", "false"); } });
  rapides.addEventListener("click", function (e) { if (e.target.closest && e.target.closest("a")) { corps.classList.remove("sv-toc-ouvert"); fab.setAttribute("aria-expanded", "false"); } });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") fermer(); });
  window.addEventListener("resize", function () { if (window.innerWidth > 1040) corps.classList.remove("sv-toc-ouvert"); });

  // la section active est posée par le script du gabarit : on suit ses changements
  if ("MutationObserver" in window) new MutationObserver(suivre).observe(liste, { subtree: true, attributes: true, attributeFilter: ["class"] });
  var occ = false;
  window.addEventListener("scroll", function () { if (!occ) { occ = true; requestAnimationFrame(function () { occ = false; suivre(); }); } }, { passive: true });
  window.addEventListener("load", function () { setTimeout(suivre, 300); });
  suivre();
})();
