/* Geospatial Analysis — shared page shell.
   Injects the fixed top bar and the project directory into every analysis page,
   so navigation looks and behaves identically across all of them.
   Usage: <script defer src="shell.js" data-base="" data-dir="" data-project="jakarta-waste" data-layout="app"></script>
*/
(function () {
  "use strict";

  // title/sub: shown on the page's own bar, in the page's language.
  // en: name in the project directory (English, like the homepage). art: file in art/.
  var PROJECTS = [
    { id: "ujung-kulon", file: "ujung-kulon.html", art: "ujung-kulon",
      title: "Badak Jawa: Ujung Kulon atau Alas Purwo?", sub: "Bahaya tsunami, habitat, dan tambang dari peta resmi",
      en: "Javan Rhino: Ujung Kulon or Alas Purwo?", kind: "3D storymap, in Indonesian" },
    { id: "jakarta-waste", file: "jakarta-waste.html", art: "jakarta-waste",
      title: "Jakarta Waste Infrastructure", sub: "Collection points, coverage gaps, and haul distance",
      en: "Jakarta Waste Infrastructure", kind: "Dashboard" },
    { id: "trayek-4-kota", file: "trayek4kota.html", art: "trayek-4-kota",
      title: "Trayek Angkutan Umum 4 Kota", sub: "296 trayek aktif: halte, terminal, pembiayaan BTS",
      en: "Public Transit Routes in 4 Cities", kind: "Interactive map, in Indonesian" },
    { id: "perubahan-lahan-jawa", file: "perubahan-lahan-jawa.html", art: "perubahan-lahan-jawa",
      title: "Perubahan Tutupan Lahan Jawa", sub: "119 kabupaten/kota, 2000–2025",
      en: "Land Cover Change in Java", kind: "Analysis, in Indonesian" },
    { id: "pesisir-utara", file: "pesisir-utara.html", art: "pesisir-utara",
      title: "Tanggul Laut di Atas Tanah yang Terus Turun", sub: "Semarang–Demak dan Pekalongan",
      en: "A Sea Wall on Sinking Land", kind: "3D storymap, in Indonesian" },
    { id: "rusunawa", file: "Rusunawa.html", art: "rusunawa",
      title: "Rusunawa Nasional", sub: "Public housing units and cost, 2019–2022",
      en: "Public Rental Flats Across Indonesia", kind: "Interactive map" },
    { id: "gaza-food-security", file: "gaza-food-security.html", art: "gaza-food-security",
      title: "Gaza Food Security", sub: "IPC acute food insecurity phases over time",
      en: "Gaza Food Security", kind: "Dashboard" },
    { id: "jakarta-waste-methodology", file: "jakarta-waste-methodology.html", art: "jakarta-waste", extra: true,
      title: "Waste Dashboard: Methodology", sub: "Data sources and assumptions", en: "Jakarta waste methodology" },
    { id: "ujung-kulon-2d", file: "ujung-kulon-2d.html", art: "ujung-kulon", extra: true,
      title: "Badak Jawa, versi 2D", sub: "Tanpa medan 3D, untuk perangkat lama", en: "Javan rhino in 2D (in Indonesian)" }
  ];

  var script =
    document.currentScript ||
    document.querySelector('script[src*="shell.js"]');
  var current = script ? script.getAttribute("data-project") : null;
  var layout = (script && script.getAttribute("data-layout")) || "page";
  var base = script && script.getAttribute("data-base");
  if (base === null || base === undefined) base = "../";
  var dir = script && script.getAttribute("data-dir");
  if (dir === null || dir === undefined) dir = "projects/";

  document.documentElement.setAttribute("data-pf-layout", layout);
  if (current) document.documentElement.setAttribute("data-pf-project", current);

  var ICON_BACK =
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5M12 19l-7-7 7-7"/></svg>';
  var ICON_DOC =
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M9 13h6M9 17h6"/></svg>';
  var ICON_CHEV =
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';
  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }

  function build() {
    var meta = null;
    for (var i = 0; i < PROJECTS.length; i++) {
      if (PROJECTS[i].id === current) meta = PROJECTS[i];
    }

    var nav = document.createElement("div");
    nav.id = "pfNav";

    var html =
      '<a class="pf-home" href="' + base + 'index.html" aria-label="Back to the map of all projects">All maps</a>';

    if (meta) {
      html += '<span class="pf-title"><b>' + esc(meta.title) + "</b>" + esc(meta.sub) + "</span>";
    }

    html += '<span class="pf-right">';

    // Contextual links between related pages.
    if (current === "jakarta-waste") {
      html += '<a class="pf-link" href="jakarta-waste-methodology.html">' + ICON_DOC + '<span class="pf-lt">Methodology</span></a>';
    } else if (current === "jakarta-waste-methodology") {
      html += '<a class="pf-link" href="jakarta-waste.html">' + ICON_BACK + '<span class="pf-lt">Dashboard</span></a>';
    } else if (current === "ujung-kulon") {
      html += '<a class="pf-link" href="ujung-kulon-2d.html" title="Versi 2D tanpa medan 3D, lebih ringan">' + ICON_DOC + '<span class="pf-lt">Versi 2D</span></a>';
    } else if (current === "ujung-kulon-2d") {
      html += '<a class="pf-link" href="ujung-kulon.html">' + ICON_BACK + '<span class="pf-lt">Versi 3D</span></a>';
    }

    html +=
      '<button class="pf-switch" id="pfSwitch" type="button" aria-expanded="false" aria-controls="pfMenu">Projects' +
      ICON_CHEV +
      "</button></span>";

    nav.innerHTML = html;

    var menu = document.createElement("nav");
    menu.id = "pfMenu";
    menu.setAttribute("aria-label", "All projects");
    var m = '<div class="pf-mhead">Seven maps</div>', more = [];
    for (var j = 0; j < PROJECTS.length; j++) {
      var p = PROJECTS[j], href = base + dir + p.file;
      if (p.extra) { more.push('<a href="' + href + '">' + esc(p.en) + "</a>"); continue; }
      m +=
        '<a href="' + href + '"' + (p.id === current ? ' class="on" aria-current="page"' : "") + ">" +
        '<img src="' + base + "art/" + p.art + '.svg" alt="" loading="lazy">' +
        '<span><span class="pf-mt">' + esc(p.en) + '</span><span class="pf-ms">' + esc(p.kind) +
        (p.id === current ? ", you are here" : "") + "</span></span></a>";
    }
    m += '<div class="pf-mx">Also: ' + more.join(" · ") + "</div>";
    menu.innerHTML = m;

    document.body.insertBefore(nav, document.body.firstChild);
    document.body.appendChild(menu);

    var btn = document.getElementById("pfSwitch");
    function close() {
      menu.classList.remove("open");
      btn.setAttribute("aria-expanded", "false");
    }
    btn.addEventListener("click", function (e) {
      e.stopPropagation();
      var open = menu.classList.toggle("open");
      btn.setAttribute("aria-expanded", open ? "true" : "false");
    });
    document.addEventListener("click", function (e) {
      if (!menu.contains(e.target)) close();
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") close();
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", build);
  } else {
    build();
  }
})();
