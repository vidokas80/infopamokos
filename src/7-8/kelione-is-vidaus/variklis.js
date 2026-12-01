/* „Kelionė iš vidaus“ – žaidimo variklis.
   Be išorinių bibliotekų. Spalvos – iš CSS kintamųjų --g-* (index.html), todėl veikia ir tamsioji tema.
   Lygiai aprašomi pasaulio failuose (pasaulis-1.js …) per KV.world({...}).
   Pažanga: localStorage „ip-kelione“. Derinimas: ?derinti adreso gale – visi lygiai atrakinti, window.KVD. */
(function () {
  'use strict';

  var T = 32, ROWS = 15;
  var GRAV = 2100, MAXFALL = 900, ACC_G = 2600, ACC_A = 1700, FRICT = 2800, JUMP_CUT = 0.45;
  var STEP = 1 / 120;
  var DEBUG = /[?&]derinti\b/.test(location.search);

  var KV = window.KV = { worlds: [], cards: {} };

  /* ---------- Lygio žemėlapio konstruktorius ---------- */
  function Grid(w, h) {
    this.w = w; this.h = h || ROWS; this.g = [];
    for (var y = 0; y < this.h; y++) { var r = []; for (var x = 0; x < w; x++) r.push(' '); this.g.push(r); }
  }
  Grid.prototype.r = function (x1, y1, x2, y2, c) {
    c = c || '#';
    for (var y = Math.max(0, y1); y <= Math.min(this.h - 1, y2); y++)
      for (var x = Math.max(0, x1); x <= Math.min(this.w - 1, x2); x++) this.g[y][x] = c;
    return this;
  };
  Grid.prototype.s = function (x, y, c) { if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.g[y][x] = c; return this; };
  Grid.prototype.bits = function (y, x1, x2, step) { for (var x = x1; x <= x2; x += (step || 1)) this.s(x, y, 'o'); return this; };
  KV.grid = function (w, h) { return new Grid(w, h); };
  KV.world = function (w) { KV.worlds.push(w); };
  KV.card = function (id, c) { KV.cards[id] = c; };

  /* ---------- Veikėjai ---------- */
  var HEROES = [
    { id: 'pikselis', name: 'Pikselis', color: 'hero1', jump: 840, speed: 250, lives: 3, arrow: false, ability: 'Šoka aukščiau už kitus' },
    { id: 'kursorius', name: 'Kursorius', color: 'hero2', jump: 760, speed: 310, lives: 3, arrow: false, ability: 'Bėga greičiausiai' },
    { id: 'pelyte', name: 'Pelytė', color: 'hero3', jump: 760, speed: 250, lives: 4, arrow: false, ability: 'Turi papildomą gyvybę' },
    { id: 'baitas', name: 'Baitas', color: 'hero4', jump: 760, speed: 250, lives: 3, arrow: true, ability: 'Rodyklė rodo, kur eiti toliau' }
  ];
  function heroById(id) { for (var i = 0; i < HEROES.length; i++) if (HEROES[i].id === id) return HEROES[i]; return HEROES[0]; }

  /* ---------- Spalvos ---------- */
  var CN = ['bg', 'grid', 'block', 'block-top', 'pad', 'trace', 'ram', 'ram-pin', 'mover', 'mover-off', 'disk', 'disk-line', 'comp', 'comp-line',
    'comp-ink', 'heat', 'cool', 'spark', 'dust', 'bit', 'bit-ink', 'cable', 'plug', 'file', 'data', 'gate', 'ok', 'text', 'label-bg', 'shadow',
    'hero1', 'hero2', 'hero3', 'hero4', 'eye', 'pupil'];
  var C = {};
  function readColors() {
    var cs = getComputedStyle(document.documentElement);
    CN.forEach(function (n) { C[n] = cs.getPropertyValue('--g-' + n).trim() || '#888888'; });
  }

  /* ---------- Išsaugojimas ---------- */
  var SAVE_KEY = 'ip-kelione';
  function loadSave() {
    try {
      var s = JSON.parse(localStorage.getItem(SAVE_KEY));
      if (s && typeof s === 'object') return { hero: s.hero || null, lv: s.lv || {}, cards: s.cards || [] };
    } catch (e) { /* tuščia */ }
    return { hero: null, lv: {}, cards: [] };
  }
  var save = loadSave();
  function store() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) { /* tuščia */ } }

  /* ---------- DOM ---------- */
  var $ = function (id) { return document.getElementById(id); };
  var root, stage, cv, ctx, hud, screen, panel, toastEl, toastT, touchEl;
  var reduced = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  var mode = 'menu';        // menu | play | modal
  var G = null;             // dabartinis lygis
  var keys = { left: false, right: false, jump: false };
  var jumpPressed = false;
  var dpr = 1, viewW = 640, k = 1;

  /* ---------- Pagalbinės ---------- */
  function overlap(a, b) { return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y; }
  function shrink(r, m) { return { x: r.x + m, y: r.y + m, w: r.w - 2 * m, h: r.h - 2 * m }; }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }

  function rr(x, y, w, h, r) {
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x, y, w, h, r); else ctx.rect(x, y, w, h);
  }

  /* ---------- Lygio paruošimas ---------- */
  function startLevel(wi, li) {
    var world = KV.worlds[wi], def = world.levels[li];
    var hero = heroById(save.hero);
    var built = def.build(KV.grid);
    var m = built.map, objs = built.objs || [];
    var g = {
      wi: wi, li: li, def: def, world: world, hero: hero,
      w: m.w, h: m.h, tiles: new Uint8Array(m.w * m.h),
      bits: [], cards: [], checkpoints: [], exit: null, comps: [], items: [], targets: [], plats: [], movers: [], platters: [],
      vents: [], switches: [], gates: [], signs: [], doors: [], texts: [], enemies: [], parts: [],
      flags: {}, t: 0, power: true, warn: false, outages: 0, lives: hero.lives, bitsGot: 0, bitsTotal: 0,
      damaged: false, mistakes: 0, cardsGot: [], camX: 0, sign: null, exitMsgT: 0, time: 0
    };
    var cardIdx = 0, start = { x: 2, y: 12 };
    for (var y = 0; y < m.h; y++) for (var x = 0; x < m.w; x++) {
      var c = m.g[y][x], i = y * m.w + x;
      if (c === '#') g.tiles[i] = 1;
      else if (c === '=') g.tiles[i] = 2;
      else if (c === 'R') g.tiles[i] = 3;
      else if (c === '*') g.tiles[i] = 4;
    }
    // Objektai iš žemėlapio – pagal x, kad kortelių eilė sutaptų su def.cards
    for (x = 0; x < m.w; x++) for (y = 0; y < m.h; y++) {
      c = m.g[y][x];
      if (c === 'o') { g.bits.push({ x: x * T + 16, y: y * T + 16, got: false, v: (x + y) % 2 }); g.bitsTotal++; }
      else if (c === 'K') { g.cards.push({ x: x * T + 4, y: y * T + 4, w: 24, h: 24, id: (def.cards || [])[cardIdx++], got: false }); }
      else if (c === 'C') g.checkpoints.push({ x: x * T + 6, y: (y - 1) * T, w: 20, h: 2 * T, on: false });
      else if (c === 'E') g.exit = { x: x * T, y: (y - 2) * T, w: 2 * T, h: 3 * T };
      else if (c === 'P') start = { x: x, y: y };
      else if (c === 'd') g.enemies.push({ type: 'dust', x: x * T + 3, y: (y + 1) * T - 20, w: 26, h: 20, vx: -55, alive: true });
      else if (c === 'z') g.enemies.push({ type: 'spark', x: x * T + 7, y: (y + 1) * T - 22, w: 18, h: 18, vx: 80, alive: true });
    }
    objs.forEach(function (o) {
      var px = o.x * T, py = o.y * T;
      switch (o.t) {
        case 'comp': g.comps.push({ kind: o.kind, x: px, y: py, w: o.w * T, h: o.h * T, label: o.label }); break;
        case 'item':
          g.items.push({ kind: o.kind, x: px + 16, y: py + 18, ox: px + 16, oy: py + 18, carried: false, done: false,
            cable: o.cable ? { x: o.cable[0] * T, y: o.cable[1] * T } : null });
          break;
        case 'target':
          g.targets.push({ x: px, y: py, w: o.w * T, h: o.h * T, accepts: o.accepts, need: o.need || 1, got: 0, flag: o.flag, label: o.label, msg: o.msg });
          break;
        case 'mover':
          var pl = { x: px, y: py, w: (o.w || 2) * T, h: 12, dx: 0, dy: 0, prevY: py, active: !o.need };
          g.plats.push(pl);
          g.movers.push({ x0: px, y0: py, x1: o.to[0] * T, y1: o.to[1] * T, speed: (o.speed || 2.5) * T, wait: o.wait == null ? 0.6 : o.wait,
            need: o.need || null, u: 0, dir: 1, waitT: 0.4, plat: pl });
          break;
        case 'platter':
          var pp = { cx: px, cy: py, r: o.r * T, a: 0, speed: o.speed || 0.6, plats: [] };
          for (var n = 0; n < (o.n || 4); n++) {
            var q = { x: 0, y: 0, w: (o.w || 2) * T, h: 12, dx: 0, dy: 0, prevY: 0, active: true, disc: true };
            pp.plats.push(q); g.plats.push(q);
          }
          g.platters.push(pp); updatePlatter(pp, 0, true);
          break;
        case 'vent': g.vents.push({ x: px, y: py, w: o.w * T, h: o.h * T, flag: o.flag || null }); break;
        case 'switch': g.switches.push({ x: px + 4, y: py + 10, w: 24, h: 22, flag: o.flag, label: o.label, msg: o.msg }); break;
        case 'gate': g.gates.push({ x: px + 6, y: py, w: 20, h: o.h * T, need: o.need }); break;
        case 'sign': g.signs.push({ x: px, y: py, text: o.text }); break;
        case 'text': g.texts.push({ x: px, y: py, text: o.text, wmax: (o.wmax || 10) * T }); break;
        case 'quiz':
          var ans = shuffle(o.answers.slice());
          ans.forEach(function (a, j) {
            g.doors.push({ x: (o.x + j * (o.gap || 4)) * T, y: (o.y) * T, w: 2 * T, h: 3 * T, label: a.label, ok: !!a.ok, why: a.why,
              to: o.to, wrong: false });
          });
          if (o.q) g.texts.push({ x: (o.x + ((ans.length - 1) * (o.gap || 4) + 2) / 2) * T, y: (o.y - 2.2) * T, text: o.q, wmax: (o.qw || 11) * T, center: true });
          break;
      }
    });
    var p = { x: start.x * T + 5, y: (start.y + 1) * T - 28, w: 22, h: 28, vx: 0, vy: 0, face: 1, onGround: false, coyote: 0, jumpBuf: 0,
      jumping: false, inv: 0, knock: 0, ride: null, ghost: false, carry: [], pb: 0, run: 0 };
    g.p = p;
    g.respawn = { x: p.x, y: p.y };
    G = g;
    snapCamera();
    hud.hidden = false;
    hideToast();
    updateHud(true);
    showIntro();
  }

  function goalsLeft() {
    var left = [];
    (G.def.goals || []).forEach(function (gl) { if (!G.flags[gl.flag]) left.push(gl); });
    return left;
  }
  function targetFor(flag) { for (var i = 0; i < G.targets.length; i++) if (G.targets[i].flag === flag) return G.targets[i]; return null; }

  /* ---------- Atnaujinimas ---------- */
  function solidAt(tx, ty, forEnemy) {
    if (tx < 0 || tx >= G.w) return true;
    if (ty < 0 || ty >= G.h) return false;
    var t = G.tiles[ty * G.w + tx];
    return t === 1 || (t === 3 && G.power && (forEnemy || !G.p.ghost));
  }
  function tileAt(tx, ty) { if (tx < 0 || tx >= G.w || ty < 0 || ty >= G.h) return 0; return G.tiles[ty * G.w + tx]; }
  function overlapsRam(r) {
    var x1 = Math.floor(r.x / T), x2 = Math.floor((r.x + r.w - 0.01) / T), y1 = Math.floor(r.y / T), y2 = Math.floor((r.y + r.h - 0.01) / T);
    for (var y = y1; y <= y2; y++) for (var x = x1; x <= x2; x++) if (tileAt(x, y) === 3) return true;
    return false;
  }

  function updatePlatter(pp, dt, init) {
    pp.a += pp.speed * dt;
    for (var i = 0; i < pp.plats.length; i++) {
      var q = pp.plats[i], ang = pp.a + i * Math.PI * 2 / pp.plats.length;
      var nx = pp.cx + pp.r * Math.cos(ang) - q.w / 2, ny = pp.cy + pp.r * Math.sin(ang) - q.h / 2;
      q.prevY = init ? ny : q.y;
      q.dx = init ? 0 : nx - q.x; q.dy = init ? 0 : ny - q.y; q.x = nx; q.y = ny;
    }
  }
  function updateMover(m, dt) {
    var pl = m.plat; pl.prevY = pl.y;
    if (m.need && !G.flags[m.need]) { pl.dx = pl.dy = 0; pl.active = false; return; }
    pl.active = true;
    var L = Math.hypot(m.x1 - m.x0, m.y1 - m.y0) || 1;
    if (m.waitT > 0) m.waitT -= dt;
    else {
      m.u += m.dir * m.speed * dt;
      if (m.u >= L) { m.u = L; m.dir = -1; m.waitT = m.wait; } else if (m.u <= 0) { m.u = 0; m.dir = 1; m.waitT = m.wait; }
    }
    var nx = m.x0 + (m.x1 - m.x0) * m.u / L, ny = m.y0 + (m.y1 - m.y0) * m.u / L;
    pl.dx = nx - pl.x; pl.dy = ny - pl.y; pl.x = nx; pl.y = ny;
  }

  function update(dt) {
    var g = G, p = g.p, hero = g.hero;
    g.t += dt; g.time += dt;

    // Elektros trikdžiai
    if (g.def.outage) {
      var o = g.def.outage, ph = g.t % o.period, was = g.power;
      g.power = ph < o.period - o.off;
      g.warn = g.power && ph > o.period - o.off - 1.1;
      if (was && !g.power) { g.outages++; if (g.outages <= 2) toast('Elektra dingo! Operatyviosios atminties platformos išnyko.', 2200); }
      if (!was && g.power && overlapsRam(p)) p.ghost = true;
    }
    if (p.ghost && !overlapsRam(p)) p.ghost = false;

    // Judančios platformos
    g.movers.forEach(function (m) { updateMover(m, dt); });
    g.platters.forEach(function (pp) { updatePlatter(pp, dt); });

    // Valdymas
    var dir = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
    if (p.knock > 0) { p.knock -= dt; dir = 0; }
    if (dir) {
      p.vx += dir * (p.onGround ? ACC_G : ACC_A) * dt;
      if (Math.abs(p.vx) > hero.speed) p.vx = Math.sign(p.vx) * hero.speed;
      p.face = dir;
    } else {
      var f = (p.onGround ? FRICT : ACC_A * 0.6) * dt; p.vx = Math.abs(p.vx) <= f ? 0 : p.vx - Math.sign(p.vx) * f;
    }
    if (jumpPressed) { p.jumpBuf = 0.12; jumpPressed = false; } else if (p.jumpBuf > 0) p.jumpBuf -= dt;
    if (p.onGround) p.coyote = 0.1; else p.coyote -= dt;
    if (p.jumpBuf > 0 && p.coyote > 0) {
      p.vy = -hero.jump; p.onGround = false; p.coyote = 0; p.jumpBuf = 0; p.ride = null; p.jumping = true;
    }
    if (p.jumping && !keys.jump && p.vy < 0) { p.vy *= JUMP_CUT; p.jumping = false; }
    if (p.vy >= 0) p.jumping = false;

    p.vy = Math.min(p.vy + GRAV * dt, MAXFALL);

    // Oro srovės ir karštis
    var inHot = false;
    g.vents.forEach(function (v) {
      var cool = v.flag && g.flags[v.flag];
      // Aušinamas karštas oras – siena (kad nepraeitum aukodamas gyvybę); pastovus – tik pavojus
      if (!cool && v.flag) { if (overlap(p, shrink(v, -3))) inHot = 'Karšta! Pirmiausia įjunk aušintuvą.'; return; }
      if (!overlap(p, shrink(v, 3))) return;
      if (cool) { p.vy -= 3000 * dt; if (p.vy < -430) p.vy = -430; p.ride = null; }
      else inHot = 'Karšta! Karštą orą peršok.';
    });
    var walls = g.gates.filter(function (gt) { return !g.flags[gt.need]; })
      .concat(g.vents.filter(function (v) { return v.flag && !g.flags[v.flag]; }));

    // Judėjimas X
    var rdx = p.ride ? p.ride.dx : 0, rdy = p.ride ? p.ride.dy : 0;
    var dx = p.vx * dt + rdx;
    p.x += dx;
    if (p.x < 0) { p.x = 0; p.vx = 0; }
    if (p.x + p.w > g.w * T) { p.x = g.w * T - p.w; p.vx = 0; }
    var top = Math.floor(p.y / T), bot = Math.floor((p.y + p.h - 0.01) / T), ty;
    // Žingsnis aukštyn: jei kliūtis – tik kelių taškų briauna ties kojomis (pvz., keltuvas dar nepakilo iki galo), užlipame
    var fcx = dx > 0 ? Math.floor((p.x + p.w - 0.01) / T) : Math.floor(p.x / T);
    if (dx !== 0 && solidAt(fcx, bot) && p.y + p.h - bot * T <= 8 && p.vy >= 0) {
      var free = true;
      for (ty = Math.floor((bot * T - p.h) / T); ty < bot; ty++) if (solidAt(fcx, ty)) free = false;
      if (free) { p.y = bot * T - p.h; top = Math.floor(p.y / T); bot = Math.floor((p.y + p.h - 0.01) / T); }
    }
    if (dx > 0) {
      var cx = Math.floor((p.x + p.w - 0.01) / T);
      for (ty = top; ty <= bot; ty++) if (solidAt(cx, ty)) { p.x = cx * T - p.w; p.vx = 0; break; }
    } else if (dx < 0) {
      cx = Math.floor(p.x / T);
      for (ty = top; ty <= bot; ty++) if (solidAt(cx, ty)) { p.x = (cx + 1) * T; p.vx = 0; break; }
    }
    walls.forEach(function (gt) {
      if (!overlap(p, gt)) return;
      if (dx >= 0) p.x = gt.x - p.w; else p.x = gt.x + gt.w;
      p.vx = 0;
    });

    // Judėjimas Y
    var prevBottom = p.y + p.h;
    p.pb = prevBottom;
    var dy = p.vy * dt + rdy;
    p.y += dy;
    p.onGround = false;
    var newRide = null;
    var l = Math.floor(p.x / T), r = Math.floor((p.x + p.w - 0.01) / T), tx;
    if (dy > 0) {
      var by = Math.floor((p.y + p.h - 0.01) / T);
      for (tx = l; tx <= r; tx++) {
        if (solidAt(tx, by) || (tileAt(tx, by) === 2 && prevBottom <= by * T + 0.5)) {
          p.y = by * T - p.h; p.vy = 0; p.onGround = true; break;
        }
      }
    } else if (dy < 0) {
      var ty2 = Math.floor(p.y / T);
      for (tx = l; tx <= r; tx++) if (solidAt(tx, ty2)) { p.y = (ty2 + 1) * T; p.vy = 0; p.jumping = false; break; }
    }
    if (p.vy >= 0) {
      g.plats.forEach(function (pl) {
        if (p.x + p.w <= pl.x + 2 || p.x >= pl.x + pl.w - 2) return;
        var pb = p.y + p.h;
        if (prevBottom <= pl.prevY + 1 && pb >= pl.y - 0.01 && pb <= pl.y + 24) {
          p.y = pl.y - p.h; p.vy = 0; p.onGround = true; newRide = pl;
        }
      });
    }
    walls.forEach(function (gt) {
      if (!overlap(p, gt)) return;
      if (dy > 0) { p.y = gt.y - p.h; p.vy = 0; p.onGround = true; } else { p.y = gt.y + gt.h; p.vy = 0; }
    });
    p.ride = newRide;
    if (Math.abs(p.vx) > 20 && p.onGround) p.run += dt; else p.run = 0;

    // Pavojai
    if (p.inv > 0) p.inv -= dt;
    if (inHot) hurt(inHot);
    var hb = shrink(p, 4);
    for (ty = Math.floor(hb.y / T); ty <= Math.floor((hb.y + hb.h) / T); ty++)
      for (tx = Math.floor(hb.x / T); tx <= Math.floor((hb.x + hb.w) / T); tx++)
        if (tileAt(tx, ty) === 4 && overlap(hb, { x: tx * T + 6, y: ty * T + 8, w: T - 12, h: T - 8 })) hurt();
    if (p.y > g.h * T + 40) { fall(); return; }

    // Priešai
    g.enemies.forEach(function (e) {
      if (!e.alive) return;
      e.x += e.vx * dt;
      var front = e.vx > 0 ? e.x + e.w + 1 : e.x - 1;
      var ftx = Math.floor(front / T), fty = Math.floor((e.y + e.h / 2) / T), bty = Math.floor((e.y + e.h + 4) / T);
      if (solidAt(ftx, fty, true) || !(solidAt(ftx, bty, true) || tileAt(ftx, bty) === 2)) { e.vx = -e.vx; e.x += e.vx * dt * 2; }
      if (!overlap(shrink(p, 2), e)) return;
      if (e.type === 'dust' && p.vy > 0 && p.pb <= e.y + 10) {
        e.alive = false; p.vy = keys.jump ? -620 : -460; p.jumping = keys.jump;
        burst(e.x + e.w / 2, e.y + e.h / 2, C.dust, 12);
      } else hurt(e.type === 'spark' ? 'Kibirkštis! Ant jos užšokti negalima – peršok.' : null);
    });

    // Bitai
    g.bits.forEach(function (b) {
      if (b.got) return;
      if (Math.abs(p.x + p.w / 2 - b.x) < 18 && Math.abs(p.y + p.h / 2 - b.y) < 22) { b.got = true; g.bitsGot++; burst(b.x, b.y, C.bit, 5); }
    });
    // Kortelės
    g.cards.forEach(function (c) {
      if (c.got || !overlap(p, c)) return;
      c.got = true; g.cardsGot.push(c.id);
      if (c.id && save.cards.indexOf(c.id) < 0) { save.cards.push(c.id); store(); }
      burst(c.x + 12, c.y + 12, C.ok, 14);
      showCard(c.id);
    });
    // Daiktai
    g.items.forEach(function (it) {
      if (it.carried || it.done || p.carry.length >= 3) return;
      if (Math.abs(p.x + p.w / 2 - it.x) < 22 && Math.abs(p.y + p.h / 2 - it.y) < 26) {
        it.carried = true; p.carry.push(it);
        var left = g.items.filter(function (x) { return x.kind === it.kind && !x.carried && !x.done; }).length;
        if (p.carry.length === 1 || left === 0) toast(itemName(it.kind, true) + (left ? '' : ' – visi paimti!') + ' Nunešk ' + (p.carry.length > 1 ? 'juos' : 'jį') + ' į pažymėtą vietą.', 2600);
      }
    });
    g.targets.forEach(function (tg) {
      if (tg.got >= tg.need || !overlap(p, { x: tg.x - 6, y: tg.y - 6, w: tg.w + 12, h: tg.h + 12 })) return;
      for (var i = 0; i < p.carry.length && tg.got < tg.need; i++) {
        var it = p.carry[i];
        if (it.kind !== tg.accepts) continue;
        p.carry.splice(i, 1); i--;
        it.carried = false; it.done = true;
        var slotW = tg.w / tg.need;
        it.x = tg.x + slotW * (tg.got + 0.5); it.y = tg.y + tg.h / 2;
        tg.got++;
        burst(it.x, it.y, C.ok, 8);
        if (tg.got >= tg.need) { g.flags[tg.flag] = true; toast(tg.msg, 5200); }
        else toast('Dar ' + (tg.need - tg.got) + ' – ' + tg.label.toLowerCase() + '.', 2000);
      }
    });
    // Jungikliai
    g.switches.forEach(function (s) {
      if (g.flags[s.flag] || !overlap(p, s)) return;
      g.flags[s.flag] = true; toast(s.msg, 5200); burst(s.x + 12, s.y, C.cool, 10);
    });
    // Kontroliniai taškai
    g.checkpoints.forEach(function (cp) {
      if (cp.on || !overlap(p, { x: cp.x, y: 0, w: cp.w, h: cp.y + cp.h })) return;   // suveikia ir peršokus
      g.checkpoints.forEach(function (o) { o.on = false; });
      cp.on = true; g.respawn = { x: cp.x, y: cp.y + cp.h - p.h };
      burst(cp.x + 10, cp.y + 8, C.ok, 8);
    });
    // Ženklai
    var near = null;
    g.signs.forEach(function (s) { if (Math.abs(p.x + p.w / 2 - (s.x + 16)) < 52 && Math.abs(p.y + p.h - (s.y + 32)) < 70) near = s; });
    if (near && g.sign !== near) { g.sign = near; toast(near.text, 0); }
    else if (!near && g.sign) { g.sign = null; hideToast(1800); }
    // Vartai su atsakymais
    g.doors.forEach(function (d) {
      if (d.wrong || !overlap(shrink(p, 3), shrink(d, 8))) return;
      if (d.ok) {
        p.x = d.to[0] * T + 5; p.y = (d.to[1] + 1) * T - p.h; p.vx = 0; p.vy = 0; p.ride = null;
        g.respawn = { x: p.x, y: p.y }; snapCamera();
        toast('Teisingai! ' + d.why, 4200);
        burst(p.x + 11, p.y + 14, C.ok, 16);
      } else {
        d.wrong = true; g.mistakes++;
        toast('Ne visai. ' + d.why, 5200);
        p.vy = 150;
      }
    });
    // Išėjimas
    if (g.exit && overlap(p, g.exit)) {
      var left = goalsLeft();
      if (!left.length) { complete(); return; }
      if (g.t - g.exitMsgT > 3) { g.exitMsgT = g.t; toast('Išėjimas dar užrakintas. Liko: ' + left.map(function (x) { return x.label.toLowerCase(); }).join(', ') + '.', 3000); }
    }

    // Dalelės
    g.parts = g.parts.filter(function (q) { q.life -= dt; q.x += q.vx * dt; q.y += q.vy * dt; q.vy += 600 * dt; return q.life > 0; });

    // Kamera
    var target = p.x + p.w / 2 - viewW / 2 + p.face * viewW * 0.1;
    g.camX += (target - g.camX) * Math.min(1, dt * 4);
    g.camX = clamp(g.camX, 0, Math.max(0, g.w * T - viewW));
  }

  function snapCamera() {
    if (!G) return;
    G.camX = clamp(G.p.x + G.p.w / 2 - viewW / 2, 0, Math.max(0, G.w * T - viewW));
  }

  function itemName(kind, cap) {
    var n = { plug: 'Maitinimo kištukas', file: 'Žaidimo failas', data: 'Duomenų paketas' }[kind] || 'Daiktas';
    return cap ? n : n.toLowerCase();
  }

  function burst(x, y, col, n) {
    if (reduced) n = Math.min(n, 3);
    for (var i = 0; i < n; i++) {
      var a = Math.random() * Math.PI * 2, s = 60 + Math.random() * 140;
      G.parts.push({ x: x, y: y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 80, life: 0.4 + Math.random() * 0.3, col: col });
    }
  }

  function hurt(msg) {
    var p = G.p;
    if (p.inv > 0) return;
    G.damaged = true; G.lives--;
    p.inv = 1.4; p.knock = 0.25; p.vy = -420; p.vx = -p.face * 220; p.ride = null; p.onGround = false;
    burst(p.x + 11, p.y + 14, C.gate, 10);
    if (G.lives <= 0) { gameOver(); return; }
    if (msg) toast(msg, 2600);
  }
  function fall() {
    var p = G.p;
    G.damaged = true; G.lives--;
    if (G.lives <= 0) { gameOver(); return; }
    p.x = G.respawn.x; p.y = G.respawn.y; p.vx = p.vy = 0; p.inv = 1.4; p.ride = null; p.ghost = false;
    snapCamera();
    toast('Nukritai! Grįžti į paskutinį kontrolinį tašką.', 2200);
  }

  /* ---------- Piešimas ---------- */
  function draw() {
    var W = cv.width, H = cv.height;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = C.bg; ctx.fillRect(0, 0, W, H);
    k = H / (ROWS * T);
    viewW = W / k;
    var camX = G ? G.camX : 0;
    ctx.setTransform(k, 0, 0, k, 0, 0);
    drawGrid(camX);
    if (!G) return;
    ctx.translate(-Math.round(camX * k) / k, 0);
    var x0 = Math.max(0, Math.floor(camX / T) - 1), x1 = Math.min(G.w - 1, Math.ceil((camX + viewW) / T) + 1);
    var vis = function (o, m) { m = m || 0; return o.x + (o.w || 0) + m > camX && o.x - m < camX + viewW; };

    G.comps.forEach(function (c) { if (vis(c, 40)) drawComp(c); });
    G.platters.forEach(drawPlatter);
    G.vents.forEach(function (v) { if (vis(v, 20)) drawVent(v); });
    drawTiles(x0, x1);
    G.gates.forEach(function (gt) { if (!G.flags[gt.need] && vis(gt)) drawGate(gt); });
    G.plats.forEach(function (pl) { if (vis(pl)) drawPlat(pl); });
    G.texts.forEach(function (t) { if (vis({ x: t.x - t.wmax / 2, w: t.wmax * 1.5 })) drawText(t); });
    G.targets.forEach(function (tg) { if (vis(tg, 60)) drawTarget(tg); });
    G.switches.forEach(function (s) { if (vis(s, 60)) drawSwitch(s); });
    G.signs.forEach(function (s) { if (vis({ x: s.x, w: 32 })) drawSign(s); });
    G.doors.forEach(function (d) { if (vis(d, 60)) drawDoor(d); });
    if (G.exit) drawExit(G.exit);
    G.checkpoints.forEach(function (cp) { if (vis(cp)) drawCheckpoint(cp); });
    drawCables();
    G.items.forEach(function (it) { if (!it.carried) drawItem(it.kind, it.x, it.y + (it.done ? 0 : Math.sin(G.t * 3 + it.ox) * 2)); });
    G.bits.forEach(function (b) { if (!b.got && b.x > camX - 20 && b.x < camX + viewW + 20) drawBit(b); });
    G.cards.forEach(function (c) { if (!c.got && vis(c)) drawCardPick(c); });
    G.enemies.forEach(function (e) { if (e.alive && vis(e)) drawEnemy(e); });
    drawPlayer();
    G.parts.forEach(function (q) { ctx.globalAlpha = Math.max(0, q.life * 2); ctx.fillStyle = q.col; ctx.fillRect(q.x - 2, q.y - 2, 4, 4); });
    ctx.globalAlpha = 1;
    if (G.hero.arrow) drawArrow();
    ctx.setTransform(k, 0, 0, k, 0, 0);
    if (G.def.outage && !G.power) { ctx.fillStyle = C.shadow; ctx.fillRect(0, 0, viewW, ROWS * T); }
  }

  function drawGrid(camX) {
    var off = -(camX * 0.5) % 96;
    ctx.strokeStyle = C.grid; ctx.lineWidth = 2;
    ctx.beginPath();
    for (var x = off; x < viewW + 96; x += 96) { ctx.moveTo(x, 0); ctx.lineTo(x, ROWS * T); }
    for (var y = 40; y < ROWS * T; y += 96) { ctx.moveTo(0, y); ctx.lineTo(viewW, y); }
    ctx.stroke();
    ctx.fillStyle = C.grid;
    for (x = off; x < viewW + 96; x += 96) for (y = 40; y < ROWS * T; y += 96) { ctx.beginPath(); ctx.arc(x, y, 5, 0, 7); ctx.fill(); }
  }

  function drawTiles(x0, x1) {
    for (var y = 0; y < G.h; y++) for (var x = x0; x <= x1; x++) {
      var t = G.tiles[y * G.w + x], px = x * T, py = y * T;
      if (t === 1) {
        ctx.fillStyle = C.block; ctx.fillRect(px, py, T, T);
        if (tileAt(x, y - 1) !== 1 && y > 0) {
          ctx.fillStyle = C['block-top']; ctx.fillRect(px, py, T, 5);
          ctx.fillStyle = C.pad; ctx.fillRect(px + 12, py + 10, 8, 4);
        } else if ((x * 7 + y * 3) % 5 === 0) { ctx.fillStyle = C.pad; ctx.beginPath(); ctx.arc(px + 16, py + 16, 3, 0, 7); ctx.fill(); }
      } else if (t === 2) {
        ctx.fillStyle = C.trace; ctx.fillRect(px, py, T, 7);
        ctx.fillStyle = C.pad; ctx.fillRect(px + 4, py + 7, 4, 4); ctx.fillRect(px + 24, py + 7, 4, 4);
      } else if (t === 3) {
        if (G.power) {
          var blink = G.warn && Math.floor(G.t * 8) % 2 === 0;
          ctx.globalAlpha = blink ? 0.45 : 1;
          ctx.fillStyle = C.ram; ctx.fillRect(px + 1, py, T - 2, T - 6);
          ctx.fillStyle = C['ram-pin'];
          for (var i = 0; i < 4; i++) ctx.fillRect(px + 3 + i * 7, py + T - 6, 4, 5);
          ctx.fillStyle = C.mover; ctx.fillRect(px + 6, py + 6, T - 12, 8);
          ctx.globalAlpha = 1;
        } else {
          ctx.globalAlpha = 0.35; ctx.strokeStyle = C.ram; ctx.lineWidth = 2; ctx.setLineDash([4, 4]);
          ctx.strokeRect(px + 2, py + 1, T - 4, T - 8); ctx.setLineDash([]); ctx.globalAlpha = 1;
        }
      } else if (t === 4) {
        ctx.strokeStyle = C.spark; ctx.lineWidth = 2.5;
        ctx.beginPath();
        var ph = Math.floor(G.t * 10 + x) % 3;
        ctx.moveTo(px + 4, py + T); ctx.lineTo(px + 10, py + 12 + ph * 3); ctx.lineTo(px + 16, py + T - 4);
        ctx.lineTo(px + 22, py + 10 + ph * 2); ctx.lineTo(px + 28, py + T); ctx.stroke();
      }
    }
  }

  function label(text, cx, y, opt) {
    opt = opt || {};
    ctx.font = (opt.size || 12) + 'px ' + (opt.mono ? '"JetBrains Mono", monospace' : 'Commissioner, "Segoe UI", sans-serif');
    ctx.font = '600 ' + ctx.font;
    var lines = wrap(text, opt.wmax || 160);
    var lh = (opt.size || 12) * 1.25, wmax = 0;
    lines.forEach(function (l) { wmax = Math.max(wmax, ctx.measureText(l).width); });
    var bw = wmax + 12, bh = lines.length * lh + 6;
    ctx.fillStyle = C['label-bg']; rr(cx - bw / 2, y - bh, bw, bh, 6); ctx.fill();
    if (opt.border) { ctx.strokeStyle = opt.border; ctx.lineWidth = 1.5; ctx.stroke(); }
    ctx.fillStyle = opt.color || C.text; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    lines.forEach(function (l, i) { ctx.fillText(l, cx, y - bh + 3 + lh * (i + 0.5)); });
  }
  function wrap(text, wmax) {
    var words = String(text).split(' '), lines = [], cur = '';
    words.forEach(function (w) {
      var t = cur ? cur + ' ' + w : w;
      if (ctx.measureText(t).width > wmax && cur) { lines.push(cur); cur = w; } else cur = t;
    });
    if (cur) lines.push(cur);
    return lines;
  }

  function drawComp(c) {
    ctx.fillStyle = C.comp; ctx.strokeStyle = C['comp-line']; ctx.lineWidth = 3;
    rr(c.x, c.y, c.w, c.h, 10); ctx.fill(); ctx.stroke();
    var cx = c.x + c.w / 2, cy = c.y + c.h / 2, i;
    ctx.strokeStyle = C['disk-line']; ctx.fillStyle = C.disk; ctx.lineWidth = 2;
    if (c.kind === 'psu') {
      var R = Math.min(c.w, c.h) * 0.33;
      ctx.beginPath(); ctx.arc(c.x + c.w * 0.35, cy + 6, R, 0, 7); ctx.fill(); ctx.stroke();
      ctx.save(); ctx.translate(c.x + c.w * 0.35, cy + 6); ctx.rotate(G && G.flags.mb && !reduced ? G.t * 6 : 0);
      for (i = 0; i < 5; i++) { ctx.rotate(Math.PI * 2 / 5); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(R * 0.9, 6); ctx.stroke(); }
      ctx.restore();
      ctx.fillStyle = C.plug; ctx.fillRect(c.x + c.w - 26, c.y + 18, 14, 10);
    } else if (c.kind === 'cpu') {
      var s = Math.min(c.w, c.h) * 0.62;
      ctx.fillStyle = C.ram; ctx.fillRect(cx - s / 2, cy - s / 2 + 6, s, s);
      ctx.fillStyle = C.pad;
      for (i = 0; i < 6; i++) {
        var o = -s / 2 + (i + 0.5) * s / 6;
        ctx.fillRect(cx + o - 2, cy - s / 2 - 2, 4, 8); ctx.fillRect(cx + o - 2, cy + s / 2 + 6, 4, 8);
        ctx.fillRect(cx - s / 2 - 8, cy + o + 4, 8, 4); ctx.fillRect(cx + s / 2, cy + o + 4, 8, 4);
      }
      ctx.fillStyle = C.disk; ctx.fillRect(cx - s / 4, cy - s / 4 + 6, s / 2, s / 2);
    } else if (c.kind === 'ram') {
      var n = Math.max(2, Math.floor(c.w / 48));
      for (i = 0; i < n; i++) { ctx.fillStyle = C.ram; ctx.fillRect(c.x + 14 + i * (c.w - 28) / n, cy - 8, (c.w - 28) / n - 10, Math.min(28, c.h - 30)); }
      ctx.fillStyle = C.pad; ctx.fillRect(c.x + 10, c.y + c.h - 12, c.w - 20, 5);
    } else if (c.kind === 'ssd') {
      for (i = 0; i < 3; i++) { ctx.fillStyle = C.ram; ctx.fillRect(c.x + 20 + i * (c.w - 40) / 3, cy - 6, (c.w - 40) / 3 - 14, 24); }
    } else if (c.kind === 'gpu') {
      for (i = 0; i < 2; i++) {
        var fx = c.x + c.w * (0.3 + i * 0.4), rr2 = Math.min(c.w * 0.17, c.h * 0.33);
        ctx.beginPath(); ctx.arc(fx, cy + 6, rr2, 0, 7); ctx.fill(); ctx.stroke();
        ctx.save(); ctx.translate(fx, cy + 6); ctx.rotate(G && G.flags.gpu && !reduced ? G.t * 7 : 0.4);
        for (var j = 0; j < 4; j++) { ctx.rotate(Math.PI / 2); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(rr2 * 0.9, 5); ctx.stroke(); }
        ctx.restore();
      }
    } else if (c.kind === 'monitor') {
      var on = G && !goalsLeft().length;
      ctx.fillStyle = on ? C.cool : C.ram; ctx.fillRect(c.x + 14, c.y + 30, c.w - 28, c.h - 50);
      if (on) { ctx.globalAlpha = 0.5; ctx.fillStyle = C.comp; ctx.fillRect(c.x + 30, c.y + 50, c.w * 0.3, 10); ctx.fillRect(c.x + 30, c.y + 70, c.w * 0.45, 10); ctx.globalAlpha = 1; }
    }
    if (c.label) {
      ctx.font = '600 13px Commissioner, "Segoe UI", sans-serif';
      ctx.fillStyle = C['comp-ink']; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      // Jei dalis siekia ekrano viršų, užrašas apačioje – kad neužstotų viršutinė juosta
      ctx.fillText(c.label, c.x + 10, c.y < 1.5 * T ? c.y + c.h - 24 : c.y + 8);
    }
  }

  function drawPlatter(pp) {
    ctx.fillStyle = C.disk; ctx.strokeStyle = C['disk-line']; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(pp.cx, pp.cy, pp.r + 20, 0, 7); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(pp.cx, pp.cy, pp.r * 0.55, 0, 7); ctx.stroke();
    ctx.lineWidth = 2;
    for (var i = 0; i < 6; i++) {
      var a = pp.a + i * Math.PI / 3;
      ctx.beginPath(); ctx.moveTo(pp.cx + Math.cos(a) * 18, pp.cy + Math.sin(a) * 18); ctx.lineTo(pp.cx + Math.cos(a) * (pp.r + 12), pp.cy + Math.sin(a) * (pp.r + 12)); ctx.stroke();
    }
    ctx.fillStyle = C['disk-line']; ctx.beginPath(); ctx.arc(pp.cx, pp.cy, 14, 0, 7); ctx.fill();
  }

  function drawVent(v) {
    var cool = v.flag && G.flags[v.flag];
    var col = cool ? C.cool : C.heat;
    ctx.globalAlpha = 0.16; ctx.fillStyle = col; ctx.fillRect(v.x, v.y, v.w, v.h); ctx.globalAlpha = 0.7;
    ctx.strokeStyle = col; ctx.lineWidth = 2;
    var sp = cool ? 160 : 70, t = reduced ? 0 : G.t;
    for (var i = 0; i < 3; i++) {
      var lx = v.x + v.w * (i + 0.5) / 3;
      ctx.beginPath();
      for (var y = v.y + v.h; y > v.y; y -= 6) {
        var yy = v.y + ((y - v.y + v.h - (t * sp) % v.h) % v.h);
        var xx = lx + Math.sin(yy / 14 + i) * 5;
        if (y === v.y + v.h) ctx.moveTo(xx, yy); else ctx.lineTo(xx, yy);
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    // ventiliatorius apačioje
    var cx = v.x + v.w / 2, cy = v.y + v.h - 10;
    ctx.fillStyle = C.comp; ctx.strokeStyle = C['disk-line'];
    rr(v.x + 4, v.y + v.h - 22, v.w - 8, 22, 5); ctx.fill(); ctx.stroke();
    if (v.flag) {
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(cool && !reduced ? G.t * 12 : 0);
      ctx.strokeStyle = cool ? C.cool : C['disk-line']; ctx.lineWidth = 3;
      for (var j = 0; j < 4; j++) { ctx.rotate(Math.PI / 2); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(9, 3); ctx.stroke(); }
      ctx.restore();
    }
  }

  function drawGate(gt) {
    ctx.fillStyle = C.gate;
    for (var y = gt.y; y < gt.y + gt.h; y += 10) ctx.fillRect(gt.x, y, gt.w, 5);
    ctx.fillRect(gt.x + gt.w / 2 - 2, gt.y, 4, gt.h);
  }

  function drawPlat(pl) {
    ctx.fillStyle = pl.disc ? C['disk-line'] : (pl.active ? C.mover : C['mover-off']);
    rr(pl.x, pl.y, pl.w, pl.h, 4); ctx.fill();
    ctx.fillStyle = pl.active ? C.spark : C.comp;
    ctx.fillRect(pl.x + 6, pl.y + 4, 6, 4); ctx.fillRect(pl.x + pl.w - 12, pl.y + 4, 6, 4);
  }

  function drawText(t) { label(t.text, t.x, t.y, { size: 14, wmax: t.wmax, border: C.mover }); }

  function drawTarget(tg) {
    var done = tg.got >= tg.need;
    ctx.strokeStyle = done ? C.ok : C.plug; ctx.lineWidth = 2.5; ctx.setLineDash(done ? [] : [6, 4]);
    rr(tg.x, tg.y, tg.w, tg.h, 6); ctx.stroke(); ctx.setLineDash([]);
    if (!done) { ctx.globalAlpha = 0.25 + 0.15 * Math.sin(G.t * 4); ctx.fillStyle = C.plug; rr(tg.x, tg.y, tg.w, tg.h, 6); ctx.fill(); ctx.globalAlpha = 1; }
    label(tg.label + (tg.need > 1 ? ' ' + tg.got + '/' + tg.need : '') + (done ? ' ✓' : ''), tg.x + tg.w / 2, tg.y - 6,
      { wmax: 150, color: done ? C.ok : C.text });
  }

  function drawSwitch(s) {
    var on = G.flags[s.flag];
    ctx.fillStyle = C.comp; ctx.strokeStyle = C['disk-line']; ctx.lineWidth = 2;
    rr(s.x, s.y + 8, s.w, 14, 4); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = on ? C.ok : C.gate; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(s.x + 12, s.y + 14); ctx.lineTo(s.x + (on ? 22 : 2), s.y - 2); ctx.stroke();
    ctx.fillStyle = on ? C.ok : C.gate; ctx.beginPath(); ctx.arc(s.x + (on ? 22 : 2), s.y - 2, 5, 0, 7); ctx.fill();
    label(s.label + (on ? ' ✓' : ''), s.x + 12, s.y - 12, { wmax: 130, color: on ? C.ok : C.text });
  }

  function drawSign(s) {
    var x = s.x, y = s.y;
    ctx.fillStyle = C['disk-line']; ctx.fillRect(x + 14, y + 14, 4, 18);
    ctx.fillStyle = C.comp; ctx.strokeStyle = C.mover; ctx.lineWidth = 2;
    rr(x + 2, y - 6, 28, 22, 6); ctx.fill(); ctx.stroke();
    ctx.fillStyle = C.mover; ctx.font = '700 15px Commissioner, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('i', x + 16, y + 5);
  }

  function drawDoor(d) {
    var col = d.wrong ? C.gate : C.mover;
    ctx.globalAlpha = d.wrong ? 0.35 : 0.18 + 0.08 * Math.sin(G.t * 3 + d.x);
    ctx.fillStyle = d.wrong ? C.gate : C.cool; rr(d.x + 4, d.y + 4, d.w - 8, d.h - 8, 14); ctx.fill();
    ctx.globalAlpha = 1; ctx.strokeStyle = col; ctx.lineWidth = 4; rr(d.x + 4, d.y + 4, d.w - 8, d.h - 8, 14); ctx.stroke();
    if (d.wrong) {
      ctx.beginPath(); ctx.moveTo(d.x + 16, d.y + 24); ctx.lineTo(d.x + d.w - 16, d.y + d.h - 24);
      ctx.moveTo(d.x + d.w - 16, d.y + 24); ctx.lineTo(d.x + 16, d.y + d.h - 24); ctx.stroke();
    }
    ctx.fillStyle = C['disk-line']; ctx.fillRect(d.x + d.w / 2 - 3, d.y + d.h, 6, T + 2);
    label(d.label, d.x + d.w / 2, d.y - 4, { size: 13, wmax: 104, color: d.wrong ? C.gate : C.text });
  }

  function drawExit(e) {
    var open = !goalsLeft().length;
    ctx.fillStyle = open ? C.ok : C['mover-off']; rr(e.x + 6, e.y + 4, e.w - 12, e.h - 4, 10); ctx.fill();
    ctx.fillStyle = C.comp; rr(e.x + 14, e.y + 14, e.w - 28, e.h - 14, 6); ctx.fill();
    if (open) {
      ctx.globalAlpha = 0.5 + 0.3 * Math.sin(G.t * 4); ctx.fillStyle = C.ok; rr(e.x + 14, e.y + 14, e.w - 28, e.h - 14, 6); ctx.fill(); ctx.globalAlpha = 1;
      ctx.fillStyle = C.comp; ctx.beginPath(); ctx.moveTo(e.x + 24, e.y + 40); ctx.lineTo(e.x + 44, e.y + 52); ctx.lineTo(e.x + 24, e.y + 64); ctx.fill();
    } else {
      ctx.strokeStyle = C['disk-line']; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(e.x + 32, e.y + 44, 7, Math.PI, 0); ctx.stroke();
      ctx.fillStyle = C['disk-line']; ctx.fillRect(e.x + 22, e.y + 44, 20, 16);
    }
    label(open ? 'Išėjimas' : 'Užrakinta', e.x + e.w / 2, e.y - 4, { color: open ? C.ok : C.text });
  }

  function drawCheckpoint(cp) {
    ctx.fillStyle = C['disk-line']; ctx.fillRect(cp.x + 8, cp.y + 6, 4, cp.h - 6);
    ctx.fillStyle = cp.on ? C.ok : C['mover-off'];
    ctx.beginPath(); ctx.moveTo(cp.x + 12, cp.y + 6); ctx.lineTo(cp.x + 30, cp.y + 14); ctx.lineTo(cp.x + 12, cp.y + 22); ctx.fill();
  }

  function itemPos(it) {
    if (!it.carried) return { x: it.x, y: it.y };
    var p = G.p, idx = p.carry.indexOf(it);
    return { x: p.x + p.w / 2 + (idx - (p.carry.length - 1) / 2) * 16, y: p.y - 12 - (idx % 2) * 4 };
  }
  function drawCables() {
    ctx.strokeStyle = C.cable; ctx.lineWidth = 2.5; ctx.globalAlpha = 0.75;
    G.items.forEach(function (it) {
      if (!it.cable || (!it.carried && !it.done)) return;
      var a = it.cable, b = itemPos(it);
      var sag = Math.min(90, Math.abs(b.x - a.x) * 0.15 + 20);
      ctx.beginPath(); ctx.moveTo(a.x, a.y);
      ctx.quadraticCurveTo((a.x + b.x) / 2, Math.max(a.y, b.y) + sag, b.x, b.y);
      ctx.stroke();
    });
    ctx.globalAlpha = 1;
  }
  function drawItem(kind, x, y) {
    if (kind === 'plug') {
      ctx.fillStyle = C.cable; ctx.fillRect(x - 4, y - 13, 3, 6); ctx.fillRect(x + 2, y - 13, 3, 6);
      ctx.fillStyle = C.plug; rr(x - 8, y - 8, 16, 14, 3); ctx.fill();
    } else if (kind === 'file') {
      ctx.fillStyle = C.file; ctx.beginPath(); ctx.moveTo(x - 8, y - 10); ctx.lineTo(x + 3, y - 10); ctx.lineTo(x + 8, y - 5); ctx.lineTo(x + 8, y + 9); ctx.lineTo(x - 8, y + 9); ctx.fill();
      ctx.fillStyle = C.comp; ctx.fillRect(x - 5, y - 3, 10, 2); ctx.fillRect(x - 5, y + 2, 10, 2);
    } else {
      ctx.fillStyle = C.data; rr(x - 9, y - 9, 18, 18, 3); ctx.fill();
      ctx.fillStyle = C.comp; ctx.font = '600 9px "JetBrains Mono", monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('01', x, y + 1);
    }
  }
  function drawBit(b) {
    var y = b.y + (reduced ? 0 : Math.sin(G.t * 4 + b.x * 0.05) * 3);
    ctx.fillStyle = C.bit; ctx.beginPath(); ctx.arc(b.x, y, 8, 0, 7); ctx.fill();
    ctx.fillStyle = C['bit-ink']; ctx.font = '600 11px "JetBrains Mono", monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(b.v ? '1' : '0', b.x, y + 1);
  }
  function drawCardPick(c) {
    var y = c.y + (reduced ? 0 : Math.sin(G.t * 3) * 3);
    ctx.globalAlpha = 0.35 + 0.2 * Math.sin(G.t * 5); ctx.fillStyle = C.ok; ctx.beginPath(); ctx.arc(c.x + 12, y + 12, 18, 0, 7); ctx.fill();
    ctx.globalAlpha = 1; ctx.fillStyle = C.comp; ctx.strokeStyle = C.ok; ctx.lineWidth = 2;
    rr(c.x + 3, y, 18, 24, 3); ctx.fill(); ctx.stroke();
    ctx.fillStyle = C.ok; ctx.font = '700 14px Commissioner, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('?', c.x + 12, y + 13);
  }
  function drawEnemy(e) {
    var cx = e.x + e.w / 2, cy = e.y + e.h / 2;
    if (e.type === 'dust') {
      ctx.fillStyle = C.dust;
      for (var i = 0; i < 7; i++) { var a = i / 7 * Math.PI * 2 + G.t; ctx.beginPath(); ctx.arc(cx + Math.cos(a) * 9, cy + 2 + Math.sin(a) * 6, 7, 0, 7); ctx.fill(); }
      ctx.beginPath(); ctx.arc(cx, cy + 2, 10, 0, 7); ctx.fill();
      eyes(cx + (e.vx > 0 ? 2 : -2), cy, e.vx > 0 ? 1 : -1, 0.8);
    } else {
      ctx.globalAlpha = 0.35; ctx.fillStyle = C.spark; ctx.beginPath(); ctx.arc(cx, cy, 13 + Math.sin(G.t * 20) * 2, 0, 7); ctx.fill();
      ctx.globalAlpha = 1; ctx.beginPath(); ctx.arc(cx, cy, 8, 0, 7); ctx.fill();
      ctx.strokeStyle = C.spark; ctx.lineWidth = 2;
      for (var j = 0; j < 4; j++) {
        var b = G.t * 9 + j * 1.6;
        ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(b) * 10, cy + Math.sin(b) * 10); ctx.lineTo(cx + Math.cos(b + 0.4) * 16, cy + Math.sin(b + 0.4) * 16); ctx.stroke();
      }
    }
  }
  function eyes(cx, cy, face, s) {
    s = s || 1;
    ctx.fillStyle = C.eye;
    ctx.beginPath(); ctx.arc(cx - 4 * s, cy, 3.4 * s, 0, 7); ctx.arc(cx + 4 * s, cy, 3.4 * s, 0, 7); ctx.fill();
    ctx.fillStyle = C.pupil;
    ctx.beginPath(); ctx.arc(cx - 4 * s + face * 1.3, cy + 0.5, 1.7 * s, 0, 7); ctx.arc(cx + 4 * s + face * 1.3, cy + 0.5, 1.7 * s, 0, 7); ctx.fill();
  }

  function drawPlayer() {
    var p = G.p;
    if (p.inv > 0 && Math.floor(p.inv * 12) % 2 === 0) return;
    drawHero(ctx, G.hero, p.x, p.y, p.face, G.t, p.run > 0, !p.onGround);
    p.carry.forEach(function (it) { var q = itemPos(it); drawItem(it.kind, q.x, q.y); });
  }

  /* Veikėjo piešinys: x, y – 22×28 dėžutės kairysis viršutinis kampas */
  function drawHero(c, hero, x, y, face, t, run, air) {
    var prevCtx = ctx; ctx = c;
    var col = C[hero.color], cx = x + 11, by = y + 28;
    var bob = run && !reduced ? Math.abs(Math.sin(t * 14)) * 2 : 0;
    var st = run && !reduced ? Math.sin(t * 14) * 3 : 0;
    // kojos
    ctx.fillStyle = C.cable;
    if (air) { ctx.fillRect(cx - 7, by - 5, 5, 4); ctx.fillRect(cx + 2, by - 6, 5, 4); }
    else { ctx.fillRect(cx - 7 + st, by - 4, 5, 4); ctx.fillRect(cx + 2 - st, by - 4, 5, 4); }
    ctx.fillStyle = col; ctx.strokeStyle = C.cable; ctx.lineWidth = 1.5;
    if (hero.id === 'pikselis') {
      rr(x, y + 4 - bob, 22, 20, 4); ctx.fill(); ctx.stroke();
      ctx.globalAlpha = 0.3; ctx.fillStyle = C.eye;
      ctx.fillRect(x + 3, y + 7 - bob, 4, 4); ctx.fillRect(x + 7, y + 7 - bob, 4, 4); ctx.fillRect(x + 3, y + 11 - bob, 4, 4);
      ctx.globalAlpha = 1;
      eyes(cx + face * 2, y + 13 - bob, face);
    } else if (hero.id === 'kursorius') {
      ctx.save(); ctx.translate(cx, y - bob); ctx.scale(face, 1);
      ctx.beginPath();
      ctx.moveTo(-8, 0); ctx.lineTo(-8, 22); ctx.lineTo(-3, 17); ctx.lineTo(1, 25); ctx.lineTo(5, 23); ctx.lineTo(1, 15.5); ctx.lineTo(8, 15.5); ctx.closePath();
      ctx.fill(); ctx.stroke(); ctx.restore();
      eyes(cx - face * 3 + face * 1, y + 11 - bob, face, 0.8);
    } else if (hero.id === 'pelyte') {
      ctx.strokeStyle = C.cable; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(cx - face * 8, by - 8); ctx.quadraticCurveTo(cx - face * 18, by - 4 + Math.sin(t * 8) * 3, cx - face * 20, by - 16); ctx.stroke();
      ctx.fillStyle = col; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.ellipse(cx, y + 14 - bob, 10, 13, 0, 0, 7); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx, y + 1 - bob); ctx.lineTo(cx, y + 9 - bob); ctx.stroke();
      ctx.fillStyle = C.cable; rr(cx - 1.5, y + 3 - bob, 3, 5, 1.5); ctx.fill();
      eyes(cx + face * 2, y + 15 - bob, face, 0.85);
    } else {
      ctx.strokeStyle = C.cable; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(cx, y + 5 - bob); ctx.lineTo(cx, y - 1 - bob); ctx.stroke();
      ctx.fillStyle = C.spark; ctx.beginPath(); ctx.arc(cx, y - 2 - bob, 3, 0, 7); ctx.fill();
      ctx.fillStyle = col; ctx.lineWidth = 1.5; rr(x, y + 5 - bob, 22, 19, 5); ctx.fill(); ctx.stroke();
      for (var i = 0; i < 8; i++) {
        ctx.fillStyle = (Math.floor(t * 4) + i) % 3 === 0 ? C.spark : C.cable;
        ctx.fillRect(x + 2.5 + i * 2.2, y + 19 - bob, 1.6, 2.5);
      }
      eyes(cx + face * 2, y + 12 - bob, face, 0.9);
    }
    ctx = prevCtx;
  }

  function nextGoalPoint() {
    var p = G.p;
    var pick = function (list) {
      var best = null, bd = 1e9;
      list.forEach(function (o) { var d = Math.abs(o.x - p.x) + Math.abs(o.y - p.y) * 0.5; if (d < bd) { bd = d; best = o; } });
      return best;
    };
    if (p.carry.length) {
      var kinds = p.carry.map(function (i) { return i.kind; });
      var tg = pick(G.targets.filter(function (t) { return t.got < t.need && kinds.indexOf(t.accepts) >= 0; }).map(function (t) { return { x: t.x + t.w / 2, y: t.y + t.h / 2 }; }));
      if (tg) return tg;
    }
    var open = G.targets.filter(function (t) { return t.got < t.need; }).map(function (t) { return t.accepts; });
    var it = pick(G.items.filter(function (i) { return !i.carried && !i.done && open.indexOf(i.kind) >= 0; }));
    if (it) return it;
    var sw = pick(G.switches.filter(function (s) { return !G.flags[s.flag]; }).map(function (s) { return { x: s.x + 12, y: s.y }; }));
    if (sw && G.def.arrowSwitches !== false) return sw;
    if (G.exit) return { x: G.exit.x + 32, y: G.exit.y + 48 };
    return null;
  }
  function drawArrow() {
    var tp = nextGoalPoint(); if (!tp) return;
    var p = G.p, cx = p.x + p.w / 2, cy = p.y + p.h / 2;
    var a = Math.atan2(tp.y - cy, tp.x - cx), d = Math.hypot(tp.x - cx, tp.y - cy);
    if (d < 50) return;
    var r = 30, ax = cx + Math.cos(a) * r, ay = cy + Math.sin(a) * r;
    ctx.save(); ctx.translate(ax, ay); ctx.rotate(a);
    ctx.fillStyle = C.ok; ctx.globalAlpha = 0.85;
    ctx.beginPath(); ctx.moveTo(9, 0); ctx.lineTo(-5, -7); ctx.lineTo(-2, 0); ctx.lineTo(-5, 7); ctx.closePath(); ctx.fill();
    ctx.restore(); ctx.globalAlpha = 1;
  }

  /* ---------- HUD ir žinutės ---------- */
  var hudCache = '';
  function updateHud(force) {
    if (!G) return;
    var tasks = (G.def.goals || []).map(function (gl) {
      var tg = targetFor(gl.flag), done = !!G.flags[gl.flag];
      return '<span class="kv-pill' + (done ? ' done' : '') + '">' + esc(gl.label) + (tg && tg.need > 1 ? ' ' + tg.got + '/' + tg.need : '') + '</span>';
    }).join('');
    var str = G.lives + '|' + G.bitsGot + '|' + G.cardsGot.length + '|' + tasks;
    if (str === hudCache && !force) return;
    hudCache = str;
    $('kv-lives').textContent = '❤'.repeat(Math.max(0, G.lives));
    $('kv-lives').setAttribute('aria-label', 'Gyvybės: ' + G.lives);
    $('kv-bits').textContent = 'Bitai ' + G.bitsGot + '/' + G.bitsTotal;
    $('kv-cardsc').textContent = 'Kortelės ' + G.cardsGot.length + '/' + G.cards.length;
    $('kv-cardsc').hidden = !G.cards.length;
    $('kv-tasks').innerHTML = tasks;
    var gl = G.def.goals || [];
    $('kv-goal').textContent = 'Užduotys ' + gl.filter(function (x) { return G.flags[x.flag]; }).length + '/' + gl.length;
    $('kv-goal').hidden = !gl.length;
  }
  /* Bituko patarimai – juostoje po žaidimo lauku. Juosta visada matoma, kad puslapis nešokinėtų;
     kai patarimo nėra, rodomas blankus tekstas. Patarimas lieka matomas bent ms, paskui juosta „užgęsta“. */
  var toastTimer = null;
  var IDLE = 'čia rasi mano patarimus. Užduotys rodomos žaidimo lauko viršuje.';
  function idleToast() {
    toastEl.classList.remove('on');
    toastT.className = 'ph'; toastT.textContent = IDLE;
  }
  function toast(text, ms) {
    if (!text) return;
    clearTimeout(toastTimer);
    toastT.className = ''; toastT.textContent = text; toastEl.classList.add('on');
    if (ms) toastTimer = setTimeout(function () { toastEl.classList.remove('on'); }, ms);
  }
  function hideToast(ms) {
    clearTimeout(toastTimer);
    if (ms) toastTimer = setTimeout(function () { toastEl.classList.remove('on'); }, ms); else idleToast();
  }

  /* ---------- Ekranai ---------- */
  function openScreen(html, onReady) {
    mode = G && mode === 'play' ? 'modal' : (G ? 'modal' : 'menu');
    panel.innerHTML = html;
    screen.hidden = false;
    root.classList.add('menu');
    keys.left = keys.right = keys.jump = false; jumpPressed = false;
    if (onReady) onReady();
    var first = panel.querySelector('[data-primary]') || panel.querySelector('button:not(:disabled)');
    if (first) first.focus({ preventScroll: true });
  }
  function closeScreen() {
    screen.hidden = true; root.classList.remove('menu'); mode = G ? 'play' : 'menu'; cv.focus({ preventScroll: true });
    if (G && G.t === 0 && root.classList.contains('touch') && innerHeight > innerWidth && !document.fullscreenElement)
      toast('Pasuk telefoną gulsčiai ir paspausk „Pauzė“ → „Visas ekranas“ – matysi daugiau.', 4000);
  }
  function on(sel, fn) { var el = panel.querySelector(sel); if (el) el.addEventListener('click', fn); }

  function showTitle() {
    G = null; hud.hidden = true; hideToast(); mode = 'menu';
    var has = !!save.hero;
    openScreen(
      '<div class="kv-eyebrow">8 klasė · informatikos žaidimas</div>' +
      '<h2>Kelionė iš vidaus</h2>' +
      '<p>Tu – mažas veikėjas, atsiradęs kompiuterio viduje. Kad pasiektum internetą, turėsi pereiti pagrindinę plokštę, prievadus, operacinę sistemą ir kompiuterių tinklą.</p>' +
      '<p>Kiekviename lygyje atlik užduotis – tik tada atsirakins išėjimas. Rink bitus <b>0</b> ir <b>1</b> ir ieškok paslėptų sąvokų kortelių.</p>' +
      '<div class="kv-row">' + (has ? '<button class="kv-btn" data-primary id="b-cont">Tęsti kelionę</button><button class="kv-btn sec" id="b-hero">Keisti veikėją</button>'
        : '<button class="kv-btn" data-primary id="b-start">Pradėti</button>') +
      '<button class="kv-btn sec" id="b-fs">Visas ekranas</button></div>');
    on('#b-cont', showMap); on('#b-hero', showHeroes); on('#b-start', showHeroes); on('#b-fs', fullscreen);
  }

  function showHeroes() {
    var sel = save.hero || null;
    openScreen(
      '<div class="kv-eyebrow">Pasirink veikėją</div><h2>Kas keliaus?</h2>' +
      '<p>Visi veikėjai gali įveikti visus lygius. Kiekvienas turi vieną savybę.</p>' +
      '<div class="kv-heroes">' + HEROES.map(function (h) {
        return '<button type="button" class="kv-hero" data-h="' + h.id + '" aria-pressed="' + (sel === h.id) + '"><canvas width="144" height="144" data-hc="' + h.id + '"></canvas><b>' +
          h.name + '</b><small>' + h.ability + '</small></button>';
      }).join('') + '</div>' +
      '<div class="kv-row"><button class="kv-btn" id="b-go" data-primary' + (sel ? '' : ' disabled') + '>Toliau</button>' +
      (save.hero ? '<button class="kv-btn sec" id="b-back">Atgal</button>' : '') + '</div>',
      function () {
        panel.querySelectorAll('canvas[data-hc]').forEach(function (c) {
          var x = c.getContext('2d'); x.scale(4, 4); drawHero(x, heroById(c.dataset.hc), 7, 4, 1, 0, false, false);
        });
        panel.querySelectorAll('.kv-hero').forEach(function (b) {
          b.addEventListener('click', function () {
            sel = b.dataset.h;
            panel.querySelectorAll('.kv-hero').forEach(function (o) { o.setAttribute('aria-pressed', o === b); });
            $('b-go').disabled = false;
          });
        });
      });
    on('#b-go', function () { if (!sel) return; save.hero = sel; store(); showMap(); });
    on('#b-back', showMap);
  }

  function lvUnlocked(wi, li) {
    if (DEBUG) return true;
    if (li === 0) return wi === 0 || isWorldDone(wi - 1);
    var prev = KV.worlds[wi].levels[li - 1];
    return !!(save.lv[prev.id] && save.lv[prev.id].done);
  }
  function isWorldDone(wi) { return KV.worlds[wi].levels.every(function (l) { return save.lv[l.id] && save.lv[l.id].done; }); }
  function stars(n) { return '★★★'.slice(0, n) + '<span class="off">' + '★★★'.slice(0, 3 - n) + '</span>'; }

  var FUTURE = [
    { n: 2, name: 'Prievadai', sub: 'išoriniai įrenginiai ir jungtys' },
    { n: 3, name: 'Operacinė sistema', sub: 'programos, OS ir tvarkyklės' },
    { n: 4, name: 'Kompiuterių tinklas', sub: 'LAN, WLAN, topologijos ir tinklo įrenginiai' },
    { n: 5, name: 'Internetas', sub: 'kelionė į platųjį pasaulį' }
  ];

  function showMap() {
    G = null; hud.hidden = true; hideToast(); mode = 'menu';
    var hero = heroById(save.hero), total = Object.keys(KV.cards).length;
    var html = '<div class="kv-eyebrow">Žemėlapis · veikėjas: ' + esc(hero.name) + '</div><h2>Kur keliausi?</h2><div class="kv-worlds">';
    KV.worlds.forEach(function (w, wi) {
      html += '<div class="kv-world"><h3>' + w.n + ' pasaulis. ' + esc(w.name) + '</h3><div class="kv-levels">';
      w.levels.forEach(function (l, li) {
        var s = save.lv[l.id], un = lvUnlocked(wi, li);
        html += '<button type="button" class="kv-lv" data-w="' + wi + '" data-l="' + li + '"' + (un ? '' : ' disabled') + '>' + l.id + ' ' + esc(l.short) +
          '<small>' + (s && s.done ? '<span class="stars">' + stars(s.stars) + '</span>' : (un ? 'Atrakinta' : '🔒 Užrakinta')) + '</small></button>';
      });
      html += '</div></div>';
    });
    var fut = FUTURE.filter(function (f) { return !KV.worlds.some(function (w) { return w.n === f.n; }); });
    if (fut.length) html += '<div class="kv-world locked"><h3>🔒 Kiti pasauliai – ruošiami</h3><ul class="kv-list">' +
      fut.map(function (f) { return '<li><b>' + f.n + '. ' + f.name + '</b> – ' + f.sub + '</li>'; }).join('') + '</ul></div>';
    html += '</div><div class="kv-row"><button class="kv-btn sec" id="b-col">Kortelių kolekcija (' + save.cards.filter(function (c) { return KV.cards[c]; }).length + '/' + total + ')</button>' +
      '<button class="kv-btn sec" id="b-hero">Keisti veikėją</button><button class="kv-btn sec" id="b-fs">Visas ekranas</button></div>';
    openScreen(html, function () {
      panel.querySelectorAll('.kv-lv').forEach(function (b) {
        b.addEventListener('click', function () { closeScreen(); startLevel(+b.dataset.w, +b.dataset.l); });
      });
      var btn = Array.prototype.filter.call(panel.querySelectorAll('.kv-lv:not(:disabled)'), function (b) { return !b.querySelector('.stars'); })[0];
      if (btn) btn.setAttribute('data-primary', '');
    });
    on('#b-col', showCollection); on('#b-hero', showHeroes); on('#b-fs', fullscreen);
  }

  function cardHtml(id, have) {
    var c = KV.cards[id];
    if (!have) return '<div class="kv-card no"><b>?</b><span class="like">Dar nerasta</span></div>';
    return '<div class="kv-card"><b>' + esc(c.title) + '</b><span class="like">' + esc(c.like) + '</span><span>' + esc(c.text) + '</span></div>';
  }
  function showCollection() {
    openScreen('<div class="kv-eyebrow">Kolekcija</div><h2>Sąvokų kortelės</h2><p>Korteles rasi paslėptas lygiuose.</p><div class="kv-cards">' +
      Object.keys(KV.cards).map(function (id) { return cardHtml(id, save.cards.indexOf(id) >= 0); }).join('') +
      '</div><div class="kv-row"><button class="kv-btn" data-primary id="b-back">Atgal</button></div>');
    on('#b-back', showMap);
  }

  function showIntro() {
    var d = G.def;
    mode = 'modal';
    openScreen('<div class="kv-eyebrow">' + G.world.n + ' pasaulis · ' + d.id + ' lygis</div><h2>' + esc(d.name) + '</h2>' + d.intro +
      ((d.goals || []).length ? '<h3>Užduotys</h3><ul class="kv-list">' + d.goals.map(function (g) { return '<li>' + esc(g.label) + '</li>'; }).join('') + '<li>Pasiek išėjimą</li></ul>' : '') +
      '<div class="kv-row"><button class="kv-btn" data-primary id="b-play">Pradėti</button><button class="kv-btn sec" id="b-map">Žemėlapis</button></div>');
    on('#b-play', closeScreen); on('#b-map', showMap);
  }

  function showCard(id) {
    if (!id || !KV.cards[id]) return;
    mode = 'modal';
    openScreen('<div class="kv-eyebrow">Radai sąvokos kortelę!</div>' + cardHtml(id, true) +
      '<div class="kv-row"><button class="kv-btn" data-primary id="b-ok">Toliau</button></div>');
    on('#b-ok', closeScreen);
  }

  function pause() {
    if (mode !== 'play' || !G) return;
    openScreen('<div class="kv-eyebrow">' + G.def.id + ' · ' + esc(G.def.name) + '</div><h2>Pauzė</h2>' +
      '<div class="kv-row"><button class="kv-btn" data-primary id="b-res">Tęsti</button><button class="kv-btn sec" id="b-re">Pradėti lygį iš naujo</button>' +
      '<button class="kv-btn sec" id="b-map">Žemėlapis</button><button class="kv-btn sec" id="b-fs">Visas ekranas</button></div>');
    on('#b-res', closeScreen);
    on('#b-re', function () { var w = G.wi, l = G.li; closeScreen(); startLevel(w, l); });
    on('#b-map', showMap); on('#b-fs', fullscreen);
  }

  function gameOver() {
    var w = G.wi, l = G.li;
    openScreen('<div class="kv-eyebrow">' + G.def.id + ' lygis</div><h2>Gyvybės baigėsi</h2><p>Nieko tokio – bandyk dar kartą. Dabar jau žinai, kur slypi pavojai.</p>' +
      '<div class="kv-row"><button class="kv-btn" data-primary id="b-re">Bandyti dar kartą</button><button class="kv-btn sec" id="b-map">Žemėlapis</button></div>');
    on('#b-re', function () { closeScreen(); startLevel(w, l); });
    on('#b-map', showMap);
  }

  function complete() {
    var g = G, d = g.def;
    var st = 1 + (g.bitsGot === g.bitsTotal ? 1 : 0) + (!g.damaged && !g.mistakes ? 1 : 0);
    var prev = save.lv[d.id] || {};
    save.lv[d.id] = { done: true, stars: Math.max(st, prev.stars || 0), best: prev.best ? Math.min(prev.best, Math.round(g.time)) : Math.round(g.time) };
    store();
    var last = g.li === g.world.levels.length - 1;
    var why = [];
    why.push('★ lygis įveiktas');
    why.push((g.bitsGot === g.bitsTotal ? '★' : '☆') + ' surinkti visi bitai (' + g.bitsGot + '/' + g.bitsTotal + ')');
    why.push((!g.damaged && !g.mistakes ? '★' : '☆') + ' ' + (g.doors.length ? 'nesusižeista ir be klaidingų vartų' : 'nė karto nesusižeista'));
    var wi = g.wi, li = g.li;
    openScreen('<div class="kv-eyebrow">' + d.id + ' lygis įveiktas</div><h2>' + (last ? 'Pasaulis įveiktas!' : 'Puiku!') + '</h2>' +
      '<div class="kv-big-stars" aria-label="' + st + ' žvaigždutės iš 3">' + stars(st) + '</div>' +
      '<ul class="kv-list">' + why.map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ul>' +
      (d.done ? '<h3>Ką prisiminei</h3><p>' + d.done + '</p>' : '') +
      (last ? '<p><b>' + esc(g.world.name) + '</b> – įveikta! Kiti pasauliai ruošiami.</p>' : '') +
      '<div class="kv-row">' + (!last ? '<button class="kv-btn" data-primary id="b-next">Kitas lygis</button>' : '') +
      '<button class="kv-btn' + (last ? '' : ' sec') + '" id="b-map"' + (last ? ' data-primary' : '') + '>Žemėlapis</button><button class="kv-btn sec" id="b-re">Kartoti</button></div>');
    hud.hidden = true; hideToast();
    on('#b-next', function () { closeScreen(); startLevel(wi, li + 1); });
    on('#b-map', showMap);
    on('#b-re', function () { closeScreen(); startLevel(wi, li); });
  }

  function fullscreen() {
    var el = root;
    if (document.fullscreenElement) { document.exitFullscreen(); return; }
    var req = el.requestFullscreen || el.webkitRequestFullscreen;
    if (!req) return;
    try {
      var pr = req.call(el);
      if (pr && pr.then) pr.then(function () { if (screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(function () {}); }).catch(function () {});
    } catch (e) { /* tuščia */ }
  }

  /* ---------- Įvestis ---------- */
  var KEYMAP = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'jump', KeyW: 'jump', Space: 'jump' };
  function onKey(e, down) {
    if (mode === 'play') {
      if (down && (e.code === 'Escape' || e.code === 'KeyP')) { e.preventDefault(); pause(); return; }
      var kk = KEYMAP[e.code];
      if (kk) {
        e.preventDefault();
        if (kk === 'jump' && down && !keys.jump) jumpPressed = true;
        keys[kk] = down;
      }
    } else if (down && mode === 'modal' && e.code === 'Escape' && G) {
      var res = panel.querySelector('#b-res'); if (res) { e.preventDefault(); res.click(); }
    } else if (!down) {
      var k2 = KEYMAP[e.code]; if (k2) keys[k2] = false;
    }
  }

  function setupTouch() {
    var mark = function () { root.classList.add('touch'); };
    if (window.matchMedia && matchMedia('(pointer: coarse)').matches) mark();
    window.addEventListener('touchstart', mark, { once: true, passive: true });
    touchEl.querySelectorAll('button').forEach(function (b) {
      var kk = b.dataset.k;
      var down = function (e) {
        e.preventDefault();
        if (b.setPointerCapture && e.pointerId != null) { try { b.setPointerCapture(e.pointerId); } catch (er) { /* tuščia */ } }
        if (kk === 'jump' && !keys.jump) jumpPressed = true;
        keys[kk] = true; b.classList.add('on');
      };
      var up = function (e) { e.preventDefault(); keys[kk] = false; b.classList.remove('on'); };
      b.addEventListener('pointerdown', down);
      b.addEventListener('pointerup', up);
      b.addEventListener('pointercancel', up);
      b.addEventListener('lostpointercapture', up);
      b.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    });
  }

  /* ---------- Ciklas ---------- */
  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    var w = Math.max(1, Math.round(stage.clientWidth * dpr)), h = Math.max(1, Math.round(stage.clientHeight * dpr));
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    k = cv.height / (ROWS * T); viewW = cv.width / k;
  }

  var last = 0, acc = 0;
  function frame(ts) {
    var dt = Math.min(0.1, (ts - last) / 1000 || 0); last = ts;
    if (mode === 'play' && G) {
      acc += dt;
      while (acc >= STEP && mode === 'play' && G) { update(STEP); acc -= STEP; }
      if (G) updateHud();
    } else acc = 0;
    draw();
    requestAnimationFrame(frame);
  }

  function boot() {
    root = $('kv'); stage = $('kv-stage'); cv = $('kv-canvas'); ctx = cv.getContext('2d');
    hud = $('kv-hud'); screen = $('kv-screen'); panel = $('kv-panel'); toastEl = $('kv-toast'); toastT = $('kv-toast-t'); touchEl = $('kv-touch');
    cv.tabIndex = -1;
    idleToast();
    readColors();
    if (window.matchMedia) matchMedia('(prefers-color-scheme: dark)').addEventListener('change', readColors);
    resize();
    if (window.ResizeObserver) new ResizeObserver(resize).observe(stage); else window.addEventListener('resize', resize);
    window.addEventListener('keydown', function (e) { onKey(e, true); });
    window.addEventListener('keyup', function (e) { onKey(e, false); });
    window.addEventListener('blur', function () { keys.left = keys.right = keys.jump = false; pause(); });
    document.addEventListener('visibilitychange', function () { if (document.hidden) pause(); });
    $('kv-pause').addEventListener('click', pause);
    setupTouch();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { /* canvas tekstas persipieš kitame kadre */ });
    showTitle();
    requestAnimationFrame(frame);
    if (DEBUG) window.KVD = {
      G: function () { return G; }, save: function () { return save; },
      tp: function (x, y) { G.p.x = x * T + 5; G.p.y = (y + 1) * T - G.p.h; G.p.vx = G.p.vy = 0; snapCamera(); },
      flag: function (f) { G.flags[f] = true; }, start: function (w, l) { closeScreen(); startLevel(w, l); },
      keys: keys, jump: function () { jumpPressed = true; },
      // Sinchroninis modeliavimas testams: sim(sekundės) – sustoja, jei atsidaro langas
      sim: function (sec) { for (var n = 0; n < sec / STEP && mode === 'play' && G; n++) update(STEP); return mode; },
      close: function () { if (mode === 'modal') closeScreen(); }
    };
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else setTimeout(boot, 0);
})();
