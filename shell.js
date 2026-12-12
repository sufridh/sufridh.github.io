/* Geospatial Analysis — shared page shell.
   Injects the fixed top bar and the project directory into every analysis page,
   so navigation looks and behaves identically across all of them.
   Usage: <script defer src="shell.js" data-base="" data-dir="" data-project="jakarta-waste" data-layout="app"></script>
*/
(function () {
  "use strict";

  var PROJECTS = [
    {
      id: "ujung-kulon",
      file: "ujung-kulon.html",
      kind: "Storymap 3D",
      title: "Badak Jawa: Ujung Kulon atau Alas Purwo?",
      sub: "Bahaya tsunami, habitat, dan tambang dari peta resmi pemerintah"
    },
    {
      id: "jakarta-waste",
      file: "jakarta-waste.html",
      kind: "Dashboard",
      title: "Jakarta Waste Infrastructure",
      sub: "Collection points, coverage gaps, and haul distance"
    },
    {
      id: "trayek-4-kota",
      file: "trayek4kota.html",
      kind: "Peta interaktif",
      title: "Trayek Angkutan Umum 4 Kota",
      sub: "296 active transit routes: stops, terminals, BTS funding, districts crossed"
    },
    {
      id: "perubahan-lahan-jawa",
      file: "perubahan-lahan-jawa.html",
      kind: "Analisis",
      title: "Perubahan Tutupan Lahan Jawa",
      sub: "Land cover change across Java"
    },
    {
      id: "pesisir-utara",
      file: "pesisir-utara.html",
      kind: "Storymap 3D",
      title: "Tanggul Laut di Atas Tanah yang Terus Turun",
      sub: "Giant Sea Wall atau pemulihan air tanah di Semarang–Demak dan Pekalongan"
    },
    {
      id: "rusunawa",
      file: "Rusunawa.html",
      kind: "Peta interaktif",
      title: "Rusunawa Nasional",
      sub: "Public housing units and cost efficiency, 2019–2022"
    },
    {
      id: "gaza-food-security",
      file: "gaza-food-security.html",
      kind: "Dashboard",
      title: "Gaza Food Security",
      sub: "IPC acute food insecurity phases over time"
    },
    {
      id: "jakarta-waste-methodology",
      file: "jakarta-waste-methodology.html",
      kind: "Metodologi",
      title: "Waste Dashboard — Methodology",
      sub: "Data sources and assumptions behind the dashboard"
    },
    {
      id: "ujung-kulon-2d",
      file: "ujung-kulon-2d.html",
      kind: "Storymap 2D",
      title: "Badak Jawa — versi 2D (ringan)",
      sub: "Storymap yang sama tanpa medan 3D, untuk perangkat lama"
    }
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

  // Main GitHub Pages homepage (change here if the address differs)
  var SITE_HOME = "https://sufridh.github.io/";
  var ICON_COMPASS =
    '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="#fff" stroke-width="1.2" opacity=".55"/><path d="M12 3.5l2.6 8.5H9.4z" fill="#ffc933"/><path d="M12 20.5l-2.6-8.5h5.2z" fill="#fff"/></svg>';
  var ICON_HOME =
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/></svg>';
  var ICON_BACK =
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5M12 19l-7-7 7-7"/></svg>';
  var ICON_DOC =
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M9 13h6M9 17h6"/></svg>';
  var ICON_CHEV =
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';
  var ICON_ARROW =
    '<svg class="pf-ma" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';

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
      '<a class="pf-home" href="' + base + 'index.html" aria-label="Geospatial Analysis, kembali ke beranda portofolio">' +
      '<span class="pf-compass">' + ICON_COMPASS + '</span><span class="pf-wm">Geospatial Analysis</span></a>';

    if (meta) {
      html +=
        '<span class="pf-sep"></span><span class="pf-title"><b>' +
        esc(meta.title) +
        "</b> — " +
        esc(meta.sub) +
        "</span>";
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
      '<a class="pf-link" href="' + SITE_HOME + '">' + ICON_HOME + '<span class="pf-lt">Home</span></a>';

    html +=
      '<button class="pf-switch" id="pfSwitch" type="button" aria-expanded="false" aria-controls="pfMenu">Projects' +
      ICON_CHEV +
      "</button></span>";

    nav.innerHTML = html;

    var menu = document.createElement("nav");
    menu.id = "pfMenu";
    menu.setAttribute("aria-label", "All projects");
    var m = '<div class="pf-mhead">Direktori peta<small>All analyses</small></div>';
    for (var j = 0; j < PROJECTS.length; j++) {
      var p = PROJECTS[j];
      if (p.id === "jakarta-waste-methodology") m += '<div class="pf-mdiv"></div>';
      m +=
        '<a href="' + base + dir + p.file + '"' +
        (p.id === current ? ' class="on" aria-current="page"' : "") +
        '><span class="pf-mn">' + (j + 1) + '</span><span><span class="pf-mk">' + esc(p.kind) +
        '</span><span class="pf-mt">' + esc(p.title) + '</span><span class="pf-ms">' + esc(p.sub) +
        "</span></span>" + ICON_ARROW + "</a>";
    }
    m +=
      '<div class="pf-mdiv"></div><a href="' + base + 'index.html"><span class="pf-mn">⌂</span><span><span class="pf-mt">Portfolio home</span><span class="pf-ms">Atlas of every project</span></span>' + ICON_ARROW + '</a>' +
      '<a href="' + SITE_HOME + '"><span class="pf-mn">↗</span><span><span class="pf-mt">sufridh.github.io</span><span class="pf-ms">Main homepage</span></span>' + ICON_ARROW + '</a>';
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
