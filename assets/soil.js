/* =========================================================
   soil.js · the moving parts of the home page
   1. hero canvas: soil grains, mites and springtails
   2. rotating words in the hero
   3. scroll reveal + depth gauge
   4. heat glow that follows the cursor on research cards
   ========================================================= */
(function () {
  "use strict";
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------------- 1. hero canvas ---------------- */
  const canvas = document.getElementById("soil-canvas");
  if (canvas) {
    const ctx = canvas.getContext("2d");
    let W = 0, H = 0, dpr = 1;
    const mouse = { x: -9999, y: -9999 };
    let grains = [], roots = [], mites = [], springtails = [];
    let running = true;

    const rand = (a, b) => a + Math.random() * (b - a);
    const GRAIN_COLORS = ["#dccbb8", "#cdb69e", "#bfa286", "#e6d9ca", "#b39377", "#d4bfa8"];

    function resize() {
      const r = canvas.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = r.width; H = r.height;
      canvas.width = W * dpr; canvas.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      init();
    }

    function init() {
      const area = W * H;
      const n = Math.min(160, Math.floor(area / 9000));
      grains = Array.from({ length: n }, () => {
        const kind = Math.random();
        const r = kind < .25 ? rand(2.4, 4.6) : kind < .65 ? rand(1.1, 2) : rand(.5, .9); // sand / silt / clay
        const sides = 5 + Math.floor(Math.random() * 3);
        return {
          x: rand(0, W), y: rand(0, H), r,
          vx: rand(-.08, .08), vy: rand(-.05, .05),
          rot: rand(0, Math.PI * 2), vr: rand(-.004, .004),
          c: GRAIN_COLORS[Math.floor(Math.random() * GRAIN_COLORS.length)],
          shape: Array.from({ length: sides }, () => rand(.75, 1.15)),
          depth: rand(.3, 1)
        };
      });

      roots = [];
      const nRoots = 0; // roots switched off
      for (let i = 0; i < nRoots; i++) {
        roots.push(makeRoot(rand(W * .05, W * .95), -5, Math.PI / 2 + rand(-.3, .3), rand(1.8, 3.2), 0));
      }

      const nM = Math.max(4, Math.round(W / 220));
      const nS = Math.max(5, Math.round(W / 170));
      mites = Array.from({ length: nM }, () => ({
        x: rand(0, W), y: rand(H * .2, H), a: rand(0, Math.PI * 2),
        s: rand(.25, .45), size: rand(4, 6), phase: rand(0, 10)
      }));
      springtails = Array.from({ length: nS }, () => ({
        x: rand(0, W), y: rand(H * .15, H), a: rand(0, Math.PI * 2),
        s: rand(.35, .6), size: rand(5, 8), phase: rand(0, 10),
        jump: null // {vx, vy, vz, z, spin}
      }));
    }

    // roots grow as branching segments over time
    function makeRoot(x, y, angle, width, gen) {
      return { pts: [{ x, y }], angle, width, gen, len: 0, maxLen: rand(120, 340) / (gen + 1), done: false, kids: [] };
    }
    function growRoot(r) {
      if (!r.done) {
        const last = r.pts[r.pts.length - 1];
        r.angle += rand(-.12, .12);
        r.angle = Math.max(.35, Math.min(Math.PI - .35, r.angle)); // keep growing downward-ish
        const step = .9;
        r.pts.push({ x: last.x + Math.cos(r.angle) * step, y: last.y + Math.sin(r.angle) * step });
        r.len += step;
        if (r.gen < 3 && Math.random() < .012) {
          r.kids.push(makeRoot(last.x, last.y, r.angle + (Math.random() < .5 ? -1 : 1) * rand(.5, 1.1), r.width * .6, r.gen + 1));
        }
        if (r.len > r.maxLen || last.y > H * .85) r.done = true;
      }
      r.kids.forEach(growRoot);
    }
    function drawRoot(r) {
      if (r.pts.length > 1) {
        ctx.beginPath();
        ctx.moveTo(r.pts[0].x, r.pts[0].y);
        for (let i = 1; i < r.pts.length; i++) ctx.lineTo(r.pts[i].x, r.pts[i].y);
        ctx.strokeStyle = "rgba(214, 190, 150, " + (.28 - r.gen * .05) + ")";
        ctx.lineWidth = Math.max(.5, r.width);
        ctx.lineCap = "round";
        ctx.stroke();
        if (!r.done) { // glowing root tip
          const t = r.pts[r.pts.length - 1];
          ctx.beginPath(); ctx.arc(t.x, t.y, r.width * .9, 0, Math.PI * 2);
          ctx.fillStyle = "rgba(217, 180, 143, .8)"; ctx.fill();
        }
      }
      r.kids.forEach(drawRoot);
    }

    function drawGrain(g) {
      ctx.save();
      ctx.translate(g.x, g.y); ctx.rotate(g.rot);
      ctx.beginPath();
      const n = g.shape.length;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2, rr = g.r * g.shape[i];
        i ? ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
      }
      ctx.closePath();
      ctx.globalAlpha = .35 + g.depth * .4;
      ctx.fillStyle = g.c; ctx.fill();
      ctx.restore();
    }

    // oribatid mite: round dark glossy body + 8 walking legs
    function drawMite(m, t) {
      ctx.save();
      ctx.translate(m.x, m.y); ctx.rotate(m.a);
      const s = m.size, w = Math.sin(t * .012 + m.phase);
      ctx.strokeStyle = "rgba(110, 80, 60, .65)"; ctx.lineWidth = .9;
      for (let i = 0; i < 4; i++) {
        const off = (i - 1.5) * s * .42, sw = (i % 2 ? w : -w) * s * .25;
        ctx.beginPath(); ctx.moveTo(off, 0); ctx.lineTo(off + sw, -s * 1.25); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(off, 0); ctx.lineTo(off - sw, s * 1.25); ctx.stroke();
      }
      const grd = ctx.createRadialGradient(-s * .3, -s * .3, 1, 0, 0, s);
      grd.addColorStop(0, "#b98563"); grd.addColorStop(1, "#6e4430");
      ctx.beginPath(); ctx.ellipse(0, 0, s, s * .82, 0, 0, Math.PI * 2);
      ctx.fillStyle = grd; ctx.fill();
      ctx.beginPath(); ctx.ellipse(s * .95, 0, s * .35, s * .3, 0, 0, Math.PI * 2);
      ctx.fillStyle = "#6e4430"; ctx.fill();
      ctx.restore();
    }

    // springtail: elongated pale body, two antennae, a furcula when jumping
    function drawSpringtail(c, t) {
      ctx.save();
      const z = c.jump ? c.jump.z : 0;
      // shadow on the "ground"
      if (z > 0) {
        ctx.beginPath(); ctx.ellipse(c.x, c.y, c.size * .9, c.size * .35, 0, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(60,40,30,.10)"; ctx.fill();
      }
      ctx.translate(c.x, c.y - z);
      ctx.rotate(c.a + (c.jump ? c.jump.spin * c.jump.z * .05 : 0));
      const s = c.size * (1 + z * .012);
      const wig = Math.sin(t * .02 + c.phase) * .25;
      ctx.strokeStyle = "rgba(130, 115, 102, .9)"; ctx.lineWidth = .8;
      ctx.beginPath(); ctx.moveTo(s * .9, -s * .1); ctx.quadraticCurveTo(s * 1.5, -s * (.5 + wig), s * 1.9, -s * .7); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(s * .9, s * .1); ctx.quadraticCurveTo(s * 1.5, s * (.5 - wig), s * 1.9, s * .7); ctx.stroke();
      const grd = ctx.createLinearGradient(-s, 0, s, 0);
      grd.addColorStop(0, "#9c8e82"); grd.addColorStop(1, "#cbbfb3");
      ctx.beginPath(); ctx.ellipse(0, 0, s, s * .32, 0, 0, Math.PI * 2);
      ctx.fillStyle = grd; ctx.fill();
      if (c.jump) { // the furcula, flicked out
        ctx.beginPath(); ctx.moveTo(-s * .8, 0); ctx.lineTo(-s * 1.6, s * .15); ctx.strokeStyle = "rgba(130,115,102,.8)"; ctx.stroke();
      }
      ctx.restore();
    }

    function wander(b, speed, flee) {
      b.a += rand(-.18, .18);
      const dx = b.x - mouse.x, dy = b.y - mouse.y, d2 = dx * dx + dy * dy;
      if (flee && d2 < 140 * 140) { // steer away from the cursor
        const away = Math.atan2(dy, dx);
        let diff = away - b.a; diff = Math.atan2(Math.sin(diff), Math.cos(diff));
        b.a += diff * .12;
      }
      b.x += Math.cos(b.a) * speed; b.y += Math.sin(b.a) * speed;
      if (b.x < -20) b.x = W + 20; if (b.x > W + 20) b.x = -20;
      if (b.y < 10) { b.y = 10; b.a = Math.PI / 2; } if (b.y > H - 10) { b.y = H - 10; b.a = -Math.PI / 2; }
    }

    function launch(c, fromX, fromY) {
      if (c.jump) return;
      const away = Math.atan2(c.y - fromY, c.x - fromX) + rand(-.5, .5);
      const power = rand(3, 5.5);
      c.jump = { vx: Math.cos(away) * power, vy: Math.sin(away) * power * .6, vz: rand(5, 8), z: 0, spin: Math.random() < .5 ? -1 : 1 };
      c.a = away;
    }

    let t = 0;
    function frame() {
      if (!running) return;
      t++;
      ctx.clearRect(0, 0, W, H);

      

      const px = (mouse.x > -999 ? (mouse.x / W - .5) : 0), py = (mouse.y > -999 ? (mouse.y / H - .5) : 0);
      grains.forEach(g => {
        g.x += g.vx; g.y += g.vy; g.rot += g.vr;
        // grains are gently pushed by the cursor
        const dx = g.x - mouse.x, dy = g.y - mouse.y, d2 = dx * dx + dy * dy;
        if (d2 < 90 * 90 && d2 > 1) { const f = (1 - Math.sqrt(d2) / 90) * .6; g.x += dx / Math.sqrt(d2) * f; g.y += dy / Math.sqrt(d2) * f; }
        if (g.x < -10) g.x = W + 10; if (g.x > W + 10) g.x = -10;
        if (g.y < -10) g.y = H + 10; if (g.y > H + 10) g.y = -10;
        ctx.save(); ctx.translate(-px * 14 * g.depth, -py * 10 * g.depth); drawGrain(g); ctx.restore();
      });

      mites.forEach(m => { wander(m, m.s, true); drawMite(m, t); });

      springtails.forEach(c => {
        if (c.jump) {
          const j = c.jump;
          c.x += j.vx; c.y += j.vy; j.z += j.vz; j.vz -= .45;
          if (j.z <= 0) { c.jump = null; }
        } else {
          wander(c, c.s, false);
          const dx = c.x - mouse.x, dy = c.y - mouse.y;
          if (dx * dx + dy * dy < 85 * 85) launch(c, mouse.x, mouse.y);
          else if (Math.random() < .0015) launch(c, c.x + rand(-1, 1), c.y + rand(-1, 1)); // the odd spontaneous hop
        }
        if (c.x < -20) c.x = W + 20; if (c.x > W + 20) c.x = -20;
        c.y = Math.max(10, Math.min(H - 10, c.y));
        drawSpringtail(c, t);
      });

      requestAnimationFrame(frame);
    }

    const hero = canvas.parentElement;
    hero.addEventListener("pointermove", e => {
      const r = canvas.getBoundingClientRect();
      mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top;
    });
    hero.addEventListener("pointerleave", () => { mouse.x = mouse.y = -9999; });
    hero.addEventListener("pointerdown", e => { // tap/click: everything nearby jumps
      const r = canvas.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
      springtails.forEach(c => { if ((c.x - x) ** 2 + (c.y - y) ** 2 < 220 * 220) launch(c, x, y); });
    });

    // pause the animation when the hero is off screen
    new IntersectionObserver(([e]) => {
      const was = running; running = e.isIntersecting;
      if (running && !was && !reduceMotion) requestAnimationFrame(frame);
    }).observe(hero);

    let rt; window.addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(resize, 150); });
    resize();
    if (reduceMotion) {
      // draw one still frame
      running = true; for (let i = 0; i < 300; i++) roots.forEach(growRoot); frame(); running = false;
    } else {
      requestAnimationFrame(frame);
    }
  }

  /* ---------------- 2. rotating words ---------------- */
  const rot = document.querySelector(".rotator");
  if (rot && !reduceMotion) {
    const words = rot.dataset.words.split("|").map(w => w.replace("&amp;", "&"));
    let wi = 0, ci = words[0].length, deleting = true;
    setTimeout(function tick() {
      const w = words[wi];
      if (deleting) {
        ci--; rot.textContent = w.slice(0, ci);
        if (ci === 0) { deleting = false; wi = (wi + 1) % words.length; }
        setTimeout(tick, 38);
      } else {
        const nw = words[wi]; ci++; rot.textContent = nw.slice(0, ci);
        if (ci === nw.length) { deleting = true; setTimeout(tick, 2200); } else setTimeout(tick, 70);
      }
    }, 2600);
  }

  /* ---------------- 3. reveal + depth gauge ---------------- */
  const io = new IntersectionObserver(entries => {
    entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
  }, { threshold: .15 });
  document.querySelectorAll(".reveal").forEach(el => io.observe(el));

  const gauge = document.querySelector(".depth-gauge");
  const horizons = [...document.querySelectorAll(".horizon")];
  if (gauge && horizons.length) {
    const fill = gauge.querySelector(".gauge-fill"), cm = gauge.querySelector(".gauge-cm"), hz = gauge.querySelector(".gauge-horizon");
    const MAX_CM = 160;
    function update() {
      const start = horizons[0].offsetTop, end = document.documentElement.scrollHeight - window.innerHeight;
      const y = window.scrollY, mid = y + window.innerHeight * .4;
      const p = Math.max(0, Math.min(1, (y - start + window.innerHeight * .5) / (end - start + window.innerHeight * .5)));
      gauge.classList.toggle("on", y > start - window.innerHeight * .5);
      fill.style.height = (p * 100) + "%";
      cm.textContent = Math.round(p * MAX_CM);
      let current = "surface";
      horizons.forEach(h => { if (h.offsetTop <= mid) current = "horizon " + h.dataset.horizon; });
      hz.textContent = current;
    }
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    update();
  }

  /* ---------------- 4. card heat glow ---------------- */
  document.querySelectorAll(".card").forEach(card => {
    card.addEventListener("pointermove", e => {
      const r = card.getBoundingClientRect();
      card.style.setProperty("--mx", (e.clientX - r.left) + "px");
      card.style.setProperty("--my", (e.clientY - r.top) + "px");
    });
  });
})();
