/* Articles : barre de lecture, sommaire qui suit la lecture, apparition des sections, halo des cartes.
   Aucune dépendance. */
(function () {
  "use strict";
  var calme = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var fin = window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  /* 1. Barre de lecture */
  var barre = document.getElementById("readProgress");
  function progression() {
    var h = document.documentElement;
    var total = h.scrollHeight - h.clientHeight;
    if (barre) barre.style.width = (total > 0 ? Math.min(100, Math.max(0, (h.scrollTop / total) * 100)) : 0) + "%";
  }
  var occupe = false;
  window.addEventListener("scroll", function () {
    if (!occupe) { occupe = true; requestAnimationFrame(function () { occupe = false; progression(); }); }
  }, { passive: true });
  progression();

  /* 2. Apparition des sections et sommaire actif */
  var sections = document.querySelectorAll('section[data-spy="true"]');
  var liens = document.querySelectorAll("#tocList a");
  if (!calme && "IntersectionObserver" in window) {
    document.documentElement.classList.add("js-reveal");
    var revele = new IntersectionObserver(function (entrees) {
      entrees.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("visible"); revele.unobserve(e.target); } });
    }, { threshold: 0.04, rootMargin: "0px 0px -6% 0px" });
    sections.forEach(function (s) { if (!s.classList.contains("visible")) revele.observe(s); });
    // un lien d'ancre vers une section pas encore apparue la fait apparaître tout de suite
    window.addEventListener("hashchange", function () {
      var cible = document.getElementById(location.hash.slice(1));
      var sec = cible && (cible.closest ? cible.closest('section[data-spy="true"]') : null);
      if (sec) sec.classList.add("visible");
    });
    if (location.hash) {
      var c0 = document.getElementById(location.hash.slice(1));
      var s0 = c0 && c0.closest ? c0.closest('section[data-spy="true"]') : null;
      if (s0) s0.classList.add("visible");
    }
  }
  function actif(id) {
    liens.forEach(function (a) { a.classList.toggle("active", a.getAttribute("href") === "#" + id); });
  }
  function repere() {
    var limite = window.innerHeight * 0.32;
    var courant = sections.length ? sections[0].id : "";
    sections.forEach(function (s) { if (s.getBoundingClientRect().top <= limite) courant = s.id; });
    if (courant) actif(courant);
  }
  var occupe2 = false;
  window.addEventListener("scroll", function () {
    if (!occupe2) { occupe2 = true; requestAnimationFrame(function () { occupe2 = false; repere(); }); }
  }, { passive: true });
  repere();

  /* 3. Sommaire mobile : se referme après un choix */
  document.querySelectorAll(".toc-mobile a").forEach(function (a) {
    a.addEventListener("click", function () { var d = a.closest("details"); if (d) d.removeAttribute("open"); });
  });

  /* 4. Halo qui suit le curseur */
  if (fin && !calme) {
    document.querySelectorAll(".spot-card").forEach(function (carte) {
      carte.addEventListener("pointermove", function (e) {
        var r = carte.getBoundingClientRect();
        carte.style.setProperty("--mx", e.clientX - r.left + "px");
        carte.style.setProperty("--my", e.clientY - r.top + "px");
      });
    });
  }
})();
