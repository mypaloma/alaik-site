/* ALAïK homepage behaviour. Vanilla JS, no dependencies.
   Everything slows or stops when the user prefers reduced motion. */
(function () {
  "use strict";
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Header: solid on scroll ---------- */
  var header = document.querySelector(".site-header");
  function onScroll() { header.classList.toggle("scrolled", window.scrollY > 40); }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ---------- Mobile nav ---------- */
  var toggle = document.querySelector(".nav-toggle");
  var links = document.getElementById("nav-links");
  if (toggle && links) {
    toggle.addEventListener("click", function () {
      var open = toggle.getAttribute("aria-expanded") === "true";
      toggle.setAttribute("aria-expanded", String(!open));
      links.classList.toggle("open", !open);
    });
    /* Escape closes the disclosure and returns focus to the toggle (keyboard operability). */
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && toggle.getAttribute("aria-expanded") === "true") {
        toggle.setAttribute("aria-expanded", "false");
        links.classList.remove("open");
        toggle.focus();
      }
    });
  }

  /* ---------- Reveal on scroll ---------- */
  var reveals = document.querySelectorAll(".reveal");
  if (reduce || !("IntersectionObserver" in window)) {
    reveals.forEach(function (el) { el.classList.add("is-visible"); });
  } else {
    var ro = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add("is-visible"); ro.unobserve(e.target); }
      });
    }, { threshold: 0.18, rootMargin: "0px 0px -8% 0px" });
    reveals.forEach(function (el) { ro.observe(el); });
  }

  /* ---------- Information cards: 3D tilt driven by the pointer, the way the reference site does it ----------
     One global pointermove sets --rx/--ry on the root; every card is rotateX(--rx) rotateY(--ry) inside a
     perspective wrapper, so the cards lean towards your cursor wherever it is on the page. */
  if (!reduce) {
    document.querySelectorAll(".cost-card, .corp-card, .benefit").forEach(function (card) {
      card.addEventListener("pointerenter", function () { card.style.transition = ""; });
      card.addEventListener("pointermove", function (e) {
        card.style.transition = "transform .2s ease-out";   /* smooths the entry jump and each small step */
        var r = card.getBoundingClientRect();
        var px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
        card.style.setProperty("--ry", ((px - .5) * 20).toFixed(2) + "deg");
        card.style.setProperty("--rx", ((.5 - py) * 20).toFixed(2) + "deg");
      });
      card.addEventListener("pointerleave", function () {
        /* ease the card back flat instead of snapping */
        card.style.transition = "transform .8s var(--ease)";
        card.style.setProperty("--ry", "0deg"); card.style.setProperty("--rx", "0deg");
      });
    });
  }

  /* ---------- Scroll transitions: each section assembles as it arrives and parts as it leaves ----------
     The whole container rises into place and settles as the section reaches the centre of the screen,
     and the ambient node-field brightens with it, so the story carries you down the page. */
  var scrollSections = reduce ? [] : Array.prototype.slice.call(document.querySelectorAll(".section"));
  if (scrollSections.length) {
    /* a "cut" on every section after the second, the way the reference site does it: a paper wedge
       anchored to the section top that shrinks away as the section scrolls in, with a glowing light
       band riding its diagonal edge, always exactly parallel to the reveal edge */
    var cutBySec = new Map();
    var cutOn = { family: 1, corporate: 1, "hood-morals": 1, "give-investment": 1 };   /* four cuts: entering family (between 3 and 4), corporate, hood-morals (mechanics → morals on Under the Hood), and give-investment (ways → social investment on Contribute) */
    for (var di = 1; di < scrollSections.length; di++) {
      var sez = scrollSections[di];
      var want = false;
      for (var k2 = 0; k2 < sez.classList.length; k2++) if (cutOn[sez.classList[k2]]) want = true;
      if (!want) continue;
      var cut = document.createElement("div"); cut.className = "taglio"; cut.setAttribute("aria-hidden", "true");
      var wedge = document.createElement("i"); wedge.className = "taglio-carta";
      var light = document.createElement("i"); light.className = "taglio-luce";
      cut.appendChild(wedge); cut.appendChild(light); sez.prepend(cut);
      var bg = getComputedStyle(sez).backgroundColor;
      wedge.style.background = bg && bg !== "rgba(0, 0, 0, 0)" ? bg : "#f9f9f9";
      cutBySec.set(sez, { sez: sez, carta: wedge, luce: light, k: -1 });
    }
    var scRaf = false;
    function scUpdate() {
      scRaf = false;
      /* meraia's own driver, ported from their bundle: the wedge starts full over the previous
         section and shrinks away as the incoming section's top rises, the light band lies exactly
         along the wedge's diagonal edge, and both fade out on a sine envelope as the cut
         completes. The section content keeps the same centre-drift treatment as every other
         section; the cut rides the boundary on top of it. */
      var vh = window.innerHeight || 1, dW = innerWidth, bCut = dW * .325;
      for (var i = 0; i < scrollSections.length; i++) {
        var sec = scrollSections[i], r = sec.getBoundingClientRect();
        var box = sec.querySelector(".container");
        var cut = cutBySec.get(sec);
        if (cut) {
          var top = r.top;
          if (top > vh + bCut + 40 || top < -60) {
            if (cut.k !== 0) {
              cut.k = 0;
              cut.carta.style.transform = "scaleY(0)";
              cut.carta.style.opacity = "0";
              cut.luce.style.opacity = "0";
              cut.luce.classList.remove("viva");
            }
          } else {
            var wCut = Math.max(0, Math.min(1, (vh + bCut * .5 - top) / (vh * .62 + bCut * .5)));
            var cCut = 1 - wCut * wCut * (3 - 2 * wCut);
            if (Math.abs(cCut - cut.k) >= .002) {
              if (cut.k <= 0) cut.luce.classList.add("viva");
              cut.k = cCut;
              var F = bCut * cCut;
              cut.carta.style.transform = "scaleY(" + cCut.toFixed(4) + ")";
              cut.luce.style.transform = "rotate(" + (-Math.atan2(F, dW)).toFixed(5) + "rad) scaleX(" + (Math.hypot(dW, F) / dW).toFixed(4) + ")";
              var S = Math.max(0, Math.min(1, Math.sin(Math.PI * Math.min(1, wCut * 1.02)) * 1.7)).toFixed(3);
              cut.luce.style.opacity = S;
              cut.carta.style.opacity = S;
            }
          }
        }
        var gone = r.bottom < -80 || r.top > vh + 80;
        var vc = (Math.max(r.top, 0) + Math.min(r.bottom, vh)) / 2;
        var v = (vc - vh / 2) / vh;
        /* Keyboard focus is never faded: a section holding the focused element stays settled
           so the focus indicator and the focused content are always fully visible. */
        var hasFocus = sec.contains(document.activeElement);
        var w = hasFocus ? 0 : (gone ? 1 : Math.max(0, Math.min(1, (Math.abs(v) - .24) / .4)));
        w = w * w * (3 - 2 * w);
        if (box) {
          if (sec.classList.contains("video")) {
            /* keep the video container crisp: a YouTube player inside a blurred/scaled/faded ancestor fails to initialise */
            box.style.opacity = "";
            box.style.transform = "";
            box.style.filter = "";
          } else {
            box.style.opacity = (1 - .9 * w).toFixed(3);
            box.style.transform = w > .004 ? "scale(" + (1 + (v < 0 ? .07 : -.07) * w).toFixed(4) + ")" : "";
            box.style.filter = w > .004 ? "blur(" + (7 * w).toFixed(1) + "px)" : "";
          }
        }
        var f = sec.querySelector(".node-field");
        if (f) f.style.opacity = (.15 + .85 * (1 - w)).toFixed(3);
      }
    }
    function scQueue() { if (!scRaf) { scRaf = true; requestAnimationFrame(scUpdate); } }
    window.addEventListener("scroll", scQueue, { passive: true });
    window.addEventListener("resize", scQueue);
    scUpdate();
  }

  /* ---------- Keyboard focus visibility ----------
     Focus must never land on invisible content: reveal the focused element's .reveal
     ancestors immediately, and re-run the scroll effect so the section holding focus
     settles (see hasFocus in scUpdate). The synthetic scroll event also keeps the
     header state in sync. Under reduced motion everything is already visible. */
  document.addEventListener("focusin", function (e) {
    var t = e.target;
    if (!t || !t.closest) return;
    for (var r = t.closest(".reveal"); r; r = r.parentElement ? r.parentElement.closest(".reveal") : null) r.classList.add("is-visible");
    window.dispatchEvent(new Event("scroll"));
  });

  /* ---------- Hero: a quiet field of connected points ---------- */
  var canvas = document.querySelector(".hero-field");
  if (canvas && canvas.getContext) {
    var ctx = canvas.getContext("2d");
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var pts = [], W = 0, H = 0, mouse = { x: -9999, y: -9999 }, running = true, pulses = [];
    function size() {
      var r = canvas.getBoundingClientRect();
      W = r.width; H = r.height;
      canvas.width = W * dpr; canvas.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var n = Math.round(Math.min(90, (W * H) / 16000));
      pts = [];
      for (var i = 0; i < n; i++) {
        pts.push({ x: Math.random() * W, y: Math.random() * H,
          vx: (Math.random() - .5) * .12, vy: (Math.random() - .5) * .12,
          r: Math.random() * 1.4 + .6, glow: 0 });
      }
    }
    var LINK = 140;
    function frame() {
      if (!running) return;
      ctx.clearRect(0, 0, W, H);
      for (var i = 0; i < pts.length; i++) {
        var p = pts[i];
        if (!reduce) { p.x += p.vx; p.y += p.vy; }
        if (p.x < -20) p.x = W + 20; if (p.x > W + 20) p.x = -20;
        if (p.y < -20) p.y = H + 20; if (p.y > H + 20) p.y = -20;
        var dm = Math.hypot(p.x - mouse.x, p.y - mouse.y);
        p.glow += ((dm < 160 ? 1 - dm / 160 : 0) - p.glow) * .05;
      }
      for (i = 0; i < pts.length; i++) {
        for (var j = i + 1; j < pts.length; j++) {
          var a = pts[i], b = pts[j], d = Math.hypot(a.x - b.x, a.y - b.y);
          if (d < LINK) {
            var al = (1 - d / LINK) * (.16 + (a.glow + b.glow) * .25);
            ctx.strokeStyle = "rgba(107,21,104," + al.toFixed(3) + ")";
            ctx.lineWidth = .7;
            ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
          }
        }
      }
      for (i = 0; i < pts.length; i++) {
        p = pts[i];
        ctx.fillStyle = "rgba(107,21,104," + (.35 + p.glow * .6).toFixed(3) + ")";
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r + p.glow * 1.6, 0, Math.PI * 2); ctx.fill();
      }
      /* a signal now and then, travelling along one connection */
      if (!reduce && Math.random() < .02 && pts.length > 1) {
        var s = pts[(Math.random() * pts.length) | 0], best = null, bd = LINK;
        pts.forEach(function (q) { var dd = Math.hypot(q.x - s.x, q.y - s.y); if (q !== s && dd < bd) { bd = dd; best = q; } });
        if (best) pulses.push({ a: s, b: best, t: 0 });
      }
      pulses = pulses.filter(function (pl) {
        pl.t += .012;
        var x = pl.a.x + (pl.b.x - pl.a.x) * pl.t, y = pl.a.y + (pl.b.y - pl.a.y) * pl.t;
        var g = ctx.createRadialGradient(x, y, 0, x, y, 7);
        g.addColorStop(0, "rgba(217,255,240,.9)"); g.addColorStop(1, "rgba(107,21,104,0)");
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 7, 0, Math.PI * 2); ctx.fill();
        return pl.t < 1;
      });
      if (!reduce) requestAnimationFrame(frame);
    }
    size(); frame();
    window.addEventListener("resize", function () { size(); if (reduce) frame(); });
    canvas.parentElement.addEventListener("pointermove", function (e) {
      var r = canvas.getBoundingClientRect(); mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top;
    });
    canvas.parentElement.addEventListener("pointerleave", function () { mouse.x = mouse.y = -9999; });
    if ("IntersectionObserver" in window && !reduce) {
      new IntersectionObserver(function (en) {
        var vis = en[0].isIntersecting;
        if (vis && !running) { running = true; requestAnimationFrame(frame); }
        if (!vis) running = false;
      }).observe(canvas);
    }
    document.addEventListener("visibilitychange", function () {
      if (document.hidden) running = false;
      else if (!reduce && !running) { running = true; requestAnimationFrame(frame); }
    });
  }

  /* ---------- The joke: the Sprite laughs once per visit ---------- */
  var joke = document.querySelector(".joke");
  if (joke) {
    var laugh = joke.querySelector(".laugh");
    function playLaugh(wait) {
      if (reduce) return;
      var words = ["ha", "ha", "haha", "ha"];
      words.forEach(function (w, i) {
        setTimeout(function () {
          var s = document.createElement("span");
          s.className = "ha"; s.textContent = w;
          s.style.setProperty("--x", ((i - 1.5) * 38) + "px");
          s.style.setProperty("--r", ((Math.random() - .5) * 18) + "deg");
          laugh.appendChild(s);
          setTimeout(function () { s.remove(); }, 2600);
        }, (wait == null ? 900 : wait) + i * 260);
      });
    }
    function settle() {
      /* Once per visit: the lines reveal normally and the laugh follows the punchline. */
      playLaugh(1600);
    }
    if ("IntersectionObserver" in window) {
      var jo = new IntersectionObserver(function (en) {
        if (en[0].isIntersecting) { settle(); jo.disconnect(); }
      }, { threshold: .6 });
      jo.observe(joke);
    } else { settle(); }
  }

  /* ---------- Family: trusted links, signals passing between them ---------- */
  var svg = document.querySelector(".family-graph svg");
  if (svg) {
    var NS = "http://www.w3.org/2000/svg";
    var nodes = [
      { x: 200, y: 170, you: true }, { x: 92, y: 98 }, { x: 318, y: 86 }, { x: 330, y: 232 },
      { x: 210, y: 300 }, { x: 70, y: 238 }, { x: 150, y: 40 }, { x: 380, y: 160 }, { x: 22, y: 150 }
    ];
    var edges = [[0,1],[0,2],[0,3],[0,4],[0,5],[1,6],[1,8],[2,7],[3,7],[5,8],[4,3],[6,2]];
    var gEdges = document.createElementNS(NS, "g"), gPulse = document.createElementNS(NS, "g"), gNodes = document.createElementNS(NS, "g");
    /* Shaded spheres, the same as the nodes in the word graphs: purple, glinting gold when a signal arrives */
    var defs = document.createElementNS(NS, "defs");
    [["fg-sphere", "#e9c6e6", "#8e2b8a", "#3d0b3b"], ["fg-sphere-lit", "#fff3c4", "#d9b320", "#7a6100"]].forEach(function (g) {
      var rg = document.createElementNS(NS, "radialGradient"); rg.setAttribute("id", g[0]); rg.setAttribute("cx", ".5"); rg.setAttribute("cy", ".5"); rg.setAttribute("r", ".5"); rg.setAttribute("fx", ".33"); rg.setAttribute("fy", ".3");
      [[0, g[1]], [.35, g[2]], [1, g[3]]].forEach(function (st) { var s = document.createElementNS(NS, "stop"); s.setAttribute("offset", st[0]); s.setAttribute("stop-color", st[1]); rg.appendChild(s); });
      defs.appendChild(rg);
    });
    svg.append(defs, gEdges, gPulse, gNodes);
    var paths = edges.map(function (e) {
      var a = nodes[e[0]], b = nodes[e[1]];
      var mx = (a.x + b.x) / 2 + (a.y - b.y) * .12, my = (a.y + b.y) / 2 + (b.x - a.x) * .12;
      var dAttr = "M" + a.x + " " + a.y + " Q" + mx + " " + my + " " + b.x + " " + b.y;
      var base = document.createElementNS(NS, "path"); base.setAttribute("d", dAttr); base.setAttribute("class", "edge"); gEdges.appendChild(base);
      var pl = document.createElementNS(NS, "path"); pl.setAttribute("d", dAttr); pl.setAttribute("class", "pulse"); gPulse.appendChild(pl);
      return { pulse: pl, to: e[1], from: e[0] };
    });
    var circles = nodes.map(function (n) {
      if (n.you) {
        var h = document.createElementNS(NS, "circle"); h.setAttribute("cx", n.x); h.setAttribute("cy", n.y); h.setAttribute("r", 22); h.setAttribute("class", "halo"); gNodes.appendChild(h);
      }
      var c = document.createElementNS(NS, "g"); c.setAttribute("class", "node" + (n.you ? " you" : ""));
      ["sphere", "glint"].forEach(function (k) {
        var e = document.createElementNS(NS, "circle"); e.setAttribute("cx", n.x); e.setAttribute("cy", n.y); e.setAttribute("r", n.you ? 11 : 7.5);
        e.setAttribute("class", k); e.setAttribute("fill", k === "sphere" ? "url(#fg-sphere)" : "url(#fg-sphere-lit)"); c.appendChild(e);
      });
      gNodes.appendChild(c);
      return c;
    });
    var label = document.createElementNS(NS, "text");
    label.setAttribute("x", 200); label.setAttribute("y", 202); label.setAttribute("text-anchor", "middle"); label.setAttribute("class", "label");
    label.textContent = "your Sprite"; gNodes.appendChild(label);

    if (!reduce) {
      var started = false;
      function sendPulse() {
        var e = paths[(Math.random() * paths.length) | 0];
        e.pulse.classList.remove("run"); void e.pulse.getBoundingClientRect(); e.pulse.classList.add("run");
        setTimeout(function () {
          var c = circles[e.to]; if (!c.classList.contains("you")) { c.classList.add("lit"); setTimeout(function () { c.classList.remove("lit"); }, 1600); }
        }, 2300);
        setTimeout(sendPulse, 1400 + Math.random() * 1600);
      }
      if ("IntersectionObserver" in window) {
        new IntersectionObserver(function (en) { if (en[0].isIntersecting && !started) { started = true; sendPulse(); } }, { threshold: .3 }).observe(svg);
      } else { sendPulse(); }
    }
  }

  /* ---------- About graph: Andrew and Regina, a signal passing between them ----------
     The same shaded-sphere vocabulary as the family graph, but a two-node story: a pulse
     travels from one founder to the other and back, lighting each in turn, with the wider
     community as satellites around them. */
  var aboutSvg = document.querySelector(".about-graph svg");
  if (aboutSvg) {
    var ANS = "http://www.w3.org/2000/svg";
    var aNodes = [
      { x: 128, y: 158, founder: "Andrew" }, { x: 272, y: 182, founder: "Regina" },
      { x: 88, y: 74 }, { x: 210, y: 60 }, { x: 330, y: 108 }, { x: 348, y: 232 }, { x: 236, y: 292 }, { x: 96, y: 268 }, { x: 40, y: 176 }
    ];
    var aEdges = [[0, 1], [0, 2], [0, 3], [1, 3], [1, 4], [1, 5], [0, 8], [0, 7], [1, 6], [3, 4], [7, 2], [5, 6]];
    var agE = document.createElementNS(ANS, "g"), agP = document.createElementNS(ANS, "g"), agN = document.createElementNS(ANS, "g");
    /* The graph is an exposed, labelled group (house hood-graph pattern): edges and pulses
       are decorative; the two founder links keep their accessible names and keyboard focus. */
    agE.setAttribute("aria-hidden", "true"); agP.setAttribute("aria-hidden", "true");
    var FOUNDER_R = 26;   /* founder spheres are much bigger than the 7.5 satellites so the hover photos read as faces */
    var agDefs = document.createElementNS(ANS, "defs");
    [["ag-sphere", "#e9c6e6", "#8e2b8a", "#3d0b3b"], ["ag-sphere-lit", "#fff3c4", "#d9b320", "#7a6100"]].forEach(function (g) {
      var rg = document.createElementNS(ANS, "radialGradient"); rg.setAttribute("id", g[0]); rg.setAttribute("cx", ".5"); rg.setAttribute("cy", ".5"); rg.setAttribute("r", ".5"); rg.setAttribute("fx", ".33"); rg.setAttribute("fy", ".3");
      [[0, g[1]], [.35, g[2]], [1, g[3]]].forEach(function (st) { var s = document.createElementNS(ANS, "stop"); s.setAttribute("offset", st[0]); s.setAttribute("stop-color", st[1]); rg.appendChild(s); });
      agDefs.appendChild(rg);
    });
    aboutSvg.append(agDefs, agE, agP, agN);
    var aPaths = aEdges.map(function (e) {
      var a = aNodes[e[0]], b = aNodes[e[1]];
      var mx = (a.x + b.x) / 2 + (a.y - b.y) * .12, my = (a.y + b.y) / 2 + (b.x - a.x) * .12;
      var dAttr = "M" + a.x + " " + a.y + " Q" + mx + " " + my + " " + b.x + " " + b.y;
      var base = document.createElementNS(ANS, "path"); base.setAttribute("d", dAttr); base.setAttribute("class", "edge"); agE.appendChild(base);
      var pl = document.createElementNS(ANS, "path"); pl.setAttribute("d", dAttr); pl.setAttribute("class", "pulse"); agP.appendChild(pl);
      return { pulse: pl, from: e[0], to: e[1] };
    });
    var aCircles = aNodes.map(function (n) {
      var c = document.createElementNS(ANS, "g"); c.setAttribute("class", "node" + (n.founder ? " you" : ""));
      ["sphere", "glint"].forEach(function (k) {
        var e = document.createElementNS(ANS, "circle"); e.setAttribute("cx", n.x); e.setAttribute("cy", n.y); e.setAttribute("r", n.founder ? FOUNDER_R : 7.5);
        e.setAttribute("class", k); e.setAttribute("fill", k === "sphere" ? "url(#ag-sphere)" : "url(#ag-sphere-lit)"); c.appendChild(e);
      });
      if (n.founder) {
        /* the sphere morphs into the founder's photo on hover, and the whole node is a link
           to the founders section of the about page */
        var slug = n.founder.toLowerCase();
        var clip = document.createElementNS(ANS, "clipPath"); clip.setAttribute("id", "ag-clip-" + slug);
        var cc = document.createElementNS(ANS, "circle"); cc.setAttribute("cx", n.x); cc.setAttribute("cy", n.y); cc.setAttribute("r", FOUNDER_R); clip.appendChild(cc); agDefs.appendChild(clip);
        var link = document.createElementNS(ANS, "a"); link.setAttribute("href", "about.html#" + slug); link.setAttribute("aria-label", n.founder + " - read about the founders"); link.setAttribute("class", "founder-link"); link.setAttribute("data-founder", slug);
        var halo = document.createElementNS(ANS, "circle"); halo.setAttribute("cx", n.x); halo.setAttribute("cy", n.y); halo.setAttribute("r", FOUNDER_R * 2); halo.setAttribute("class", "halo"); halo.setAttribute("aria-hidden", "true"); link.appendChild(halo);
        link.appendChild(c);
        /* the photo lives in its own group so the bloom animation scales photo and clip
           together: it grows out of the sphere centre and collapses back into it */
        var photo = document.createElementNS(ANS, "g"); photo.setAttribute("class", "photo"); photo.setAttribute("aria-hidden", "true");
        var img = document.createElementNS(ANS, "image"); img.setAttribute("href", "assets/founder-" + slug + ".jpg");
        img.setAttribute("x", n.x - FOUNDER_R); img.setAttribute("y", n.y - FOUNDER_R); img.setAttribute("width", FOUNDER_R * 2); img.setAttribute("height", FOUNDER_R * 2);
        img.setAttribute("preserveAspectRatio", "xMidYMid slice"); img.setAttribute("clip-path", "url(#ag-clip-" + slug + ")");
        photo.appendChild(img);
        link.appendChild(photo);
        /* the name label lives inside the link, so hovering the name plays the same hover animation as the node */
        var t = document.createElementNS(ANS, "text"); t.setAttribute("x", n.x); t.setAttribute("y", n.y + FOUNDER_R + 18); t.setAttribute("text-anchor", "middle"); t.setAttribute("class", "label"); t.setAttribute("data-founder", slug);
        t.textContent = n.founder; link.appendChild(t);
        agN.appendChild(link);
      } else { c.setAttribute("aria-hidden", "true"); agN.appendChild(c); }
      return c;
    });
    /* Hovering the founders' names in the About paragraph plays the same node hover
       animation on the graph: the photo morph and halo speed-up, nothing more. */
    document.addEventListener("pointerover", function (e) {
      var t = e.target.closest ? e.target.closest(".founder-name") : null;
      if (!t) return;
      var link = aboutSvg.querySelector('.founder-link[data-founder="' + t.dataset.founder + '"]');
      if (link) link.classList.add("hovered");
    });
    document.addEventListener("pointerout", function (e) {
      var t = e.target.closest ? e.target.closest(".founder-name") : null;
      if (!t) return;
      var link = aboutSvg.querySelector('.founder-link[data-founder="' + t.dataset.founder + '"]');
      if (link) link.classList.remove("hovered");
    });
    if (!reduce) {
      var aStarted = false, aTurn = 0;
      function sendAboutPulse() {
        var e = aPaths[0];   /* the single founder-to-founder edge */
        var back = aTurn % 2 === 1;
        e.pulse.classList.remove("run", "run-rev"); void e.pulse.getBoundingClientRect();
        e.pulse.classList.add(back ? "run-rev" : "run");
        var target = aCircles[back ? 0 : 1];
        setTimeout(function () { target.classList.add("lit"); setTimeout(function () { target.classList.remove("lit"); }, 1600); }, 2300);
        aTurn++;
        setTimeout(sendAboutPulse, 2900);
      }
      if ("IntersectionObserver" in window) {
        new IntersectionObserver(function (en) { if (en[0].isIntersecting && !aStarted) { aStarted = true; sendAboutPulse(); } }, { threshold: .3 }).observe(aboutSvg);
      } else { sendAboutPulse(); }
    }
  }

  /* ---------- Hood close: a small Sprite network, one node still waiting ----------
     The same shaded-sphere vocabulary as the family graph, in its own isolated scope
     (.hood-cta-graph, hg-* gradients) so the homepage and about graphs are untouched.
     The centre node is unclaimed and permanently golden; the gold signal lights the left
     Sprite first, then the centre. Hover or keyboard focus reveals its question mark and
     the waiting label. The decorative groups are aria-hidden; the unclaimed node keeps a
     persistent accessible name and an aria-describedby link to the label text. */
  var hoodSvg = document.querySelector(".hood-cta-graph svg");
  if (hoodSvg) {
    var HNS = "http://www.w3.org/2000/svg";
    var hNodes = [
      { x: 110, y: 72 }, { x: 288, y: 62 }, { x: 334, y: 156 },
      { x: 200, y: 148, unclaimed: true }, { x: 66, y: 158 }
    ];
    var hEdges = [[0, 1], [0, 3], [0, 4], [1, 2], [1, 3], [2, 3], [3, 4]];
    var hgE = document.createElementNS(HNS, "g"), hgP = document.createElementNS(HNS, "g"), hgN = document.createElementNS(HNS, "g");
    hgE.setAttribute("aria-hidden", "true"); hgP.setAttribute("aria-hidden", "true");
    var hgDefs = document.createElementNS(HNS, "defs");
    [["hg-sphere", "#e9c6e6", "#8e2b8a", "#3d0b3b"], ["hg-sphere-lit", "#fff3c4", "#d9b320", "#7a6100"]].forEach(function (g) {
      var rg = document.createElementNS(HNS, "radialGradient"); rg.setAttribute("id", g[0]); rg.setAttribute("cx", ".5"); rg.setAttribute("cy", ".5"); rg.setAttribute("r", ".5"); rg.setAttribute("fx", ".33"); rg.setAttribute("fy", ".3");
      [[0, g[1]], [.35, g[2]], [1, g[3]]].forEach(function (st) { var s = document.createElementNS(HNS, "stop"); s.setAttribute("offset", st[0]); s.setAttribute("stop-color", st[1]); rg.appendChild(s); });
      hgDefs.appendChild(rg);
    });
    hoodSvg.append(hgDefs, hgE, hgP, hgN);
    var hPaths = hEdges.map(function (e) {
      var a = hNodes[e[0]], b = hNodes[e[1]];
      var mx = (a.x + b.x) / 2 + (a.y - b.y) * .12, my = (a.y + b.y) / 2 + (b.x - a.x) * .12;
      var dAttr = "M" + a.x + " " + a.y + " Q" + mx + " " + my + " " + b.x + " " + b.y;
      var base = document.createElementNS(HNS, "path"); base.setAttribute("d", dAttr); base.setAttribute("class", "edge"); hgE.appendChild(base);
      var pl = document.createElementNS(HNS, "path"); pl.setAttribute("d", dAttr); pl.setAttribute("class", "pulse"); hgP.appendChild(pl);
      return { pulse: pl, to: e[1] };
    });
    var hCircles = hNodes.map(function (n) {
      var c = document.createElementNS(HNS, "g");
      c.setAttribute("class", "node" + (n.unclaimed ? " unclaimed" : ""));
      if (n.unclaimed) {
        c.setAttribute("tabindex", "0");
        c.setAttribute("role", "img");
        c.setAttribute("aria-label", "An unclaimed Sprite, waiting for You");
        c.setAttribute("aria-describedby", "hood-waiting-text");
        var halo = document.createElementNS(HNS, "circle"); halo.setAttribute("cx", n.x); halo.setAttribute("cy", n.y); halo.setAttribute("r", 20); halo.setAttribute("class", "halo"); c.appendChild(halo);
        var hit = document.createElementNS(HNS, "circle"); hit.setAttribute("cx", n.x); hit.setAttribute("cy", n.y); hit.setAttribute("r", 18); hit.setAttribute("class", "hit"); c.appendChild(hit);
        var ring = document.createElementNS(HNS, "circle"); ring.setAttribute("cx", n.x); ring.setAttribute("cy", n.y); ring.setAttribute("r", 16.5); ring.setAttribute("class", "focus-ring"); c.appendChild(ring);
      } else {
        c.setAttribute("aria-hidden", "true");
      }
      var sphere = document.createElementNS(HNS, "circle"); sphere.setAttribute("cx", n.x); sphere.setAttribute("cy", n.y); sphere.setAttribute("r", n.unclaimed ? 11 : 7.5);
      /* The waiting centre Sprite is permanently golden: a static gold fill, visible under reduced motion. Claimed Sprites stay purple. */
      sphere.setAttribute("class", "sphere"); sphere.setAttribute("fill", n.unclaimed ? "url(#hg-sphere-lit)" : "url(#hg-sphere)"); c.appendChild(sphere);
      if (!n.unclaimed) {
        var glint = document.createElementNS(HNS, "circle"); glint.setAttribute("cx", n.x); glint.setAttribute("cy", n.y); glint.setAttribute("r", 7.5);
        glint.setAttribute("class", "glint"); glint.setAttribute("fill", "url(#hg-sphere-lit)"); c.appendChild(glint);
      } else {
        var q = document.createElementNS(HNS, "text"); q.setAttribute("x", n.x); q.setAttribute("y", n.y); q.setAttribute("text-anchor", "middle"); q.setAttribute("dominant-baseline", "central"); q.setAttribute("class", "q-mark");
        q.textContent = "?"; c.appendChild(q);
        var t = document.createElementNS(HNS, "text"); t.setAttribute("x", n.x); t.setAttribute("y", n.y + 34); t.setAttribute("text-anchor", "middle"); t.setAttribute("class", "label waiting-label"); t.setAttribute("id", "hood-waiting-text"); t.setAttribute("role", "tooltip");
        t.textContent = "This Sprite is waiting for You."; c.appendChild(t);
      }
      hgN.appendChild(c);
      return c;
    });
    if (!reduce) {
      var hStarted = false;
      /* Gold signal sequence: the pulse travels from the left Sprite (node 4) to the waiting
         centre Sprite (node 3) along their shared edge, reversed. The left Sprite lights first,
         then the centre. Ambient purple pulses keep the other edges alive; claimed Sprites stay
         purple. */
      var hSeqIdx = 0;
      for (var hi = 0; hi < hEdges.length; hi++) {
        if ((hEdges[hi][0] === 3 && hEdges[hi][1] === 4) || (hEdges[hi][0] === 4 && hEdges[hi][1] === 3)) { hSeqIdx = hi; }
      }
      var hSeq = hPaths[hSeqIdx];
      function sendHoodPulse() {
        hSeq.pulse.classList.remove("run-rev"); void hSeq.pulse.getBoundingClientRect(); hSeq.pulse.classList.add("run-rev");
        setTimeout(function () {
          var left = hCircles[4];
          left.classList.add("lit"); setTimeout(function () { left.classList.remove("lit"); }, 1600);
        }, 300);
        setTimeout(function () {
          var centre = hCircles[3];
          centre.classList.add("lit"); setTimeout(function () { centre.classList.remove("lit"); }, 1600);
        }, 2300);
        setTimeout(function () {
          var e = hPaths[(Math.random() * hPaths.length) | 0];
          if (e === hSeq) { e = hPaths[0]; }
          e.pulse.classList.remove("run"); void e.pulse.getBoundingClientRect(); e.pulse.classList.add("run");
        }, 3400 + Math.random() * 1200);
        setTimeout(sendHoodPulse, 5600 + Math.random() * 1800);
      }
      if ("IntersectionObserver" in window) {
        new IntersectionObserver(function (en) { if (en[0].isIntersecting && !hStarted) { hStarted = true; sendHoodPulse(); } }, { threshold: .3 }).observe(hoodSvg);
      } else { sendHoodPulse(); }
    }
  }

  /* ---------- Growth rings: the Sprite grows as you read ---------- */
  var growth = document.querySelector(".growth");
  if (growth && !reduce) {
    var host = growth.closest(".section");
    function grow() {
      var r = host.getBoundingClientRect(), vh = window.innerHeight;
      var p = Math.min(1, Math.max(0, (vh - r.top) / (vh + r.height * .6)));
      growth.style.setProperty("--g", p.toFixed(3));
    }
    window.addEventListener("scroll", grow, { passive: true }); grow();
  }

  /* ---------- Join form: now the EmailOctopus embed (index.html #join) ----------
     Sign-ups are open. The official EmailOctopus embed renders the form, runs
     invisible reCAPTCHA and posts to the EmailOctopus list itself, so no submit
     handler is needed here. The old data-endpoint fallback is retired. */


  /* ---------- FormSubmit return target: derived at runtime, never hardcoded ----------
     Andrew's design ruling (13 Dec 2026): the same bytes must work unchanged on
     staging (GitHub Pages) and production (alaik.ai). On load, point every
     FormSubmit form's _next at the page that served it, so the ?sent=1 thank-you
     banner returns to the current host. With JS off, _next stays empty and
     FormSubmit shows its own thank-you page; the submission still delivers. */
  document.querySelectorAll('form[action^="https://formsubmit.co/"]').forEach(function (f) {
    var next = f.querySelector('input[name="_next"]');
    if (!next) {
      next = document.createElement("input");
      next.type = "hidden";
      next.name = "_next";
      f.appendChild(next);
    }
    next.value = window.location.origin + window.location.pathname + "?sent=1";
  });

  /* ---------- Contact form: thank-you banner on the FormSubmit return ----------
     The form POSTs to FormSubmit without JS. After delivery, FormSubmit redirects back
     to contact.html?sent=1: reveal the banner near the form, bring it into view, and
     clean the param so a refresh does not re-show it. */
  var contactForm = document.querySelector(".contact-form");
  if (contactForm) {
    var contactParams = new URLSearchParams(window.location.search);
    if (contactParams.get("sent") === "1") {
      var contactBanner = document.getElementById("contact-success");
      if (contactBanner) {
        contactBanner.hidden = false;
        contactBanner.scrollIntoView({ block: "center", behavior: reduce ? "auto" : "smooth" });
      }
      contactParams.delete("sent");
      var contactQs = contactParams.toString();
      window.history.replaceState(null, "", window.location.pathname + (contactQs ? "?" + contactQs : "") + window.location.hash);
    }
  }

  /* ---------- Service-provider form (service-providers.html): thank-you banner on the FormSubmit return ----------
     Same pattern as the contact form: the provider form POSTs to FormSubmit (hq@alaik.ai)
     without JS, then FormSubmit redirects back to service-providers.html?sent=1. */
  var providerForm = document.querySelector(".provider-form");
  if (providerForm) {
    var providerParams = new URLSearchParams(window.location.search);
    if (providerParams.get("sent") === "1") {
      var providerBanner = document.getElementById("provider-success");
      if (providerBanner) {
        providerBanner.hidden = false;
        providerBanner.scrollIntoView({ block: "center", behavior: reduce ? "auto" : "smooth" });
      }
      providerParams.delete("sent");
      var providerQs = providerParams.toString();
      window.history.replaceState(null, "", window.location.pathname + (providerQs ? "?" + providerQs : "") + window.location.hash);
    }
  }

  /* ---------- Hero field: touch support ---------- */
  if (canvas) {
    var hero2 = canvas.parentElement;
    hero2.addEventListener("touchstart", function (e) { var t = e.touches[0], r = canvas.getBoundingClientRect(); mouse.x = t.clientX - r.left; mouse.y = t.clientY - r.top; }, { passive: true });
    hero2.addEventListener("touchmove", function (e) { var t = e.touches[0], r = canvas.getBoundingClientRect(); mouse.x = t.clientX - r.left; mouse.y = t.clientY - r.top; }, { passive: true });
    hero2.addEventListener("touchend", function () { setTimeout(function () { mouse.x = mouse.y = -9999; }, 600); }, { passive: true });
  }

  /* ---------- touch-aware node fields: neural nodes in section backgrounds ----------
     Nodes drift slowly, link when close, and light up and lean towards the pointer.
     On touch, a tap sends a ripple of activation outward through nearby nodes. */
  document.querySelectorAll(".node-field").forEach(function (cv) {
    var host = cv.parentElement, c = cv.getContext("2d"), dpr2 = Math.min(window.devicePixelRatio || 1, 2);
    var nodes = [], w = 0, hgt = 0, p = { x: -9999, y: -9999 }, ripples = [], alive = false;
    function fit() {
      var r = host.getBoundingClientRect(); w = r.width; hgt = r.height;
      cv.width = w * dpr2; cv.height = hgt * dpr2; c.setTransform(dpr2, 0, 0, dpr2, 0, 0);
      var n = Math.round(Math.min(70, (w * hgt) / 22000)); nodes = [];
      for (var i = 0; i < n; i++) nodes.push({ x: Math.random() * w, y: Math.random() * hgt, vx: (Math.random() - .5) * .1, vy: (Math.random() - .5) * .1, r: Math.random() * 1.3 + .7, a: 0 });
    }
    function setP(cx, cy) { var r = cv.getBoundingClientRect(); p.x = cx - r.left; p.y = cy - r.top; }
    /* Used by spoken sections without a graph: a word being learned briefly lights one node gold */
    cv.glint = function () { if (!nodes.length) return; var n = nodes[(Math.random() * nodes.length) | 0]; n.g = 1; };
    host.addEventListener("pointermove", function (e) { setP(e.clientX, e.clientY); });
    host.addEventListener("pointerleave", function () { p.x = p.y = -9999; });
    host.addEventListener("touchstart", function (e) { var t = e.touches[0]; setP(t.clientX, t.clientY); ripples.push({ x: p.x, y: p.y, r: 0 }); }, { passive: true });
    host.addEventListener("touchmove", function (e) { var t = e.touches[0]; setP(t.clientX, t.clientY); }, { passive: true });
    host.addEventListener("touchend", function () { setTimeout(function () { p.x = p.y = -9999; }, 700); }, { passive: true });
    host.addEventListener("click", function (e) { setP(e.clientX, e.clientY); ripples.push({ x: p.x, y: p.y, r: 0 }); });
    var LINK2 = 120;
    function draw() {
      if (!alive) return;
      c.clearRect(0, 0, w, hgt);
      for (var i = 0; i < nodes.length; i++) {
        var n = nodes[i];
        if (!reduce) { n.x += n.vx; n.y += n.vy; }
        if (n.x < -10) n.x = w + 10; if (n.x > w + 10) n.x = -10; if (n.y < -10) n.y = hgt + 10; if (n.y > hgt + 10) n.y = -10;
        var d = Math.hypot(n.x - p.x, n.y - p.y), target = d < 150 ? 1 - d / 150 : 0;
        if (!reduce && d < 150 && d > 1) { n.x += (p.x - n.x) / d * .15 * target; n.y += (p.y - n.y) / d * .15 * target; }
        ripples.forEach(function (rp) { var dr = Math.abs(Math.hypot(n.x - rp.x, n.y - rp.y) - rp.r); if (dr < 18) target = Math.max(target, 1 - dr / 18); });
        if (n.g) { target = Math.max(target, n.g); n.g = n.g > .02 ? n.g * .965 : 0; }
        n.a += (target - n.a) * .08;
      }
      for (i = 0; i < nodes.length; i++) for (var j = i + 1; j < nodes.length; j++) {
        var A = nodes[i], B = nodes[j], dd = Math.hypot(A.x - B.x, A.y - B.y);
        if (dd < LINK2) { var al = (1 - dd / LINK2) * (.12 + (A.a + B.a) * .32); c.strokeStyle = "rgba(107,21,104," + al.toFixed(3) + ")"; c.lineWidth = .7; c.beginPath(); c.moveTo(A.x, A.y); c.lineTo(B.x, B.y); c.stroke(); }
      }
      for (i = 0; i < nodes.length; i++) { n = nodes[i]; c.fillStyle = n.a > .35 ? "rgba(180,144,0," + (.3 + n.a * .6).toFixed(3) + ")" : "rgba(107,21,104," + (.24 + n.a * .55).toFixed(3) + ")"; c.beginPath(); c.arc(n.x, n.y, n.r + n.a * 2, 0, Math.PI * 2); c.fill(); }
      ripples = ripples.filter(function (rp) { rp.r += 4; return rp.r < 380; });
      requestAnimationFrame(draw);
    }
    fit();
    window.addEventListener("resize", fit);
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (en) { var v = en[0].isIntersecting; if (v && !alive) { alive = true; requestAnimationFrame(draw); } if (!v) alive = false; }).observe(host);
    } else { alive = true; draw(); }
  });

  /* ---------- Spoken passage: words become nodes ----------
     A reusable component. Its source text is "spoken" one word at a time; each word pulses as it is spoken.
     With a canvas, each new word becomes a node linked to the previous word; a repeated word reuses its node
     and thickens the link, showing "each word stored once, the relationships many times". The layout is flat,
     calm and settles. Without a canvas (sections with no graph) only the words pulse.
     The hero uses it with its original settings; each section below uses it to learn its own text as it is read.
     Physics keeps time while a passage is being spoken, but nothing is drawn unless the canvas is on screen,
     and the loop stops once it is off screen and silent. Reduced motion shows the finished graph, without pulses. */
  var FADE = 0.5;
  function wrapWords(el, spans) {
    var walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null), texts = [], tn;
    while ((tn = walker.nextNode())) texts.push(tn);
    texts.forEach(function (t) {
      var frag = document.createDocumentFragment();
      t.nodeValue.split(/(\s+)/).forEach(function (p) {
        if (!p) return;
        if (/^\s+$/.test(p)) { frag.appendChild(document.createTextNode(p)); return; }
        var s = document.createElement("span"); s.className = "w"; s.textContent = p;
        s.dataset.w = p.toLowerCase().replace(/[^\p{L}\p{N}']/gu, ""); frag.appendChild(s); spans.push(s);
      });
      t.parentNode.replaceChild(frag, t);
    });
  }
  /* Natural speech timing: roughly by syllables, with pauses at punctuation (about 3 words a second overall) */
  function syllables(w) { var m = w.toLowerCase().replace(/[^a-z]/g, "").replace(/e$/, "").match(/[aeiouy]+/g); return Math.max(1, m ? m.length : 1); }
  function spokenMs(word) { var ms = 120 + syllables(word) * 115; if (/[,;:]$/.test(word)) ms += 220; if (/[.!?]$/.test(word)) ms += 420; return ms; }

  /* o: { sources: [elements], canvas, hint, replay, trigger, threshold, rootMargin, pace (1 = hero speed), delay (ms), manual, onWord, onFinish } */
  function SpokenPassage(o) {
    var spans = [];
    Array.prototype.forEach.call(o.sources || [], function (el) { if (el) wrapWords(el, spans); });
    if (!spans.length) return null;
    var mc = o.canvas && o.canvas.getContext ? o.canvas : null;
    var hint = o.hint || null, replayBtn = o.replay || null, pace = o.pace || 1, delay = o.delay == null ? 1100 : o.delay;
    var mx = mc ? mc.getContext("2d") : null, mdpr = Math.min(window.devicePixelRatio || 1, 2), MW = 0, MH = 0, AX = 1, AY = 1;
    var nodes, index, links, sparks, prev, stepI, started, speaking = false, hover = -1, runningM = false, onScreen = false, timers = [], heat = 1, lastT = performance.now();
    function reset() { nodes = []; index = {}; links = []; sparks = []; prev = -1; stepI = 0; started = false; speaking = false; timers.forEach(clearTimeout); timers = []; spans.forEach(function (s) { s.classList.remove("speaking", "hit"); }); }
    reset();
    /* A square canvas (the hero) keeps AX = AY = 1; wider or taller panels let the graph spread along their long side. */
    function msize() { if (!mc) return; var r = mc.getBoundingClientRect(); if (r.width === MW && r.height === MH && mc.width) return; MW = r.width; MH = r.height; mc.width = MW * mdpr; mc.height = MH * mdpr; mx.setTransform(mdpr, 0, 0, mdpr, 0, 0); var m = Math.min(MW, MH); AX = m > 0 && Math.abs(MW - MH) > 1 ? MW / m : 1; AY = m > 0 && Math.abs(MW - MH) > 1 ? MH / m : 1; }
    function linkUp(i, j) {
      if (i < 0 || i === j) return -1;
      for (var k = 0; k < links.length; k++) if ((links[k][0] === i && links[k][1] === j) || (links[k][0] === j && links[k][1] === i)) { links[k][2] = Math.min(9, links[k][2] + 1); return k; }
      links.push([i, j, 1]); return links.length - 1;
    }
    function learn(span, now) {
      var w = span.dataset.w; if (!w) return;
      var i = index[w];
      if (i === undefined) {
        var base = prev >= 0 ? nodes[prev] : { x: 0, y: 0, z: 0 }, r = prev >= 0 ? .1 : 0;
        var th = Math.random() * Math.PI * 2;
        i = nodes.length; index[w] = i;
        nodes.push({ w: w, x: base.x + r * Math.cos(th), y: base.y + r * Math.sin(th), vx: 0, vy: 0, born: 0, glow: 0, label: 0, holdUntil: now + 900, px: 0, py: 0, rep: 1, rs: 1 });
      } else { nodes[i].glow = 1; nodes[i].holdUntil = now + 900; nodes[i].rep++; }
      heat = 1;
      var li = linkUp(prev, i);
      if (li >= 0 && !reduce) sparks.push({ l: li, t: 0, rev: links[li][0] !== prev });
      prev = i;
    }
    function setHit(w) { spans.forEach(function (s) { s.classList.toggle("hit", !!w && s.dataset.w === w); }); }
    /* Calm, smooth layout: strong centre gravity, soft repulsion with no hard cut-offs,
       heavy damping, capped speed, and a slow "cooling" so the network settles and stays still. */
    function physics() {
      heat = Math.max(.15, heat * .995);
      for (var i = 0; i < nodes.length; i++) {
        var a = nodes[i], ex = a.x / AX, ey = a.y / AY, rr = Math.sqrt(ex * ex + ey * ey), gk = .005 + rr * rr * .07;
        a.vx -= ex / AX * gk; a.vy -= ey / AY * gk;
        for (var j = i + 1; j < nodes.length; j++) {
          var c = nodes[j], dx = c.x - a.x, dy = c.y - a.y, d2 = dx * dx + dy * dy + .01, f = .00006 / (d2 * Math.sqrt(d2));
          a.vx -= dx * f; a.vy -= dy * f; c.vx += dx * f; c.vy += dy * f;
        }
      }
      links.forEach(function (L) { var a = nodes[L[0]], c = nodes[L[1]], dx = c.x - a.x, dy = c.y - a.y, d = Math.sqrt(dx * dx + dy * dy) || .001, k = (d - .17) * .002; a.vx += dx / d * k; a.vy += dy / d * k; c.vx -= dx / d * k; c.vy -= dy / d * k; });
      nodes.forEach(function (n) {
        n.vx *= .78; n.vy *= .78;
        var sp = Math.sqrt(n.vx * n.vx + n.vy * n.vy), cap = .006 * heat;
        if (sp > cap) { n.vx *= cap / sp; n.vy *= cap / sp; }
        n.x += n.vx * heat; n.y += n.vy * heat;
        n.born = Math.min(1, n.born + .04); n.glow *= .96;
        n.rs += (1 + Math.min(1.8, (n.rep - 1) * .35) - n.rs) * .05;
      });
    }
    function project() {
      var S = Math.min(MW, MH) * .78, SX = S, SY = S, cx = 0, cy = 0;
      /* Non-square panels only (never the square hero): stretch a little along the long side and keep the graph centred */
      if (AX !== 1 || AY !== 1) {
        SX = S * (1 + (AX - 1) * .45); SY = S * (1 + (AY - 1) * .45);
        nodes.forEach(function (n) { cx += n.x; cy += n.y; }); if (nodes.length) { cx /= nodes.length; cy /= nodes.length; }
      }
      var m = 18; nodes.forEach(function (n) { n.px = Math.min(MW - m, Math.max(m, MW / 2 + (n.x - cx) * SX)); n.py = Math.min(MH - m, Math.max(m, MH / 2 + (n.y - cy) * SY)); });
    }
    function animateLabels(now, dt) {
      nodes.forEach(function (n, i) { var target = (i === hover || now < n.holdUntil) ? 1 : 0, stepL = dt / FADE; n.label = target > n.label ? Math.min(1, n.label + stepL) : Math.max(0, n.label - stepL); });
    }
    function draw() {
      mx.clearRect(0, 0, MW, MH);
      links.forEach(function (L) {
        var a = nodes[L[0]], c = nodes[L[1]], g = Math.max(a.glow, c.glow, (L[0] === hover || L[1] === hover) ? 1 : 0);
        mx.strokeStyle = "rgba(107,21,104," + Math.min(.85, .16 + .1 * L[2] + g * .3).toFixed(3) + ")";
        mx.lineWidth = .8 + (L[2] - 1) * 2.2; mx.lineCap = "round";
        mx.beginPath(); mx.moveTo(a.px, a.py); mx.lineTo(c.px, c.py); mx.stroke();
      });
      sparks = sparks.filter(function (s) {
        var L = links[s.l]; if (!L) return false;
        var a = nodes[s.rev ? L[1] : L[0]], c = nodes[s.rev ? L[0] : L[1]]; s.t += .04;
        var x = a.px + (c.px - a.px) * s.t, y = a.py + (c.py - a.py) * s.t, gr = mx.createRadialGradient(x, y, 0, x, y, 8);
        gr.addColorStop(0, "rgba(180,144,0,.85)"); gr.addColorStop(1, "rgba(180,144,0,0)"); mx.fillStyle = gr; mx.beginPath(); mx.arc(x, y, 8, 0, Math.PI * 2); mx.fill();
        return s.t < 1;
      });
      mx.font = "500 12px 'Plus Jakarta Sans', system-ui, sans-serif"; mx.textBaseline = "middle";
      nodes.forEach(function (n, i) {
        var lit = Math.max(n.glow, i === hover ? 1 : 0), r = 7.5 * n.born * n.rs;
        var gr = mx.createRadialGradient(n.px, n.py, 0, n.px, n.py, r * 3.4);
        gr.addColorStop(0, lit > .3 ? "rgba(180,144,0,.35)" : "rgba(107,21,104,.18)"); gr.addColorStop(1, "rgba(107,21,104,0)");
        mx.fillStyle = gr; mx.beginPath(); mx.arc(n.px, n.py, r * 3.4, 0, Math.PI * 2); mx.fill();
        var hx = n.px - r * .35, hy = n.py - r * .4, sg = mx.createRadialGradient(hx, hy, r * .1, n.px, n.py, r);
        if (lit > .3) { sg.addColorStop(0, "#fff3c4"); sg.addColorStop(.35, "#d9b320"); sg.addColorStop(1, "#7a6100"); }
        else { sg.addColorStop(0, "#e9c6e6"); sg.addColorStop(.35, "#8e2b8a"); sg.addColorStop(1, "#3d0b3b"); }
        mx.fillStyle = sg; mx.beginPath(); mx.arc(n.px, n.py, r, 0, Math.PI * 2); mx.fill();
        if (n.label > .01) { mx.textAlign = "center"; mx.textBaseline = "top"; mx.fillStyle = "rgba(133,105,0," + n.label.toFixed(3) + ")"; mx.fillText(n.w, n.px, n.py + r + 5); }
      });
    }
    function loop(now) {
      if (!runningM) return;
      var dt = Math.min(.05, (now - lastT) / 1000); lastT = now;
      physics();
      if (onScreen) { project(); animateLabels(now, dt); draw(); }
      else if (!speaking) { runningM = false; return; }
      requestAnimationFrame(loop);
    }
    function wake() { if (mc && !reduce && !runningM) { runningM = true; lastT = performance.now(); requestAnimationFrame(loop); } }
    function speakNext() {
      if (stepI >= spans.length) { finish(); return; }
      var s = spans[stepI++];
      var t = Math.max(45, spokenMs(s.textContent) * pace);   /* this word's window in the flow */
      s.classList.remove("speaking"); void s.offsetWidth; s.classList.add("speaking");
      s.style.animationDuration = Math.round(t * 1.6) + "ms"; /* the pulse outlives its window so waves overlap and flow */
      if (mc) learn(s, performance.now());
      if (o.onWord) o.onWord(s);
      timers.push(setTimeout(function () { s.classList.remove("speaking"); s.style.animationDuration = ""; }, Math.round(t * 1.6)));
      timers.push(setTimeout(speakNext, t));
    }
    function finish() { speaking = false; if (hint) hint.textContent = "Touch a word or a node to see what it learned"; if (replayBtn) replayBtn.hidden = false; if (o.onFinish) o.onFinish(); }
    function start() {
      if (started) return; started = true;
      if (replayBtn) replayBtn.hidden = true;
      if (reduce) {
        if (mc) { var t0 = -1e9; spans.forEach(function (s) { learn(s, t0); }); for (var k = 0; k < 900; k++) physics(); nodes.forEach(function (n) { n.born = 1; n.label = 0; }); }
        finish(); if (mc) { project(); draw(); } return;
      }
      if (mc) msize();
      speaking = true;
      if (hint) hint.textContent = "Reading\u2026";
      wake();
      timers.push(setTimeout(speakNext, delay));
    }
    if (mc) {
      var redrawStill = function () { if (reduce) { animateLabels(performance.now(), 1); draw(); } };
      var nearestPx = function (x, y) { var best = -1, bd = 16; nodes.forEach(function (n, i) { var d = Math.hypot(n.px - x, n.py - y); if (d < bd) { bd = d; best = i; } }); return best; };
      var hoverAt = function (cx, cy) { var r = mc.getBoundingClientRect(); var h0 = nearestPx(cx - r.left, cy - r.top); if (h0 !== hover) { hover = h0; setHit(hover >= 0 ? nodes[hover].w : null); } redrawStill(); };
      mc.addEventListener("pointermove", function (e) { hoverAt(e.clientX, e.clientY); });
      mc.addEventListener("pointerdown", function (e) { hoverAt(e.clientX, e.clientY); });
      mc.addEventListener("pointerleave", function () { hover = -1; setHit(null); redrawStill(); });
      spans.forEach(function (s) {
        function on() { var i = index[s.dataset.w]; if (i === undefined) return; hover = i; setHit(s.dataset.w); redrawStill(); }
        function off() { hover = -1; setHit(null); redrawStill(); }
        s.addEventListener("pointerenter", on); s.addEventListener("pointerleave", off); s.addEventListener("click", on);
      });
      msize(); window.addEventListener("resize", function () { msize(); project(); draw(); });
      if ("IntersectionObserver" in window) {
        new IntersectionObserver(function (en) { onScreen = en[0].isIntersecting; if (onScreen) { msize(); wake(); } }).observe(mc);
      } else { onScreen = true; }
    }
    if (replayBtn) replayBtn.addEventListener("click", function () { reset(); start(); });
    if (!o.manual) {
      if (reduce || !("IntersectionObserver" in window)) start();
      else {
        var io = new IntersectionObserver(function (en) {
          if (en[0].isIntersecting) { io.disconnect(); start(); }
        }, { threshold: o.threshold || 0, rootMargin: o.rootMargin || "0px" });
        io.observe(o.trigger || mc || spans[0]);
      }
    }
    return { start: start, reset: reset };
  }

  /* The hero: title and every paragraph under it, spoken word by word through the graph (pace .417), flowing like a wave. */
  var heroCanvas = document.querySelector(".hero .mind-canvas");
  if (heroCanvas) {
    SpokenPassage({ sources: [document.querySelector("#hero-title")].concat(Array.prototype.slice.call(document.querySelectorAll(".hero-copy .lede"))),
      canvas: heroCanvas, hint: document.querySelector(".hero .mind-hint"), replay: document.querySelector(".hero .mind-replay"),
      trigger: heroCanvas, threshold: .3, pace: .417 });
  }

  /* Every other section learns its own words as it is read: speech starts when the section's first line
     is well inside the viewport, at about reading pace. Sections with a .speak-canvas grow a graph;
     the rest (family, free, about, join) take on the same spoken pulse. */
  document.querySelectorAll("[data-spoken]").forEach(function (sec) {
    var src = sec.querySelectorAll("[data-say]"), graph = sec.querySelector(".speak-canvas"), field = sec.querySelector(".node-field");
    if (!src.length) return;
    SpokenPassage({ sources: src, canvas: graph, hint: sec.querySelector(".speak-foot .mind-hint"),
      replay: sec.querySelector(".speak-foot .mind-replay"), trigger: src[0], rootMargin: "0px 0px -30% 0px", pace: .125, delay: 1100,
      /* No graph here (free, join): each word learned quietly lights one of the section's background nodes */
      onWord: !graph && field && field.glint ? function () { field.glint(); } : null });
  });

  /* ---------- Explainer video: click-to-play facade loads the YouTube player on demand ---------- */
  var videoPlay = document.querySelector(".video-play");
  if (videoPlay && videoPlay.tagName === "BUTTON") {
    videoPlay.addEventListener("click", function () {
      var id = videoPlay.getAttribute("data-video");
      var f = document.createElement("iframe");
      f.src = "https://www.youtube-nocookie.com/embed/" + id + "?rel=0";
      f.title = "ALA\u00efK explainer video";
      f.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture";
      f.allowFullscreen = true;
      f.setAttribute("referrerpolicy", "strict-origin-when-cross-origin");
      videoPlay.replaceWith(f);
    });
  }
})();
