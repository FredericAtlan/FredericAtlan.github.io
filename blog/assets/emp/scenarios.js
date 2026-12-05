/* Simulateur animé d'EMP : un scénario par onglet (recherche, demande de marché, passage de témoin, reprise,
   anti-doublon, fil de changements, panne, contribution au code). SVG + JavaScript sans dépendance.
   Respecte prefers-reduced-motion (tout est alors affiché d'un coup). Bilingue : lit <html lang>. */
(function () {
  "use strict";
  var racine = document.getElementById("emp-sim");
  if (!racine) return;
  var NS = "http://www.w3.org/2000/svg";
  var reduit = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var EN = /^en\b/i.test(document.documentElement.lang || "");
  function T(fr, en) { return EN ? en : fr; }

  var C = { sb: "#34d399", gh: "#a78bfa", mach: "#38bdf8", ambre: "#fbbf24", rouge: "#fb7185", gris: "#7c8aa3", api: "#7aa2ff" };

  /* ---------- Décors ----------
     Nœud : [x, y, largeur, hauteur, titre, ligne 1, ligne 2, couleur]. */
  var DECORS = {
    equipe: {
      noeuds: {
        a:    [30, 30, 220, 140, T("Machine de A", "A’s machine"), "SQLite · moteur · console", T("source de travail", "working source"), C.mach],
        b:    [30, 370, 220, 140, T("Machine de B", "B’s machine"), "SQLite · moteur · console", T("source de travail", "working source"), C.mach],
        sb:   [340, 30, 300, 180, T("Supabase · schéma cp", "Supabase · cp schema"), T("présence · réservations · état par marché", "presence · reservations · state per market"), T("pointeurs · compteurs de révision", "pointers · revision counters"), C.sb],
        gh:   [340, 340, 300, 160, T("GitHub · dépôt privé", "GitHub · private repo"), T("artefacts filtrés, par membre", "filtered artifacts, per member"), T("gros volume, jamais en boucle", "large volume, never in a loop"), C.gh],
        chef: [750, 30, 220, 110, T("Chef d’équipe", "Team lead"), T("décide, réattribue", "decides, reassigns"), T("gère les droits", "manages rights"), C.ambre],
        api:  [750, 215, 220, 120, T("API du concours", "Competition API"), T("envois, quotas, verdicts", "submissions, quotas, verdicts"), "", C.api]
      },
      chemins: {
        a_sb: "M250,75 L340,75", sb_a: "M340,125 L250,125",
        b_sb: "M250,395 C300,395 300,175 340,175", sb_b: "M340,195 C320,195 290,415 250,415",
        a_gh: "M250,150 C310,150 290,360 340,365", gh_a: "M340,420 C300,420 300,176 250,166",
        b_gh: "M250,455 L340,455", gh_b: "M340,485 L250,485",
        a_api: "M250,110 C330,110 300,275 380,275 L750,275",
        chef_sb: "M750,70 L640,70", sb_chef: "M640,115 L750,115"
      }
    },
    git: {
      noeuds: {
        aut:  [30, 40, 260, 180, T("Machine de l’auteur", "Author’s machine"), T("main · copie de staging", "main · copy of staging"), T("sa modification locale", "its local change"), C.mach],
        stg:  [390, 40, 210, 110, "staging", T("file d’intégration", "integration queue"), T("la version à venir", "the upcoming version"), C.ambre],
        ctl:  [390, 215, 210, 140, T("Contrôle d’intégration", "Integration check"), T("rôles · zones protégées", "roles · protected zones"), T("tests · rejeu · publication", "tests · replay · publication"), C.gh],
        resp: [390, 390, 210, 100, T("Le responsable", "The owner"), T("décide de la poussée", "decides the push"), "", C.ambre],
        main: [730, 40, 240, 110, "main", T("version de référence", "reference version"), "", C.sb],
        mem:  [730, 330, 240, 150, T("Machine d’un membre", "Member’s machine"), T("exécute main", "runs main"), T("copie de staging pour essayer", "staging copy to try things"), C.mach]
      },
      chemins: {
        aut_stg: "M290,95 L390,95",
        stg_ctl: "M530,150 L530,215", ctl_stg: "M450,215 L450,150",
        ctl_main: "M600,270 C670,270 670,120 730,120",
        ctl_aut: "M390,290 C330,290 300,250 262,220",
        ctl_resp: "M495,355 L495,390",
        resp_main: "M600,440 C720,440 790,240 810,150",
        main_mem: "M870,150 L870,330",
        stg_mem: "M600,125 C700,230 700,370 730,400"
      }
    }
  };

  /* ---------- Scénarios ---------- */
  var CAS = [
    {
      id: "recherche", decor: "equipe", muets: ["chef"],
      titre: T("Une recherche", "One research"),
      resume: T("De la réservation du marché à l’envoi : ce que A garde chez lui, ce qui part dans le dépôt, ce que Supabase retient.", "From reserving the market to submitting: what A keeps at home, what goes to the repository, what Supabase retains."),
      etapes: [
        { ch: "a_sb", lbl: T("réservation", "reservation"), c: C.ambre, badge: { sb: [T("réservé par A", "reserved by A"), C.ambre] }, txt: T("A réserve le marché avant de chercher. La réservation est atomique : deux machines ne cherchent jamais le même marché au même moment. Si un coéquipier le tient déjà, la recherche est différée.", "A reserves the market before searching. The reservation is atomic: two machines never search the same market at once. If a teammate already holds it, the search is postponed.") },
        { ch: null, pulse: ["a"], maj: { a: [T("SQLite : brouillon v1", "SQLite: draft v1"), T("rien n’en sort encore", "nothing leaves yet")] }, txt: T("La recherche tourne sur la machine de A. Le brouillon, les sondes et le journal s’écrivent dans SQLite : rien ne part encore.", "The research runs on A’s machine. The draft, probes and journal are written to SQLite: nothing leaves yet.") },
        { ch: "a_gh", lbl: T("artefact filtré", "filtered artifact"), c: C.gh, txt: T("L’artefact, débarrassé des secrets et des chemins locaux, part dans le dépôt privé, par lot, au plus toutes les 30 minutes.", "The artifact, stripped of secrets and local paths, goes to the private repository in a batch, at most every 30 minutes.") },
        { ch: "a_sb", lbl: T("état + pointeur", "state + pointer"), c: C.sb, badge: { sb: [T("état : prêt", "state: ready"), C.sb] }, txt: T("A met à jour l’état du marché et un pointeur github:…@commit:chemin, avec un résumé de 280 caractères au plus. Le détail reste dans le dépôt.", "A updates the market state and a github:…@commit:path pointer, with a summary of at most 280 characters. The detail stays in the repository.") },
        { ch: "sb_b", lbl: T("compteurs", "counters"), c: C.mach, maj: { b: [T("voit : A, marché prêt", "sees: A, market ready"), T("pas le détail", "not the detail")] }, txt: T("B lit les compteurs de révision (une requête, au plus toutes les 30 s), voit que l’état du marché a changé et relit cette seule ligne. Il sait qui fait quoi, sans recevoir le détail.", "B reads the revision counters (one request, at most every 30 s), sees the market state changed and re-reads that single row. It knows who does what, without receiving the detail.") },
        { ch: "a_sb", lbl: T("créneau d’envoi", "send slot"), c: C.ambre, badge: { sb: [T("créneau pris", "slot taken"), C.ambre] }, txt: T("Avant d’envoyer, A prend un créneau d’équipe (3 envois par marché pour toute l’équipe). Il est refusé si le quota est épuisé ou si un autre membre a déjà envoyé ce fait.", "Before submitting, A takes a team slot (3 submissions per market for the whole team). It is refused if the quota is used up or if another member already submitted that fact.") },
        { ch: "a_api", lbl: T("envoi", "submission"), c: C.api, txt: T("A envoie avec la clé d’équipe de sa machine. L’envoi est idempotent : rejouer le même brouillon ne crée pas de doublon.", "A submits with the team key on its own machine. Submission is idempotent: replaying the same draft creates no duplicate.") }
      ]
    },
    {
      id: "demande", decor: "equipe", muets: ["gh", "api"],
      titre: T("Demande de marché", "Market request"),
      resume: T("B veut un marché attribué à A : le chef décide, ou le délai tranche.", "B wants a market assigned to A: the lead decides, or the delay does."),
      etapes: [
        { ch: "b_sb", lbl: T("demande", "request"), c: C.ambre, badge: { sb: [T("demande de B : en attente", "B’s request: pending"), C.ambre] }, txt: T("B veut un marché attribué à A : il le demande. Chacun ne voit et n’ajoute que ses propres demandes.", "B wants a market assigned to A: it asks for it. Everyone only sees and adds their own requests.") },
        { ch: "sb_chef", lbl: T("à décider", "to decide"), c: C.ambre, maj: { chef: [T("demande de B reçue", "B’s request received"), T("compte à rebours affiché", "countdown shown")] }, txt: T("Le chef voit la demande, avec un compte à rebours.", "The lead sees the request, with a countdown.") },
        { ch: "chef_sb", lbl: T("accepter", "accept"), c: C.sb, badge: { sb: [T("réservé par B", "reserved by B"), C.sb] }, txt: T("Le chef accepte, réattribue à un autre membre ou refuse. Accepter pose la réservation du marché ; si un autre agent le tient déjà, la décision est refusée.", "The lead accepts, reassigns to another member or refuses. Accepting places the market reservation; if another agent already holds it, the decision is refused.") },
        { ch: "sb_b", lbl: T("réservation", "reservation"), c: C.sb, maj: { b: [T("marché réservé", "market reserved"), T("la recherche peut démarrer", "research can start")] }, txt: T("B voit la réservation et peut chercher. Les compteurs de révision lui signalent le changement sans qu’il relise toute la table.", "B sees the reservation and can search. The revision counters flag the change without it re-reading the whole table.") },
        { ch: null, pulse: ["chef", "sb"], badge: { sb: [T("délai auto : 60 min", "auto delay: 60 min"), C.ambre] }, txt: T("Et si le chef ne répond pas ? La demande est acceptée automatiquement après le délai réglé par le chef (60 minutes par défaut), si le marché est libre : aucune recherche en cours ailleurs, et pas d’autre responsable ou marché en débordement.", "What if the lead does not answer? The request is accepted automatically after the delay the lead sets (60 minutes by default), if the market is free: no research running elsewhere, and no other owner or an overflow market.") },
        { ch: null, pulse: ["b"], maj: { b: [T("demande gardée en local", "request kept locally"), T("envoyée au retour", "sent on return")] }, txt: T("Hors ligne, la demande est gardée dans un fichier local de la machine et envoyée une seule fois au retour de la base.", "Offline, the request is kept in a local file on the machine and sent only once when the database comes back.") }
      ]
    },
    {
      id: "passer", decor: "equipe", muets: ["chef", "api"],
      titre: T("Passage de témoin", "Handing over"),
      resume: T("A quitte son poste (quota d’IA épuisé, indisponible) et confie ses catégories à B, sans rien perdre.", "A steps away (AI quota used up, unavailable) and entrusts its categories to B, losing nothing."),
      etapes: [
        { ch: null, pulse: ["a"], maj: { a: [T("pilote arrêté", "pilot stopped"), T("brouillons garés", "drafts set aside")] }, txt: T("A clique « Passer ». Son pilote s’arrête d’abord, pour ne plus rien décider pendant la suite, puis ses brouillons vivants quittent la file.", "A clicks “Hand over”. Its pilot stops first, so it decides nothing during the rest, then its live drafts leave the queue.") },
        { ch: "a_gh", lbl: T("brouillons + veilles", "drafts + watches"), c: C.gh, txt: T("Si le partage est activé, les brouillons filtrés et ce qui permet de reprendre la veille partent dans le dépôt privé, sous le dossier de A, dans un seul commit.", "If sharing is on, the filtered drafts and what is needed to resume the watch go to the private repository, under A’s folder, in a single commit.") },
        { ch: "a_sb", lbl: T("empreintes + drapeau", "fingerprints + flag"), c: C.sb, badge: { sb: [T("passation : A → B", "handover: A → B"), C.ambre] }, txt: T("A publie des empreintes légères (environ 570 octets chacune) avec le commit où lire le complet, libère ses réservations et lève le drapeau de passation vers B.", "A publishes light fingerprints (about 570 bytes each) with the commit where the full version lives, releases its reservations and raises the handover flag towards B.") },
        { ch: "sb_b", lbl: T("drapeau", "flag"), c: C.sb, txt: T("B lit le drapeau à son battement habituel : aucune requête de plus.", "B reads the flag on its usual heartbeat: no extra request.") },
        { ch: "gh_b", lbl: T("import au commit", "import at commit"), c: C.gh, maj: { b: [T("brouillons de A reçus", "A’s drafts received"), T("catégories de A confiées", "A’s categories entrusted")] }, txt: T("B importe les brouillons et les veilles du commit indiqué par le drapeau et les remet dans sa file. Il travaille désormais aussi sur les catégories de A.", "B imports the drafts and watches from the commit named by the flag and puts them in its queue. It now also works on A’s categories.") }
      ]
    },
    {
      id: "reprendre", decor: "equipe", muets: ["chef", "api"],
      titre: T("Reprise", "Taking back"),
      resume: T("A revient : B lui rend ce qui lui revient, y compris ce qu’il a créé entre-temps.", "A is back: B gives back what belongs to A, including what it created meanwhile."),
      etapes: [
        { ch: "a_sb", lbl: T("Reprendre", "Take back"), c: C.sb, badge: { sb: [T("passation : levée", "handover: lifted"), C.sb] }, maj: { a: [T("attend le retour de B", "waiting for B’s return"), T("au plus 15 min", "at most 15 min")] }, txt: T("A revient et clique « Reprendre » : le drapeau est levé. A attend le retour de B, au plus 15 minutes.", "A is back and clicks “Take back”: the flag is lifted. A waits for B’s return, at most 15 minutes.") },
        { ch: "sb_b", lbl: T("drapeau levé", "flag lifted"), c: C.sb, txt: T("B voit que A reprend la main.", "B sees that A is taking over again.") },
        { ch: null, pulse: ["b"], maj: { b: [T("copies garées", "copies set aside"), T("veilles reçues coupées", "received watches off")] }, txt: T("B rend ce qui revient à A : il gare ses copies, coupe les veilles reçues et libère les réservations des marchés concernés.", "B returns what belongs to A: it sets its copies aside, switches off the received watches and releases the reservations of the markets concerned.") },
        { ch: "b_gh", lbl: "rendus.json", c: C.gh, txt: T("B écrit dans le dépôt privé les brouillons rendus, avec un manifeste. Cela inclut ce qu’il a créé dans les catégories de A depuis la passation.", "B writes the returned drafts to the private repository, with a manifest. That includes what it created in A’s categories since the handover.") },
        { ch: "gh_a", lbl: T("lecture du manifeste", "manifest read"), c: C.gh, maj: { a: [T("brouillons remis en file", "drafts back in queue"), T("version rendue prioritaire", "returned version wins")] }, txt: T("A lit le manifeste, remet les brouillons en file (la version rendue l’emporte) et relance son pilote. Sans dépôt, le retour est immédiat : les brouillons garés reviennent simplement en file.", "A reads the manifest, puts the drafts back in the queue (the returned version wins) and restarts its pilot. Without the repository, the return is immediate: the drafts set aside simply go back in the queue.") }
      ]
    },
    {
      id: "doublon", decor: "equipe", muets: ["chef", "gh", "api"],
      titre: T("Un même fait", "One same fact"),
      resume: T("Deux machines préparent le même fait : la plus ancienne prime, sans que l’une bloque l’autre.", "Two machines prepare the same fact: the older one wins, without one blocking the other."),
      etapes: [
        { ch: "a_sb", lbl: T("empreinte", "fingerprint"), c: C.sb, badge: { sb: [T("empreinte de A", "A’s fingerprint"), C.sb] }, txt: T("A a un brouillon vivant sur un marché. Il publie une empreinte légère : membre, marché, côté, condensé du fait et de sa source, état.", "A has a live draft on a market. It publishes a light fingerprint: member, market, side, digest of the fact and its source, state.") },
        { ch: "sb_b", lbl: T("lit l’empreinte", "reads it"), c: C.mach, txt: T("B, qui prépare un brouillon sur le même marché, la lit avec les données d’équipe qu’il relit déjà : aucune requête de plus.", "B, preparing a draft on the same market, reads it with the team data it already re-reads: no extra request.") },
        { ch: null, pulse: ["b"], maj: { b: [T("même fait que A", "same fact as A"), T("bloqué : copie", "blocked: duplicate")] }, txt: T("B constate que son fait est une copie : motif bloquant, même en mode flux. En cas d’égalité, le brouillon créé le premier l’emporte : deux machines ne se bloquent jamais l’une l’autre.", "B finds its fact is a copy: blocking reason, even in flow mode. In a tie, the draft created first wins: two machines never block each other.") },
        { ch: null, pulse: ["b"], maj: { b: [T("autre argument : passe", "other argument: goes through"), T("places 2 et 3 du marché", "market slots 2 and 3")] }, txt: T("Un autre argument sur le même marché n’est pas une copie : il passe. Un état final (envoyé, abandonné) libère le fait.", "A different argument on the same market is not a copy: it goes through. A final state (sent, abandoned) frees the fact.") }
      ]
    },
    {
      id: "changements", decor: "equipe", muets: ["chef", "gh", "api"],
      titre: T("Relire ce qui change", "Re-reading what changes"),
      resume: T("Le fil de changements évite de relire des tables qui n’ont pas bougé.", "The change feed avoids re-reading tables that have not moved."),
      etapes: [
        { ch: "b_sb", lbl: "cp.revision", c: C.mach, txt: T("Au plus toutes les 30 secondes, B lit tous les compteurs de révision en une seule petite requête.", "At most every 30 seconds, B reads all the revision counters in a single small request.") },
        { ch: "sb_b", lbl: T("rien n’a bougé", "nothing moved"), c: C.gris, maj: { b: [T("caches servis", "caches served"), T("aucune table relue", "no table re-read")] }, txt: T("Aucun compteur n’a changé : B sert ses caches sans interroger les tables, même après l’expiration du TTL.", "No counter changed: B serves its caches without querying the tables, even after the TTL expired.") },
        { ch: "a_sb", lbl: T("écriture + compteur", "write + counter"), c: C.sb, badge: { sb: [T("compteur des envois : +1", "submissions counter: +1"), C.sb] }, txt: T("A écrit dans une table partagée. L’écriture réussie incrémente le compteur de cette table.", "A writes to a shared table. The successful write increments that table’s counter.") },
        { ch: "b_sb", lbl: "cp.revision", c: C.mach, txt: T("Au passage suivant, B relit les compteurs.", "On the next pass, B reads the counters again.") },
        { ch: "sb_b", lbl: T("compteur changé", "counter changed"), c: C.sb, maj: { b: [T("relit cette table seule", "re-reads that table only"), T("les autres restent en cache", "the others stay cached")] }, txt: T("Le compteur de cette table a bougé : B relit cette table, et elle seule.", "That table’s counter moved: B re-reads that table, and only that one.") },
        { ch: null, pulse: ["sb"], badge: { sb: [T("plafond : 5 min", "ceiling: 5 min"), C.ambre] }, txt: T("Une machine encore sur l’ancien code écrit sans incrémenter le compteur. Un plafond de 5 minutes force quand même une relecture, sans revenir au polling court.", "A machine still on the old code writes without incrementing the counter. A 5-minute ceiling forces a re-read anyway, without going back to tight polling.") },
        { ch: null, pulse: ["sb"], badge: { sb: [T("cp.revision absente", "cp.revision missing"), C.gris] }, txt: T("Si la table des compteurs manque, le dispositif se désactive : les caches à durée de vie reprennent la main et aucune écriture métier n’échoue.", "If the counters table is missing, the mechanism disables itself: the TTL caches take over and no business write fails.") }
      ]
    },
    {
      id: "panne", decor: "equipe", muets: ["chef", "b", "api"],
      titre: T("Une panne", "An outage"),
      resume: T("Supabase ou GitHub tombent : le travail local continue, et rien n’est dupliqué au retour.", "Supabase or GitHub go down: local work continues, and nothing is duplicated on return."),
      etapes: [
        { ch: "a_sb", lbl: T("réservation", "reservation"), c: C.rouge, echec: true, badge: { sb: [T("injoignable", "unreachable"), C.rouge] }, txt: T("Supabase est injoignable : la réservation échoue, donc aucune recherche ne démarre. C’est voulu : jamais de doublon.", "Supabase is unreachable: the reservation fails, so no research starts. That is intended: never a duplicate.") },
        { ch: null, pulse: ["a"], maj: { a: [T("SQLite disponible", "SQLite available"), T("relecture et registre OK", "review and registry OK")] }, txt: T("Le travail local continue : la base locale, la relecture et le registre n’ont besoin de personne.", "Local work continues: the local database, the review and the registry need nobody.") },
        { ch: "a_gh", lbl: T("lot en échec", "failed batch"), c: C.rouge, echec: true, txt: T("Si GitHub échoue, rien n’est interrompu : l’échec n’est pas remonté à l’appelant et l’artefact repartira au lot suivant.", "If GitHub fails, nothing is interrupted: the failure is not raised to the caller and the artifact will go out with the next batch.") },
        { ch: "a_sb", lbl: T("reconnexion", "reconnect"), c: C.sb, badge: { sb: [T("rétabli", "restored"), C.sb] }, txt: T("Au retour, la connexion coupée par le pooler est rouverte et l’opération retentée une fois. Les écritures étant rejouables (un pointeur n’est inséré qu’une fois), aucun doublon.", "On return, the connection dropped by the pooler is reopened and the operation retried once. Writes being replayable (a pointer is inserted only once), no duplicate.") },
        { ch: "a_gh", lbl: T("lot suivant", "next batch"), c: C.gh, txt: T("Au lot suivant, l’artefact repart. Un manifeste local retient ce qui est déjà parti, donc rien n’est envoyé deux fois.", "On the next batch, the artifact goes out. A local manifest remembers what has already gone, so nothing is sent twice.") }
      ]
    },
    {
      id: "code-vert", decor: "git",
      titre: T("Contribuer au code", "Contributing code"),
      resume: T("Une amélioration, de la branche de son auteur à main, avec un essai de staging chez les autres avant partage.", "One improvement, from its author’s branch to main, with a staging trial on the others’ machines before sharing."),
      etapes: [
        { ch: null, pulse: ["aut"], maj: { aut: [T("branche prénom/sujet", "branch name/topic"), T("tests + essai à blanc", "tests + dry run")] }, txt: T("L’auteur part du dernier staging, crée sa branche prénom/sujet, change une seule chose, lance les tests, puis fait un essai à blanc sur sa machine : une vraie recherche, un brouillon relu, et rien ne part.", "The author starts from the latest staging, creates a name/topic branch, changes one thing, runs the tests, then does a dry run on its own machine: a real research, a draft reviewed, and nothing leaves.") },
        { ch: "aut_stg", lbl: "PR + issue", c: C.ambre, txt: T("Il ouvre une PR vers staging, liée à l’issue, et la fusionne lui-même quand les tests sont verts : pas de relecture humaine à ce stade.", "It opens a PR to staging, linked to the issue, and merges it itself once the tests are green: no human review at this stage.") },
        { ch: "stg_mem", lbl: "git switch staging", c: C.mach, maj: { mem: [T("essai de staging, à blanc", "trying staging, dry run"), T("sur sa copie locale", "on its local copy")] }, txt: T("Un autre membre peut déjà tester la version à venir sur sa propre copie de staging, en essai à blanc, avant qu’elle n’atteigne main.", "Another member can already try the upcoming version on its own copy of staging, in dry run, before it reaches main.") },
        { ch: "stg_ctl", lbl: T("contrôle", "check"), c: C.gh, badge: { ctl: [T("contrôle en cours", "check running"), C.ambre] }, txt: T("Le contrôle d’intégration enchaîne : séparation des rôles et rythme, zones protégées, tests complets, rejeu des anciens brouillons, contrôle de publication.", "The integration check runs in order: separation of roles and pace, protected zones, full tests, replay of past drafts, publication check.") },
        { ch: "ctl_main", lbl: "merge --no-ff", c: C.sb, badge: { ctl: [T("tout vert", "all green"), C.sb] }, maj: { main: [T("étiquette integration-AAAAMMJJ-N", "tag integration-YYYYMMDD-N"), T("version de référence", "reference version")] }, txt: T("Tout vert : staging est fusionné dans main avec une étiquette integration-AAAAMMJJ-N, qui fige l’état exact des fichiers.", "All green: staging is merged into main with an integration-YYYYMMDD-N tag, which freezes the exact state of the files.") },
        { ch: "resp_main", lbl: T("poussée", "push"), c: C.ambre, txt: T("La poussée vers le dépôt distant reste une décision humaine : le responsable la fait depuis sa machine.", "Pushing to the remote stays a human decision: the owner does it from their own machine.") },
        { ch: "main_mem", lbl: "git pull", c: C.sb, maj: { mem: [T("exécute main", "runs main"), T("à jour", "up to date")] }, txt: T("Chacun met sa copie à jour, relance le moteur et la console, et exécute la nouvelle version de main.", "Everyone updates their copy, restarts the engine and the console, and runs the new version of main.") }
      ]
    },
    {
      id: "code-rouge", decor: "git",
      titre: T("Un contrôle échoue", "A check fails"),
      resume: T("Un point rouge annule le merge sur staging ; une zone protégée arrête tout et attend le responsable.", "A red point undoes the merge on staging; a protected zone stops everything and waits for the owner."),
      etapes: [
        { ch: "aut_stg", lbl: "PR + issue", c: C.ambre, txt: T("Une PR est fusionnée dans staging, tests verts.", "A PR is merged into staging, tests green.") },
        { ch: "stg_ctl", lbl: T("contrôle", "check"), c: C.gh, badge: { ctl: [T("contrôle en cours", "check running"), C.ambre] }, txt: T("Le contrôle d’intégration démarre sur staging.", "The integration check starts on staging.") },
        { ch: "ctl_stg", lbl: "git revert -m 1", c: C.rouge, badge: { ctl: [T("rouge", "red"), C.rouge] }, txt: T("Un point est rouge : le merge fautif est annulé sur staging par git revert -m 1. Jamais de reset ni de push --force : l’historique et le travail des autres restent intacts.", "A point is red: the faulty merge is undone on staging with git revert -m 1. Never a reset or a push --force: the history and other people’s work stay intact.") },
        { ch: "ctl_aut", lbl: T("à corriger", "to fix"), c: C.rouge, maj: { aut: [T("compte rendu reçu", "report received"), T("à corriger", "to fix")] }, txt: T("Un compte rendu « à corriger » est écrit sur la PR. L’auteur corrige sur sa branche et rouvre une PR. Après deux échecs sur la même modification, un humain la regarde.", "An “to fix” report is written on the PR. The author fixes on its branch and reopens a PR. After two failures on the same change, a human looks at it.") },
        { ch: "ctl_resp", lbl: T("attente du responsable", "waiting for the owner"), c: C.ambre, badge: { ctl: [T("zone protégée", "protected zone"), C.ambre] }, txt: T("Si une PR touche une zone protégée (chemin d’envoi, règles officielles, clés, schéma de la base…), le contrôle s’arrête sans rien fusionner ni annuler, et attend le responsable.", "If a PR touches a protected zone (submission path, official rules, keys, database schema…), the check stops without merging or undoing anything, and waits for the owner.") }
      ]
    }
  ];

  /* ---------- Utilitaires SVG ---------- */
  function el(nom, attrs, parent) {
    var n = document.createElementNS(NS, nom);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  }

  var scene = racine.querySelector(".emp-sim-scene");
  var onglets = racine.querySelector(".emp-sim-onglets");
  var legende = racine.querySelector(".emp-sim-legende");
  var liste = racine.querySelector(".emp-sim-etapes");
  var btnLecture = racine.querySelector(".emp-sim-lecture");
  var btnSuivant = racine.querySelector(".emp-sim-suivant");
  var btnRejouer = racine.querySelector(".emp-sim-rejouer");

  var svg = null, noeuds = {}, chemins = {}, fleches = {}, trace, jeton, etiquette, etiqRect, etiqTxt, croix, decorCourant = null;

  function construire(nomDecor) {
    if (decorCourant === nomDecor) return;
    decorCourant = nomDecor;
    scene.innerHTML = "";
    noeuds = {}; chemins = {}; fleches = {};
    var D = DECORS[nomDecor];
    svg = el("svg", { viewBox: "0 0 1000 540", role: "img", "aria-labelledby": "emp-sim-titre", "class": "emp-sim-svg" });
    el("title", { id: "emp-sim-titre" }, svg).textContent = T("Simulateur animé d’EMP, un scénario par onglet", "Animated EMP simulator, one scenario per tab");
    var defs = el("defs", {}, svg);
    var f = el("filter", { id: "emp-sim-halo", x: "-50%", y: "-50%", width: "200%", height: "200%" }, defs);
    el("feGaussianBlur", { stdDeviation: "5", result: "b" }, f);
    var fm = el("feMerge", {}, f);
    el("feMergeNode", { "in": "b" }, fm); el("feMergeNode", { "in": "SourceGraphic" }, fm);

    var gCh = el("g", {}, svg);
    Object.keys(D.chemins).forEach(function (k) { chemins[k] = el("path", { d: D.chemins[k], "class": "emp-sim-chemin" }, gCh); });

    Object.keys(D.noeuds).forEach(function (k) {
      var n = D.noeuds[k];
      var g = el("g", { "class": "emp-sim-noeud" }, svg);
      el("rect", { x: n[0], y: n[1], width: n[2], height: n[3], rx: 12, "class": "emp-sim-boite" }, g);
      el("rect", { x: n[0], y: n[1], width: 5, height: n[3], rx: 2, fill: n[7] }, g);
      var t = el("text", { x: n[0] + 18, y: n[1] + 30, "class": "emp-sim-titre-noeud" }, g); t.textContent = n[4];
      var s1 = el("text", { x: n[0] + 18, y: n[1] + 54, "class": "emp-sim-sous" }, g); s1.textContent = n[5];
      var s2 = el("text", { x: n[0] + 18, y: n[1] + 72, "class": "emp-sim-sous" }, g); s2.textContent = n[6];
      var bg = el("g", { opacity: 0 }, g);
      var br = el("rect", { x: n[0] + 14, y: n[1] + n[3] - 38, height: 24, rx: 12 }, bg);
      var bt = el("text", { x: n[0] + 26, y: n[1] + n[3] - 21, "class": "emp-sim-badge" }, bg);
      noeuds[k] = { g: g, def: n, titre: t, s1: s1, s2: s2, badge: bg, badgeRect: br, badgeTxt: bt };
    });

    var gFl = el("g", {}, svg);
    Object.keys(D.chemins).forEach(function (k) { fleches[k] = el("polygon", { points: "0,0 -11,-5.5 -11,5.5", "class": "emp-sim-fleche", opacity: 0 }, gFl); });
    trace = el("path", { "class": "emp-sim-trace", fill: "none" }, svg);
    jeton = el("circle", { r: 8, filter: "url(#emp-sim-halo)", opacity: 0 }, svg);
    etiquette = el("g", { opacity: 0 }, svg);
    etiqRect = el("rect", { rx: 8, height: 28 }, etiquette);
    etiqTxt = el("text", { "class": "emp-sim-etiq", "text-anchor": "middle" }, etiquette);
    croix = el("g", { opacity: 0 }, svg);
    el("circle", { r: 16, fill: C.rouge }, croix);
    el("path", { d: "M-7,-7 L7,7 M7,-7 L-7,7", stroke: "#fff", "stroke-width": 3.5, "stroke-linecap": "round" }, croix);
    scene.appendChild(svg);
  }

  /* ---------- État de lecture ---------- */
  var courant = 0, etape = -1, enPause = false, minuteur = null, anim = null, enCours = false, vu = false, auto = true, forcer = false;

  function poserBadge(k, texte, couleur) {
    var n = noeuds[k]; if (!n) return;
    n.badgeTxt.textContent = texte;
    var w = Math.max(80, texte.length * 7.4 + 24);
    n.badgeRect.setAttribute("width", w);
    n.badgeRect.setAttribute("fill", "#0b1020");
    n.badgeRect.setAttribute("stroke", couleur);
    n.badgeTxt.setAttribute("fill", couleur);
    n.badge.setAttribute("opacity", 1);
  }
  function pulser(k) {
    var n = noeuds[k]; if (!n) return;
    n.g.classList.remove("is-pulse"); void n.g.getBBox(); n.g.classList.add("is-pulse");
  }

  function reinitialiser() {
    clearTimeout(minuteur); cancelAnimationFrame(anim); enCours = false;
    Object.keys(chemins).forEach(function (k) { chemins[k].setAttribute("class", "emp-sim-chemin"); chemins[k].removeAttribute("style"); });
    Object.keys(noeuds).forEach(function (k) {
      var n = noeuds[k];
      n.g.setAttribute("class", "emp-sim-noeud");
      n.titre.textContent = n.def[4]; n.s1.textContent = n.def[5]; n.s2.textContent = n.def[6];
      n.badge.setAttribute("opacity", 0);
    });
    Object.keys(fleches).forEach(function (k) { fleches[k].setAttribute("opacity", 0); });
    trace.setAttribute("d", ""); jeton.setAttribute("opacity", 0);
    etiquette.setAttribute("opacity", 0); croix.setAttribute("opacity", 0);
  }

  // Pointe de flèche à l'arrivée d'un chemin, dans la couleur de l'échange.
  function poserFleche(k, couleur) {
    var p = chemins[k], L = p.getTotalLength();
    var fin = p.getPointAtLength(L), av = p.getPointAtLength(Math.max(0, L - 6));
    var angle = Math.atan2(fin.y - av.y, fin.x - av.x) * 180 / Math.PI;
    var f = fleches[k];
    f.setAttribute("transform", "translate(" + fin.x + "," + fin.y + ") rotate(" + angle + ")");
    f.setAttribute("fill", couleur);
    f.setAttribute("opacity", 0.9);
  }

  function choisir(i, manuel) {
    if (manuel) auto = false;
    courant = i; etape = -1; enPause = false;
    var cas = CAS[i];
    construire(cas.decor);
    Array.prototype.forEach.call(onglets.children, function (b, j) {
      b.classList.toggle("is-active", j === i);
      b.setAttribute("aria-selected", j === i ? "true" : "false");
      b.tabIndex = j === i ? 0 : -1;
    });
    legende.textContent = cas.resume;
    liste.innerHTML = "";
    cas.etapes.forEach(function (e) { var li = document.createElement("li"); li.textContent = e.txt; liste.appendChild(li); });
    reinitialiser();
    (cas.muets || []).forEach(function (k) { if (noeuds[k]) noeuds[k].g.classList.add("is-muet"); });
    majBoutons();
    if (reduit) { toutAfficher(); return; }
    if (manuel || vu) suivante();
  }

  function marquerListe() {
    Array.prototype.forEach.call(liste.children, function (li, j) {
      li.classList.toggle("is-current", j === etape);
      li.classList.toggle("is-done", j < etape);
    });
  }

  function cible(ch) { return ch.split("_")[1]; }

  function appliquer(e) {
    if (e.maj) Object.keys(e.maj).forEach(function (k) { noeuds[k].s1.textContent = e.maj[k][0]; noeuds[k].s2.textContent = e.maj[k][1]; });
    if (e.badge) Object.keys(e.badge).forEach(function (k) { poserBadge(k, e.badge[k][0], e.badge[k][1]); });
    if (e.ch) {
      var p = chemins[e.ch];
      p.setAttribute("class", "emp-sim-chemin is-actif");
      p.style.stroke = e.c;
      if (!e.echec) poserFleche(e.ch, e.c);
    }
    if (e.pulse) e.pulse.forEach(pulser);
    if (e.ch && !e.echec) pulser(cible(e.ch));
  }

  // Sur écran étroit, la scène défile : on la recentre sur l'échange en cours.
  function suivre(e) {
    if (!e.ch || scene.scrollWidth <= scene.clientWidth + 4) return;
    var p = chemins[e.ch], L = p.getTotalLength();
    // On centre sur l'arrivée : c'est là que se passe la suite de l'étape.
    var b = p.getPointAtLength(L);
    var px = (b.x / 1000) * svg.getBoundingClientRect().width;
    var gauche = Math.max(0, px - scene.clientWidth / 2);
    if (scene.scrollTo) scene.scrollTo({ left: gauche, behavior: reduit ? "auto" : "smooth" }); else scene.scrollLeft = gauche;
  }

  function suivante() {
    var cas = CAS[courant];
    etape++;
    if (etape >= cas.etapes.length) {
      forcer = false;
      if (auto) minuteur = setTimeout(function () { if (!enPause) choisir((courant + 1) % CAS.length, false); }, 4200);
      majBoutons();
      return;
    }
    marquerListe();
    var e = cas.etapes[etape];
    suivre(e);
    if (!e.ch) { appliquer(e); forcer = false; minuteur = setTimeout(continuer, 3000); majBoutons(); return; }
    animer(e, function () { appliquer(e); forcer = false; minuteur = setTimeout(continuer, 1500); majBoutons(); });
  }
  function continuer() { if (!enPause) suivante(); }

  function animer(e, fin) {
    var p = chemins[e.ch], L = p.getTotalLength(), duree = 1400, t0 = null;
    enCours = true;
    var stop = e.echec ? L * 0.62 : L;
    trace.setAttribute("d", p.getAttribute("d"));
    trace.style.stroke = e.c;
    trace.style.strokeDasharray = L;
    trace.style.strokeDashoffset = L;
    jeton.setAttribute("fill", e.c); jeton.setAttribute("opacity", 1);
    etiqTxt.textContent = e.lbl;
    var largeur = Math.max(90, e.lbl.length * 8 + 26);
    etiqRect.setAttribute("width", largeur);
    etiqRect.setAttribute("fill", "#0b1020"); etiqRect.setAttribute("stroke", e.c);
    etiqTxt.setAttribute("fill", e.c);
    etiquette.setAttribute("opacity", 1);
    var mid = p.getPointAtLength(L * 0.5);
    var ex = Math.min(1000 - largeur / 2 - 8, Math.max(largeur / 2 + 8, mid.x));
    etiqRect.setAttribute("x", ex - largeur / 2); etiqRect.setAttribute("y", mid.y - 36);
    etiqTxt.setAttribute("x", ex); etiqTxt.setAttribute("y", mid.y - 17);
    var avance = 0;
    function pas(t) {
      if (enPause && !forcer) { t0 = null; anim = requestAnimationFrame(pas); return; }
      if (t0 === null) t0 = t - avance;
      var k = Math.min(1, (t - t0) / duree);
      avance = t - t0;
      var ease = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      var d = ease * stop;
      var pt = p.getPointAtLength(d);
      jeton.setAttribute("cx", pt.x); jeton.setAttribute("cy", pt.y);
      trace.style.strokeDashoffset = L - d;
      if (k < 1) { anim = requestAnimationFrame(pas); return; }
      jeton.setAttribute("opacity", 0);
      enCours = false;
      if (e.echec) {
        var fin2 = p.getPointAtLength(stop);
        croix.setAttribute("transform", "translate(" + fin2.x + "," + fin2.y + ")");
        croix.setAttribute("opacity", 1);
      }
      fin();
    }
    anim = requestAnimationFrame(pas);
  }

  function toutAfficher() {
    var cas = CAS[courant];
    cas.etapes.forEach(function (e) { appliquer(e); });
    etape = cas.etapes.length; marquerListe();
  }

  function majBoutons() {
    btnLecture.textContent = enPause ? T("Lecture", "Play") : "Pause";
    btnLecture.setAttribute("aria-pressed", enPause ? "true" : "false");
    btnLecture.hidden = reduit;
    btnSuivant.hidden = reduit;
    btnSuivant.disabled = !enPause || enCours || etape >= CAS[courant].etapes.length - 1;
  }

  /* ---------- Onglets et commandes ---------- */
  CAS.forEach(function (cas, i) {
    var b = document.createElement("button");
    b.type = "button"; b.className = "emp-sim-onglet"; b.setAttribute("role", "tab");
    b.textContent = cas.titre;
    b.addEventListener("click", function () { choisir(i, true); });
    b.addEventListener("keydown", function (ev) {
      var d = ev.key === "ArrowRight" ? 1 : ev.key === "ArrowLeft" ? -1 : 0;
      if (!d) return;
      ev.preventDefault();
      var j = (i + d + CAS.length) % CAS.length;
      choisir(j, true); onglets.children[j].focus();
    });
    onglets.appendChild(b);
  });

  btnLecture.addEventListener("click", function () {
    auto = false;
    enPause = !enPause; majBoutons();
    if (!enPause && !enCours) { clearTimeout(minuteur); minuteur = setTimeout(continuer, 250); }
  });
  btnSuivant.addEventListener("click", function () {
    // En pause : joue une seule étape, puis reste en pause.
    if (!enPause || enCours) return;
    clearTimeout(minuteur);
    forcer = true;
    suivante();
  });
  btnRejouer.addEventListener("click", function () { choisir(courant, true); });

  choisir(0, false);
  if (reduit) return;
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (entrees, obs) {
      if (entrees[0].isIntersecting) { vu = true; obs.disconnect(); suivante(); }
    }, { threshold: 0.35 }).observe(scene);
  } else { vu = true; suivante(); }
})();
