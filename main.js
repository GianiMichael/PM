(function () {
  var S = window.SITE || {};
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Title and links from config
  document.querySelectorAll("[data-title]").forEach(function (el) { el.textContent = S.title || el.textContent; });
  document.querySelectorAll("[data-link]").forEach(function (a) {
    var u = (S.links || {})[a.getAttribute("data-link")];
    if (u) { a.href = u; a.target = "_blank"; a.rel = "noopener"; a.hidden = false; a.setAttribute("data-track", "Project: " + a.getAttribute("data-link")); }
  });

  // Optional analytics: set SITE.plausibleDomain to turn on. No cookies.
  if (S.plausibleDomain) {
    var s = document.createElement("script");
    s.defer = true; s.src = "https://plausible.io/js/script.js"; s.setAttribute("data-domain", S.plausibleDomain);
    document.head.appendChild(s);
    window.plausible = window.plausible || function () { (window.plausible.q = window.plausible.q || []).push(arguments); };
  }
  document.addEventListener("click", function (e) {
    var t = e.target.closest("[data-track]");
    if (t && window.plausible) window.plausible(t.getAttribute("data-track"));
  });

  // Nav state and top progress bar
  var nav = document.getElementById("nav");
  var bar = document.querySelector(".progress span");
  function onScroll() {
    nav.classList.toggle("scrolled", window.scrollY > 10);
    var h = document.documentElement.scrollHeight - window.innerHeight;
    bar.style.width = (h > 0 ? (window.scrollY / h) * 100 : 0) + "%";
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  // Cursor glow
  window.addEventListener("pointermove", function (e) {
    document.documentElement.style.setProperty("--mx", e.clientX + "px");
    document.documentElement.style.setProperty("--my", e.clientY + "px");
  }, { passive: true });

  // Count up stats
  function countUp(el) {
    var end = parseFloat(el.getAttribute("data-count")), dec = parseInt(el.getAttribute("data-dec") || "0", 10);
    var t0 = null, dur = 1400;
    function step(t) {
      if (t0 === null) t0 = t;
      var p = Math.min((t - t0) / dur, 1), v = end * (1 - Math.pow(1 - p, 3));
      el.textContent = v.toFixed(dec);
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  var counted = false;
  var statsEl = document.querySelector(".stats");
  if ("IntersectionObserver" in window && !reduce) {
    new IntersectionObserver(function (es, o) {
      es.forEach(function (e) { if (e.isIntersecting && !counted) { counted = true; document.querySelectorAll("[data-count]").forEach(countUp); o.disconnect(); } });
    }, { threshold: 0.4 }).observe(statsEl);
  }

  // ASTRA demo, made up data
  var DB = [
    { id: "CKT-10482", site: "Site 014, Austin TX", carrier: "Carrier A", type: "Dedicated Internet 1G", status: "Active" },
    { id: "CKT-20771", site: "Site 203, Denver CO", carrier: "Carrier B", type: "MPLS 100M", status: "Active" },
    { id: "CKT-30915", site: "Site 088, Reno NV", carrier: "Carrier B", type: "Broadband 500M", status: "Open ticket" },
    { id: "CKT-40356", site: "Site 131, Tampa FL", carrier: "Carrier C", type: "Dedicated Internet 500M", status: "Active" }
  ];
  var q = document.getElementById("q"), result = document.getElementById("result");
  var rowsOld = document.getElementById("rowsOld");
  for (var i = 0; i < 12; i++) rowsOld.appendChild(document.createElement("div"));
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function search() {
    var v = q.value.trim().toLowerCase();
    if (!v) { result.innerHTML = '<p class="empty">Type a circuit ID, carrier or site.</p>'; return 0; }
    var hits = DB.filter(function (r) { return (r.id + " " + r.site + " " + r.carrier + " " + r.type).toLowerCase().indexOf(v) > -1; });
    result.innerHTML = hits.length ? hits.map(function (r) {
      return '<div class="card"><b>' + esc(r.id) + " · " + esc(r.status) + "</b><span>" + esc(r.site) + "</span><span>" + esc(r.carrier) + ", " + esc(r.type) + "</span></div>";
    }).join("") : '<p class="empty">No match in this demo. Try CKT-20771.</p>';
    return hits.length;
  }
  q.addEventListener("input", search);
  search();

  function fmt(sec) { var m = Math.floor(sec / 60), s = Math.floor(sec % 60); return m + ":" + (s < 10 ? "0" : "") + s; }
  var running = false;
  document.getElementById("run").addEventListener("click", function () {
    if (running) return; running = true;
    var cOld = document.getElementById("clockOld"), cNew = document.getElementById("clockNew");
    var sOld = document.getElementById("statusOld"), sNew = document.getElementById("statusNew");
    var bOld = document.getElementById("barOld"), rows = rowsOld.children;
    q.value = "CKT-10482"; search();
    Array.prototype.forEach.call(rows, function (r) { r.classList.remove("hit"); });
    bOld.style.width = "0"; cOld.textContent = "0:00"; cNew.textContent = "0:00";
    sOld.textContent = "Searching spreadsheets and portals..."; sNew.textContent = "Searching...";
    var total = reduce ? 600 : 6000, t0 = performance.now(), newDone = false;
    (function tick(t) {
      var p = Math.min((t - t0) / total, 1);
      cOld.textContent = fmt(p * 20 * 60);        // 20 minutes of "real" time compressed
      bOld.style.width = (p * 100) + "%";
      var idx = Math.floor(p * rows.length);
      for (var i = 0; i < rows.length; i++) rows[i].classList.toggle("hit", i === idx);
      if (!newDone && p >= 0.05) { newDone = true; cNew.textContent = "0:01"; sNew.textContent = "Found in about a minute. Done."; }
      if (p < 1) requestAnimationFrame(tick);
      else { sOld.textContent = "About 20 minutes."; running = false; }
    })(t0);
  });

  // Atlas: horizontal scroll with GSAP
  var track = document.getElementById("track");
  var now = document.getElementById("plateNow"), abar = document.getElementById("atlasBar");
  var atlas = document.getElementById("atlas");
  function pad(n) { return (n < 10 ? "0" : "") + n; }

  // Reveal on scroll for non atlas sections
  function reveals() {
    var els = document.querySelectorAll(".block,.steps li,.timeline li,.note-card,.section-head");
    els.forEach(function (el) { el.classList.add("rv"); });
    if (reduce || !("IntersectionObserver" in window)) { els.forEach(function (el) { el.classList.remove("rv"); }); return; }
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (e.isIntersecting) { window.gsap ? gsap.to(e.target, { opacity: 1, y: 0, duration: .7, ease: "power2.out" }) : (e.target.style.opacity = 1, e.target.style.transform = "none"); io.unobserve(e.target); }
      });
    }, { threshold: 0.15 });
    els.forEach(function (el) { io.observe(el); });
  }

  if (!window.gsap || !window.ScrollTrigger) {
    atlas.classList.add("stack");
    reveals();
    return;
  }
  gsap.registerPlugin(ScrollTrigger);

  // Hero text entrance
  if (!reduce) {
    gsap.from(".display .line span", { yPercent: 110, duration: 1, ease: "power4.out", stagger: .12, delay: .1 });
    gsap.from(".eyebrow,.lede,.actions,.coords", { opacity: 0, y: 20, duration: .8, stagger: .12, delay: .6 });
  }
  reveals();

  var mm = gsap.matchMedia();
  mm.add("(min-width: 861px) and (prefers-reduced-motion: no-preference)", function () {
    atlas.classList.remove("stack");
    var dist = function () { return Math.max(track.scrollWidth - window.innerWidth + 40, 0); };
    gsap.to(track, {
      x: function () { return -dist(); },
      ease: "none",
      scrollTrigger: {
        trigger: ".atlas-pin", start: "top top", end: function () { return "+=" + dist(); },
        pin: true, scrub: 1, invalidateOnRefresh: true, anticipatePin: 1,
        onUpdate: function (self) {
          abar.style.width = (self.progress * 100) + "%";
          now.textContent = pad(Math.min(5, Math.round(self.progress * 6)));
        }
      }
    });
  });
  mm.add("(max-width: 860px), (prefers-reduced-motion: reduce)", function () {
    atlas.classList.add("stack");
    now.textContent = "05";
  });
  window.addEventListener("load", function () { ScrollTrigger.refresh(); });
})();
