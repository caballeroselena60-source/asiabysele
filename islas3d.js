/* islas3d.js · el mundo de islas de Asia by Sele
   WebGL directo, sin librerías: liviano y sin depender de servidores externos.
   Si el navegador no tiene WebGL o la persona pidió "reducir movimiento",
   queda la ilustración fija con las islas clickeables. */
(function () {
  'use strict';
  var root = document.getElementById('inicio');
  if (!root || root.__mundo) return;
  root.__mundo = true;

  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var tags = {};
  Array.prototype.forEach.call(root.querySelectorAll('[data-isla]'), function (a) { tags[a.getAttribute('data-isla')] = a; });
  var logo = root.querySelector('.mundo-logo');
  var KEYS = ['kr', 'jp', 'cn', 'ti'];

  /* ---------- navegación: lo mismo que hacían los botones de la portada ---------- */
  function irA(k) {
    var dest = { kr: 'corea', jp: 'japon', cn: 'china', ti: 'asia-en-argentina' }[k] || 'corea';
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        var el = document.getElementById(dest);
        if (!el) return;
        el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
        // las secciones se dibujan al llegar y pueden cambiar de alto: corrijo el destino
        var tocado = false, mano = function () { tocado = true; };
        window.addEventListener('wheel', mano, { once: true, passive: true }); window.addEventListener('touchstart', mano, { once: true, passive: true });
        [700, 1300, 2000].forEach(function (ms) {
          setTimeout(function () { if (tocado) return; var top = el.getBoundingClientRect().top; if (Math.abs(top - 80) > 60) el.scrollIntoView({ behavior: ms < 2000 && !reduce ? 'smooth' : 'auto', block: 'start' }); }, ms);
        });
      });
    });
  }
  var mundo = null; // se llena si arranca el 3D
  KEYS.forEach(function (k) {
    var a = tags[k]; if (!a) return;
    a.addEventListener('click', function (e) {
      e.preventDefault();
      if (mundo) mundo.volar(k); else irA(k);
    });
    a.addEventListener('mouseenter', function () { if (mundo) mundo.hover(k, true); });
    a.addEventListener('mouseleave', function () { if (mundo) mundo.hover(null, true); });
    a.addEventListener('focus', function () { if (mundo) mundo.hover(k, true); });
    a.addEventListener('blur', function () { if (mundo) mundo.hover(null, true); });
  });

  function fijo() { root.classList.add('mundo-fijo'); root.classList.remove('mundo-cargando'); }
  if (reduce) { fijo(); return; }

  var canvas = document.createElement('canvas');
  canvas.className = 'mundo-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  var gl = null;
  try {
    gl = canvas.getContext('webgl', { antialias: true, alpha: true, premultipliedAlpha: true, powerPreference: 'low-power' }) ||
         canvas.getContext('experimental-webgl');
  } catch (e) { gl = null; }
  if (!gl) { fijo(); return; }

  /* ---------- matemática mínima (matrices en columnas, como WebGL) ---------- */
  function persp(fovy, asp, n, f) {
    var t = 1 / Math.tan(fovy / 2), nf = 1 / (n - f);
    return [t / asp, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) * nf, -1, 0, 0, 2 * f * n * nf, 0];
  }
  function lookAt(e, c) {
    var zx = e[0] - c[0], zy = e[1] - c[1], zz = e[2] - c[2], l = Math.hypot(zx, zy, zz);
    zx /= l; zy /= l; zz /= l;
    var xx = zz, xy = 0, xz = -zx; l = Math.hypot(xx, xz); xx /= l; xz /= l; // up = (0,1,0)
    var yx = zy * xz - zz * xy, yy = zz * xx - zx * xz, yz = zx * xy - zy * xx;
    return [xx, yx, zx, 0, xy, yy, zy, 0, xz, yz, zz, 0,
      -(xx * e[0] + xy * e[1] + xz * e[2]), -(yx * e[0] + yy * e[1] + yz * e[2]), -(zx * e[0] + zy * e[1] + zz * e[2]), 1];
  }
  function mul(a, b) {
    var o = new Array(16);
    for (var c = 0; c < 4; c++) for (var r = 0; r < 4; r++) {
      o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
    }
    return o;
  }
  function proj(m, x, y, z) {
    var cx = m[0] * x + m[4] * y + m[8] * z + m[12], cy = m[1] * x + m[5] * y + m[9] * z + m[13],
        cw = m[3] * x + m[7] * y + m[11] * z + m[15];
    return [cx / cw, cy / cw, cw];
  }
  function hex(h) { var n = parseInt(h.slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; }
  function rng(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; var t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  /* ---------- constructor de mallas low-poly ---------- */
  function Malla(seed) { this.v = []; this.st = [{ m: [1, 0, 0, 0, 1, 0, 0, 0, 1], t: [0, 0, 0] }]; this.r = rng(seed || 7); }
  Malla.prototype.push = function (x, y, z, ry, rx) {
    var cur = this.st[this.st.length - 1], cy = Math.cos(ry || 0), sy = Math.sin(ry || 0), cx = Math.cos(rx || 0), sx = Math.sin(rx || 0);
    // R = Ry * Rx (filas)
    var R = [cy, sy * sx, sy * cx, 0, cx, -sx, -sy, cy * sx, cy * cx];
    var m = cur.m, n = [];
    for (var i = 0; i < 3; i++) for (var j = 0; j < 3; j++) n[i * 3 + j] = m[i * 3] * R[j] + m[i * 3 + 1] * R[3 + j] + m[i * 3 + 2] * R[6 + j];
    this.st.push({ m: n, t: this.xp([x, y, z]) });
    return this;
  };
  Malla.prototype.pop = function () { this.st.pop(); return this; };
  Malla.prototype.xp = function (p) {
    var f = this.st[this.st.length - 1], m = f.m;
    return [m[0] * p[0] + m[1] * p[1] + m[2] * p[2] + f.t[0], m[3] * p[0] + m[4] * p[1] + m[5] * p[2] + f.t[1], m[6] * p[0] + m[7] * p[1] + m[8] * p[2] + f.t[2]];
  };
  Malla.prototype.xn = function (n) {
    var m = this.st[this.st.length - 1].m, x = m[0] * n[0] + m[1] * n[1] + m[2] * n[2], y = m[3] * n[0] + m[4] * n[1] + m[5] * n[2], z = m[6] * n[0] + m[7] * n[1] + m[8] * n[2], l = Math.hypot(x, y, z) || 1;
    return [x / l, y / l, z / l];
  };
  Malla.prototype.tri = function (a, b, c, col, e, ctr, ns) {
    var self = this;
    if (ns) ns = ns.map(function (n) { return self.xn(n); });
    a = this.xp(a); b = this.xp(b); c = this.xp(c);
    var ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    var nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = Math.hypot(nx, ny, nz) || 1;
    nx /= l; ny /= l; nz /= l;
    if (ctr) {
      var q = this.xp(ctr), mx = (a[0] + b[0] + c[0]) / 3 - q[0], my = (a[1] + b[1] + c[1]) / 3 - q[1], mz = (a[2] + b[2] + c[2]) / 3 - q[2];
      if (nx * mx + ny * my + nz * mz < 0) { nx = -nx; ny = -ny; nz = -nz; }
    }
    var k = 1 - (this.j == null ? 0.07 : this.j) / 2 + this.r() * (this.j == null ? 0.07 : this.j), em = e || 0, v = this.v, mt = this.mat || 0;
    [a, b, c].forEach(function (p, i) {
      var n = ns ? ns[i] : [nx, ny, nz], ao = 1;
      // oclusión: lo que toca el suelo se oscurece un poco, como en la realidad
      if (n[1] < 0.6 && p[1] > -0.05 && p[1] < 0.45) ao = 0.72 + 0.28 * Math.max(0, p[1]) / 0.45;
      v.push(p[0], p[1], p[2], n[0], n[1], n[2], col[0] * k * ao, col[1] * k * ao, col[2] * k * ao, em, mt);
    });
  };
  function con(m, mt, fn) { var pm = m.mat; m.mat = mt; fn(); m.mat = pm; }
  Malla.prototype.quad = function (a, b, c, d, col, e, ctr) { this.tri(a, b, c, col, e, ctr); this.tri(a, c, d, col, e, ctr); };
  Malla.prototype.frustum = function (x, y, z, bw, bd, tw, td, h, col, e) {
    col = hex(col);
    var B = [[x - bw / 2, y, z - bd / 2], [x + bw / 2, y, z - bd / 2], [x + bw / 2, y, z + bd / 2], [x - bw / 2, y, z + bd / 2]];
    var T = [[x - tw / 2, y + h, z - td / 2], [x + tw / 2, y + h, z - td / 2], [x + tw / 2, y + h, z + td / 2], [x - tw / 2, y + h, z + td / 2]];
    var c = [x, y + h * 0.45, z];
    for (var i = 0; i < 4; i++) { var j = (i + 1) % 4; this.quad(B[i], B[j], T[j], T[i], col, e, c); }
    this.quad(T[0], T[1], T[2], T[3], col, e, c); this.quad(B[0], B[1], B[2], B[3], col, e, c);
  };
  Malla.prototype.box = function (x, y, z, w, h, d, col, e) { this.frustum(x, y, z, w, d, w, d, h, col, e); };
  Malla.prototype.cyl = function (x, y, z, rb, rt, h, seg, col, e, rad) {
    col = hex(col);
    var c = [x, y + h / 2, z], P = [], Q = [];
    for (var i = 0; i < seg; i++) {
      var a = i / seg * Math.PI * 2, k = rad ? rad[i] : 1;
      P.push([x + Math.cos(a) * rb * k, y, z + Math.sin(a) * rb * k]);
      Q.push([x + Math.cos(a) * rt * k, y + h, z + Math.sin(a) * rt * k]);
    }
    for (i = 0; i < seg; i++) {
      var j = (i + 1) % seg;
      if (rt > 0) this.quad(P[i], P[j], Q[j], Q[i], col, e, c); else this.tri(P[i], P[j], [x, y + h, z], col, e, c);
      this.tri([x, y, z], P[i], P[j], col, e, [x, y + 1, z]);
      if (rt > 0) this.tri([x, y + h, z], Q[i], Q[j], col, e, [x, y, z]);
    }
  };
  var ICO = (function () {
    var t = (1 + Math.sqrt(5)) / 2, V = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]];
    var F = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
    V = V.map(function (p) { var l = Math.hypot(p[0], p[1], p[2]); return [p[0] / l, p[1] / l, p[2] / l]; });
    var cache = {}, F2 = [];
    function mid(a, b) {
      var key = a < b ? a + '_' + b : b + '_' + a; if (cache[key] != null) return cache[key];
      var p = [(V[a][0] + V[b][0]) / 2, (V[a][1] + V[b][1]) / 2, (V[a][2] + V[b][2]) / 2], l = Math.hypot(p[0], p[1], p[2]);
      V.push([p[0] / l, p[1] / l, p[2] / l]); return (cache[key] = V.length - 1);
    }
    F.forEach(function (f) { var a = mid(f[0], f[1]), b = mid(f[1], f[2]), c = mid(f[2], f[0]); F2.push([f[0], a, c], [f[1], b, a], [f[2], c, b], [a, b, c]); });
    return { V: V, F: F2, F0: F };
  })();
  Malla.prototype.bola = function (x, y, z, r, col, e, sx, sy, sz, jit) {
    col = hex(col); sx = sx || 1; sy = sy || 1; sz = sz || 1; jit = jit == null ? 0.12 : jit;
    var self = this, J = ICO.V.map(function () { return 1 + (self.r() - 0.5) * jit; });
    var P = ICO.V.map(function (p, i) { return [x + p[0] * r * sx * J[i], y + p[1] * r * sy * J[i], z + p[2] * r * sz * J[i]]; });
    var N = P.map(function (q) { return [(q[0] - x) / (sx * sx), (q[1] - y) / (sy * sy), (q[2] - z) / (sz * sz)]; });
    ICO.F.forEach(function (f) { self.tri(P[f[0]], P[f[1]], P[f[2]], col, e, [x, y, z], [N[f[0]], N[f[1]], N[f[2]]]); });
  };

  /* ---------- piezas del mundo ---------- */
  Malla.prototype.bolita = function (x, y, z, r, col, e, sx, sy, sz) { // icosaedro simple para detalles chicos
    col = hex(col); sx = sx || 1; sy = sy || 1; sz = sz || 1;
    var self = this, P = ICO.V.slice(0, 12).map(function (p) { return [x + p[0] * r * sx, y + p[1] * r * sy, z + p[2] * r * sz]; });
    ICO.F0.forEach(function (f) { self.tri(P[f[0]], P[f[1]], P[f[2]], col, e, [x, y, z]); });
  };
  Malla.prototype.luna = function (R, S, th, seg, col) { // muro cuadrado con agujero redondo (puerta luna), plano local x-y
    col = hex(col); var f = th / 2;
    for (var i = 0; i < seg; i++) {
      var t0 = i / seg * Math.PI * 2, t1 = (i + 1) / seg * Math.PI * 2, c0 = Math.cos(t0), s0 = Math.sin(t0), c1 = Math.cos(t1), s1 = Math.sin(t1);
      var k0 = S / Math.max(Math.abs(c0), Math.abs(s0)), k1 = S / Math.max(Math.abs(c1), Math.abs(s1));
      var n0 = [c0 * R, s0 * R], n1 = [c1 * R, s1 * R], o0 = [c0 * k0, s0 * k0], o1 = [c1 * k1, s1 * k1];
      this.quad([o0[0], o0[1], f], [o1[0], o1[1], f], [n1[0], n1[1], f], [n0[0], n0[1], f], col, 0, [0, 0, -9]);
      this.quad([o0[0], o0[1], -f], [o1[0], o1[1], -f], [n1[0], n1[1], -f], [n0[0], n0[1], -f], col, 0, [0, 0, 9]);
      this.quad([n0[0], n0[1], f], [n1[0], n1[1], f], [n1[0], n1[1], -f], [n0[0], n0[1], -f], col, 0, [(c0 + c1) * 9, (s0 + s1) * 9, 0]);
    }
  };
  function radios(R, seed, n) {
    var a = [], r = rng(seed), p1 = r() * 6, p2 = r() * 6, p3 = r() * 6;
    for (var i = 0; i < n; i++) { var t = i / n * Math.PI * 2; a.push(1 + 0.055 * Math.sin(3 * t + p1) + 0.035 * Math.sin(5 * t + p2) + 0.02 * Math.sin(7 * t + p3)); }
    return a;
  }
  // isla: acantilado con vetas, playa de arena, pasto con borde suave y rocas en la orilla
  function base(m, R, seed) {
    var N = 40, rad = radios(R, seed, N), r = rng(seed * 3 + 1);
    var g = rad.map(function (k) { return k * 0.985; });
    con(m, 2, function () {
      m.cyl(0, -1.3, 0, R * 0.84, R * 0.97, 1.12, N, '#DCD3DE', 0, rad);
      m.cyl(0, -0.62, 0, R * 0.95, R * 0.985, 0.16, N, '#CBBFD0', 0, rad);
      for (var i = 0; i < 12; i++) {
        var a = r() * Math.PI * 2, k = rad[Math.floor(a / (Math.PI * 2) * N) % N], d = R * k * (0.97 + r() * 0.06), s = 0.1 + r() * 0.18;
        m.bolita(Math.cos(a) * d, -0.22, Math.sin(a) * d, s, r() > 0.5 ? '#C4B9C9' : '#D3CAD6', 0, 1.3, 0.75, 1.1);
      }
    });
    con(m, 3, function () { m.cyl(0, -0.18, 0, R, R, 0.12, N, '#F2E3CF', 0.04, rad); });
    con(m, 1, function () {
      m.cyl(0, -0.06, 0, R * 0.9, R * 0.885, 0.06, N, '#9CB98C', 0, g);
      m.j = 0.03;
      m.cyl(0, -0.005, 0, R * 0.885, R * 0.885, 0.005, N, '#AACA9A', 0, g);
      m.j = null;
    });
  }
  // sendero de piedras planas hacia el puente
  function camino(m, ang, R) {
    var c = Math.cos(ang), s = Math.sin(ang), px = -s, pz = c, r = rng(Math.round(ang * 100) + 5);
    for (var d = R * 0.22, i = 0; d < R * 0.95; d += 0.3, i++) {
      var o = (i % 2 ? 0.09 : -0.09) + (r() - 0.5) * 0.05;
      con(m, 7, function () { m.cyl(c * d + px * o, 0, s * d + pz * o, 0.13, 0.12, 0.035, 7, '#E9E2E4'); });
    }
  }
  // decoración del pasto: flores, matas y arbustos, evitando edificios y el sendero
  function adornar(m, R, ang, libre, seed, flores) {
    var r = rng(seed), c = Math.cos(ang), s = Math.sin(ang), puestos = 0;
    flores = flores || ['#F7C9D8', '#FFFFFF', '#E3D2F5', '#FFE7A8'];
    for (var i = 0; i < 320 && puestos < 62; i++) {
      var a = r() * Math.PI * 2, d = Math.sqrt(r()) * R * 0.84, x = Math.cos(a) * d, z = Math.sin(a) * d;
      var along = x * c + z * s, perp = Math.abs(-x * s + z * c);
      if (along > R * 0.15 && perp < 0.42) continue;
      if (libre.some(function (q) { return Math.hypot(x - q[0], z - q[1]) < q[2]; })) continue;
      var t = r();
      if (t < 0.35) { // ramito de flores
        for (var j = 0; j < 3; j++) m.bolita(x + (r() - 0.5) * 0.18, 0.05, z + (r() - 0.5) * 0.18, 0.045, flores[Math.floor(r() * flores.length)], 0.15);
        m.bolita(x, 0.02, z, 0.08, '#A7C49C', 0, 1.3, 0.5, 1.3);
      } else if (t < 0.85) { // mata de pasto
        for (j = 0; j < 5; j++) con(m, 1, function () { m.cyl(x + (r() - 0.5) * 0.16, 0, z + (r() - 0.5) * 0.16, 0.03, 0, 0.12 + r() * 0.1, 4, r() > 0.5 ? '#8FB07E' : '#A2C08F'); });
      } else { // arbusto
        con(m, 6, function () { m.bola(x, 0.08, z, 0.17 + r() * 0.08, r() > 0.5 ? '#94B884' : '#A3C393', 0, 1.15, 0.75, 1.1, 0.25); });
      }
      libre.push([x, z, 0.28]); puestos++;
    }
  }
  function arbol(m, x, z, s, tipo) {
    var cols = tipo === 'rojo' ? ['#D9969A', '#E4AAAD', '#CE8A8F'] : tipo === 'verde' ? ['#94B884', '#A3C393', '#88AD79'] : ['#F4C3D3', '#F8D3DF', '#EDB6C8'];
    con(m, 5, function () {
      m.cyl(x, 0, z, 0.075 * s, 0.05 * s, 0.6 * s, 7, '#7E6668');
      m.push(x, 0.5 * s, z, 0.6, 0.5); m.cyl(0, 0, 0, 0.03 * s, 0.02 * s, 0.32 * s, 5, '#7E6668'); m.pop();
      m.push(x, 0.45 * s, z, 3.4, 0.55); m.cyl(0, 0, 0, 0.03 * s, 0.02 * s, 0.3 * s, 5, '#7E6668'); m.pop();
    });
    con(m, 6, function () {
      m.bola(x, 0.82 * s, z, 0.4 * s, cols[0], 0.04, 1, 0.9, 1, 0.2);
      m.bola(x + 0.27 * s, 0.68 * s, z + 0.1 * s, 0.28 * s, cols[1], 0.04, 1, 0.9, 1, 0.2);
      m.bola(x - 0.25 * s, 0.7 * s, z - 0.12 * s, 0.3 * s, cols[2], 0.04, 1, 0.9, 1, 0.2);
      m.bola(x + 0.04 * s, 1.06 * s, z - 0.05 * s, 0.26 * s, cols[1], 0.04, 1, 0.9, 1, 0.2);
      m.bola(x - 0.12 * s, 0.9 * s, z + 0.24 * s, 0.24 * s, cols[2], 0.04, 1, 0.9, 1, 0.2);
      m.bola(x + 0.2 * s, 0.92 * s, z - 0.22 * s, 0.22 * s, cols[0], 0.04, 1, 0.9, 1, 0.2);
      m.bola(x - 0.3 * s, 0.98 * s, z + 0.02 * s, 0.18 * s, cols[1], 0.04, 1, 0.9, 1, 0.2);
    });
    if (tipo !== 'verde') for (var i = 0; i < 4; i++) m.bolita(x + Math.cos(i * 1.9) * 0.35 * s, 0.01, z + Math.sin(i * 1.9) * 0.3 * s, 0.04, cols[1], 0.1, 1, 0.3, 1); // pétalos caídos
  }
  function pino(m, x, z, s) {
    con(m, 5, function () { m.cyl(x, 0, z, 0.07 * s, 0.05 * s, 0.5 * s, 6, '#7E6668'); });
    con(m, 6, function () {
      m.cyl(x, 0.3 * s, z, 0.48 * s, 0, 0.5 * s, 9, '#7EA477');
      m.cyl(x, 0.55 * s, z, 0.4 * s, 0, 0.48 * s, 9, '#87AC7F');
      m.cyl(x, 0.8 * s, z, 0.31 * s, 0, 0.44 * s, 9, '#91B588');
      m.cyl(x, 1.04 * s, z, 0.2 * s, 0, 0.36 * s, 9, '#9BBC91');
    });
  }
  function farol(m, x, z) {
    m.box(x, 0, z, 0.05, 0.32, 0.05, '#EDE6F0');
    m.box(x, 0.32, z, 0.13, 0.15, 0.13, '#FFEBCC', 0.7);
    m.frustum(x, 0.47, z, 0.17, 0.17, 0.04, 0.04, 0.07, '#5E5266');
  }
  function toro(m, x, z) { // linterna de piedra japonesa
    m.cyl(x, 0, z, 0.13, 0.1, 0.06, 6, '#D9D2DC');
    m.cyl(x, 0.06, z, 0.045, 0.045, 0.3, 6, '#D9D2DC');
    m.box(x, 0.36, z, 0.17, 0.04, 0.17, '#D9D2DC');
    m.box(x, 0.4, z, 0.13, 0.13, 0.13, '#FFE6C2', 0.75);
    m.frustum(x, 0.53, z, 0.26, 0.26, 0.05, 0.05, 0.1, '#CFC7D3');
    m.bolita(x, 0.66, z, 0.035, '#CFC7D3');
  }
  function faroles(m, R, angs) { angs.forEach(function (a) { farol(m, Math.cos(a) * R * 0.8, Math.sin(a) * R * 0.8); }); }
  // techo asiático con alero y puntas levantadas
  function techo(m, x, y, z, w, d, h, col, ry) {
    var pm = m.mat; m.mat = 4;
    m.push(x, y, z, ry || 0);
    m.frustum(0, 0, 0, w, d, w * 0.95, d * 0.9, h * 0.12, col);
    m.frustum(0, h * 0.12, 0, w * 0.95, d * 0.9, w * 0.6, d * 0.22, h * 0.88, col);
    m.box(0, h * 0.96, 0, w * 0.68, h * 0.12, d * 0.16, '#4E5262');
    [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(function (q) {
      m.push(q[0] * w * 0.47, h * 0.04, q[1] * d * 0.44, Math.atan2(q[0] * w, q[1] * d), 1.15);
      m.cyl(0, 0, 0, 0.035 + w * 0.012, 0, 0.12 + w * 0.035, 5, col);
      m.pop();
    });
    m.pop();
    m.mat = pm;
  }
  function pagoda(m, x, z, pisos, w, pared, teja, ry) {
    m.push(x, 0, z, ry || 0);
    m.box(0, 0, 0, w * 1.15, 0.1, w * 1.15, '#E2DAE2');
    var y = 0.1;
    for (var i = 0; i < pisos; i++) {
      var k = 1 - i * 0.14, ww = w * k, hh = 0.36 - i * 0.02;
      m.box(0, y, 0, ww, hh, ww, pared);
      m.box(0, y + 0.06, ww / 2 + 0.005, ww * 0.42, hh * 0.55, 0.02, '#FFEBD2', 0.4);
      techo(m, 0, y + hh, 0, ww * 1.36, ww * 1.36, 0.17, teja);
      y += hh + 0.15;
    }
    m.cyl(0, y, 0, 0.03, 0.02, 0.4, 5, '#D9C08A', 0.2);
    [0.1, 0.2, 0.3].forEach(function (t) { m.bolita(0, y + t, 0, 0.05, '#D9C08A', 0.25, 1, 0.4, 1); });
    m.pop();
  }
  function farolRojo(m, x, y, z, s) {
    s = s || 1;
    m.cyl(x, y + 0.11 * s, z, 0.05 * s, 0.05 * s, 0.025 * s, 6, '#C9A15E');
    m.bola(x, y, z, 0.1 * s, '#EF8F86', 0.45, 1, 1.15, 1, 0.02);
    m.cyl(x, y - 0.13 * s, z, 0.05 * s, 0.05 * s, 0.025 * s, 6, '#C9A15E');
  }
  function guirnalda(m, a, b, n, col, colsF) { // cuerda con lucecitas o faroles colgando
    for (var i = 1; i < n; i++) {
      var t = i / n, x = a[0] + (b[0] - a[0]) * t, z = a[2] + (b[2] - a[2]) * t, y = a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * 0.18;
      if (colsF === 'rojo') farolRojo(m, x, y - 0.12, z, 0.75); else m.bolita(x, y, z, 0.04, colsF[i % colsF.length], 0.9);
    }
    var segs = 10;
    for (i = 0; i < segs; i++) {
      var t0 = i / segs, t1 = (i + 1) / segs, p = function (t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * 0.18, a[2] + (b[2] - a[2]) * t]; };
      var A = p(t0), B = p(t1);
      m.quad([A[0], A[1], A[2]], [B[0], B[1], B[2]], [B[0], B[1] - 0.015, B[2]], [A[0], A[1] - 0.015, A[2]], hex(col), 0, [A[0], A[1] - 5, A[2] + 0.01]);
    }
  }

  function islaCorea() {
    var m = new Malla(11), A = Math.PI / 4; base(m, 3, 3); camino(m, A, 3);
    // hanok: base de piedra, galería con columnas, paredes de papel, techo curvo
    m.push(-0.45, 0, -1.0, 0.1);
    m.box(0, 0, 0, 2.1, 0.16, 1.35, '#DCD4DC');
    m.box(0, 0.16, 0, 2.0, 0.05, 1.25, '#E3CBB9');
    m.box(0, 0.21, -0.18, 1.6, 0.6, 0.75, '#FBF5EC');
    for (var i = 0; i < 4; i++) {
      m.box(-0.6 + i * 0.4, 0.3, 0.2, 0.3, 0.4, 0.02, '#FFF1DA', 0.4);
      m.box(-0.6 + i * 0.4, 0.3, 0.215, 0.3, 0.02, 0.01, '#A36B66'); m.box(-0.6 + i * 0.4, 0.5, 0.215, 0.3, 0.02, 0.01, '#A36B66');
      m.box(-0.6 + i * 0.4, 0.3, 0.215, 0.02, 0.4, 0.01, '#A36B66');
    }
    con(m, 5, function () { [-0.95, -0.32, 0.32, 0.95].forEach(function (x) { m.cyl(x, 0.21, 0.5, 0.05, 0.045, 0.62, 6, '#A36B66'); m.cyl(x, 0.21, -0.55, 0.05, 0.045, 0.62, 6, '#A36B66'); }); });
    m.box(0, 0.8, 0.5, 2.0, 0.07, 0.07, '#5E8C8A', 0.1); m.box(0, 0.8, -0.55, 2.0, 0.07, 0.07, '#5E8C8A', 0.1);
    techo(m, 0, 0.86, 0, 2.55, 1.75, 0.5, '#6B6F84');
    m.box(0.55, 0.05, 0.72, 0.5, 0.1, 0.18, '#DCD4DC');
    m.pop();
    // jangdokdae: tinajas de barro sobre una plataforma de piedra
    m.box(-1.75, 0, 0.55, 0.85, 0.08, 0.6, '#DCD4DC');
    [[-2.0, 0.42, 0.13], [-1.72, 0.4, 0.15], [-1.47, 0.45, 0.11], [-1.88, 0.7, 0.12], [-1.58, 0.72, 0.13]].forEach(function (p) {
      m.bola(p[0], 0.08 + p[2] * 0.9, p[1], p[2], '#A8786D', 0, 1, 0.95, 1, 0.04);
      m.cyl(p[0], 0.08 + p[2] * 1.75, p[1], p[2] * 0.55, p[2] * 0.4, 0.04, 8, '#93665C');
    });
    // colina con la torre de Seúl
    con(m, 1, function () { m.bola(1.35, -0.05, -1.55, 0.85, '#A2C292', 0, 1, 0.5, 0.95, 0.15); });
    m.cyl(1.35, 0.3, -1.55, 0.12, 0.08, 0.15, 8, '#E9E3EE');
    m.cyl(1.35, 0.45, -1.55, 0.05, 0.04, 0.9, 8, '#F3EFF6');
    m.cyl(1.35, 1.22, -1.55, 0.13, 0.15, 0.12, 10, '#EDE7F2');
    m.cyl(1.35, 1.34, -1.55, 0.1, 0.06, 0.08, 10, '#FFE7C9', 0.6);
    m.cyl(1.35, 1.42, -1.55, 0.02, 0.008, 0.38, 5, '#F3EFF6');
    m.bolita(1.35, 1.82, -1.55, 0.03, '#F3A3A8', 0.9);
    // escenario k-pop chiquito con arco de luces
    m.push(1.75, 0, 0.0, -0.75);
    m.box(0, 0, 0, 1.15, 0.16, 0.8, '#D9CFEA');
    m.box(0, 0.16, -0.36, 1.15, 0.5, 0.06, '#C7B8E8');
    m.box(0, 0.24, -0.32, 0.9, 0.34, 0.02, '#F9D6EA', 0.3);
    [-0.25, 0, 0.25].forEach(function (x) { m.bolita(x, 0.41, -0.3, 0.05, '#FFFFFF', 0.6, 1, 1, 0.3); });
    m.box(-0.62, 0, 0.36, 0.05, 0.95, 0.05, '#F4F1F6'); m.box(0.62, 0, 0.36, 0.05, 0.95, 0.05, '#F4F1F6'); m.box(0, 0.93, 0.36, 1.3, 0.05, 0.05, '#F4F1F6');
    [-0.4, 0, 0.4].forEach(function (x, j) { m.bolita(x, 0.88, 0.36, 0.05, ['#F7C9D8', '#E3D2F5', '#C9E2F7'][j], 1); });
    m.box(-0.48, 0.16, 0.22, 0.18, 0.26, 0.16, '#6E6680'); m.box(0.48, 0.16, 0.22, 0.18, 0.26, 0.16, '#6E6680');
    m.pop();
    pino(m, -2.1, -0.5, 1.05); pino(m, -1.0, 1.75, 0.85);
    arbol(m, 0.1, 1.75, 0.8);
    faroles(m, 3, [A + 0.32, A - 0.32]);
    adornar(m, 3, A, [[-0.45, -1.0, 1.45], [-1.75, 0.55, 0.6], [1.35, -1.55, 0.95], [1.75, 0, 0.85], [-2.1, -0.5, 0.5], [-1.0, 1.75, 0.45], [0.1, 1.75, 0.5]], 101, ['#F6B8CE', '#FFFFFF', '#E3D2F5', '#F7A9C0']);
    return m;
  }

  function islaJapon() {
    var m = new Malla(23), A = Math.PI * 3 / 4, i, t, y; base(m, 3, 9); camino(m, A, 3);
    // monte Fuji en miniatura
    con(m, 2, function () { m.cyl(-1.45, -0.02, -1.75, 1.0, 0, 1.05, 14, '#ADA9CE'); });
    m.cyl(-1.45, 0.62, -1.75, 0.4, 0, 0.42, 10, '#FFFFFF', 0.25);
    // torii sobre el sendero
    m.push(-1.05, 0, 1.05, -Math.PI / 4);
    m.cyl(-0.5, 0, 0, 0.075, 0.06, 1.12, 8, '#E07A6C'); m.cyl(0.5, 0, 0, 0.075, 0.06, 1.12, 8, '#E07A6C');
    m.cyl(-0.5, 0, 0, 0.1, 0.1, 0.08, 8, '#4F4A52'); m.cyl(0.5, 0, 0, 0.1, 0.1, 0.08, 8, '#4F4A52');
    m.box(0, 0.86, 0, 1.2, 0.06, 0.08, '#E07A6C');
    m.box(0, 1.03, 0, 1.42, 0.08, 0.13, '#E07A6C');
    m.frustum(0, 1.1, 0, 1.56, 0.17, 1.72, 0.19, 0.07, '#4F4A52');
    m.box(0, 0.89, 0, 0.12, 0.16, 0.09, '#4F4A52');
    m.pop();
    toro(m, -0.55, 1.45); toro(m, -1.45, 0.55);
    // santuario
    m.push(0.05, 0, -1.15, 0.08);
    m.box(0, 0, 0, 1.55, 0.12, 1.05, '#DCD4DC');
    m.box(0, 0.12, -0.05, 1.3, 0.55, 0.8, '#FBF5EC');
    [-0.42, 0, 0.42].forEach(function (x) { m.box(x, 0.18, 0.36, 0.36, 0.42, 0.02, '#FFF1DA', 0.45); m.box(x, 0.38, 0.375, 0.36, 0.02, 0.01, '#B8867A'); m.box(x, 0.18, 0.375, 0.02, 0.42, 0.01, '#B8867A'); });
    [-0.6, 0.6].forEach(function (x) { m.cyl(x, 0.12, 0.42, 0.045, 0.04, 0.58, 6, '#E07A6C'); });
    techo(m, 0, 0.66, -0.05, 1.85, 1.3, 0.42, '#6A6876');
    m.box(0, 0.12, 0.62, 0.7, 0.05, 0.25, '#DCD4DC');
    m.pop();
    // pagoda de tres pisos
    pagoda(m, 1.55, -0.85, 3, 0.62, '#FBF5EC', '#6A6876', -0.2);
    // estanque con puente arqueado y koi
    m.cyl(1.25, -0.03, 1.05, 0.78, 0.74, 0.035, 16, '#E9E1EC');
    m.cyl(1.25, -0.005, 1.05, 0.7, 0.7, 0.01, 16, '#B7C9F2', 0.1);
    [[1.0, 0.82, 0.4], [1.5, 1.32, 2.2], [1.05, 1.32, 4.1]].forEach(function (p, j) { m.push(p[0], 0.02, p[1], p[2]); m.bolita(0, 0, 0, 0.06, j === 1 ? '#FFFFFF' : '#F4A57E', 0.35, 1.8, 0.4, 0.8); m.pop(); });
    [[1.6, 0.75], [0.85, 1.25], [1.55, 1.45]].forEach(function (p) { m.cyl(p[0], 0.01, p[1], 0.11, 0.11, 0.01, 7, '#A7C49C'); });
    m.push(1.25, 0, 1.05, 0.5);
    for (i = 0; i < 9; i++) { var t = i / 8, y = Math.sin(t * Math.PI) * 0.22; m.box(-0.82 + t * 1.64, 0.02 + y, 0, 0.21, 0.05, 0.3, '#E07A6C'); }
    for (i = 0; i <= 8; i += 2) { t = i / 8; y = Math.sin(t * Math.PI) * 0.22; m.box(-0.82 + t * 1.64, 0.02 + y, 0.15, 0.03, 0.18, 0.03, '#E07A6C'); m.box(-0.82 + t * 1.64, 0.02 + y, -0.15, 0.03, 0.18, 0.03, '#E07A6C'); }
    m.pop();
    // cerco de bambú
    for (i = 0; i < 7; i++) m.cyl(2.05 + Math.cos(i * 0.12) * 0.1, 0, -0.05 + i * 0.12, 0.025, 0.025, 0.32, 5, '#C9D39A');
    m.box(2.06, 0.2, 0.31, 0.03, 0.03, 0.82, '#B8C389');
    arbol(m, -2.15, -0.1, 1.05); arbol(m, 0.45, 2.05, 0.85); arbol(m, 2.35, -1.6, 0.75);
    adornar(m, 3, A, [[-1.45, -1.75, 1.1], [-1.05, 1.05, 0.75], [0.05, -1.15, 1.15], [1.55, -0.85, 0.75], [1.25, 1.05, 0.95], [2.08, 0.3, 0.45], [-2.15, -0.1, 0.5], [0.45, 2.05, 0.45], [2.35, -1.6, 0.4], [-0.55, 1.45, 0.3], [-1.45, 0.55, 0.3]], 202);
    return m;
  }

  function islaChina() {
    var m = new Malla(37), A = -Math.PI / 4; base(m, 3, 17); camino(m, A, 3);
    // pagoda alta de cinco pisos
    pagoda(m, -1.15, -1.05, 5, 0.7, '#F6E7E2', '#6C7A76', 0.25);
    // puerta luna con muro blanco y teja
    m.push(1.15, 0, -1.15, -Math.PI / 4);
    m.push(0, 0.55, 0); m.luna(0.44, 0.6, 0.16, 28, '#FBF3EE'); m.pop();
    m.box(-0.88, 0, 0, 0.56, 1.15, 0.16, '#FBF3EE'); m.box(0.88, 0, 0, 0.56, 1.15, 0.16, '#FBF3EE');
    m.frustum(0, 1.13, 0, 2.4, 0.34, 2.2, 0.06, 0.13, '#6C7A76');
    m.box(0, 1.05, 0.085, 2.25, 0.05, 0.01, '#D9C08A', 0.2);
    m.pop();
    // pabellón octogonal junto al agua
    m.cyl(0.75, -0.03, 1.15, 0.85, 0.8, 0.035, 14, '#E9E1EC');
    m.cyl(0.75, -0.005, 1.15, 0.76, 0.76, 0.01, 14, '#B7C9F2', 0.1);
    m.cyl(0.75, 0, 0.95, 0.42, 0.42, 0.12, 8, '#E2DCE0');
    for (var i = 0; i < 8; i++) { var a = i / 8 * Math.PI * 2; m.cyl(0.75 + Math.cos(a) * 0.34, 0.12, 0.95 + Math.sin(a) * 0.34, 0.03, 0.03, 0.5, 5, '#C9605A'); }
    m.cyl(0.75, 0.6, 0.95, 0.56, 0.12, 0.28, 8, '#6C7A76');
    m.cyl(0.75, 0.88, 0.95, 0.04, 0, 0.16, 5, '#D9C08A', 0.2);
    for (i = 0; i < 8; i++) { a = i / 8 * Math.PI * 2; m.push(0.75 + Math.cos(a) * 0.52, 0.6, 0.95 + Math.sin(a) * 0.52, Math.atan2(Math.cos(a), Math.sin(a)), 0.95); m.cyl(0, 0, 0, 0.035, 0, 0.1, 4, '#6C7A76'); m.pop(); }
    farolRojo(m, 0.75, 0.45, 0.95, 0.8);
    // bosquecito de bambú
    var rb = rng(41);
    for (i = 0; i < 11; i++) {
      var x = -2.0 + (rb() - 0.5) * 0.7, z = 0.55 + (rb() - 0.5) * 0.7, h = 1.0 + rb() * 0.6;
      m.cyl(x, 0, z, 0.03, 0.025, h, 5, '#A9C98F');
      m.bolita(x + 0.05, h, z, 0.1, '#9DC28A', 0.05, 1.4, 0.45, 0.9); m.bolita(x - 0.06, h * 0.82, z + 0.03, 0.08, '#B2D19E', 0.05, 1.4, 0.45, 0.9);
    }
    // roca de jardín y guirnalda de faroles rojos
    m.bola(-0.35, 0.18, 0.35, 0.22, '#CFC5D6', 0, 0.8, 1.6, 0.7, 0.4);
    m.bola(-0.2, 0.08, 0.5, 0.13, '#D9D0DF', 0, 1, 1, 1, 0.4);
    m.cyl(-1.55, 0, 1.75, 0.03, 0.03, 0.95, 6, '#C9605A'); m.cyl(-0.25, 0, 2.15, 0.03, 0.03, 0.95, 6, '#C9605A');
    guirnalda(m, [-1.55, 0.92, 1.75], [-0.25, 0.92, 2.15], 4, '#8C7275', 'rojo');
    arbol(m, 2.0, 0.35, 1, 'rojo'); arbol(m, 0.15, -2.1, 0.8, 'rojo');
    adornar(m, 3, A, [[-1.15, -1.05, 0.95], [1.15, -1.15, 1.1], [0.75, 1.15, 1.05], [-2.0, 0.55, 0.65], [-0.3, 0.4, 0.45], [-0.9, 1.95, 0.75], [2.0, 0.35, 0.5], [0.15, -2.1, 0.45]], 303, ['#F7A9A3', '#FFFFFF', '#FFE7A8', '#F6C6D3']);
    return m;
  }

  function islaTiendas() {
    var m = new Malla(51), A = -Math.PI * 3 / 4; base(m, 3, 29); camino(m, A, 3);
    // calle de locales asiáticos con toldos a rayas
    var locales = [[0.45, -1.7, 0.12, '#F2E6FA', '#D9C6F2'], [1.75, -0.75, -0.55, '#FBEAEA', '#F4C6CF'], [1.95, 0.75, -1.15, '#E8F1FA', '#C6DCF2']];
    locales.forEach(function (L) {
      m.push(L[0], 0, L[1], L[2]);
      m.box(0, 0, 0, 1.15, 0.92, 0.85, L[3]);
      m.box(0, 0.92, 0, 1.25, 0.08, 0.95, '#FFFFFF');
      m.box(0, 1.0, -0.1, 0.9, 0.16, 0.6, L[3]);
      m.box(-0.26, 0.16, 0.43, 0.5, 0.48, 0.02, '#FFF4E4', 0.5);
      m.box(0.3, 0.02, 0.43, 0.3, 0.66, 0.02, L[4]);
      m.box(0, 0.74, 0.44, 0.7, 0.12, 0.02, '#FFFFFF', 0.35);
      m.push(0, 0.72, 0.5, 0, 0.6);
      for (var i = 0; i < 6; i++) m.box(-0.5 + i * 0.2, 0, 0, 0.2, 0.025, 0.38, i % 2 ? '#FFFFFF' : L[4]);
      m.pop();
      m.box(-0.45, 0, 0.52, 0.2, 0.14, 0.14, '#E9DFD9'); m.bola(-0.45, 0.22, 0.52, 0.12, '#A9C79F', 0, 1, 0.9, 1, 0.2);
      m.pop();
    });
    // mesitas de café con sombrilla
    [[-0.5, 0.85, '#E3D5F5'], [0.45, 1.55, '#F7D3DD']].forEach(function (c) {
      m.cyl(c[0], 0, c[1], 0.04, 0.04, 0.34, 6, '#FFFFFF'); m.cyl(c[0], 0.34, c[1], 0.24, 0.24, 0.03, 12, '#FFFFFF');
      m.cyl(c[0], 0.37, c[1], 0.02, 0.02, 0.5, 5, '#FFFFFF'); m.cyl(c[0], 0.85, c[1], 0.6, 0, 0.22, 10, c[2]);
      [0, 2.1, 4.2].forEach(function (a) { m.cyl(c[0] + Math.cos(a) * 0.36, 0, c[1] + Math.sin(a) * 0.36, 0.09, 0.09, 0.2, 8, '#FFFFFF'); });
      m.bolita(c[0] + 0.05, 0.4, c[1], 0.04, '#F4E3C8', 0.3);
    });
    // lucecitas colgantes y banco
    m.cyl(-1.75, 0, 0.35, 0.03, 0.03, 1.0, 6, '#F4F1F6'); m.cyl(-0.55, 0, 2.05, 0.03, 0.03, 1.0, 6, '#F4F1F6');
    guirnalda(m, [-1.75, 0.98, 0.35], [-0.55, 0.98, 2.05], 9, '#9A8FA3', ['#FFE7A8', '#F7C9D8', '#E3D2F5']);
    m.push(1.2, 0, 1.95, -0.9); m.box(0, 0.16, 0, 0.6, 0.05, 0.2, '#E2D4CA'); m.box(0, 0.22, -0.09, 0.6, 0.18, 0.03, '#E2D4CA'); m.box(-0.25, 0, 0, 0.04, 0.16, 0.18, '#B9A9B8'); m.box(0.25, 0, 0, 0.04, 0.16, 0.18, '#B9A9B8'); m.pop();
    // bandera argentina
    m.push(-2.05, 0, -0.35, 0.3);
    m.cyl(0, 0, 0, 0.12, 0.1, 0.08, 6, '#E2DCE0');
    m.cyl(0, 0, 0, 0.03, 0.03, 1.72, 6, '#F4F1F6');
    m.box(0.33, 1.5, 0, 0.6, 0.12, 0.02, '#9EC4E6'); m.box(0.33, 1.38, 0, 0.6, 0.12, 0.02, '#FFFFFF'); m.box(0.33, 1.26, 0, 0.6, 0.12, 0.02, '#9EC4E6');
    m.bolita(0.33, 1.44, 0.015, 0.03, '#F2C766', 0.6);
    m.pop();
    // macetas con plantas
    [[0.95, 0.15], [-1.2, 1.45], [2.4, -0.05]].forEach(function (p) { m.cyl(p[0], 0, p[1], 0.11, 0.14, 0.2, 8, '#E9DFD9'); m.bola(p[0], 0.3, p[1], 0.16, '#A9C79F', 0, 1, 1, 1, 0.25); });
    arbol(m, -0.2, -1.95, 0.85); arbol(m, -2.0, 1.0, 0.8, 'verde');
    adornar(m, 3, A, [[0.45, -1.7, 0.95], [1.75, -0.75, 0.95], [1.95, 0.75, 0.95], [-0.5, 0.85, 0.7], [0.45, 1.55, 0.7], [1.2, 1.95, 0.5], [-2.05, -0.35, 0.4], [-0.2, -1.95, 0.5], [-2.0, 1.0, 0.5], [0.95, 0.15, 0.3], [-1.2, 1.45, 0.3], [2.4, -0.05, 0.3]], 404);
    return m;
  }

  function islaCentro() {
    var m = new Malla(61); base(m, 1.85, 41);
    m.cyl(0, 0, 0, 1.3, 1.3, 0.02, 20, '#F2E9EF');
    m.cyl(0, 0.02, 0, 1.02, 1.02, 0.015, 20, '#E9DDF3', 0.12);
    m.bola(-0.55, 0.05, 0.35, 0.22, '#CFC5D6', 0, 1.3, 0.5, 1, 0.3); m.bola(0.6, 0.05, 0.3, 0.2, '#CFC5D6', 0, 1.3, 0.5, 1, 0.3);
    m.bola(0, 0.78, -0.12, 0.88, '#CDBDE6', 0.05, 1.3, 1.0, 0.55, 0.1);
    [0, Math.PI / 2, Math.PI, Math.PI * 1.5].forEach(function (a) { farol(m, Math.cos(a) * 1.5, Math.sin(a) * 1.5); });
    return m;
  }
  function agua() {
    var m = new Malla(3), S = 46, st = 1.6, col = hex('#AFC0EC');
    for (var x = -S; x < S; x += st) for (var z = -S; z < S; z += st) {
      [[x, z], [x + st, z], [x + st, z + st], [x, z], [x + st, z + st], [x, z + st]].forEach(function (q) { m.v.push(q[0], 0, q[1], 0, 1, 0, col[0], col[1], col[2], 0, 8); });
    }
    return m;
  }
  function puentes(P, sc, scC) {
    var m = new Malla(77), blanco = hex('#F6F0F6'); m.mat = 7;
    KEYS.forEach(function (k) {
      var p = P[k], L = Math.hypot(p[0], p[1]), dx = p[0] / L, dz = p[1] / L, px = -dz, pz = dx;
      var a = 1.85 * scC * 0.86, b = L - 3 * sc * 0.88, n = 14, h = 0.42, w = 0.27;
      var pt = function (t) { var d = a + (b - a) * t; return [dx * d, 0.03 + Math.sin(t * Math.PI) * h, dz * d]; };
      for (var i = 0; i < n; i++) {
        var A = pt(i / n), B = pt((i + 1) / n);
        var a1 = [A[0] + px * w, A[1], A[2] + pz * w], a2 = [A[0] - px * w, A[1], A[2] - pz * w], b1 = [B[0] + px * w, B[1], B[2] + pz * w], b2 = [B[0] - px * w, B[1], B[2] - pz * w];
        var lo = function (q) { return [q[0], q[1] - 0.07, q[2]]; }, mid = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2 - 0.035, (A[2] + B[2]) / 2];
        m.quad(a1, b1, b2, a2, blanco, 0, [mid[0], mid[1] - 1, mid[2]]);
        m.quad(lo(a1), lo(b1), lo(b2), lo(a2), blanco, 0, [mid[0], mid[1] + 1, mid[2]]);
        m.quad(a1, b1, lo(b1), lo(a1), hex('#E6DDEB'), 0, mid); m.quad(a2, b2, lo(b2), lo(a2), hex('#E6DDEB'), 0, mid);
        [1, -1].forEach(function (sd) {
          var r1 = [A[0] + px * w * sd, A[1] + 0.2, A[2] + pz * w * sd], r2 = [B[0] + px * w * sd, B[1] + 0.2, B[2] + pz * w * sd];
          m.quad(r1, r2, [r2[0], r2[1] + 0.035, r2[2]], [r1[0], r1[1] + 0.035, r1[2]], blanco, 0.1, [mid[0], mid[1] - 2, mid[2]]);
          if (i % 2 === 0) m.box(A[0] + px * w * sd, A[1], A[2] + pz * w * sd, 0.035, 0.22, 0.035, '#FFFFFF');
          if (i === 0 || i === n - 1) m.box(A[0] + px * (w + 0.04) * sd, A[1], A[2] + pz * (w + 0.04) * sd, 0.07, 0.3, 0.07, '#FFE0A8', 0.9);
        });
      }
    });
    return m;
  }

  /* ---------- shaders ---------- */
  var altaPrec = (function () { try { var f = gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER, gl.HIGH_FLOAT); return f && f.precision > 0; } catch (e) { return false; } })();
  var PREC = altaPrec ? 'precision highp float;' : 'precision mediump float;';
  var VS = 'attribute vec3 p;attribute vec3 n;attribute vec4 c;attribute float mt;uniform mat4 uPV;uniform mat4 uM;uniform mat4 uLPV;uniform float uT;uniform float uW;' +
    'varying vec3 vN;varying vec4 vC;varying vec3 vP;varying vec3 vL;varying vec4 vS;varying float vM;' +
    'void main(){vec4 w=uM*vec4(p,1.0);vec3 nn=mat3(uM)*n;' +
    'if(uW>0.5){float a=w.x*0.55+uT*0.9,b=w.z*0.7+uT*0.7,d=(w.x+w.z)*1.3+uT*1.6;' +
    'w.y+=sin(a)*0.08+cos(b)*0.06+sin(d)*0.025;' +
    'nn=normalize(vec3(-(cos(a)*0.044+cos(d)*0.0325),1.0,-(-sin(b)*0.042+cos(d)*0.0325)));}' +
    'vN=nn;vC=c;vP=w.xyz;vL=p;vM=mt;vS=uLPV*w;gl_Position=uPV*w;}';
  var FS = PREC + 'varying vec3 vN;varying vec4 vC;varying vec3 vP;varying vec3 vL;varying vec4 vS;varying float vM;' +
    'uniform vec3 uCam;uniform vec3 uG;uniform float uWf;uniform vec2 uF;uniform vec3 uI[5];uniform float uTf;uniform sampler2D uSM;uniform float uSh;uniform vec2 uSMs;' +
    'float h3(vec3 p){p=fract(p*0.3183099+0.1);p*=17.0;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}' +
    'float nz(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.0-2.0*f);' +
    'return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),' +
    'mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}' +
    'float up(vec4 c){return dot(c,vec4(1.0,1.0/255.0,1.0/65025.0,1.0/16581375.0));}' +
    'float sombra(float bias){if(uSh<0.5)return 1.0;vec3 s=vS.xyz/vS.w*0.5+0.5;if(s.x<0.0||s.x>1.0||s.y<0.0||s.y>1.0||s.z>1.0)return 1.0;' +
    'float r=0.0;for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++){r+=step(s.z-bias,up(texture2D(uSM,s.xy+vec2(float(x),float(y))*uSMs*1.2)));}return r/9.0;}' +
    'void main(){vec3 N=normalize(vN);vec3 L=normalize(vec3(-0.62,0.52,-0.42));vec3 V=normalize(uCam-vP);' +
    'vec3 alb=vC.rgb;vec3 q=vL;float m=vM;float n1=nz(q*4.0),n2=nz(q*13.0),n3=nz(q*0.9);float spec=0.0;' +
    'if(m>0.5&&m<1.5){alb*=0.84+0.2*n1+0.08*n2;alb=mix(alb,alb*vec3(1.1,1.05,0.82),smoothstep(0.5,0.85,n3)*0.55);}' +
    'else if(m>1.5&&m<2.5){alb*=0.8+0.16*n1+0.08*n2+0.05*sin(q.y*30.0+n1*5.0);}' +
    'else if(m>2.5&&m<3.5){alb*=0.93+0.06*n2+0.05*nz(q*45.0);}' +
    'else if(m>3.5&&m<4.5){float t=abs(fract(q.y*16.0+n1*0.15)-0.5);alb*=0.8+0.22*smoothstep(0.08,0.32,t)+0.05*n2;spec=0.22;}' +
    'else if(m>4.5&&m<5.5){alb*=0.82+0.12*sin((q.x+q.z)*55.0+q.y*9.0+n1*6.0)*0.5+0.12*n1;}' +
    'else if(m>5.5&&m<6.5){alb*=0.74+0.24*n1+0.14*n2;}' +
    'else if(m>6.5&&m<7.5){alb*=0.9+0.1*n2;}' +
    'else if(m<0.5){alb*=0.95+0.06*n1;}' +
    'float nl=dot(N,L);float d=m>5.5&&m<6.5?max(nl*0.65+0.35,0.0):max(nl,0.0);' +
    'float sh=sombra(0.0012+0.003*(1.0-clamp(nl,0.0,1.0)));' +
    'float hoja=0.72+0.28*smoothstep(0.35,0.65,nz(vec3(vP.xz*0.55+vec2(uTf*0.04,uTf*0.025),uTf*0.05)));' +
    'sh*=uWf>0.5?mix(1.0,hoja,0.35):hoja;d*=sh;' +
    'vec3 amb=mix(vec3(0.5,0.49,0.66),vec3(0.86,0.86,1.0),N.y*0.5+0.5);' +
    'vec3 col=alb*(amb*0.7+vec3(1.0,0.8,0.58)*d*0.9);' +
    'col+=spec*vec3(1.0,0.85,0.65)*pow(max(dot(reflect(-L,N),V),0.0),24.0)*sh;' +
    'float rim=pow(1.0-max(dot(N,V),0.0),2.6)*max(dot(-V,L)*0.5+0.5,0.0);' +
    'if(uWf<0.5)col+=vec3(1.0,0.72,0.45)*rim*0.42*(0.4+0.6*sh);' +
    'float dist=length(vP-uCam);' +
    'if(uWf>0.5){float fr=pow(1.0-max(dot(N,V),0.0),3.0);' +
    'float sh2=0.0;for(int i=0;i<5;i++){sh2+=exp(-max(length(vP.xz-uI[i].xy)-uI[i].z,0.0)*0.9);}' +
    'col=mix(col*vec3(0.95,0.97,1.08),col*vec3(1.08,1.14,1.1),clamp(sh2,0.0,1.0)*0.7);' +
    'col=mix(col,vec3(0.97,0.95,1.0),fr*0.7);' +
    'col+=vec3(1.0,0.84,0.62)*pow(max(dot(reflect(-L,N),V),0.0),50.0)*0.9*sh;' +
    'float ca=sin(vP.x*0.9+uTf*0.8+sin(vP.z*0.7+uTf*0.5)*1.5)*sin(vP.z*1.1-uTf*0.6+sin(vP.x*0.6-uTf*0.4)*1.5);' +
    'col+=vec3(0.95,0.97,1.0)*smoothstep(0.82,1.0,ca)*0.09;' +
    'col=mix(col,col*0.94,smoothstep(-0.5,-1.0,ca)*0.4);' +
    'float gl2=0.0,fo=0.0;for(int i=0;i<5;i++){float dd=max(length(vP.xz-uI[i].xy)-uI[i].z,0.0);gl2+=exp(-dd*1.2)*(0.5+0.5*sin(dd*6.0-uTf*2.2))*smoothstep(3.5,0.0,dd);fo+=smoothstep(0.32,0.0,dd)*(0.7+0.3*sin(uTf*2.5+vP.x*3.0));}' +
    'col=mix(col,vec3(1.0,0.99,1.0),clamp(gl2,0.0,1.0)*0.3);col=mix(col,vec3(1.0),clamp(fo,0.0,1.0)*0.7);}' +
    'col+=vC.rgb*vec3(1.0,0.9,0.75)*vC.a*1.25+uG;' +
    'col=mix(col,vec3(0.92,0.9,0.98),smoothstep(uF.x*0.45,uF.y,dist)*0.3);' +
    'col=col*col*(3.0-2.0*col)*0.25+col*0.75;' +
    'float a=1.0-smoothstep(uF.x,uF.y,dist);gl_FragColor=vec4(col*a,a);}';
  // pasada de sombras: guarda la profundidad vista desde el sol
  var VSS = 'attribute vec3 p;uniform mat4 uLPV;uniform mat4 uM;void main(){gl_Position=uLPV*uM*vec4(p,1.0);}';
  var FSS = PREC + 'void main(){vec4 e=fract(gl_FragCoord.z*vec4(1.0,255.0,65025.0,16581375.0));e-=e.yzww*vec4(1.0/255.0,1.0/255.0,1.0/255.0,0.0);gl_FragColor=e;}';
  function sh(t, src) { var s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; }

  var prog, progS = null, loc = {}, locS = {}, objs = {}, bridgeObj = null, smTam = 0, smFB = null, smTx = null, LPV = null;
  function subir(m) {
    var b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(m.v), gl.STATIC_DRAW);
    return { b: b, n: m.v.length / 11 };
  }
  function programa(vs, fs, attrs) {
    var pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, fs));
    attrs.forEach(function (a, i) { gl.bindAttribLocation(pr, i, a); });
    gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error('link ' + gl.getProgramInfoLog(pr));
    return pr;
  }
  function ortho(l, r, b, t, n, f) { return [2 / (r - l), 0, 0, 0, 0, 2 / (t - b), 0, 0, 0, 0, -2 / (f - n), 0, -(r + l) / (r - l), -(t + b) / (t - b), -(f + n) / (f - n), 1]; }
  function prepararSombras(tam) {
    if (!progS || smTam === tam) return;
    if (smFB) { gl.deleteFramebuffer(smFB); gl.deleteTexture(smTx); }
    smTam = tam; smFB = gl.createFramebuffer(); smTx = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, smTx); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, tam, tam, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    var rb = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, rb); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, tam, tam);
    gl.bindFramebuffer(gl.FRAMEBUFFER, smFB);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, smTx, 0);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rb);
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) progS = null;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }
  try {
    prog = programa(VS, FS, ['p', 'n', 'c', 'mt']);
    ['p', 'n', 'c', 'mt'].forEach(function (a, i) { loc[a] = i; });
    ['uPV', 'uM', 'uT', 'uW', 'uWf', 'uCam', 'uG', 'uF', 'uI', 'uTf', 'uLPV', 'uSM', 'uSh', 'uSMs'].forEach(function (u) { loc[u] = gl.getUniformLocation(prog, u); });
    if (altaPrec) {
      try {
        progS = programa(VSS, FSS, ['p']);
        ['uLPV', 'uM'].forEach(function (u) { locS[u] = gl.getUniformLocation(progS, u); });
        var Ld = [-0.62, 0.52, -0.42], ll = Math.hypot(Ld[0], Ld[1], Ld[2]);
        LPV = mul(ortho(-14, 14, -14, 14, 10, 70), lookAt([Ld[0] / ll * 40, Ld[1] / ll * 40, Ld[2] / ll * 40], [0, 0, 0]));
      } catch (e2) { progS = null; }
    }
    objs.kr = subir(islaCorea()); objs.jp = subir(islaJapon()); objs.cn = subir(islaChina()); objs.ti = subir(islaTiendas());
    objs.centro = subir(islaCentro()); objs.agua = subir(agua());
  } catch (e) { if (window.console) console.warn('mundo 3d:', e); fijo(); return; }

  /* ---------- estado, distribución y cámara ---------- */
  var calidad = 1, W = 1, H = 1, dpr = 1, PV, eye, D = 24, tgt = [0, 0, 0], EL = 0.64, FOV = 0.6, P = {}, sc = 1, scC = 1;
  var est = {}; KEYS.forEach(function (k, i) { est[k] = { lift: 0, ph: i * 1.7 }; });
  var hov = null, hovTag = false, az = 0, azDrag = 0, mx = 0, my = 0, smx = 0, smy = 0, t0 = performance.now(), last = t0, vuelo = null, tapped = null;

  function layout() {
    var r = root.getBoundingClientRect();
    W = Math.max(1, r.width); H = Math.max(1, r.height);
    dpr = Math.max(0.6, Math.min(window.devicePixelRatio || 1, W < 760 ? 1.15 : 1) * calidad);
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    var asp = W / H, t = Math.min(1, Math.max(0, (asp - 0.62) / (1.45 - 0.62)));
    var lx = 2.75 + (6.1 - 2.75) * t, lzb = 6.3 + (3.7 - 6.3) * t, lzf = 5.6 + (3.9 - 5.6) * t;
    sc = 0.78 + 0.22 * t; scC = 0.82 + 0.18 * t;
    P = { kr: [-lx, -lzb], jp: [lx, -lzb], cn: [-lx, lzf], ti: [lx, lzf] };
    FOV = (30 - 6 * t) * Math.PI / 180; EL = 0.66 - 0.04 * t;
    var top = W < 760 ? 0.42 : 0.5, bot = W < 760 ? -0.62 : -0.68, side = W < 760 ? 0.97 : 0.84;
    var pts = [];
    KEYS.forEach(function (k) { var p = P[k], R = 3 * sc * 1.12; pts.push([p[0] - R, 0, p[1]], [p[0] + R, 0, p[1]], [p[0], 0, p[1] - R], [p[0], 2.0 * sc, p[1] - R * 0.6], [p[0], -0.3, p[1] + R]); });
    var tz = 0;
    function fit(Dd, z) {
      var e = [0, Math.sin(EL) * Dd, z + Math.cos(EL) * Dd], M = mul(persp(FOV, asp, 0.5, 200), lookAt(e, [0, 0, z]));
      var xm = 0, y0 = 9, y1 = -9;
      pts.forEach(function (q) { var s = proj(M, q[0], q[1], q[2]); xm = Math.max(xm, Math.abs(s[0])); y0 = Math.min(y0, s[1]); y1 = Math.max(y1, s[1]); });
      return { xm: xm, y0: y0, y1: y1 };
    }
    for (var it = 0; it < 4; it++) {
      var lo = 6, hi = 120;
      for (var k = 0; k < 28; k++) { var mid = (lo + hi) / 2, f = fit(mid, tz); if (f.xm <= side && f.y1 <= top && f.y0 >= bot) hi = mid; else lo = mid; }
      D = hi; var g = fit(D, tz), want = (top + bot) / 2, have = (g.y0 + g.y1) / 2;
      tz -= (have - want) * D * 0.22;
    }
    tgt = [0, 0, tz];
    if (bridgeObj) gl.deleteBuffer(bridgeObj.b);
    bridgeObj = subir(puentes(P, sc, scC));
    KEYS.forEach(function (k) { if (tags[k]) tags[k].__w = 0; });
  }

  function camara(now) {
    var c = { t: tgt.slice(), d: D, el: EL };
    if (vuelo) {
      var k = Math.min(1, (now - vuelo.t0) / vuelo.dur), e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2, p = P[vuelo.k];
      c.t = [tgt[0] + (p[0] - tgt[0]) * e, 0.6 * e, tgt[2] + (p[1] - tgt[2]) * e]; c.d = D * (1 - 0.62 * e); c.el = EL - 0.1 * e;
    }
    var a = az + azDrag + smx * 0.1, el = c.el - smy * 0.045;
    eye = [c.t[0] + Math.sin(a) * Math.cos(el) * c.d, c.t[1] + Math.sin(el) * c.d, c.t[2] + Math.cos(a) * Math.cos(el) * c.d];
    PV = mul(persp(FOV, W / H, 0.5, 200), lookAt(eye, c.t));
    return c;
  }

  function modelo(x, y, z, ry, s) { var c = Math.cos(ry), sn = Math.sin(ry); return [c * s, 0, -sn * s, 0, 0, s, 0, 0, sn * s, 0, c * s, 0, x, y, z, 1]; }
  function atributos(sombra) {
    [0, 1, 2, 3].forEach(function (i) { if (sombra && i) gl.disableVertexAttribArray(i); else gl.enableVertexAttribArray(i); });
  }
  function dibujarS(o, M) {
    gl.bindBuffer(gl.ARRAY_BUFFER, o.b);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 44, 0);
    gl.uniformMatrix4fv(locS.uM, false, M);
    gl.drawArrays(gl.TRIANGLES, 0, o.n);
  }
  function dibujar(o, M, glow, wave) {
    gl.bindBuffer(gl.ARRAY_BUFFER, o.b);
    gl.vertexAttribPointer(loc.p, 3, gl.FLOAT, false, 44, 0); gl.vertexAttribPointer(loc.n, 3, gl.FLOAT, false, 44, 12); gl.vertexAttribPointer(loc.c, 4, gl.FLOAT, false, 44, 24); gl.vertexAttribPointer(loc.mt, 1, gl.FLOAT, false, 44, 40);
    gl.uniformMatrix4fv(loc.uM, false, M); gl.uniform3fv(loc.uG, glow || [0, 0, 0]); gl.uniform1f(loc.uW, wave ? 1 : 0); gl.uniform1f(loc.uWf, wave ? 1 : 0);
    gl.drawArrays(gl.TRIANGLES, 0, o.n);
  }
  var posIsla = {};
  var cuadro = 0;
  function render(now) {
    var t = (now - t0) / 1000, dt = Math.min(0.05, (now - last) / 1000); last = now;
    smx += (mx - smx) * Math.min(1, dt * 3); smy += (my - smy) * Math.min(1, dt * 3);
    if (W < 760 && !azDrag) az = Math.sin(t * 0.18) * 0.06;
    var cam = camara(now);
    // posición de cada isla este cuadro
    var Ms = {};
    KEYS.forEach(function (k) {
      var s = est[k], on = hov === k || (vuelo && vuelo.k === k);
      s.lift += ((on ? 1 : 0) - s.lift) * Math.min(1, dt * 6);
      var y = Math.sin(t * 0.9 + s.ph) * 0.04 + s.lift * 0.32, ry = Math.sin(t * 2.2) * 0.035 * s.lift, l = s.lift;
      posIsla[k] = y;
      Ms[k] = modelo(P[k][0], y, P[k][1], ry, sc * (1 + 0.03 * l));
    });
    var Mc = modelo(0, Math.sin(t * 0.8) * 0.03, 0, 0, scC), Mi = modelo(0, 0, 0, 0, 1);
    gl.enable(gl.DEPTH_TEST);
    if (progS) {
      prepararSombras(W < 760 ? 512 : 1024);
      if (progS && (cuadro++ % 3 === 0 || hov || vuelo)) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, smFB); gl.viewport(0, 0, smTam, smTam);
        gl.clearColor(1, 1, 1, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.disable(gl.BLEND);
        gl.useProgram(progS); atributos(true); gl.uniformMatrix4fv(locS.uLPV, false, LPV);
        dibujarS(bridgeObj, Mi); dibujarS(objs.centro, Mc);
        KEYS.forEach(function (k) { dibujarS(objs[k], Ms[k]); });
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      }
    }
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.useProgram(prog); atributos(false);
    gl.uniform1f(loc.uSh, progS ? 1 : 0);
    if (progS) { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, smTx); gl.uniform1i(loc.uSM, 0); gl.uniformMatrix4fv(loc.uLPV, false, LPV); gl.uniform2f(loc.uSMs, 1 / smTam, 1 / smTam); }
    else gl.uniformMatrix4fv(loc.uLPV, false, [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
    gl.uniformMatrix4fv(loc.uPV, false, PV); gl.uniform1f(loc.uT, t); gl.uniform1f(loc.uTf, t);
    gl.uniform3fv(loc.uI, [P.kr[0], P.kr[1], 3 * sc * 1.02, P.jp[0], P.jp[1], 3 * sc * 1.02, P.cn[0], P.cn[1], 3 * sc * 1.02, P.ti[0], P.ti[1], 3 * sc * 1.02, 0, 0, 1.85 * scC * 1.02]); gl.uniform3fv(loc.uCam, eye);
    gl.uniform2f(loc.uF, cam.d * 1.2, cam.d * 1.5);
    dibujar(objs.agua, modelo(0, -0.55, 0, 0, 1), null, true);
    dibujar(bridgeObj, Mi);
    dibujar(objs.centro, Mc);
    KEYS.forEach(function (k) { var l = est[k].lift; dibujar(objs[k], Ms[k], [0.09 * l, 0.06 * l, 0.13 * l]); });
    etiquetas(cam);
  }

  function aPx(q) { return [(q[0] * 0.5 + 0.5) * W, (0.5 - q[1] * 0.5) * H]; }
  function etiquetas() {
    KEYS.forEach(function (k) {
      var a = tags[k]; if (!a) return;
      var q = aPx(proj(PV, P[k][0], posIsla[k] + 2.05 * sc, P[k][1] - 0.4 * sc));
      var hw = (a.__w || (a.__w = a.offsetWidth)) / 2 + 8;
      q[0] = Math.max(hw, Math.min(W - hw, q[0]));
      a.style.transform = 'translate3d(' + q[0].toFixed(1) + 'px,' + q[1].toFixed(1) + 'px,0) translate(-50%,-100%)';
      if (a.classList.contains('activa') !== (hov === k)) { a.classList.toggle('activa', hov === k); a.__w = 0; }
    });
    if (logo) {
      var c = aPx(proj(PV, 0, 0.8 * scC, -0.1));
      logo.style.transform = 'translate3d(' + c[0].toFixed(1) + 'px,' + c[1].toFixed(1) + 'px,0) translate(-50%,-50%)';
    }
  }

  function pick(x, y) {
    if (!PV) return null;
    var best = null, bd = 1;
    KEYS.forEach(function (k) {
      var c = aPx(proj(PV, P[k][0], posIsla[k] + 0.4, P[k][1])), e = aPx(proj(PV, P[k][0] + 3 * sc, posIsla[k] + 0.4, P[k][1]));
      var rx = Math.abs(e[0] - c[0]) * 1.02, ry = rx * 0.72, dx = (x - c[0]) / rx, dy = (y - (c[1] - rx * 0.12)) / ry, d = dx * dx + dy * dy;
      if (d < bd) { bd = d; best = k; }
    });
    return best;
  }

  /* ---------- retratos de cada isla para las portadas de los capítulos ---------- */
  function retrato(o, s, W2, H2) {
    var w = W2 * 2, h = H2 * 2;
    var fb = gl.createFramebuffer(), tx = gl.createTexture(), rb = gl.createRenderbuffer();
    gl.bindTexture(gl.TEXTURE_2D, tx); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.bindRenderbuffer(gl.RENDERBUFFER, rb); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, w, h);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tx, 0);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rb);
    gl.bindTexture(gl.TEXTURE_2D, smTx); // nunca leer la textura en la que se está dibujando
    gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.useProgram(prog); atributos(false);
    gl.uniform1f(loc.uSh, 0); gl.uniformMatrix4fv(loc.uLPV, false, [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
    var el = 0.55, a = -0.45, d = 12.5 * s, c = [0, 0.35 * s, 0];
    var e = [Math.sin(a) * Math.cos(el) * d, c[1] + Math.sin(el) * d, Math.cos(a) * Math.cos(el) * d];
    gl.uniformMatrix4fv(loc.uPV, false, mul(persp(0.5, w / h, 0.5, 100), lookAt(e, c)));
    gl.uniform1f(loc.uT, 0); gl.uniform1f(loc.uTf, 0); gl.uniform3fv(loc.uCam, e); gl.uniform2f(loc.uF, 900, 1000);
    gl.uniform3fv(loc.uI, [999, 999, 0, 999, 999, 0, 999, 999, 0, 999, 999, 0, 999, 999, 0]);
    dibujar(o, modelo(0, 0, 0, 0, s));
    var px = new Uint8Array(w * h * 4); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(fb); gl.deleteTexture(tx); gl.deleteRenderbuffer(rb);
    var c1 = document.createElement('canvas'); c1.width = w; c1.height = h;
    var x1 = c1.getContext('2d'), im = x1.createImageData(w, h);
    for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) {
      var si = ((h - 1 - y) * w + x) * 4, di = (y * w + x) * 4, al = px[si + 3];
      if (al) { var k2 = 255 / al; im.data[di] = Math.min(255, px[si] * k2); im.data[di + 1] = Math.min(255, px[si + 1] * k2); im.data[di + 2] = Math.min(255, px[si + 2] * k2); im.data[di + 3] = al; }
    }
    x1.putImageData(im, 0, 0);
    var c2 = document.createElement('canvas'); c2.width = W2; c2.height = H2;
    var x2 = c2.getContext('2d'); x2.imageSmoothingQuality = 'high'; x2.drawImage(c1, 0, 0, W2, H2);
    var url = c2.toDataURL('image/webp', 0.9);
    return url.indexOf('image/webp') > 0 ? url : c2.toDataURL('image/png');
  }
  function retratos() {
    try {
      var css = '', mapa = { kr: objs.kr, jp: objs.jp, cn: objs.cn, ti: objs.ti, centro: objs.centro };
      Object.keys(mapa).forEach(function (k) { css += '.isla-foto-' + k + '{background-image:url(' + retrato(mapa[k], k === 'centro' ? 1.5 : 1, 560, 420) + ')}\n'; });
      var st = document.createElement('style'); st.id = 'islas-fotos'; st.textContent = css; document.head.appendChild(st);
      document.documentElement.classList.add('islas-fotos-listas');
    } catch (e) { if (window.console) console.warn('retratos:', e); }
  }

  /* ---------- interacción ---------- */
  function hover(k, desdeTag) { hov = k; hovTag = !!desdeTag; canvas.style.cursor = k ? 'pointer' : ''; arrancarLoop(); }
  function volar(k) {
    if (vuelo) return;
    hov = k; vuelo = { k: k, t0: performance.now(), dur: 1050 };
    root.classList.add('volando');
    arrancarLoop();
    setTimeout(function () {
      irA(k);
      setTimeout(function () { vuelo = null; hov = null; root.classList.remove('volando'); }, 900);
    }, 980);
  }
  var down = null;
  canvas.addEventListener('pointerdown', function (e) { down = { x: e.clientX, y: e.clientY, az: azDrag, drag: false, type: e.pointerType }; });
  window.addEventListener('pointerup', function () { setTimeout(function () { down = null; }, 0); });
  canvas.addEventListener('pointermove', function (e) {
    var r = canvas.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    if (e.pointerType === 'mouse') { mx = x / W - 0.5; my = y / H - 0.5; }
    if (down) {
      var dx = e.clientX - down.x;
      if (Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(e.clientY - down.y)) down.drag = true;
      if (down.drag) { azDrag = Math.max(-0.5, Math.min(0.5, down.az - dx / W * 1.4)); arrancarLoop(); }
    }
    if (e.pointerType === 'mouse' && !vuelo) { var k = pick(x, y); if (k !== hov || hovTag) hover(k); }
    arrancarLoop();
  });
  canvas.addEventListener('pointerleave', function () { if (!hovTag && !vuelo) hover(null); mx = 0; my = 0; });
  canvas.addEventListener('click', function (e) {
    if (down && down.drag) return;
    var r = canvas.getBoundingClientRect(), k = pick(e.clientX - r.left, e.clientY - r.top);
    if (!k) { tapped = null; if (!vuelo) hover(null); return; }
    var touch = down && down.type !== 'mouse';
    if (touch && tapped !== k) { tapped = k; hover(k); return; } // en celu: 1er toque ilumina, 2º entra
    tapped = null; volar(k);
  });

  /* ---------- bucle: solo corre cuando se ve ---------- */
  var raf = 0, visible = true;
  var ultimo = 0, lentos = 0, medidos = 0;
  function loop(now) {
    raf = 0; if (!visible || document.hidden) return;
    var activo = hov || vuelo || down;
    if (activo || now - ultimo >= 31) {
      var antes = performance.now();
      render(now);
      var costo = performance.now() - antes;
      if (ultimo && !vuelo) {
        medidos++; if (costo > 22 || now - ultimo > (activo ? 45 : 70)) lentos++;
        if (medidos >= 20) {
          if (lentos > 8 && calidad > 0.6) { calidad = Math.max(0.6, calidad * 0.8); layout(); }
          medidos = 0; lentos = 0;
        }
      }
      ultimo = now;
    }
    raf = requestAnimationFrame(loop);
  }
  function arrancarLoop() { if (!raf && visible && !document.hidden) raf = requestAnimationFrame(loop); }
  if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { visible = es[0].isIntersecting; arrancarLoop(); }).observe(root);
  document.addEventListener('visibilitychange', arrancarLoop);
  var rt = 0;
  window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(function () { layout(); arrancarLoop(); }, 120); });
  canvas.addEventListener('webglcontextlost', function (e) { e.preventDefault(); fijo(); canvas.remove(); });

  layout();
  var stage = root.querySelector('.mundo-stage');
  stage.appendChild(canvas);
  if (!document.getElementById('mundo-foco-css')) {
    var css = document.createElement('style'); css.id = 'mundo-foco-css';
    css.textContent = '.mundo-foco{position:absolute;left:0;right:0;pointer-events:none;opacity:0;transition:opacity 1.2s ease}' +
      '.mundo-3d .mundo-foco{opacity:1}' +
      '.mundo-foco.f1{top:0;height:34%;-webkit-backdrop-filter:blur(3px);backdrop-filter:blur(3px);-webkit-mask-image:linear-gradient(#000 35%,transparent);mask-image:linear-gradient(#000 35%,transparent)}' +
      '.mundo-foco.f2{top:0;height:26%;-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);-webkit-mask-image:linear-gradient(#000 30%,transparent);mask-image:linear-gradient(#000 30%,transparent)}' +
      '.mundo-foco.f3{bottom:0;height:22%;-webkit-backdrop-filter:blur(3px);backdrop-filter:blur(3px);-webkit-mask-image:linear-gradient(to top,#000 35%,transparent);mask-image:linear-gradient(to top,#000 35%,transparent)}' +
      '.mundo-foco.f4{bottom:0;height:15%;-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);-webkit-mask-image:linear-gradient(to top,#000 30%,transparent);mask-image:linear-gradient(to top,#000 30%,transparent)}' +
      '.mundo-foco.luz{inset:0;background:radial-gradient(ellipse 70% 60% at 18% 8%,rgba(255,206,150,.42),rgba(255,190,140,.12) 45%,transparent 70%),radial-gradient(ellipse at 50% 55%,transparent 55%,rgba(74,44,95,.16) 100%);mix-blend-mode:soft-light}' +
      '.mundo-foco.f2,.mundo-foco.f4{display:none}' +
      '@media (max-width:760px),(pointer:coarse){.mundo-foco.f1,.mundo-foco.f3{-webkit-backdrop-filter:none;backdrop-filter:none;background:linear-gradient(rgba(240,231,252,.18),transparent)}.mundo-foco.f3{background:linear-gradient(to top,rgba(240,231,252,.18),transparent)}}';
    document.head.appendChild(css);
  }
  ['f1', 'f2', 'f3', 'f4', 'luz'].forEach(function (c) { var d = document.createElement('div'); d.className = 'mundo-foco ' + c; d.setAttribute('aria-hidden', 'true'); stage.appendChild(d); });
  mundo = { volar: volar, hover: hover };
  requestAnimationFrame(function (now) {
    try { render(now); } catch (e) { if (window.console) console.warn(e); fijo(); canvas.remove(); mundo = null; return; }
    root.classList.remove('mundo-cargando'); root.classList.add('mundo-3d');
    arrancarLoop();
    var hacer = function () { retratos(); arrancarLoop(); };
    if ('requestIdleCallback' in window) requestIdleCallback(hacer, { timeout: 2500 }); else setTimeout(hacer, 800);
  });
})();
