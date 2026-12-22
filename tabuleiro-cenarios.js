/* ===== Gerador de cenários do Tabuleiro (mapas de batalha desenhados por código) ===== */
const TBGEN = (function () {
    const LW = 2100, LH = 1400;
    const CENARIOS = [
        ['floresta', 'Floresta', '🌲'], ['estrada', 'Estrada (emboscada)', '🛤️'], ['campo', 'Campos e fazenda', '🌾'], ['taverna', 'Taverna', '🍺'],
        ['masmorra', 'Masmorra', '🗝️'], ['caverna', 'Caverna', '🕳️'], ['deserto', 'Deserto', '🏜️'], ['neve', 'Neve e gelo', '❄️'],
        ['pantano', 'Pântano', '🐸'], ['praia', 'Praia', '🏖️'], ['praca', 'Praça da cidade', '⛲'], ['rio', 'Rio e ponte', '🌉'], ['montanha', 'Montanha', '⛰️'],
        ['navio', 'Convés de navio', '⛵'], ['salao', 'Salão do trono', '👑'], ['cemiterio', 'Cemitério', '🪦'], ['ruinas', 'Ruínas antigas', '🏛️'], ['porto', 'Porto e docas', '⚓'], ['acampamento', 'Acampamento', '🏕️']
    ];
    function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
    function mkNoise(R) {
        const P = new Float32Array(65536); for (let i = 0; i < P.length; i++) P[i] = R();
        const at = (x, y) => P[((y & 255) << 8) | (x & 255)];
        return (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf); return at(xi, yi) * (1 - u) * (1 - v) + at(xi + 1, yi) * u * (1 - v) + at(xi, yi + 1) * (1 - u) * v + at(xi + 1, yi + 1) * u * v; };
    }
    const fbm = (n, x, y, o) => { let s = 0, a = .5, f = 1, t = 0; for (let i = 0; i < o; i++) { s += a * n(x * f, y * f); t += a; f *= 2; a *= .5; } return s / t; };
    const ramp = (st, t) => { t = Math.max(0, Math.min(1, t)); const k = t * (st.length - 1), i = Math.min(st.length - 2, Math.floor(k)), f = k - i, a = st[i], b = st[i + 1]; return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f]; };
    const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
    const rgb = (c, a) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a == null ? 1 : a})`;
    const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

    /* campo de cor por pixel (resolução reduzida, depois ampliado) */
    function campo(ctx, fn, res) {
        const w = Math.ceil(LW / res), h = Math.ceil(LH / res), c = document.createElement('canvas'); c.width = w; c.height = h;
        const x = c.getContext('2d'), im = x.createImageData(w, h), d = im.data;
        for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const p = fn(i * res, j * res), o = (j * w + i) * 4; d[o] = p[0]; d[o + 1] = p[1]; d[o + 2] = p[2]; d[o + 3] = p[3] == null ? 255 : p[3]; }
        x.putImageData(im, 0, 0); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high'; ctx.drawImage(c, 0, 0, LW, LH);
    }
    /* terreno com relevo sombreado */
    function terreno(ctx, N, o) {
        const sc = o.sc || 260, oc = o.oc || 5, rel = o.rel == null ? 1.6 : o.rel, ox = o.ox || 0;
        const H = (x, y) => fbm(N, x / sc + ox, y / sc + 17, oc);
        campo(ctx, (x, y) => { const h = H(x, y), l = (H(x - 5, y - 5) - H(x + 5, y + 5)) * rel * 9, c = ramp(o.ramp, h * (o.k || 1.25) - (o.b || .1)); const s = 1 + l; return [c[0] * s, c[1] * s, c[2] * s]; }, o.res || 4);
    }
    function granulo(ctx, R, n, cols, rmin, rmax, a) { for (let i = 0; i < n; i++) { ctx.fillStyle = rgb(cols[(R() * cols.length) | 0], a); ctx.beginPath(); ctx.arc(R() * LW, R() * LH, rmin + R() * (rmax - rmin), 0, 6.3); ctx.fill(); } }
    function sombra(ctx, fn, dx, dy, a, bl) { ctx.save(); ctx.shadowColor = `rgba(0,0,0,${a})`; ctx.shadowBlur = bl || 10; ctx.shadowOffsetX = dx; ctx.shadowOffsetY = dy; fn(); ctx.restore(); }
    function blob(ctx, x, y, r, R, n, v) { n = n || 9; v = v || .28; ctx.beginPath(); for (let i = 0; i < n; i++) { const a = i / n * 6.2832, k = r * (1 - v + R() * v * 2); ctx[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * k, y + Math.sin(a) * k); } ctx.closePath(); }
    function arvore(ctx, x, y, r, R, tipo) {
        sombra(ctx, () => { ctx.fillStyle = 'rgba(0,0,0,.01)'; ctx.beginPath(); ctx.arc(x, y, r * .9, 0, 6.3); ctx.fill(); }, r * .35, r * .45, .55, r * .5);
        const base = tipo === 'seca' ? [[70, 58, 44], [96, 80, 58], [120, 100, 72]] : tipo === 'neve' ? [[210, 225, 235], [235, 243, 250], [250, 253, 255]] : tipo === 'palmeira' ? [[26, 92, 40], [48, 128, 52], [92, 170, 80]] : [[22, 70, 34], [38, 104, 46], [74, 140, 58]];
        if (tipo === 'pinheiro' || tipo === 'neve') {
            for (let k = 0; k < 3; k++) { const rr = r * (1 - k * .27), c = tipo === 'neve' ? base[k] : [[18, 62, 38], [30, 88, 48], [52, 118, 62]][k]; ctx.fillStyle = rgb(c); ctx.beginPath(); for (let i = 0; i < 16; i++) { const a = i / 16 * 6.2832 + k * .2, q = i % 2 ? rr * .55 : rr; ctx.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } ctx.closePath(); ctx.fill(); }
            if (tipo === 'neve') { ctx.fillStyle = 'rgba(40,70,60,.35)'; ctx.beginPath(); ctx.arc(x, y, r * .12, 0, 6.3); ctx.fill(); }
            return;
        }
        if (tipo === 'palmeira') { for (let i = 0; i < 9; i++) { const a = i / 9 * 6.2832 + R() * .3; ctx.strokeStyle = rgb(base[i % 2 + 0]); ctx.lineWidth = r * .22; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + Math.cos(a) * r * .6, y + Math.sin(a) * r * .6 - r * .1, x + Math.cos(a) * r, y + Math.sin(a) * r); ctx.stroke(); } ctx.fillStyle = '#5a3a1e'; ctx.beginPath(); ctx.arc(x, y, r * .13, 0, 6.3); ctx.fill(); return; }
        for (let k = 0; k < 3; k++) { const n = 6 + k; for (let i = 0; i < n; i++) { const a = R() * 6.28, d = R() * r * (.62 - k * .15), rr = r * (.5 - k * .09 + R() * .12); ctx.fillStyle = rgb(base[k], 1); ctx.beginPath(); ctx.arc(x + Math.cos(a) * d - k * r * .06, y + Math.sin(a) * d - k * r * .06, rr, 0, 6.3); ctx.fill(); } }
        if (tipo === 'seca') { ctx.strokeStyle = '#3a2c1e'; ctx.lineWidth = r * .09; for (let i = 0; i < 5; i++) { const a = R() * 6.28; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * r * .8, y + Math.sin(a) * r * .8); ctx.stroke(); } }
    }
    function pedra(ctx, x, y, r, R, tom, neve) {
        tom = tom || [120, 120, 124]; sombra(ctx, () => { blob(ctx, x, y, r, R, 9, .25); ctx.fillStyle = rgb(mix(tom, [20, 20, 20], .5)); ctx.fill(); }, r * .2, r * .25, .5, r * .3);
        const g = ctx.createRadialGradient(x - r * .35, y - r * .4, r * .1, x, y, r * 1.1); g.addColorStop(0, rgb(mix(tom, [255, 255, 255], .35))); g.addColorStop(1, rgb(mix(tom, [0, 0, 0], .3)));
        blob(ctx, x, y, r, R, 9, .22); ctx.fillStyle = g; ctx.fill(); if (neve) { ctx.fillStyle = 'rgba(245,250,255,.85)'; blob(ctx, x - r * .15, y - r * .2, r * .6, R, 8, .2); ctx.fill(); }
    }
    function curva(ctx, pts) { ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length - 1; i++) { const mx = (pts[i][0] + pts[i + 1][0]) / 2, my = (pts[i][1] + pts[i + 1][1]) / 2; ctx.quadraticCurveTo(pts[i][0], pts[i][1], mx, my); } const l = pts[pts.length - 1]; ctx.lineTo(l[0], l[1]); }
    function trilha(ctx, pts, larg, cor, borda, R) {
        ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        curva(ctx, pts); ctx.strokeStyle = rgb(borda, .55); ctx.lineWidth = larg * 1.35; ctx.stroke();
        curva(ctx, pts); ctx.strokeStyle = rgb(mix(borda, cor, .5)); ctx.lineWidth = larg * 1.1; ctx.stroke();
        curva(ctx, pts); ctx.strokeStyle = rgb(cor); ctx.lineWidth = larg; ctx.stroke();
        curva(ctx, pts); ctx.strokeStyle = rgb(mix(cor, [255, 255, 255], .12), .5); ctx.lineWidth = larg * .45; ctx.stroke();
        for (let i = 0; i < 220; i++) { const t = R(), k = Math.floor(t * (pts.length - 1)), a = pts[k], b = pts[k + 1], f = t * (pts.length - 1) - k; const x = a[0] + (b[0] - a[0]) * f + (R() - .5) * larg * .9, y = a[1] + (b[1] - a[1]) * f + (R() - .5) * larg * .9; ctx.fillStyle = rgb(mix(cor, [60, 50, 40], R()), .6); ctx.beginPath(); ctx.arc(x, y, 1 + R() * 3, 0, 6.3); ctx.fill(); }
    }
    function luz(ctx, x, y, r, cor, a) { const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, rgb(cor, a)); g.addColorStop(1, rgb(cor, 0)); ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, 6.3); ctx.fill(); ctx.restore(); }
    function mesa(ctx, x, y, r, R) {
        for (let i = 0; i < 5; i++) { const a = i / 5 * 6.28 + R(); sombra(ctx, () => { ctx.fillStyle = '#5b3a1c'; ctx.beginPath(); ctx.arc(x + Math.cos(a) * (r + 26), y + Math.sin(a) * (r + 26), 17, 0, 6.3); ctx.fill(); }, 3, 4, .5, 4); ctx.fillStyle = '#7a5230'; ctx.beginPath(); ctx.arc(x + Math.cos(a) * (r + 26) - 2, y + Math.sin(a) * (r + 26) - 2, 11, 0, 6.3); ctx.fill(); }
        sombra(ctx, () => { ctx.fillStyle = '#6b4424'; ctx.beginPath(); ctx.arc(x, y, r, 0, 6.3); ctx.fill(); }, 6, 8, .55, 8);
        const g = ctx.createRadialGradient(x - r * .3, y - r * .3, 2, x, y, r); g.addColorStop(0, '#a37445'); g.addColorStop(1, '#6f4826'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, 6.3); ctx.fill();
        ctx.strokeStyle = 'rgba(40,20,5,.35)'; ctx.lineWidth = 2; for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(x - r * .9, y + i * r * .3); ctx.lineTo(x + r * .9, y + i * r * .3); ctx.stroke(); }
        ctx.fillStyle = '#d9d2bd'; ctx.beginPath(); ctx.arc(x + r * .2, y - r * .1, 8, 0, 6.3); ctx.fill(); ctx.fillStyle = '#c9a24a'; ctx.beginPath(); ctx.arc(x - r * .3, y + r * .25, 6, 0, 6.3); ctx.fill();
    }
    function barril(ctx, x, y, r) { sombra(ctx, () => { ctx.fillStyle = '#5a3818'; ctx.beginPath(); ctx.arc(x, y, r, 0, 6.3); ctx.fill(); }, 4, 5, .5, 5); const g = ctx.createRadialGradient(x - r * .3, y - r * .3, 1, x, y, r); g.addColorStop(0, '#a67a48'); g.addColorStop(1, '#6a4524'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, 6.3); ctx.fill(); ctx.strokeStyle = '#2d2d30'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, y, r * .72, 0, 6.3); ctx.stroke(); ctx.beginPath(); ctx.arc(x, y, r * .35, 0, 6.3); ctx.stroke(); }
    function caixa(ctx, x, y, w, h, a) { ctx.save(); ctx.translate(x, y); ctx.rotate(a || 0); sombra(ctx, () => { ctx.fillStyle = '#5a3a1c'; ctx.fillRect(-w / 2, -h / 2, w, h); }, 4, 5, .5, 5); ctx.fillStyle = '#9a6e3e'; ctx.fillRect(-w / 2, -h / 2, w, h); ctx.strokeStyle = '#4a2e14'; ctx.lineWidth = 3; ctx.strokeRect(-w / 2 + 2, -h / 2 + 2, w - 4, h - 4); ctx.beginPath(); ctx.moveTo(-w / 2, -h / 2); ctx.lineTo(w / 2, h / 2); ctx.moveTo(w / 2, -h / 2); ctx.lineTo(-w / 2, h / 2); ctx.stroke(); ctx.restore(); }
    function telhado(ctx, x, y, w, h, cor, R, vert) {
        sombra(ctx, () => { ctx.fillStyle = '#111'; ctx.fillRect(x, y, w, h); }, 14, 18, .55, 14);
        const a = mix(cor, [255, 255, 255], .12), b = mix(cor, [0, 0, 0], .28);
        ctx.fillStyle = rgb(a); ctx.fillRect(x, y, w, h);
        if (!vert) { ctx.fillStyle = rgb(b); ctx.fillRect(x, y + h / 2, w, h / 2); ctx.strokeStyle = 'rgba(0,0,0,.28)'; ctx.lineWidth = 2; for (let j = y + 14; j < y + h; j += 14) { ctx.beginPath(); ctx.moveTo(x, j); ctx.lineTo(x + w, j); ctx.stroke(); } ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.fillRect(x, y + h / 2 - 3, w, 6); }
        else { ctx.fillStyle = rgb(b); ctx.fillRect(x + w / 2, y, w / 2, h); ctx.strokeStyle = 'rgba(0,0,0,.28)'; ctx.lineWidth = 2; for (let i = x + 14; i < x + w; i += 14) { ctx.beginPath(); ctx.moveTo(i, y); ctx.lineTo(i, y + h); ctx.stroke(); } ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.fillRect(x + w / 2 - 3, y, 6, h); }
        ctx.strokeStyle = 'rgba(0,0,0,.5)'; ctx.lineWidth = 3; ctx.strokeRect(x, y, w, h);
        ctx.fillStyle = '#6a625a'; ctx.fillRect(x + w * .72, y + h * .2, 26, 26); ctx.fillStyle = '#2a2622'; ctx.fillRect(x + w * .72 + 5, y + h * .2 + 5, 16, 16);
    }
    function capim(ctx, R, n, cores) { ctx.lineWidth = 1.5; for (let i = 0; i < n; i++) { const x = R() * LW, y = R() * LH; ctx.strokeStyle = rgb(cores[(R() * cores.length) | 0], .55); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + (R() - .5) * 6, y - 4 - R() * 7); ctx.moveTo(x + 3, y); ctx.lineTo(x + 3 + (R() - .5) * 6, y - 3 - R() * 6); ctx.stroke(); } }
    function flores(ctx, R, n, cores) { for (let i = 0; i < n; i++) { const x = R() * LW, y = R() * LH; ctx.fillStyle = rgb(hex(cores[(R() * cores.length) | 0])); ctx.beginPath(); ctx.arc(x, y, 2 + R() * 2, 0, 6.3); ctx.fill(); } }
    function agua(ctx, N, pred, cores, res) {
        campo(ctx, (x, y) => { const m = pred(x, y); if (m <= 0) return [0, 0, 0, 0]; const w = fbm(N, x / 60 + 40, y / 60, 3), r = Math.sin((x * .03 + y * .018) + w * 8) * .5 + .5, c = ramp(cores, .25 + .5 * w + .25 * r), edge = Math.min(1, m * 5); const mc = mix([70, 96, 80], c, Math.min(1, edge * .9 + .1)); return [mc[0], mc[1], mc[2], 255]; }, res || 3);
    }
    function final(ctx, R, fria, vig) {
        const g = ctx.createRadialGradient(LW / 2, LH / 2, LH * .35, LW / 2, LH / 2, LW * .72); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(0,0,10,${vig == null ? .42 : vig})`); ctx.fillStyle = g; ctx.fillRect(0, 0, LW, LH);
        if (fria) { ctx.fillStyle = 'rgba(80,110,170,.06)'; ctx.fillRect(0, 0, LW, LH); }
        const im = ctx.getImageData(0, 0, LW, LH), d = im.data; for (let i = 0; i < d.length; i += 4) { const n = (R() - .5) * 9; d[i] += n; d[i + 1] += n; d[i + 2] += n; } ctx.putImageData(im, 0, 0);
    }
    const dispersar = (R, n, f, minD, ev) => { const pts = []; let t = 0; while (pts.length < n && t++ < n * 40) { const x = 40 + R() * (LW - 80), y = 40 + R() * (LH - 80); if (ev && ev(x, y)) continue; if (pts.every(p => Math.hypot(p[0] - x, p[1] - y) > minD)) pts.push([x, y]); } pts.forEach(p => f(p[0], p[1])); return pts; };

    /* ---------- os cenários ---------- */
    const CEN = {
        floresta(c, R, N) {
            terreno(c, N, { ramp: [[28, 62, 30], [46, 92, 40], [70, 120, 50], [92, 140, 58]], sc: 220, rel: 1.4 }); granulo(c, R, 700, [[24, 54, 26], [80, 120, 50]], 2, 9, .22); capim(c, R, 1800, [[120, 170, 70], [60, 110, 50]]); flores(c, R, 120, ['#e8d34a', '#e8e8f0', '#d56a8a']);
            const tr = [[0, 760], [420, 700], [820, 780], [1250, 640], [1700, 720], [2100, 660]]; trilha(c, tr, 70, [122, 96, 60], [70, 52, 30], R);
            const lag = (x, y) => tr.some((p, i) => i < tr.length - 1 && Math.hypot(x - (p[0] + tr[i + 1][0]) / 2, y - (p[1] + tr[i + 1][1]) / 2) < 190);
            dispersar(R, 14, (x, y) => pedra(c, x, y, 14 + R() * 26, R, [112, 116, 108]), 90, lag);
            dispersar(R, 60, (x, y) => arvore(c, x, y, 52 + R() * 44, R, R() < .2 ? 'pinheiro' : 'copa'), 105, lag);
            for (let i = 0; i < 40; i++) arvore(c, R() * LW, R() * LH, 18 + R() * 14, R, 'copa');
        },
        estrada(c, R, N) {
            terreno(c, N, { ramp: [[60, 98, 44], [84, 124, 52], [112, 146, 62], [136, 160, 72]], sc: 300, rel: 1.2 }); granulo(c, R, 500, [[50, 90, 40], [130, 160, 70]], 2, 8, .2); capim(c, R, 1800, [[150, 180, 80], [70, 120, 50]]); flores(c, R, 160, ['#f2e25a', '#ffffff', '#c86ad0']);
            const tr = [[-40, 520], [400, 640], [800, 700], [1150, 620], [1500, 760], [2150, 860]]; trilha(c, tr, 150, [150, 118, 74], [96, 72, 40], R);
            const lag = (x, y) => tr.some((p, i) => i < tr.length - 1 && Math.hypot(x - (p[0] + tr[i + 1][0]) / 2, y - (p[1] + tr[i + 1][1]) / 2) < 190);
            dispersar(R, 20, (x, y) => pedra(c, x, y, 12 + R() * 22, R, [128, 122, 112]), 80, lag);
            dispersar(R, 34, (x, y) => arvore(c, x, y, 48 + R() * 38, R, 'copa'), 130, lag);
            // carroça tombada e caixas
            c.save(); c.translate(1000, 690); c.rotate(.5); sombra(c, () => { c.fillStyle = '#4a3018'; c.fillRect(-90, -45, 180, 90); }, 8, 10, .55, 8); c.fillStyle = '#8a5f34'; c.fillRect(-90, -45, 180, 90); c.strokeStyle = '#3a2410'; c.lineWidth = 4; for (let i = -70; i <= 70; i += 35) { c.beginPath(); c.moveTo(i, -45); c.lineTo(i, 45); c.stroke(); } c.strokeRect(-90, -45, 180, 90); c.fillStyle = '#2a1c10'; c.beginPath(); c.arc(-60, 58, 30, 0, 6.3); c.arc(60, -58, 30, 0, 6.3); c.fill(); c.restore();
            caixa(c, 1130, 790, 44, 40, .3); caixa(c, 1180, 760, 36, 34, -.4); caixa(c, 880, 600, 40, 38, .8);
        },
        campo(c, R, N) {
            terreno(c, N, { ramp: [[82, 120, 52], [110, 146, 62], [140, 168, 74]], sc: 380, rel: .8 });
            const faixa = (x, y, w, h, cor, vert) => { c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.fillStyle = rgb(cor[0]); c.fillRect(x, y, w, h); for (let i = 0; i < (vert ? w : h); i += 14) { c.fillStyle = rgb(cor[(i / 14) % 2 ? 1 : 0]); if (vert) c.fillRect(x + i, y, 7, h); else c.fillRect(x, y + i, w, 7); } c.fillStyle = 'rgba(0,0,0,.12)'; c.fillRect(x, y, w, 6); c.restore(); };
            faixa(120, 140, 640, 420, [[214, 178, 70], [196, 158, 56]], false); faixa(860, 120, 520, 380, [[92, 140, 56], [76, 120, 46]], true); faixa(1460, 160, 500, 460, [[196, 150, 60], [176, 134, 50]], false); faixa(140, 860, 560, 400, [[120, 150, 60], [100, 130, 50]], true);
            trilha(c, [[-20, 680], [500, 640], [1000, 700], [1500, 670], [2150, 720]], 70, [160, 128, 80], [100, 76, 44], R);
            telhado(c, 1000, 880, 300, 190, [150, 70, 50], R, false); telhado(c, 1340, 960, 170, 130, [130, 90, 60], R, true);
            c.strokeStyle = '#6a4a2a'; c.lineWidth = 6; c.strokeRect(940, 820, 640, 330); for (let x = 940; x <= 1580; x += 40) { c.fillStyle = '#7a5a34'; c.fillRect(x - 4, 814, 8, 12); c.fillRect(x - 4, 1144, 8, 12); }
            for (let i = 0; i < 6; i++) { const x = 1650 + R() * 300, y = 880 + R() * 360; sombra(c, () => { c.fillStyle = '#c9a548'; c.beginPath(); c.arc(x, y, 34, 0, 6.3); c.fill(); }, 6, 8, .5, 6); const g = c.createRadialGradient(x - 8, y - 8, 2, x, y, 34); g.addColorStop(0, '#f0d27a'); g.addColorStop(1, '#b08a36'); c.fillStyle = g; c.beginPath(); c.arc(x, y, 34, 0, 6.3); c.fill(); }
            dispersar(R, 14, (x, y) => arvore(c, x, y, 50 + R() * 30, R, 'copa'), 120, (x, y) => y > 800 && x > 900 && x < 1600 && y < 1180);
            capim(c, R, 900, [[150, 180, 80]]);
        },
        taverna(c, R, N) {
            c.fillStyle = '#0c0907'; c.fillRect(0, 0, LW, LH);
            const X = 150, Y = 120, W = 1800, Hh = 1160;
            c.save(); c.beginPath(); c.rect(X, Y, W, Hh); c.clip();
            let y = Y; let row = 0; while (y < Y + Hh) { let x = X - R() * 200; while (x < X + W) { const l = 160 + R() * 220, t = .78 + R() * .3; c.fillStyle = rgb(mix([120, 78, 44], [168, 116, 66], R()), 1); c.fillStyle = rgb([(110 + R() * 40) * t, (72 + R() * 28) * t, (40 + R() * 20) * t]); c.fillRect(x, y, l, 34); c.strokeStyle = 'rgba(30,16,6,.55)'; c.lineWidth = 2; c.strokeRect(x, y, l, 34); x += l; } y += 34; row++; }
            c.restore();
            const sh = (a, b, w, h) => { sombra(c, () => { c.fillStyle = '#2a1a0c'; c.fillRect(a, b, w, h); }, 0, 0, .8, 22); };
            sh(X - 50, Y - 50, W + 100, 50); sh(X - 50, Y + Hh, W + 100, 50); sh(X - 50, Y - 50, 50, Hh + 100); sh(X + W, Y - 50, 50, Hh + 100);
            const par = (a, b, w, h) => { const g = c.createLinearGradient(a, b, a + w, b + h); g.addColorStop(0, '#6a5a4a'); g.addColorStop(1, '#40362c'); c.fillStyle = g; c.fillRect(a, b, w, h); c.strokeStyle = 'rgba(0,0,0,.5)'; c.lineWidth = 2; for (let i = 0; i < Math.max(w, h); i += 40) { c.beginPath(); if (w > h) { c.moveTo(a + i, b); c.lineTo(a + i, b + h); } else { c.moveTo(a, b + i); c.lineTo(a + w, b + i); } c.stroke(); } };
            par(X - 50, Y - 50, W + 100, 50); par(X - 50, Y + Hh, 840, 50); par(X + 1010, Y + Hh, 890, 50); par(X - 50, Y - 50, 50, Hh + 100); par(X + W, Y - 50, 50, Hh + 100);
            c.fillStyle = '#6a3a1a'; c.fillRect(X + 840, Y + Hh - 4, 170, 58); c.strokeStyle = '#2a1608'; c.lineWidth = 4; c.strokeRect(X + 840, Y + Hh - 4, 170, 58);
            c.fillStyle = '#7a1e1e'; c.fillRect(X + 640, Y + 460, 520, 340); c.strokeStyle = '#d6b45a'; c.lineWidth = 8; c.strokeRect(X + 656, Y + 476, 488, 308); c.strokeStyle = '#4a0e0e'; c.lineWidth = 3; c.strokeRect(X + 676, Y + 496, 448, 268);
            sombra(c, () => { c.fillStyle = '#4a2c14'; c.fillRect(X + 160, Y + 40, 1100, 100); }, 6, 10, .6, 10); const bg = c.createLinearGradient(0, Y + 40, 0, Y + 140); bg.addColorStop(0, '#9a6a3a'); bg.addColorStop(1, '#6a4422'); c.fillStyle = bg; c.fillRect(X + 160, Y + 40, 1100, 100);
            for (let i = 0; i < 9; i++) { c.fillStyle = i % 2 ? '#c9a24a' : '#8fb0c0'; c.beginPath(); c.arc(X + 220 + i * 120, Y + 90, 14, 0, 6.3); c.fill(); }
            sombra(c, () => { c.fillStyle = '#3a3a3e'; c.fillRect(X + W - 240, Y + 30, 230, 70); }, 4, 8, .6, 8); c.fillStyle = '#58585e'; c.fillRect(X + W - 240, Y + 30, 230, 70); c.fillStyle = '#1a0e06'; c.fillRect(X + W - 205, Y + 38, 160, 54); luz(c, X + W - 125, Y + 66, 230, [255, 140, 40], .9); luz(c, X + W - 125, Y + 66, 90, [255, 220, 120], .8);
            [[X + 1280, Y + 300], [X + 330, Y + 330], [X + 1450, Y + 880], [X + 360, Y + 900], [X + 980, Y + 260], [X + 1560, Y + 560]].forEach(p => mesa(c, p[0], p[1], 62, R));
            [[X + 90, Y + 90], [X + 150, Y + 130], [X + 90, Y + 190], [X + 1680, Y + 1050], [X + 1620, Y + 1010]].forEach(p => barril(c, p[0], p[1], 36)); caixa(c, X + 1680, Y + 960, 70, 56, .1); caixa(c, X + 1630, Y + 880, 48, 44, -.3);
            [[X + 300, Y + 8], [X + 900, Y + 8], [X + 1500, Y + 8]].forEach(p => { c.fillStyle = 'rgba(170,210,255,.6)'; c.fillRect(p[0], p[1] - 40, 120, 30); });
            [[X + 330, Y + 330], [X + 1280, Y + 300], [X + 1450, Y + 880], [X + 360, Y + 900]].forEach(p => luz(c, p[0], p[1], 230, [255, 160, 60], .38));
            luz(c, X + W - 125, Y + 300, 520, [255, 150, 50], .28);
        },
        masmorra(c, R, N) {
            campo(c, (x, y) => { const v = fbm(N, x / 50, y / 50, 4); const k = 22 + v * 26; return [k, k * .98, k * 1.05]; }, 5);
            const salas = []; let t = 0; while (salas.length < 7 && t++ < 200) { const w = (4 + ((R() * 6) | 0)) * 70, h = (3 + ((R() * 4) | 0)) * 70, x = (1 + ((R() * 24) | 0)) * 70, y = (1 + ((R() * 14) | 0)) * 70; if (x + w > LW - 70 || y + h > LH - 70) continue; if (salas.every(s => x > s.x + s.w + 140 || s.x > x + w + 140 || y > s.y + s.h + 140 || s.y > y + h + 140)) salas.push({ x, y, w, h }); }
            const pisos = []; salas.forEach(s => pisos.push([s.x, s.y, s.w, s.h]));
            salas.sort((a, b) => a.x - b.x); for (let i = 0; i < salas.length - 1; i++) { const a = salas[i], b = salas[i + 1], ax = Math.round((a.x + a.w / 2) / 70) * 70, ay = Math.round((a.y + a.h / 2) / 70) * 70, bx = Math.round((b.x + b.w / 2) / 70) * 70, by = Math.round((b.y + b.h / 2) / 70) * 70; pisos.push([Math.min(ax, bx), ay - 35, Math.abs(bx - ax) + 70, 70]); pisos.push([bx - 35, Math.min(ay, by), 70, Math.abs(by - ay) + 70]); }
            c.save(); c.shadowColor = 'rgba(0,0,0,.95)'; c.shadowBlur = 34; c.fillStyle = '#000'; pisos.forEach(p => c.fillRect(p[0], p[1], p[2], p[3])); c.restore();
            c.save(); c.beginPath(); pisos.forEach(p => c.rect(p[0], p[1], p[2], p[3])); c.clip();
            for (let y = 0; y < LH; y += 70) for (let x = 0; x < LW; x += 70) { const v = fbm(N, x / 140 + 9, y / 140, 3), k = 70 + v * 70 + R() * 14; c.fillStyle = `rgb(${k * 1.0},${k * .98},${k * 1.04})`; c.fillRect(x, y, 70, 70); c.strokeStyle = 'rgba(10,10,14,.55)'; c.lineWidth = 3; c.strokeRect(x + 1, y + 1, 68, 68); c.strokeStyle = 'rgba(255,255,255,.06)'; c.lineWidth = 2; c.beginPath(); c.moveTo(x + 4, y + 66); c.lineTo(x + 4, y + 4); c.lineTo(x + 66, y + 4); c.stroke(); if (R() < .08) { c.strokeStyle = 'rgba(0,0,0,.5)'; c.lineWidth = 2; c.beginPath(); c.moveTo(x + R() * 70, y); c.lineTo(x + R() * 70, y + 70); c.stroke(); } }
            c.restore();
            c.save(); c.globalCompositeOperation = 'source-over'; pisos.forEach(p => { const g = c.createLinearGradient(p[0], p[1], p[0], p[1] + 40); }); c.restore();
            salas.forEach((s, i) => {
                for (const [px, py] of [[s.x + 20, s.y + 20], [s.x + s.w - 20, s.y + 20], [s.x + 20, s.y + s.h - 20], [s.x + s.w - 20, s.y + s.h - 20]]) { luz(c, px, py, 170, [255, 150, 60], .3); c.fillStyle = '#2a1a0c'; c.beginPath(); c.arc(px, py, 7, 0, 6.3); c.fill(); luz(c, px, py, 22, [255, 220, 120], .9); }
                if (s.w >= 420 && s.h >= 280) for (let k = 0; k < 2; k++) { const px = s.x + 140 + k * (s.w - 280), py = s.y + 140; sombra(c, () => { c.fillStyle = '#555'; c.beginPath(); c.arc(px, py, 30, 0, 6.3); c.fill(); }, 8, 10, .6, 8); const g = c.createRadialGradient(px - 8, py - 8, 2, px, py, 30); g.addColorStop(0, '#9a9a9e'); g.addColorStop(1, '#55555a'); c.fillStyle = g; c.beginPath(); c.arc(px, py, 30, 0, 6.3); c.fill(); }
                if (i % 3 === 0) caixa(c, s.x + s.w - 70, s.y + s.h - 60, 60, 44, .1); if (i % 3 === 1) { c.fillStyle = '#d8d2c0'; for (let k = 0; k < 8; k++) { c.beginPath(); c.arc(s.x + 90 + R() * 80, s.y + 90 + R() * 60, 3 + R() * 5, 0, 6.3); c.fill(); } }
                c.fillStyle = '#6a4222'; c.fillRect(s.x - 10, s.y + 105, 20, 70); c.strokeStyle = '#2a1608'; c.lineWidth = 3; c.strokeRect(s.x - 10, s.y + 105, 20, 70);
            });
        },
        caverna(c, R, N) {
            const lim = .47, H = (x, y) => fbm(N, x / 300 + 3, y / 300, 5), H2 = (x, y) => fbm(N, x / 170 + 40, y / 170 + 40, 4);
            campo(c, (x, y) => { const h = H(x, y), t = h - lim; if (t < 0) { const k = 16 + fbm(N, x / 30, y / 30, 3) * 22; return [k, k * .95, k * .92]; } const tx = fbm(N, x / 40, y / 40, 3); const base = ramp([[60, 52, 46], [96, 84, 70], [124, 108, 88]], .3 + tx * .7), e = Math.min(1, t * 14), wa = H2(x, y); if (wa > .64) { const w = Math.min(1, (wa - .64) * 14); const wc = mix(base, [30, 100, 130], w * .9); const ee = mix([12, 10, 10], wc, e); return ee; } return mix([10, 8, 8], base, e); }, 3);
            capim(c, R, 0, []); dispersar(R, 36, (x, y) => { if (H(x, y) > lim + .03 && H2(x, y) < .62) { c.fillStyle = 'rgba(0,0,0,.4)'; blob(c, x + 4, y + 5, 12 + R() * 10, R); c.fill(); pedra(c, x, y, 10 + R() * 14, R, [100, 90, 80]); } }, 70);
            dispersar(R, 14, (x, y) => { if (H(x, y) > lim + .03 && H2(x, y) < .62) { const col = R() < .5 ? [90, 170, 255] : [190, 110, 255]; luz(c, x, y, 150, col, .5); for (let k = 0; k < 4; k++) { const a = R() * 6.28, l = 16 + R() * 20; c.fillStyle = rgb(mix(col, [255, 255, 255], .4)); c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a - .15) * l, y + Math.sin(a - .15) * l); c.lineTo(x + Math.cos(a) * l * 1.25, y + Math.sin(a) * l * 1.25); c.lineTo(x + Math.cos(a + .15) * l, y + Math.sin(a + .15) * l); c.fill(); } } }, 160);
        },
        deserto(c, R, N) {
            campo(c, (x, y) => { const w = fbm(N, x / 420, y / 420, 3), d = Math.sin((x * .6 + y * .8) / 70 + w * 14) * .5 + .5, h = w * .6 + d * .4, l = (Math.sin(((x - 3) * .6 + (y - 3) * .8) / 70 + w * 14) - Math.sin(((x + 3) * .6 + (y + 3) * .8) / 70 + w * 14)) * 5; const c0 = ramp([[168, 130, 78], [206, 168, 104], [232, 200, 140], [244, 222, 170]], h * 1.15 - .05), s = 1 + l * .05; return [c0[0] * s, c0[1] * s, c0[2] * s]; }, 3);
            granulo(c, R, 1500, [[250, 230, 180], [150, 110, 60]], 1, 3, .35);
            dispersar(R, 14, (x, y) => pedra(c, x, y, 16 + R() * 26, R, [150, 110, 76]), 120);
            dispersar(R, 8, (x, y) => { sombra(c, () => { c.fillStyle = '#2f6a3a'; c.beginPath(); c.ellipse(x, y, 11, 26, 0, 0, 6.3); c.fill(); }, 6, 8, .4, 4); c.fillStyle = '#3f8a4a'; c.beginPath(); c.ellipse(x, y, 10, 25, 0, 0, 6.3); c.fill(); c.beginPath(); c.ellipse(x - 20, y - 8, 7, 16, .6, 0, 6.3); c.fill(); }, 140);
            c.strokeStyle = 'rgba(120,80,40,.4)'; c.lineWidth = 6; c.setLineDash([10, 22]); curva(c, [[0, 1100], [600, 900], [1200, 950], [2100, 700]]); c.stroke(); c.setLineDash([]);
            c.fillStyle = '#e9e1cf'; for (let i = 0; i < 12; i++) { c.save(); c.translate(1500 + i * 14, 400 + Math.sin(i) * 20); c.rotate(i * .5); c.fillRect(-14, -3, 28, 6); c.restore(); }
        },
        neve(c, R, N) {
            terreno(c, N, { ramp: [[190, 208, 226], [220, 232, 244], [244, 249, 253], [255, 255, 255]], sc: 300, rel: 1.3, k: 1.1, b: 0 });
            const lx = 1250, ly = 820; campo(c, (x, y) => { const d = Math.hypot((x - lx) / 460, (y - ly) / 280) + (fbm(N, x / 80, y / 80, 3) - .5) * .35; if (d > 1) return [0, 0, 0, 0]; const e = 1 - d, w = ramp([[150, 200, 225], [190, 228, 244], [220, 244, 252]], e * 1.3 + fbm(N, x / 50, y / 50, 3) * .3); return [w[0], w[1], w[2], 255]; }, 3);
            c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 2; for (let i = 0; i < 24; i++) { const x = lx + (R() - .5) * 600, y = ly + (R() - .5) * 300; c.beginPath(); c.moveTo(x, y); for (let k = 0; k < 4; k++) c.lineTo(x + (R() - .5) * 120, y + (R() - .5) * 80); c.stroke(); }
            const fora = (x, y) => Math.hypot((x - lx) / 520, (y - ly) / 340) < 1;
            dispersar(R, 14, (x, y) => pedra(c, x, y, 14 + R() * 24, R, [118, 124, 134], true), 110, fora); dispersar(R, 36, (x, y) => arvore(c, x, y, 46 + R() * 36, R, 'neve'), 105, fora);
            c.fillStyle = 'rgba(120,150,190,.35)'; for (let i = 0; i < 40; i++) { const x = 200 + i * 22, y = 1100 + Math.sin(i * .7) * 30; c.beginPath(); c.ellipse(x + (i % 2) * 10, y + (i % 2) * 14, 6, 10, .3, 0, 6.3); c.fill(); }
        },
        pantano(c, R, N) {
            terreno(c, N, { ramp: [[40, 52, 30], [62, 76, 38], [86, 96, 46], [110, 112, 56]], sc: 240, rel: .9 });
            const A = (x, y) => fbm(N, x / 210 + 11, y / 210 + 5, 4) - .56;
            agua(c, N, (x, y) => A(x, y), [[22, 52, 50], [34, 78, 70], [58, 110, 92]], 3);
            for (let i = 0; i < 90; i++) { const x = R() * LW, y = R() * LH; if (A(x, y) > .02) { c.fillStyle = rgb([50 + R() * 30, 110 + R() * 40, 50]); c.beginPath(); c.arc(x, y, 8 + R() * 10, .4, 6.0); c.lineTo(x, y); c.fill(); } }
            granulo(c, R, 400, [[30, 40, 24], [100, 120, 50]], 2, 7, .3);
            dispersar(R, 70, (x, y) => { if (A(x, y) < -.01) { c.strokeStyle = '#6a7a30'; c.lineWidth = 2; for (let k = 0; k < 7; k++) { c.beginPath(); c.moveTo(x, y); c.lineTo(x + (R() - .5) * 26, y + (R() - .5) * 26); c.stroke(); } c.fillStyle = '#6a3a1a'; c.beginPath(); c.arc(x, y, 3, 0, 6.3); c.fill(); } }, 60);
            dispersar(R, 14, (x, y) => { if (A(x, y) < -.03) arvore(c, x, y, 40 + R() * 30, R, 'seca'); }, 130);
            dispersar(R, 6, (x, y) => { c.save(); c.translate(x, y); c.rotate(R() * 3); c.fillStyle = '#4a3418'; c.fillRect(-60, -9, 120, 18); c.fillStyle = '#6a4c26'; c.fillRect(-60, -9, 120, 8); c.restore(); }, 220);
            c.fillStyle = 'rgba(200,225,210,.07)'; for (let i = 0; i < 26; i++) { c.beginPath(); c.ellipse(R() * LW, R() * LH, 150 + R() * 200, 50 + R() * 70, R() * 3, 0, 6.3); c.fill(); }
        },
        praia(c, R, N) {
            const lin = x => 1180 + Math.sin(x * 0 + 0) * 0; const costa = y => 520 + Math.sin(y / 170) * 70 + Math.sin(y / 61 + 2) * 22 + (fbm(N, y / 120, 3, 2) - .5) * 70;
            campo(c, (x, y) => { const t = x - costa(y); if (t < 0) { const d = Math.min(1, -t / 700), w = ramp([[120, 205, 205], [58, 160, 190], [20, 96, 150], [12, 66, 120]], d * 1.15), r = Math.sin(x / 26 + y / 90 + fbm(N, x / 80, y / 80, 2) * 6) * .5 + .5; return [w[0] + r * 12, w[1] + r * 14, w[2] + r * 10]; } const s = fbm(N, x / 90, y / 90, 4), wet = Math.max(0, 1 - t / 70), c0 = ramp([[222, 200, 150], [238, 220, 170], [248, 234, 196]], s), m = mix(c0, [168, 142, 100], wet * .7); return m; }, 3);
            c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 6; c.beginPath(); for (let y = 0; y <= LH; y += 10) { const x = costa(y) - 12 + Math.sin(y / 33) * 6; c[y ? 'lineTo' : 'moveTo'](x, y); } c.stroke(); c.strokeStyle = 'rgba(255,255,255,.4)'; c.lineWidth = 3; c.beginPath(); for (let y = 0; y <= LH; y += 10) { const x = costa(y) - 52 + Math.sin(y / 41 + 1) * 9; c[y ? 'lineTo' : 'moveTo'](x, y); } c.stroke();
            granulo(c, R, 1200, [[255, 245, 215], [170, 140, 100]], 1, 3, .4);
            dispersar(R, 10, (x, y) => { if (x > costa(y) + 160) arvore(c, x, y, 70 + R() * 24, R, 'palmeira'); }, 160); dispersar(R, 12, (x, y) => { if (x > costa(y) + 40) pedra(c, x, y, 12 + R() * 22, R, [108, 104, 96]); }, 100);
            dispersar(R, 5, (x, y) => { if (x < costa(y) - 40) pedra(c, x, y, 20 + R() * 26, R, [84, 90, 90]); }, 260);
            c.save(); c.translate(costa(900) + 120, 900); c.rotate(.3); sombra(c, () => { c.fillStyle = '#3a2412'; c.beginPath(); c.ellipse(0, 0, 120, 42, 0, 0, 6.3); c.fill(); }, 8, 10, .5, 8); c.fillStyle = '#8a5a30'; c.beginPath(); c.ellipse(0, 0, 118, 40, 0, 0, 6.3); c.fill(); c.fillStyle = '#5e3a1a'; c.beginPath(); c.ellipse(0, 0, 92, 26, 0, 0, 6.3); c.fill(); c.restore();
        },
        praca(c, R, N) {
            campo(c, (x, y) => { const k = 100 + fbm(N, x / 30, y / 30, 3) * 50; return [k, k * .97, k * .92]; }, 4);
            c.lineWidth = 1.2; for (let y = 0; y < LH; y += 22) for (let x = ((y / 22) % 2) * 15; x < LW; x += 30) { const k = 92 + R() * 56; c.fillStyle = `rgba(${k},${k * .96},${k * .9},.55)`; c.fillRect(x + 1, y + 1, 27, 19); c.strokeStyle = 'rgba(30,26,22,.5)'; c.strokeRect(x + .5, y + .5, 28, 20); }
            const cx = 1050, cy = 700; [[250, '#85807a'], [230, '#a8a39a'], [205, '#4aa0c0'], [110, '#8d887f'], [96, '#6ab8d6'], [34, '#bdb8ae']].forEach(([r, col], i) => { if (i === 0) sombra(c, () => { c.fillStyle = col; c.beginPath(); c.arc(cx, cy, r, 0, 6.3); c.fill(); }, 10, 12, .5, 12); c.fillStyle = col; c.beginPath(); c.arc(cx, cy, r, 0, 6.3); c.fill(); }); c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 3; for (let i = 0; i < 6; i++) { c.beginPath(); c.arc(cx, cy, 130 + i * 12, i, i + 1.1); c.stroke(); }
            const cores = [[180, 60, 60], [60, 110, 170], [200, 160, 50], [70, 140, 80], [150, 80, 150]]; [[280, 260], [420, 520], [1500, 280], [1620, 520], [380, 1000], [1560, 1030]].forEach((p, i) => { const col = cores[i % 5]; sombra(c, () => { c.fillStyle = '#111'; c.fillRect(p[0], p[1], 120, 90); }, 8, 10, .5, 8); for (let k = 0; k < 10; k++) { c.fillStyle = k % 2 ? rgb(col) : '#efe6d2'; c.fillRect(p[0] + k * 12, p[1], 12, 90); } c.strokeStyle = 'rgba(0,0,0,.45)'; c.lineWidth = 3; c.strokeRect(p[0], p[1], 120, 90); caixa(c, p[0] + 140, p[1] + 20, 34, 30, R()); });
            telhado(c, 80, 40, 420, 150, [168, 76, 54], R, false); telhado(c, 560, 30, 300, 140, [90, 90, 110], R, false); telhado(c, 1300, 40, 460, 160, [150, 100, 62], R, false); telhado(c, 1820, 60, 220, 190, [120, 70, 70], R, true); telhado(c, 60, 1180, 480, 170, [110, 90, 70], R, false); telhado(c, 1400, 1190, 520, 160, [160, 80, 60], R, false);
            [[700, 420], [1400, 420], [700, 980], [1400, 980]].forEach(p => { sombra(c, () => { c.fillStyle = '#222'; c.beginPath(); c.arc(p[0], p[1], 9, 0, 6.3); c.fill(); }, 5, 6, .6, 4); c.fillStyle = '#2a2a2e'; c.beginPath(); c.arc(p[0], p[1], 8, 0, 6.3); c.fill(); luz(c, p[0], p[1], 120, [255, 200, 110], .35); });
            dispersar(R, 6, (x, y) => { if (Math.hypot(x - cx, y - cy) > 330 && y > 220 && y < 1180) arvore(c, x, y, 50, R, 'copa'); }, 200);
        },
        rio(c, R, N) {
            terreno(c, N, { ramp: [[60, 100, 44], [84, 126, 52], [112, 148, 62], [134, 162, 72]], sc: 300, rel: 1.2 }); granulo(c, R, 500, [[50, 90, 40], [130, 160, 70]], 2, 8, .2); capim(c, R, 1500, [[150, 180, 80], [70, 120, 50]]);
            const rc = x => 700 + Math.sin(x / 230) * 90 + Math.sin(x / 83 + 1) * 22 + (fbm(N, x / 200, 8, 2) - .5) * 70;
            campo(c, (x, y) => { const d = Math.abs(y - rc(x)), w = 175 + Math.sin(x / 130) * 28; if (d > w + 36) return [0, 0, 0, 0]; if (d > w) { const e = 1 - (d - w) / 36, s = [196, 176, 130]; return [s[0], s[1], s[2], 255 * e]; } const t = d / w, wc = ramp([[84, 196, 206], [38, 140, 176], [22, 100, 150]], 1 - t * .85 + (fbm(N, x / 70, y / 70, 3) - .5) * .4); const r = Math.sin(x / 40 + fbm(N, x / 90, y / 90, 2) * 7) * .5 + .5; return [wc[0] + r * 18, wc[1] + r * 18, wc[2] + r * 12, 255]; }, 2);
            const bx = 1010, by = rc(bx); sombra(c, () => { c.fillStyle = '#2a1a0c'; c.fillRect(bx - 70, by - 230, 140, 460); }, 10, 12, .6, 12);
            for (let y = by - 230; y < by + 230; y += 22) { c.fillStyle = `rgb(${130 + R() * 30},${88 + R() * 20},${50 + R() * 14})`; c.fillRect(bx - 70, y, 140, 21); c.strokeStyle = 'rgba(30,16,6,.6)'; c.lineWidth = 2; c.strokeRect(bx - 70, y, 140, 21); }
            c.fillStyle = '#4a2e14'; c.fillRect(bx - 76, by - 232, 10, 464); c.fillRect(bx + 66, by - 232, 10, 464); for (let y = by - 220; y < by + 220; y += 110) { c.fillRect(bx - 82, y, 22, 22); c.fillRect(bx + 60, y, 22, 22); }
            const fora = (x, y) => Math.abs(y - rc(x)) < 250; dispersar(R, 36, (x, y) => arvore(c, x, y, 46 + R() * 38, R, 'copa'), 120, fora); dispersar(R, 16, (x, y) => pedra(c, x, y, 12 + R() * 22, R, [120, 118, 110]), 100, (x, y) => Math.abs(y - rc(x)) < 200);
            for (let i = 0; i < 18; i++) { const x = R() * LW, y = rc(x) + (R() < .5 ? -1 : 1) * (150 + R() * 40); c.fillStyle = 'rgba(80,140,70,.9)'; c.beginPath(); c.arc(x, y, 8 + R() * 8, 0, 6.3); c.fill(); }
        },

        navio(c, R, N) {
            campo(c, (x, y) => { const w = fbm(N, x / 90, y / 90, 3), r = Math.sin(x / 30 + y / 50 + w * 7) * .5 + .5, k = ramp([[14, 70, 120], [28, 110, 160], [60, 160, 190]], .3 + w * .5 + r * .2); return k; }, 3);
            const cx = 1050, cy = 700, L = 1500, Wd = 420;
            const casco = () => { c.beginPath(); c.moveTo(cx - L / 2, cy); c.bezierCurveTo(cx - L / 2 + 150, cy - Wd / 2 - 20, cx + L / 2 - 400, cy - Wd / 2, cx + L / 2, cy); c.bezierCurveTo(cx + L / 2 - 400, cy + Wd / 2, cx - L / 2 + 150, cy + Wd / 2 + 20, cx - L / 2, cy); c.closePath(); };
            c.save(); c.shadowColor = 'rgba(0,20,40,.7)'; c.shadowBlur = 40; c.shadowOffsetY = 20; casco(); c.fillStyle = '#2a1a0c'; c.fill(); c.restore();
            c.save(); casco(); c.clip(); for (let x = cx - L / 2; x < cx + L / 2; x += 26) { c.fillStyle = `rgb(${150 + R() * 24},${104 + R() * 18},${62 + R() * 12})`; c.fillRect(x, cy - Wd, 26, Wd * 2); c.strokeStyle = 'rgba(40,22,8,.5)'; c.lineWidth = 2; c.strokeRect(x, cy - Wd, 26, Wd * 2); } c.restore();
            c.lineWidth = 16; c.strokeStyle = '#4a2c12'; casco(); c.stroke(); c.lineWidth = 4; c.strokeStyle = '#8a5a30'; casco(); c.stroke();
            [[cx - 330, cy], [cx + 40, cy], [cx + 360, cy]].forEach((p, i) => { sombra(c, () => { c.fillStyle = '#e8dcc0'; c.fillRect(p[0] - 14, p[1] - 150 + i * 10, 28, 300 - i * 20); }, 14, 18, .5, 12); c.fillStyle = '#f3ead2'; c.beginPath(); c.moveTo(p[0] - 14, p[1] - 140); c.quadraticCurveTo(p[0] + 80, p[1], p[0] - 14, p[1] + 140); c.fill(); c.fillStyle = '#4a2c12'; c.beginPath(); c.arc(p[0], p[1], 22, 0, 6.3); c.fill(); c.fillStyle = '#8a5a30'; c.beginPath(); c.arc(p[0] - 3, p[1] - 3, 16, 0, 6.3); c.fill(); });
            for (let i = 0; i < 6; i++) barril(c, cx - 560 + i % 3 * 46, cy - 70 + ((i / 3) | 0) * 46, 20); caixa(c, cx + 560, cy - 40, 60, 50, .1); caixa(c, cx + 600, cy + 30, 44, 40, -.2);
            c.fillStyle = '#3a2410'; c.fillRect(cx - 190, cy - 52, 90, 104); c.strokeStyle = '#a07040'; c.lineWidth = 4; c.strokeRect(cx - 190, cy - 52, 90, 104); for (let i = 1; i < 4; i++) { c.beginPath(); c.moveTo(cx - 190, cy - 52 + i * 26); c.lineTo(cx - 100, cy - 52 + i * 26); c.stroke(); }
            c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 6; casco(); c.setLineDash([30, 40]); c.lineDashOffset = 8; c.stroke(); c.setLineDash([]);
        },
        salao(c, R, N) {
            c.fillStyle = '#0b0a0d'; c.fillRect(0, 0, LW, LH); const X = 150, Y = 110, W = 1800, Hh = 1180;
            for (let y = Y; y < Y + Hh; y += 70) for (let x = X; x < X + W; x += 70) { const par = ((x - X) / 70 + (y - Y) / 70) % 2, k = (par ? 148 : 112) + R() * 10; c.fillStyle = `rgb(${k},${k - 4},${k + 4})`; c.fillRect(x, y, 70, 70); c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 2; c.strokeRect(x, y, 70, 70); }
            c.fillStyle = '#7a1620'; c.fillRect(X + 820, Y + 40, 160, Hh - 40); c.fillStyle = '#b8902e'; c.fillRect(X + 820, Y + 40, 10, Hh - 40); c.fillRect(X + 970, Y + 40, 10, Hh - 40); for (let y = Y + 100; y < Y + Hh; y += 90) { c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(X + 836, y, 128, 6); }
            sombra(c, () => { c.fillStyle = '#6a6a72'; c.fillRect(X + 640, Y + 20, 520, 180); }, 0, 14, .6, 16); const g = c.createLinearGradient(0, Y + 20, 0, Y + 200); g.addColorStop(0, '#8a8a92'); g.addColorStop(1, '#5a5a62'); c.fillStyle = g; c.fillRect(X + 640, Y + 20, 520, 180);
            sombra(c, () => { c.fillStyle = '#c9a24a'; c.fillRect(X + 850, Y + 50, 100, 90); }, 6, 10, .6, 8); c.fillStyle = '#d8b45a'; c.fillRect(X + 850, Y + 50, 100, 90); c.fillStyle = '#7a1620'; c.fillRect(X + 866, Y + 66, 68, 58); c.fillStyle = '#e8c860'; c.fillRect(X + 842, Y + 40, 116, 18);
            for (let i = 0; i < 5; i++) for (const sx of [X + 220, X + W - 220]) { const px = sx, py = Y + 220 + i * 210; sombra(c, () => { c.fillStyle = '#555'; c.beginPath(); c.arc(px, py, 44, 0, 6.3); c.fill(); }, 10, 14, .6, 10); const gg = c.createRadialGradient(px - 12, py - 12, 3, px, py, 44); gg.addColorStop(0, '#b4b4ba'); gg.addColorStop(1, '#65656c'); c.fillStyle = gg; c.beginPath(); c.arc(px, py, 44, 0, 6.3); c.fill(); c.strokeStyle = 'rgba(0,0,0,.4)'; c.lineWidth = 3; c.beginPath(); c.arc(px, py, 30, 0, 6.3); c.stroke(); luz(c, px, py - 36, 130, [255, 170, 80], .25); }
            [[X + 130, Y + 70], [X + W - 130, Y + 70], [X + 130, Y + Hh - 70], [X + W - 130, Y + Hh - 70]].forEach(p => luz(c, p[0], p[1], 260, [255, 160, 60], .35));
            const par2 = (a, b, w, h) => { c.fillStyle = '#34303a'; sombra(c, () => { c.fillRect(a, b, w, h); }, 0, 0, .8, 20); c.fillRect(a, b, w, h); c.strokeStyle = 'rgba(0,0,0,.5)'; c.lineWidth = 2; for (let i = 0; i < Math.max(w, h); i += 36) { c.beginPath(); if (w > h) { c.moveTo(a + i, b); c.lineTo(a + i, b + h); } else { c.moveTo(a, b + i); c.lineTo(a + w, b + i); } c.stroke(); } };
            par2(X - 50, Y - 50, W + 100, 50); par2(X - 50, Y + Hh, 760, 50); par2(X + 1040, Y + Hh, 810, 50); par2(X - 50, Y - 50, 50, Hh + 100); par2(X + W, Y - 50, 50, Hh + 100);
            for (const sx of [X + 300, X + 600, X + 1200, X + 1500]) { c.fillStyle = '#7a1620'; c.fillRect(sx, Y + 4, 60, 130); c.fillStyle = '#c9a24a'; c.fillRect(sx + 22, Y + 40, 16, 16); c.beginPath(); c.moveTo(sx, Y + 134); c.lineTo(sx + 30, Y + 110); c.lineTo(sx + 60, Y + 134); c.fillStyle = '#0b0a0d'; c.fill(); }
        },
        cemiterio(c, R, N) {
            terreno(c, N, { ramp: [[28, 44, 34], [44, 64, 46], [62, 82, 58]], sc: 250, rel: 1.2 }); granulo(c, R, 600, [[20, 32, 24], [70, 90, 60]], 2, 8, .25); capim(c, R, 1200, [[70, 100, 60], [40, 60, 40]]);
            trilha(c, [[1050, 1450], [1040, 1100], [1060, 800], [1030, 450], [1050, -50]], 90, [108, 100, 92], [60, 56, 50], R); trilha(c, [[0, 800], [500, 790], [1050, 800]], 60, [108, 100, 92], [60, 56, 50], R);
            c.strokeStyle = '#1a1a1e'; c.lineWidth = 6; for (let x = 60; x < LW - 60; x += 28) { if (x > 980 && x < 1120) continue; c.beginPath(); c.moveTo(x, 60); c.lineTo(x, 100); c.moveTo(x, 1300); c.lineTo(x, 1340); c.stroke(); } c.beginPath(); c.moveTo(60, 70); c.lineTo(LW - 60, 70); c.moveTo(60, 1330); c.lineTo(LW - 60, 1330); c.stroke();
            const lapide = (x, y, tipo) => { c.save(); c.translate(x, y); c.rotate((R() - .5) * .3); sombra(c, () => { c.fillStyle = '#222'; c.fillRect(-14, -20, 28, 40); }, 8, 10, .55, 6); const gg = c.createLinearGradient(-14, 0, 14, 0); gg.addColorStop(0, '#9a9a96'); gg.addColorStop(1, '#6a6a68'); c.fillStyle = gg; if (tipo) { c.fillRect(-6, -26, 12, 52); c.fillRect(-20, -12, 40, 11); } else { c.fillRect(-14, -20, 28, 40); c.beginPath(); c.arc(0, -20, 14, Math.PI, 0); c.fill(); c.strokeStyle = 'rgba(0,0,0,.4)'; c.lineWidth = 2; c.beginPath(); c.moveTo(-6, -4); c.lineTo(6, -4); c.moveTo(0, -10); c.lineTo(0, 8); c.stroke(); } c.restore(); };
            for (let r = 0; r < 4; r++) for (let q = 0; q < 12; q++) { const x = 160 + q * 70 + (q > 6 ? 240 : 0), y = 220 + r * 130; if (x > 920 && x < 1200) continue; lapide(x + (R() - .5) * 14, y + (R() - .5) * 14, R() < .3); lapide(x + (R() - .5) * 14, y + 560 + r * 0 + (R() - .5) * 14 + (r * 130 - 0), R() < .3); }
            sombra(c, () => { c.fillStyle = '#222'; c.fillRect(1500, 160, 320, 240); }, 12, 16, .6, 12); c.fillStyle = '#76766f'; c.fillRect(1500, 160, 320, 240); c.fillStyle = '#5a5a56'; c.fillRect(1500, 160, 320, 120); c.strokeStyle = 'rgba(0,0,0,.4)'; c.lineWidth = 3; for (let i = 0; i < 320; i += 32) { c.beginPath(); c.moveTo(1500 + i, 160); c.lineTo(1500 + i, 400); c.stroke(); } c.fillStyle = '#111'; c.fillRect(1626, 330, 68, 70);
            dispersar(R, 8, (x, y) => arvore(c, x, y, 54 + R() * 22, R, 'seca'), 200, (x, y) => (x > 900 && x < 1200) || (y < 140) || (y > 1260));
            c.fillStyle = 'rgba(190,210,205,.08)'; for (let i = 0; i < 24; i++) { c.beginPath(); c.ellipse(R() * LW, R() * LH, 160 + R() * 200, 40 + R() * 60, R() * 3, 0, 6.3); c.fill(); }
        },
        ruinas(c, R, N) {
            terreno(c, N, { ramp: [[62, 96, 46], [88, 122, 58], [112, 142, 70]], sc: 280, rel: 1.3 }); granulo(c, R, 600, [[40, 70, 36], [130, 150, 80]], 2, 8, .25); capim(c, R, 1500, [[110, 150, 70], [60, 100, 50]]);
            const piso = (x, y, w, h) => { for (let j = 0; j < h; j += 60) for (let i = 0; i < w; i += 60) { if (R() < .22) continue; const k = 118 + R() * 40; c.fillStyle = `rgb(${k},${k - 2},${k - 8})`; c.fillRect(x + i, y + j, 58, 58); c.strokeStyle = 'rgba(0,0,0,.4)'; c.lineWidth = 2; c.strokeRect(x + i, y + j, 58, 58); } };
            piso(300, 260, 720, 540); piso(1180, 520, 540, 420);
            const muro = (x, y, w, h) => { const n = Math.ceil(Math.max(w, h) / 50); for (let i = 0; i < n; i++) { if (R() < .22) continue; const px = w > h ? x + i * 50 : x, py = w > h ? y : y + i * 50; sombra(c, () => { c.fillStyle = '#222'; c.fillRect(px, py, w > h ? 50 : w, w > h ? h : 50); }, 7, 9, .55, 5); const k = 100 + R() * 40; c.fillStyle = `rgb(${k},${k - 3},${k - 10})`; c.fillRect(px, py, w > h ? 50 : w, w > h ? h : 50); c.strokeStyle = 'rgba(0,0,0,.5)'; c.lineWidth = 2; c.strokeRect(px, py, w > h ? 50 : w, w > h ? h : 50); } };
            muro(280, 240, 760, 40); muro(280, 780, 760, 40); muro(280, 240, 40, 580); muro(1000, 240, 40, 220); muro(1000, 600, 40, 220); muro(1160, 500, 580, 40); muro(1160, 920, 580, 40); muro(1700, 500, 40, 460);
            for (let i = 0; i < 9; i++) { const x = 380 + i * 80 + R() * 10, y = 330 + (i % 3) * 190; sombra(c, () => { c.fillStyle = '#222'; c.beginPath(); c.arc(x, y, 28, 0, 6.3); c.fill(); }, 8, 10, .6, 6); const gg = c.createRadialGradient(x - 8, y - 8, 2, x, y, 28); gg.addColorStop(0, '#aaa59a'); gg.addColorStop(1, '#6a665c'); c.fillStyle = gg; c.beginPath(); c.arc(x, y, 28, 0, 6.3); c.fill(); }
            for (let i = 0; i < 5; i++) { const x = 400 + R() * 1100, y = 900 + R() * 300; c.save(); c.translate(x, y); c.rotate(R() * 3); sombra(c, () => { c.fillStyle = '#222'; c.fillRect(-90, -24, 180, 48); }, 8, 10, .55, 6); c.fillStyle = '#8a867a'; c.fillRect(-90, -24, 180, 48); c.strokeStyle = 'rgba(0,0,0,.4)'; c.lineWidth = 3; for (let k = -60; k <= 60; k += 60) { c.beginPath(); c.moveTo(k, -24); c.lineTo(k, 24); c.stroke(); } c.restore(); }
            dispersar(R, 20, (x, y) => pedra(c, x, y, 14 + R() * 24, R, [118, 114, 104]), 90); dispersar(R, 24, (x, y) => arvore(c, x, y, 40 + R() * 40, R, 'copa'), 120, (x, y) => x > 260 && x < 1760 && y > 220 && y < 980);
            c.strokeStyle = 'rgba(60,120,50,.8)'; c.lineWidth = 3; for (let i = 0; i < 40; i++) { const x = 280 + R() * 1450, y = 240 + R() * 700; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + R() * 40 - 20, y + R() * 40, x + R() * 60 - 30, y + R() * 60); c.stroke(); }
        },
        porto(c, R, N) {
            campo(c, (x, y) => { const w = fbm(N, x / 80, y / 80, 3), r = Math.sin(x / 34 + y / 60 + w * 7) * .5 + .5; return ramp([[16, 80, 120], [30, 116, 150], [60, 150, 170]], .3 + w * .4 + r * .25); }, 3);
            c.save(); c.shadowColor = 'rgba(0,0,0,.6)'; c.shadowBlur = 24; c.shadowOffsetY = 12; c.fillStyle = '#4a4036'; c.fillRect(0, 0, LW, 520); c.restore(); campo(c, (x, y) => { if (y > 520) return [0, 0, 0, 0]; const k = 108 + fbm(N, x / 28, y / 28, 3) * 50; return [k, k * .97, k * .9, 255]; }, 4);
            c.lineWidth = 1.2; for (let y = 0; y < 520; y += 22) for (let x = ((y / 22) % 2) * 15; x < LW; x += 30) { const k = 90 + R() * 60; c.fillStyle = `rgba(${k},${k * .96},${k * .9},.5)`; c.fillRect(x + 1, y + 1, 27, 19); c.strokeStyle = 'rgba(30,26,22,.4)'; c.strokeRect(x + .5, y + .5, 28, 20); }
            const cais = (x, y, w, h) => { sombra(c, () => { c.fillStyle = '#222'; c.fillRect(x, y, w, h); }, 10, 14, .55, 10); for (let i = 0; i < (w > h ? w : h); i += 22) { c.fillStyle = `rgb(${130 + R() * 24},${92 + R() * 18},${54 + R() * 12})`; if (w > h) c.fillRect(x + i, y, 21, h); else c.fillRect(x, y + i, w, 21); c.strokeStyle = 'rgba(40,22,8,.5)'; c.lineWidth = 2; if (w > h) c.strokeRect(x + i, y, 21, h); else c.strokeRect(x, y + i, w, 21); } };
            cais(200, 520, 130, 560); cais(800, 520, 130, 480); cais(1500, 520, 130, 620);
            [[330, 960, 1], [930, 880, 1], [1630, 1000, 1]].forEach(([x, y]) => { c.save(); c.translate(x + 60, y); sombra(c, () => { c.fillStyle = '#222'; c.beginPath(); c.ellipse(0, 0, 150, 50, 0, 0, 6.3); c.fill(); }, 8, 12, .5, 8); c.fillStyle = '#7a4a28'; c.beginPath(); c.ellipse(0, 0, 148, 48, 0, 0, 6.3); c.fill(); c.fillStyle = '#4a2c14'; c.beginPath(); c.ellipse(0, 0, 112, 30, 0, 0, 6.3); c.fill(); c.restore(); });
            for (let i = 0; i < 10; i++) caixa(c, 400 + R() * 1300, 80 + R() * 400, 36 + R() * 26, 34 + R() * 20, R()); for (let i = 0; i < 8; i++) barril(c, 100 + R() * 1900, 60 + R() * 420, 22);
            telhado(c, 60, 40, 460, 150, [120, 84, 60], R, false); telhado(c, 1400, 30, 520, 160, [90, 70, 60], R, false);
            [[700, 500], [1300, 500], [1900, 500]].forEach(p => { c.fillStyle = '#2a2a2e'; c.beginPath(); c.arc(p[0], p[1], 8, 0, 6.3); c.fill(); luz(c, p[0], p[1], 140, [255, 200, 110], .3); });
        },
        acampamento(c, R, N) {
            terreno(c, N, { ramp: [[48, 82, 38], [72, 112, 48], [98, 134, 58]], sc: 260, rel: 1.2 }); granulo(c, R, 500, [[40, 70, 34], [120, 150, 70]], 2, 8, .22); capim(c, R, 1500, [[120, 160, 70], [60, 100, 50]]);
            const fx = 1050, fy = 700; c.fillStyle = 'rgba(40,30,20,.6)'; c.beginPath(); c.arc(fx, fy, 120, 0, 6.3); c.fill(); c.fillStyle = 'rgba(20,14,10,.8)'; c.beginPath(); c.arc(fx, fy, 70, 0, 6.3); c.fill();
            for (let i = 0; i < 12; i++) { const a = i / 12 * 6.28; pedra(c, fx + Math.cos(a) * 62, fy + Math.sin(a) * 62, 14, R, [104, 100, 94]); }
            for (let i = 0; i < 5; i++) { c.save(); c.translate(fx, fy); c.rotate(i * 1.3); c.fillStyle = '#4a2c14'; c.fillRect(-38, -6, 76, 12); c.fillStyle = '#6a4220'; c.fillRect(-38, -6, 76, 5); c.restore(); }
            luz(c, fx, fy, 420, [255, 140, 40], .5); luz(c, fx, fy, 130, [255, 210, 110], .85);
            const tenda = (x, y, a, cor) => { c.save(); c.translate(x, y); c.rotate(a); sombra(c, () => { c.fillStyle = '#111'; c.fillRect(-90, -70, 180, 140); }, 10, 14, .55, 10); c.fillStyle = rgb(cor); c.fillRect(-90, -70, 180, 140); c.fillStyle = rgb(mix(cor, [0, 0, 0], .3)); c.fillRect(0, -70, 90, 140); c.strokeStyle = 'rgba(0,0,0,.4)'; c.lineWidth = 3; c.strokeRect(-90, -70, 180, 140); c.beginPath(); c.moveTo(0, -70); c.lineTo(0, 70); c.stroke(); c.fillStyle = '#2a1a0c'; c.fillRect(-90, -8, 22, 16); c.restore(); };
            tenda(640, 480, .3, [160, 140, 100]); tenda(1500, 520, -.4, [120, 100, 80]); tenda(760, 980, -.2, [150, 90, 70]); tenda(1480, 980, .5, [100, 110, 90]);
            for (let i = 0; i < 4; i++) { const a = i * 1.57 + .6; c.save(); c.translate(fx + Math.cos(a) * 190, fy + Math.sin(a) * 190); c.rotate(a); sombra(c, () => { c.fillStyle = '#2a1a0c'; c.fillRect(-46, -14, 92, 28); }, 4, 6, .5, 4); c.fillStyle = '#6a4a26'; c.fillRect(-46, -14, 92, 28); c.restore(); }
            c.save(); c.translate(1760, 700); c.rotate(.2); sombra(c, () => { c.fillStyle = '#2a1a0c'; c.fillRect(-100, -50, 200, 100); }, 8, 10, .55, 8); c.fillStyle = '#e8dcc0'; c.fillRect(-100, -50, 200, 100); c.fillStyle = '#d4c6a0'; c.fillRect(-100, -50, 100, 100); c.restore(); barril(c, 1640, 640, 26); caixa(c, 1660, 790, 50, 44, .3);
            dispersar(R, 40, (x, y) => arvore(c, x, y, 50 + R() * 40, R, R() < .25 ? 'pinheiro' : 'copa'), 110, (x, y) => Math.hypot(x - fx, y - fy) < 560);
        },
        montanha(c, R, N) {
            const H = (x, y) => fbm(N, x / 320 + 5, y / 320, 6);
            campo(c, (x, y) => { const h = H(x, y), l = (H(x - 6, y - 6) - H(x + 6, y + 6)) * 14, b = ramp([[78, 72, 66], [112, 104, 94], [148, 138, 124], [196, 190, 182], [244, 246, 250]], h * 1.5 - .15), q = Math.floor(h * 14) / 14, s = 1 + l + (h - q) * 2 - .1; return [b[0] * s, b[1] * s, b[2] * s]; }, 3);
            trilha(c, [[-30, 1180], [420, 1060], [760, 1100], [1100, 900], [1500, 760], [1900, 620], [2150, 540]], 52, [150, 128, 96], [86, 70, 52], R);
            dispersar(R, 26, (x, y) => pedra(c, x, y, 14 + R() * 30, R, [112, 106, 98], H(x, y) > .64), 90);
            dispersar(R, 10, (x, y) => { if (H(x, y) < .55) arvore(c, x, y, 34 + R() * 20, R, 'pinheiro'); }, 120);
        }
    };

    function gerar(tipo, seed, k, noite) {
        k = k || 1; const cv = document.createElement('canvas'); cv.width = Math.round(LW * k); cv.height = Math.round(LH * k);
        const ctx = cv.getContext('2d'); ctx.scale(k, k);
        const R = rng(seed || 1), N = mkNoise(rng((seed || 1) * 7919 + 13)); const f = CEN[tipo] || CEN.floresta;
        // desenho em canvas lógico (LW x LH); k só reduz a saída
        const cvL = k === 1 ? cv : document.createElement('canvas'); let cc = ctx; if (k !== 1) { cvL.width = LW; cvL.height = LH; cc = cvL.getContext('2d'); }
        f(cc, R, N);
        if (noite && !['taverna', 'masmorra', 'caverna', 'salao'].includes(tipo)) { cc.save(); cc.globalCompositeOperation = 'multiply'; cc.fillStyle = 'rgb(70,86,150)'; cc.fillRect(0, 0, LW, LH); cc.restore(); cc.save(); cc.globalCompositeOperation = 'source-over'; cc.fillStyle = 'rgba(4,8,30,.25)'; cc.fillRect(0, 0, LW, LH); cc.restore(); if (tipo === 'acampamento') luz(cc, 1050, 700, 480, [255, 150, 50], .6); }
        final(cc, R, tipo === 'neve' || tipo === 'caverna' || tipo === 'masmorra', tipo === 'taverna' ? .5 : .38);
        if (k !== 1) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingQuality = 'high'; ctx.drawImage(cvL, 0, 0, cv.width, cv.height); }
        return cv;
    }
    /* escolhe o cenário que combina com o nome de um lugar do Atlas */
    function porLugar(nome) {
        const n = String(nome || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); let id = 'praca';
        const tem = (...p) => p.some(x => n.includes(x));
        if (tem('koold')) id = 'neve'; else if (tem('caverna')) id = n.includes('gelada') ? 'caverna' : 'caverna'; else if (tem('floresta')) id = 'floresta'; else if (tem('campos')) id = 'campo'; else if (tem('deserto', 'sodom')) id = 'deserto';
        else if (tem('pantano')) id = 'pantano'; else if (tem('rio', 'lago', 'intersecao')) id = 'rio'; else if (tem('mar ', 'golfo', 'enseadas', 'ilhabela', 'pilares')) id = 'praia'; else if (tem('tortuga', 'suttbahr', 'sancarib')) id = 'porto';
        else if (tem('montainezz', 'andens', 'muros')) id = 'montanha'; else if (tem('torre', 'templo', 'runes', 'chronyth')) id = 'ruinas';
        let h = 7; for (const ch of n) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return { id, seed: 1 + (h % 90000) };
    }
    return { CENARIOS, gerar, porLugar, LW, LH, util: { rng, mkNoise, fbm, ramp, hex, rgb, mix, arvore, pedra, barril, caixa, mesa, telhado, luz, sombra, blob } };
})();
