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
  var velo = root.querySelector('.mundo-velo');
  var KEYS = ['kr', 'jp', 'cn', 'ti'];

  /* ---------- navegación: lo mismo que hacían los botones de la portada ---------- */
  function irA(k) {
    var dest = k === 'ti' ? 'asia-en-argentina' : 'discover';
    try { if (k !== 'ti' && window.__seleApp && window.__seleApp.irPais) window.__seleApp.irPais(k); } catch (e) {}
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
  Malla.prototype.tri = function (a, b, c, col, e, ctr) {
    a = this.xp(a); b = this.xp(b); c = this.xp(c);
    var ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    var nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = Math.hypot(nx, ny, nz) || 1;
    nx /= l; ny /= l; nz /= l;
    if (ctr) {
      var q = this.xp(ctr), mx = (a[0] + b[0] + c[0]) / 3 - q[0], my = (a[1] + b[1] + c[1]) / 3 - q[1], mz = (a[2] + b[2] + c[2]) / 3 - q[2];
      if (nx * mx + ny * my + nz * mz < 0) { nx = -nx; ny = -ny; nz = -nz; }
    }
    var k = 1 - (this.j == null ? 0.07 : this.j) / 2 + this.r() * (this.j == null ? 0.07 : this.j), r = col[0] * k, g = col[1] * k, bl = col[2] * k, em = e || 0, v = this.v;
    v.push(a[0], a[1], a[2], nx, ny, nz, r, g, bl, em, b[0], b[1], b[2], nx, ny, nz, r, g, bl, em, c[0], c[1], c[2], nx, ny, nz, r, g, bl, em);
  };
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
    return { V: V, F: F2 };
  })();
  Malla.prototype.bola = function (x, y, z, r, col, e, sx, sy, sz, jit) {
    col = hex(col); sx = sx || 1; sy = sy || 1; sz = sz || 1; jit = jit == null ? 0.12 : jit;
    var self = this, J = ICO.V.map(function () { return 1 + (self.r() - 0.5) * jit; });
    var P = ICO.V.map(function (p, i) { return [x + p[0] * r * sx * J[i], y + p[1] * r * sy * J[i], z + p[2] * r * sz * J[i]]; });
    ICO.F.forEach(function (f) { self.tri(P[f[0]], P[f[1]], P[f[2]], col, e, [x, y, z]); });
  };

  /* ---------- piezas del mundo ---------- */
  function radios(R, seed, n) {
    var a = [], r = rng(seed), p1 = r() * 6, p2 = r() * 6, p3 = r() * 6;
    for (var i = 0; i < n; i++) { var t = i / n * Math.PI * 2; a.push(1 + 0.055 * Math.sin(3 * t + p1) + 0.035 * Math.sin(5 * t + p2) + 0.02 * Math.sin(7 * t + p3)); }
    return a;
  }
  function base(m, R, seed) {
    var N = 36, rad = radios(R, seed, N), g1 = hex('#9CC58F'), g2 = g1;
    m.j = 0.012;
    for (var i = 0; i < N; i++) {
      var a0 = i / N * Math.PI * 2, a1 = (i + 1) / N * Math.PI * 2, j = (i + 1) % N;
      m.tri([0, 0, 0], [Math.cos(a0) * R * rad[i], 0, Math.sin(a0) * R * rad[i]], [Math.cos(a1) * R * rad[j], 0, Math.sin(a1) * R * rad[j]], i % 2 ? g1 : g2, 0, [0, -1, 0]);
    }
    m.j = null;
    m.cyl(0, -0.12, 0, R, R, 0.12, N, '#7FAE76', 0, rad);
    m.cyl(0, -0.19, 0, R * 1.012, R * 1.012, 0.07, N, '#FFE3BE', 0.75, rad);
    m.cyl(0, -1.3, 0, R * 0.9, R, 1.11, N, '#F2EAF0', 0, rad);
  }
  function camino(m, ang, R, w) {
    var c = Math.cos(ang), s = Math.sin(ang), px = -s * (w || 0.5) / 2, pz = c * (w || 0.5) / 2, a = R * 0.98, b = R * 0.15, y = 0.014, col = hex('#F1E6E3');
    m.quad([c * a + px, y, s * a + pz], [c * a - px, y, s * a - pz], [c * b - px, y, s * b - pz], [c * b + px, y, s * b + pz], col, 0, [0, -1, 0]);
  }
  function arbol(m, x, z, s, tipo) {
    var cols = tipo === 'rojo' ? ['#D44A52', '#E2646B', '#C93F48'] : tipo === 'verde' ? ['#86B57C', '#93BF86', '#7AAB70'] : ['#F6B6CC', '#F9CBDC', '#F2A6C2'];
    m.cyl(x, 0, z, 0.075 * s, 0.05 * s, 0.6 * s, 6, '#6F4C4E');
    m.bola(x, 0.82 * s, z, 0.42 * s, cols[0], 0.06);
    m.bola(x + 0.27 * s, 0.68 * s, z + 0.1 * s, 0.3 * s, cols[1], 0.06);
    m.bola(x - 0.25 * s, 0.7 * s, z - 0.12 * s, 0.32 * s, cols[2], 0.06);
    m.bola(x + 0.04 * s, 1.06 * s, z - 0.05 * s, 0.28 * s, cols[1], 0.06);
  }
  function farol(m, x, z) {
    m.box(x, 0, z, 0.05, 0.32, 0.05, '#EDE6F0');
    m.box(x, 0.32, z, 0.13, 0.15, 0.13, '#FFE0A8', 0.95);
    m.frustum(x, 0.47, z, 0.17, 0.17, 0.04, 0.04, 0.07, '#5E5266');
  }
  function arbusto(m, x, z, s) { m.bola(x, 0.12 * s, z, 0.2 * s, '#8CBA80', 0, 1.2, 0.8, 1.2); }
  function roca(m, x, z, s) { m.bola(x, 0.06 * s, z, 0.24 * s, '#CFC7D3', 0, 1.3, 0.6, 1, 0.25); }
  function faroles(m, R, angs) { angs.forEach(function (a) { farol(m, Math.cos(a) * R * 0.88, Math.sin(a) * R * 0.88); }); }
  function vidriera(m, x, z, ry, techo, ropa) {
    m.push(x, 0, z, ry);
    m.box(0, 0, 0, 1.5, 0.08, 0.95, '#FBF8FC');
    [[-0.7, -0.42], [0.7, -0.42], [-0.7, 0.42], [0.7, 0.42]].forEach(function (p) { m.box(p[0], 0.08, p[1], 0.05, 0.76, 0.05, '#FFFFFF', 0.1); });
    m.box(0, 0.08, -0.44, 1.4, 0.74, 0.03, '#F2EAF8', 0.18);
    m.frustum(0, 0.84, 0, 1.64, 1.08, 1.05, 0.42, 0.3, techo);
    m.box(0, 0.62, -0.12, 1.3, 0.025, 0.025, '#CFC6D6');
    for (var i = 0; i < 6; i++) m.box(-0.55 + i * 0.22, 0.27, -0.12, 0.15, 0.33, 0.08, ropa[i % ropa.length]);
    m.box(0, 0.08, 0.47, 1.45, 0.03, 0.02, '#FFE9CC', 0.8);
    m.pop();
  }
  function banderin(m, x, z, col) {
    m.cyl(x, 0, z, 0.03, 0.025, 1.55, 6, '#6B5B73');
    m.box(x + 0.17, 1.44, z, 0.36, 0.04, 0.04, '#6B5B73');
    m.box(x + 0.2, 0.78, z, 0.3, 0.64, 0.02, col, 0.12);
  }

  function islaCorea() {
    var m = new Malla(11); base(m, 3, 3); camino(m, Math.PI / 4, 3);
    // pabellón tipo hanok
    m.push(-0.1, 0, -1.15, 0.1);
    m.frustum(0, 0, 0, 2.0, 1.3, 1.86, 1.18, 0.18, '#DAD2D7');
    [[-0.75, -0.42], [0.75, -0.42], [-0.75, 0.42], [0.75, 0.42]].forEach(function (p) { m.cyl(p[0], 0.18, p[1], 0.065, 0.06, 0.72, 6, '#8B3A35'); });
    m.box(0, 0.18, -0.42, 1.45, 0.56, 0.04, '#F5EBDC', 0.25);
    for (var i = -2; i <= 2; i++) m.box(i * 0.28, 0.18, -0.39, 0.025, 0.56, 0.03, '#6A3A33');
    m.box(0, 0.84, 0.42, 1.62, 0.08, 0.08, '#7A322E'); m.box(0, 0.84, -0.42, 1.62, 0.08, 0.08, '#7A322E');
    m.frustum(0, 0.9, 0, 2.35, 1.62, 1.3, 0.44, 0.42, '#414858');
    m.box(0, 1.32, 0, 1.5, 0.08, 0.15, '#2F3541');
    [[-1.13, -0.76], [1.13, -0.76], [-1.13, 0.76], [1.13, 0.76]].forEach(function (p) { m.cyl(p[0], 0.88, p[1], 0.07, 0, 0.2, 5, '#414858'); });
    m.box(-0.45, 0.58, 0.46, 0.12, 0.16, 0.12, '#FFE0A8', 0.9); m.box(0.45, 0.58, 0.46, 0.12, 0.16, 0.12, '#FFE0A8', 0.9);
    m.pop();
    vidriera(m, -1.35, 0.35, 0.35, '#D9C4F3', ['#FFFFFF', '#2E2A33', '#E9E1EE', '#3B3540', '#F4E9F0', '#2E2A33']);
    // escenario k-pop
    m.push(1.35, 0, -0.1, -0.45);
    m.box(0, 0, 0, 1.5, 0.22, 1.0, '#5E4691');
    m.box(0, 0.04, 0.5, 1.42, 0.05, 0.02, '#C9A6FF', 0.95);
    m.box(0, 0.22, -0.45, 1.5, 1.0, 0.08, '#3D2F66');
    m.box(0, 0.3, -0.4, 1.3, 0.8, 0.02, '#B58CFF', 0.85);
    [[-0.74, -0.48], [0.74, -0.48], [-0.74, 0.48], [0.74, 0.48]].forEach(function (p) { m.box(p[0], 0.22, p[1], 0.05, 1.16, 0.05, '#ECE8F2'); });
    m.box(0, 1.38, 0.48, 1.53, 0.05, 0.05, '#ECE8F2'); m.box(0, 1.38, -0.48, 1.53, 0.05, 0.05, '#ECE8F2');
    m.box(-0.74, 1.38, 0, 0.05, 0.05, 1.0, '#ECE8F2'); m.box(0.74, 1.38, 0, 0.05, 0.05, 1.0, '#ECE8F2');
    m.box(-0.42, 1.24, 0.42, 0.13, 0.12, 0.13, '#2A2340'); m.box(0.42, 1.24, 0.42, 0.13, 0.12, 0.13, '#2A2340');
    m.box(-0.42, 1.25, 0.49, 0.08, 0.08, 0.02, '#FFF2D6', 1); m.box(0.42, 1.25, 0.49, 0.08, 0.08, 0.02, '#FFF2D6', 1);
    m.box(-0.95, 0, 0.25, 0.26, 0.46, 0.26, '#2E2A38'); m.box(0.95, 0, 0.25, 0.26, 0.46, 0.26, '#2E2A38');
    m.pop();
    banderin(m, -2.25, -0.75, '#9D7BD8');
    arbol(m, -1.95, -1.55, 1.05); arbol(m, 1.75, -1.85, 1); arbol(m, -0.55, 1.85, 0.9); arbol(m, 2.35, 0.7, 0.8);
    arbusto(m, 0.3, 0.55, 1); arbusto(m, -2.3, 0.9, 0.9); roca(m, 0.75, 1.55, 1);
    faroles(m, 3, [0.62, 0.95, 2.6, 4.2]);
    return m;
  }
  function islaJapon() {
    var m = new Malla(23); base(m, 3, 9); camino(m, Math.PI * 3 / 4, 3);
    // torii
    m.push(0.85, 0, -0.45, -0.35);
    m.box(-0.62, 0, 0, 0.2, 0.1, 0.2, '#2A2424'); m.box(0.62, 0, 0, 0.2, 0.1, 0.2, '#2A2424');
    m.cyl(-0.62, 0.1, 0, 0.085, 0.07, 1.18, 8, '#C63B2E'); m.cyl(0.62, 0.1, 0, 0.085, 0.07, 1.18, 8, '#C63B2E');
    m.box(0, 0.98, 0, 1.42, 0.07, 0.09, '#C63B2E');
    m.box(0, 1.2, 0, 1.62, 0.08, 0.14, '#C63B2E');
    m.frustum(0, 1.28, 0, 1.78, 0.18, 1.95, 0.2, 0.08, '#2A2424');
    m.box(0, 1.02, 0.05, 0.16, 0.18, 0.04, '#2A2424');
    m.pop();
    // casita tradicional (machiya)
    m.push(-0.7, 0, -1.3, 0.12);
    m.box(0, 0, 0, 1.75, 0.1, 1.12, '#D3CCD1');
    m.box(0, 0.1, 0, 1.56, 0.62, 0.96, '#F4ECDF');
    m.box(-0.38, 0.24, 0.48, 0.55, 0.36, 0.02, '#FFE9C2', 0.65); m.box(0.4, 0.24, 0.48, 0.5, 0.36, 0.02, '#FFE9C2', 0.65);
    for (var i = 0; i < 9; i++) m.box(-0.62 + i * 0.155, 0.22, 0.5, 0.022, 0.4, 0.02, '#5A3B33');
    m.box(-0.79, 0.1, 0.49, 0.06, 0.62, 0.06, '#5A3B33'); m.box(0.79, 0.1, 0.49, 0.06, 0.62, 0.06, '#5A3B33');
    m.frustum(0, 0.72, 0, 2.0, 1.38, 1.0, 0.34, 0.4, '#3A3A44');
    m.box(0, 1.1, 0, 1.12, 0.07, 0.12, '#2C2C33');
    m.pop();
    vidriera(m, -1.55, 0.5, 0.3, '#E9D8F7', ['#FFFFFF', '#3A3340', '#F3E6EC', '#2E2A33', '#EADFF2']);
    // estanque con puente rojo
    m.cyl(1.35, 0, 0.95, 0.62, 0.62, 0.02, 14, '#BCD3F0', 0.12);
    m.push(1.35, 0, 0.95, 0.5);
    for (i = 0; i < 7; i++) { var t = i / 6, y = Math.sin(t * Math.PI) * 0.18; m.box(-0.6 + t * 1.2, 0.02 + y, 0, 0.2, 0.05, 0.32, '#C63B2E'); }
    m.box(-0.6, 0.02, 0.16, 0.04, 0.2, 0.04, '#C63B2E'); m.box(0.6, 0.02, 0.16, 0.04, 0.2, 0.04, '#C63B2E');
    m.pop();
    // faroles de piedra
    [[0.15, 0.55], [2.05, -0.55]].forEach(function (p) {
      var x = p[0], z = p[1];
      m.box(x, 0, z, 0.22, 0.06, 0.22, '#BDB6C0'); m.cyl(x, 0.06, z, 0.05, 0.05, 0.25, 6, '#BDB6C0');
      m.box(x, 0.31, z, 0.2, 0.16, 0.2, '#C6C0C9'); m.box(x, 0.35, z, 0.21, 0.08, 0.1, '#FFE1A8', 1);
      m.frustum(x, 0.47, z, 0.32, 0.32, 0.04, 0.04, 0.12, '#A6A0AB');
    });
    arbol(m, -2.05, -1.25, 1.05); arbol(m, 1.95, -1.65, 1); arbol(m, 0.55, 1.85, 0.9); arbol(m, 2.4, 0.15, 0.75);
    arbusto(m, -0.2, 1.25, 1); roca(m, 0.75, 0.2, 0.9); roca(m, -2.35, 0.85, 1);
    banderin(m, 2.25, -1.0, '#B84A5A');
    faroles(m, 3, [0.2, 1.75, 2.0, 5.5]);
    return m;
  }
  function islaChina() {
    var m = new Malla(37); base(m, 3, 17); camino(m, -Math.PI / 4, 3);
    // portal (paifang)
    m.push(-0.55, 0, -0.55, 0.32);
    m.box(-0.8, 0, 0, 0.26, 0.12, 0.26, '#3A3434'); m.box(0.8, 0, 0, 0.26, 0.12, 0.26, '#3A3434');
    m.box(-0.8, 0.12, 0, 0.14, 1.0, 0.14, '#B8302B'); m.box(0.8, 0.12, 0, 0.14, 1.0, 0.14, '#B8302B');
    m.box(0, 0.86, 0, 1.75, 0.1, 0.13, '#B8302B');
    m.box(0, 0.6, 0.02, 0.5, 0.2, 0.05, '#D8B25B', 0.2);
    m.frustum(0, 0.96, 0, 2.25, 0.66, 1.5, 0.18, 0.3, '#2F3D3B');
    m.box(0, 1.26, 0, 1.6, 0.06, 0.08, '#D8B25B', 0.25);
    m.cyl(-1.12, 0.94, -0.32, 0.07, 0, 0.18, 5, '#2F3D3B'); m.cyl(1.12, 0.94, -0.32, 0.07, 0, 0.18, 5, '#2F3D3B');
    m.cyl(-1.12, 0.94, 0.32, 0.07, 0, 0.18, 5, '#2F3D3B'); m.cyl(1.12, 0.94, 0.32, 0.07, 0, 0.18, 5, '#2F3D3B');
    m.bola(-0.45, 0.62, 0.14, 0.11, '#DA3B40', 0.55, 1, 1.25, 1, 0.02); m.bola(0.45, 0.62, 0.14, 0.11, '#DA3B40', 0.55, 1, 1.25, 1, 0.02);
    m.pop();
    // medallón (dragón)
    m.push(0.95, 0, -1.25, -0.25);
    m.box(0, 0, 0, 0.95, 0.16, 0.36, '#D8D0D6');
    m.push(0, 0.78, 0, 0, Math.PI / 2);
    m.cyl(0, -0.05, 0, 0.62, 0.62, 0.1, 22, '#D5AE58', 0.15);
    m.cyl(0, -0.075, 0, 0.5, 0.5, 0.15, 22, '#6F4685');
    m.cyl(0, -0.09, 0, 0.16, 0.16, 0.18, 10, '#D5AE58', 0.3);
    m.pop(); m.pop();
    vidriera(m, -1.45, 0.75, 0.25, '#F0D3D8', ['#B8303A', '#FFFFFF', '#2E2A33', '#C9414B', '#F3E9EE']);
    arbol(m, 1.65, 0.85, 1, 'rojo'); arbol(m, -2.0, -1.35, 1.05, 'rojo'); arbol(m, 0.35, 1.85, 0.9); arbol(m, 2.2, -1.55, 0.8);
    m.bola(0.4, 0.62, 0.55, 0.09, '#DA3B40', 0.55, 1, 1.25, 1, 0.02);
    arbusto(m, -0.5, 1.55, 1); roca(m, 1.05, 1.95, 1.1); roca(m, -2.4, 0.2, 0.9);
    banderin(m, -2.25, -0.6, '#B8302B');
    faroles(m, 3, [1.2, 2.1, 3.4, 5.2]);
    return m;
  }
  function islaTiendas() {
    var m = new Malla(51); base(m, 3, 29); camino(m, -Math.PI * 3 / 4, 3);
    // local
    m.push(0.55, 0, -0.55, -0.22);
    m.box(0, 0, 0, 2.0, 1.05, 1.25, '#E6D8F6');
    m.box(0, 0, 0.64, 2.0, 0.06, 0.14, '#F7F2FA');
    m.box(0, 1.05, 0, 2.15, 0.1, 1.4, '#FFFFFF');
    m.box(0, 1.15, 0.42, 1.3, 0.34, 0.1, '#FFFFFF');
    m.box(0, 1.22, 0.48, 1.08, 0.18, 0.02, '#B996E6', 0.55);
    m.box(-0.48, 0.2, 0.63, 0.72, 0.6, 0.02, '#FFF0DB', 0.7);
    m.box(0.48, 0.06, 0.63, 0.42, 0.76, 0.02, '#C9B2E8');
    m.box(-0.48, 0.8, 0.64, 0.76, 0.04, 0.03, '#FFFFFF'); m.box(-0.48, 0.18, 0.64, 0.76, 0.04, 0.03, '#FFFFFF');
    m.push(0, 0.95, 0.66, 0, 0.55);
    for (var i = 0; i < 8; i++) m.box(-0.875 + i * 0.25, 0, 0, 0.25, 0.03, 0.5, i % 2 ? '#FFFFFF' : '#C7A6EE');
    m.pop();
    m.pop();
    // café con sombrilla
    m.push(-1.2, 0, 0.85, 0);
    m.cyl(0, 0, 0, 0.05, 0.05, 0.38, 6, '#FFFFFF'); m.cyl(0, 0.38, 0, 0.3, 0.3, 0.03, 12, '#FFFFFF');
    m.cyl(0, 0.41, 0, 0.025, 0.025, 0.6, 5, '#FFFFFF'); m.cyl(0, 0.98, 0, 0.74, 0, 0.28, 10, '#D9C3F2');
    m.box(-0.48, 0, 0, 0.22, 0.24, 0.22, '#FFFFFF'); m.box(-0.58, 0.24, 0, 0.04, 0.26, 0.22, '#FFFFFF');
    m.box(0.48, 0, 0, 0.22, 0.24, 0.22, '#FFFFFF'); m.box(0.58, 0.24, 0, 0.04, 0.26, 0.22, '#FFFFFF');
    m.pop();
    // estante con productos
    m.push(1.8, 0, 0.75, -0.5);
    m.box(0, 0, 0, 0.9, 0.9, 0.3, '#FFFFFF');
    var pc = ['#F6B6CC', '#C7A6EE', '#9FD3C7', '#FFD59A', '#F2A6C2', '#B9D7F2'];
    for (var r = 0; r < 3; r++) for (var c = 0; c < 4; c++) m.box(-0.3 + c * 0.2, 0.1 + r * 0.27, 0.16, 0.12, 0.15, 0.05, pc[(r * 4 + c) % pc.length], 0.08);
    m.pop();
    // bandera argentina
    m.push(2.3, 0, -1.45, 0.3);
    m.cyl(0, 0, 0, 0.03, 0.03, 1.72, 6, '#F4F1F6'); m.bola(0, 1.74, 0, 0.05, '#E5C46A', 0.2, 1, 1, 1, 0);
    m.box(0.33, 1.5, 0, 0.6, 0.12, 0.02, '#74ACDF'); m.box(0.33, 1.38, 0, 0.6, 0.12, 0.02, '#FFFFFF'); m.box(0.33, 1.26, 0, 0.6, 0.12, 0.02, '#74ACDF');
    m.box(0.33, 1.41, 0.012, 0.06, 0.06, 0.01, '#F6B40E', 0.35);
    m.pop();
    // macetas
    [[-0.45, 1.6], [1.15, 1.5], [-2.2, -0.35]].forEach(function (p) { m.cyl(p[0], 0, p[1], 0.13, 0.1, 0.2, 8, '#FFFFFF'); m.bola(p[0], 0.36, p[1], 0.21, '#7FB077', 0, 1, 1.2, 1); });
    arbol(m, -1.95, -0.15, 0.95); arbol(m, 0.3, 1.95, 0.8, 'verde'); arbol(m, 2.3, 0.0, 0.75);
    arbusto(m, -1.1, -0.3, 1); roca(m, 1.6, 1.85, 0.9);
    faroles(m, 3, [0.35, 1.35, 2.55, 4.4]);
    return m;
  }
  function islaCentro() {
    var m = new Malla(61); base(m, 1.85, 41);
    m.cyl(0, 0, 0, 1.3, 1.3, 0.02, 20, '#F2E9EF');
    m.cyl(0, 0.02, 0, 1.02, 1.02, 0.015, 20, '#E9DDF3', 0.12);
    m.bola(-0.55, 0.05, 0.35, 0.22, '#CFC5D6', 0, 1.3, 0.5, 1, 0.3); m.bola(0.6, 0.05, 0.3, 0.2, '#CFC5D6', 0, 1.3, 0.5, 1, 0.3);
    m.bola(0, 0.78, -0.12, 0.88, '#B79CD9', 0.06, 1.3, 1.0, 0.55, 0.1);
    [0, Math.PI / 2, Math.PI, Math.PI * 1.5].forEach(function (a) { farol(m, Math.cos(a) * 1.5, Math.sin(a) * 1.5); });
    return m;
  }
  function agua() {
    var m = new Malla(3), S = 46, st = 1.6, col = hex('#B9AEE4');
    for (var x = -S; x < S; x += st) for (var z = -S; z < S; z += st) {
      m.v.push(x, 0, z, 0, 1, 0, col[0], col[1], col[2], 0, x + st, 0, z, 0, 1, 0, col[0], col[1], col[2], 0, x + st, 0, z + st, 0, 1, 0, col[0], col[1], col[2], 0,
        x, 0, z, 0, 1, 0, col[0], col[1], col[2], 0, x + st, 0, z + st, 0, 1, 0, col[0], col[1], col[2], 0, x, 0, z + st, 0, 1, 0, col[0], col[1], col[2], 0);
    }
    return m;
  }
  function puentes(P, sc, scC) {
    var m = new Malla(77), blanco = hex('#F6F0F6');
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
  var VS = 'attribute vec3 p;attribute vec3 n;attribute vec4 c;uniform mat4 uPV;uniform mat4 uM;uniform float uT;uniform float uW;' +
    'varying vec3 vN;varying vec4 vC;varying vec3 vP;' +
    'void main(){vec4 w=uM*vec4(p,1.0);vec3 nn=mat3(uM)*n;' +
    'if(uW>0.5){float a=w.x*0.55+uT*0.9,b=w.z*0.7+uT*0.7,d=(w.x+w.z)*1.3+uT*1.6;' +
    'w.y+=sin(a)*0.05+cos(b)*0.04+sin(d)*0.015;' +
    'nn=normalize(vec3(-(cos(a)*0.0275+cos(d)*0.0195),1.0,-(-sin(b)*0.028+cos(d)*0.0195)));}' +
    'vN=nn;vC=c;vP=w.xyz;gl_Position=uPV*w;}';
  var FS = 'precision mediump float;varying vec3 vN;varying vec4 vC;varying vec3 vP;uniform vec3 uCam;uniform vec3 uG;uniform float uWf;uniform vec2 uF;uniform vec3 uI[5];uniform float uTf;' +
    'void main(){vec3 N=normalize(vN);vec3 L=normalize(vec3(-0.35,0.9,0.45));float d=max(dot(N,L),0.0);' +
    'vec3 amb=mix(vec3(0.62,0.58,0.68),vec3(0.95,0.92,1.0),N.y*0.5+0.5);' +
    'vec3 col=vC.rgb*(amb*0.66+vec3(1.0,0.95,0.9)*d*0.5);' +
    'float dist=length(vP-uCam);' +
    'if(uWf>0.5){vec3 V=normalize(uCam-vP);float fr=pow(1.0-max(dot(N,V),0.0),3.0);col=mix(col,vec3(0.98,0.95,1.0),fr*0.75);' +
    'col+=pow(max(dot(reflect(-L,N),V),0.0),70.0)*0.4;' +
    'float gl2=0.0;for(int i=0;i<5;i++){float dd=max(length(vP.xz-uI[i].xy)-uI[i].z,0.0);gl2+=exp(-dd*1.6)*(0.55+0.45*sin(dd*7.0-uTf*1.8))*smoothstep(3.0,0.0,dd);}' +
    'col=mix(col,vec3(1.0,0.97,1.0),clamp(gl2,0.0,1.0)*0.42);}' +
    'col+=vC.rgb*vC.a*0.9+uG;' +
    'float a=1.0-smoothstep(uF.x,uF.y,dist);gl_FragColor=vec4(col*a,a);}';
  function sh(t, src) { var s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; }

  var prog, loc = {}, objs = {}, bridgeObj = null;
  function subir(m) {
    var b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(m.v), gl.STATIC_DRAW);
    return { b: b, n: m.v.length / 10 };
  }
  try {
    prog = gl.createProgram();
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error('link ' + gl.getProgramInfoLog(prog));
    ['p', 'n', 'c'].forEach(function (a) { loc[a] = gl.getAttribLocation(prog, a); });
    ['uPV', 'uM', 'uT', 'uW', 'uWf', 'uCam', 'uG', 'uF', 'uI', 'uTf'].forEach(function (u) { loc[u] = gl.getUniformLocation(prog, u); });
    objs.kr = subir(islaCorea()); objs.jp = subir(islaJapon()); objs.cn = subir(islaChina()); objs.ti = subir(islaTiendas());
    objs.centro = subir(islaCentro()); objs.agua = subir(agua());
  } catch (e) { if (window.console) console.warn('mundo 3d:', e); fijo(); return; }

  /* ---------- estado, distribución y cámara ---------- */
  var W = 1, H = 1, dpr = 1, PV, eye, D = 24, tgt = [0, 0, 0], EL = 0.64, FOV = 0.6, P = {}, sc = 1, scC = 1;
  var est = {}; KEYS.forEach(function (k, i) { est[k] = { lift: 0, ph: i * 1.7 }; });
  var hov = null, hovTag = false, az = 0, azDrag = 0, mx = 0, my = 0, smx = 0, smy = 0, t0 = performance.now(), last = t0, vuelo = null, tapped = null;

  function layout() {
    var r = root.getBoundingClientRect();
    W = Math.max(1, r.width); H = Math.max(1, r.height);
    dpr = Math.min(window.devicePixelRatio || 1, W < 760 ? 1.6 : 2);
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    var asp = W / H, t = Math.min(1, Math.max(0, (asp - 0.62) / (1.45 - 0.62)));
    var lx = 2.75 + (6.1 - 2.75) * t, lzb = 6.3 + (3.7 - 6.3) * t, lzf = 5.6 + (3.9 - 5.6) * t;
    sc = 0.78 + 0.22 * t; scC = 0.82 + 0.18 * t;
    P = { kr: [-lx, -lzb], jp: [lx, -lzb], cn: [-lx, lzf], ti: [lx, lzf] };
    FOV = (30 - 6 * t) * Math.PI / 180; EL = 0.66 - 0.04 * t;
    var top = W < 760 ? 0.42 : 0.5, bot = W < 760 ? -0.62 : -0.68, side = W < 760 ? 0.97 : 0.84;
    var pts = [];
    KEYS.forEach(function (k) { var p = P[k], R = 3 * sc * 1.12; pts.push([p[0] - R, 0, p[1]], [p[0] + R, 0, p[1]], [p[0], 0, p[1] - R], [p[0], 1.6 * sc, p[1] - R * 0.6], [p[0], -0.3, p[1] + R]); });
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
  function dibujar(o, M, glow, wave) {
    gl.bindBuffer(gl.ARRAY_BUFFER, o.b);
    gl.vertexAttribPointer(loc.p, 3, gl.FLOAT, false, 40, 0); gl.vertexAttribPointer(loc.n, 3, gl.FLOAT, false, 40, 12); gl.vertexAttribPointer(loc.c, 4, gl.FLOAT, false, 40, 24);
    gl.uniformMatrix4fv(loc.uM, false, M); gl.uniform3fv(loc.uG, glow || [0, 0, 0]); gl.uniform1f(loc.uW, wave ? 1 : 0); gl.uniform1f(loc.uWf, wave ? 1 : 0);
    gl.drawArrays(gl.TRIANGLES, 0, o.n);
  }
  var posIsla = {};
  function render(now) {
    var t = (now - t0) / 1000, dt = Math.min(0.05, (now - last) / 1000); last = now;
    smx += (mx - smx) * Math.min(1, dt * 3); smy += (my - smy) * Math.min(1, dt * 3);
    if (W < 760 && !azDrag) az = Math.sin(t * 0.18) * 0.06;
    var cam = camara(now);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.useProgram(prog);
    gl.enableVertexAttribArray(loc.p); gl.enableVertexAttribArray(loc.n); gl.enableVertexAttribArray(loc.c);
    gl.uniformMatrix4fv(loc.uPV, false, PV); gl.uniform1f(loc.uT, t); gl.uniform1f(loc.uTf, t);
    gl.uniform3fv(loc.uI, [P.kr[0], P.kr[1], 3 * sc * 1.02, P.jp[0], P.jp[1], 3 * sc * 1.02, P.cn[0], P.cn[1], 3 * sc * 1.02, P.ti[0], P.ti[1], 3 * sc * 1.02, 0, 0, 1.85 * scC * 1.02]); gl.uniform3fv(loc.uCam, eye);
    gl.uniform2f(loc.uF, cam.d * 1.2, cam.d * 1.5);
    dibujar(objs.agua, modelo(0, -0.55, 0, 0, 1), null, true);
    dibujar(bridgeObj, modelo(0, 0, 0, 0, 1));
    dibujar(objs.centro, modelo(0, Math.sin(t * 0.8) * 0.03, 0, 0, scC));
    KEYS.forEach(function (k) {
      var s = est[k], on = hov === k || (vuelo && vuelo.k === k);
      s.lift += ((on ? 1 : 0) - s.lift) * Math.min(1, dt * 6);
      var y = Math.sin(t * 0.9 + s.ph) * 0.04 + s.lift * 0.32, ry = Math.sin(t * 2.2) * 0.035 * s.lift, l = s.lift;
      posIsla[k] = y;
      dibujar(objs[k], modelo(P[k][0], y, P[k][1], ry, sc * (1 + 0.03 * l)), [0.09 * l, 0.06 * l, 0.13 * l]);
    });
    etiquetas(cam);
  }

  function aPx(q) { return [(q[0] * 0.5 + 0.5) * W, (0.5 - q[1] * 0.5) * H]; }
  function etiquetas() {
    KEYS.forEach(function (k) {
      var a = tags[k]; if (!a) return;
      var q = aPx(proj(PV, P[k][0], posIsla[k] + 1.75 * sc, P[k][1] - 0.4 * sc));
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
  function loop(now) { raf = 0; if (!visible || document.hidden) return; render(now); raf = requestAnimationFrame(loop); }
  function arrancarLoop() { if (!raf && visible && !document.hidden) raf = requestAnimationFrame(loop); }
  if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { visible = es[0].isIntersecting; arrancarLoop(); }).observe(root);
  document.addEventListener('visibilitychange', arrancarLoop);
  var rt = 0;
  window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(function () { layout(); arrancarLoop(); }, 120); });
  canvas.addEventListener('webglcontextlost', function (e) { e.preventDefault(); fijo(); canvas.remove(); });

  layout();
  root.querySelector('.mundo-stage').appendChild(canvas);
  mundo = { volar: volar, hover: hover };
  requestAnimationFrame(function (now) {
    try { render(now); } catch (e) { if (window.console) console.warn(e); fijo(); canvas.remove(); mundo = null; return; }
    root.classList.remove('mundo-cargando'); root.classList.add('mundo-3d');
    arrancarLoop();
  });
})();
