/* petalos.js · pétalos de sakura que revolotean al deslizar por la página.
   Un solo canvas liviano; se pausa con la pestaña oculta y respeta "reducir movimiento". */
(function () {
  'use strict';
  if (window.__petalos) return; window.__petalos = true;
  if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var c = document.createElement('canvas'), ctx = c.getContext && c.getContext('2d');
  if (!ctx) return;
  c.className = 'petalos'; c.setAttribute('aria-hidden', 'true');
  document.body.appendChild(c);
  var W, H, dpr, P = [], cols = ['#F7B8CD', '#F9C9D9', '#F3A7C1', '#FCDCE7', '#EFA0BC'];
  function nuevo(arriba) {
    var z = 0.55 + Math.random() * 0.75; // profundidad: más grande = más cerca
    return { x: Math.random() * W, y: arriba ? -20 - Math.random() * H * 0.3 : Math.random() * H, z: z, s: (6 + Math.random() * 6) * z,
      vy: (18 + Math.random() * 22) * z, ph: Math.random() * 6.3, fs: 1.2 + Math.random() * 1.8, rot: Math.random() * 6.3,
      vr: (Math.random() - 0.5) * 1.6, sw: 14 + Math.random() * 26, col: cols[(Math.random() * cols.length) | 0], a: 0.55 + Math.random() * 0.4 };
  }
  function medir() {
    dpr = Math.min(window.devicePixelRatio || 1, 1.25); W = innerWidth; H = innerHeight;
    c.width = Math.round(W * dpr); c.height = Math.round(H * dpr);
    var n = W < 760 ? 14 : 24;
    while (P.length < n) P.push(nuevo(false));
    P.length = n;
  }
  function petalo(p) {
    ctx.save();
    ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.scale(0.25 + 0.75 * Math.abs(Math.cos(p.ph * p.fs)), 1);
    ctx.globalAlpha = p.a; ctx.fillStyle = p.col;
    var s = p.s;
    ctx.beginPath();
    ctx.moveTo(0, s);
    ctx.bezierCurveTo(-s * 0.95, s * 0.35, -s * 0.6, -s * 0.75, -s * 0.12, -s * 0.9);
    ctx.lineTo(0, -s * 0.62);
    ctx.lineTo(s * 0.12, -s * 0.9);
    ctx.bezierCurveTo(s * 0.6, -s * 0.75, s * 0.95, s * 0.35, 0, s);
    ctx.fill();
    ctx.globalAlpha = p.a * 0.5; ctx.fillStyle = '#FFFFFF';
    ctx.beginPath(); ctx.ellipse(-s * 0.18, -s * 0.1, s * 0.14, s * 0.38, -0.3, 0, 6.3); ctx.fill();
    ctx.restore();
  }
  var lastY = scrollY, viento = 0, impulso = 0, raf = 0, last = performance.now();
  window.addEventListener('scroll', function () {
    var dy = scrollY - lastY; lastY = scrollY;
    impulso = Math.max(-900, Math.min(900, impulso + dy * 6));
    go();
  }, { passive: true });
  function frame(now) {
    raf = 0; if (document.hidden) return;
    // 30 cuadros por segundo alcanzan para pétalos (la mitad de trabajo)
    if (now - last < 31 && Math.abs(impulso) < 40) { raf = requestAnimationFrame(frame); return; }
    var dt = Math.min(0.05, (now - last) / 1000); last = now;
    impulso *= Math.pow(0.04, dt);           // el empujón del scroll se va apagando
    viento += ((Math.sin(now / 4200) * 18) - viento) * dt * 0.5;
    var giro = 1 + Math.min(4, Math.abs(impulso) / 160);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
    for (var i = 0; i < P.length; i++) {
      var p = P[i];
      p.ph += dt * giro;
      p.rot += p.vr * dt * giro;
      p.y += (p.vy - impulso * 0.35 * p.z) * dt;
      p.x += (viento + Math.sin(p.ph * 0.7) * p.sw * 0.6 + impulso * 0.06 * (i % 2 ? 1 : -1)) * dt * p.z;
      if (p.y > H + 30) { var q = nuevo(true); P[i] = q; continue; }
      if (p.y < -60) { p.y = H + 20; }
      if (p.x < -30) p.x = W + 20; else if (p.x > W + 30) p.x = -20;
      petalo(p);
    }
    raf = requestAnimationFrame(frame);
  }
  function go() { if (!raf && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(frame); } }
  window.addEventListener('resize', medir);
  document.addEventListener('visibilitychange', go);
  medir(); go();
})();
