/* ===== Ateliê de cenários do Tabuleiro: editor de tiles (estilo RPG Maker) misturado ao gerador ===== */
const TBATELIE = (function () {
    const PX = 70;                                   // cada tile vira uma casa de 70 px na cena
    const CAM = ['Chão', 'Terreno', 'Objetos', 'Topo'];
    const CSS = `
.tba{position:fixed;inset:0;z-index:2000;display:flex;flex-direction:column;background:var(--noite,#100e0c);color:var(--claro,#ebe0c8);font-family:var(--f-texto,Georgia,serif)}
.tba-top{display:flex;flex-wrap:wrap;gap:8px 14px;align-items:center;padding:8px 12px;background:var(--painel,#1a1612);border-bottom:1px solid var(--linha,#4a3d2e)}
.tba-top h2{margin:0;font-size:1.05rem;font-family:var(--f-titulo,serif);color:var(--latao-2,#dcbb66)}
.tba-top label{display:flex;gap:5px;align-items:center;font-size:.82rem;color:var(--claro-2,#c4b79e)}
.tba-top input,.tba-top select{width:auto;padding:3px 6px}
.tba-top input[type=number]{width:58px}
.tba-corpo{flex:1;min-height:0;display:grid;grid-template-columns:350px minmax(0,1fr)}
.tba-lado{display:flex;flex-direction:column;min-height:0;border-right:1px solid var(--linha,#4a3d2e);background:var(--painel,#1a1612)}
.tba-lado>div{padding:8px 10px}
.tba-pal{flex:1;min-height:0;overflow:auto;background:#0c0a08;border-top:1px solid var(--linha,#4a3d2e);border-bottom:1px solid var(--linha,#4a3d2e);padding:0!important;position:relative}
.tba-pal .in{position:relative;display:inline-block}
.tba-pal canvas{display:block;image-rendering:pixelated;cursor:crosshair}
.tba-selr{position:absolute;border:2px solid #ffd24a;background:#ffd24a30;pointer-events:none;box-sizing:border-box}
.tba-ferr{display:flex;flex-wrap:wrap;gap:5px}
.tba-ferr button,.tba-top button,.tba-cam button{padding:5px 9px;border-radius:8px;border:1px solid var(--linha,#4a3d2e);background:var(--tinta-2,#231d17);color:var(--claro,#ebe0c8);cursor:pointer;font-size:.85rem}
.tba-ferr button.on,.tba-cam button.on{border-color:var(--latao,#b8923f);color:var(--latao-2,#dcbb66);background:#b8923f2a}
.tba-top button.pri{background:var(--selo,#8a2323);border-color:var(--selo-2,#b03030)}
.tba-cam{display:flex;gap:5px;flex-wrap:wrap}
.tba-mapa{overflow:auto;background:#0c0a08;position:relative}
.tba-mapa .in{position:relative;display:inline-block;margin:14px}
.tba-mapa canvas{display:block;image-rendering:pixelated;cursor:crosshair;box-shadow:0 0 0 1px #000,0 8px 30px #000a}
.tba-hov{position:absolute;border:2px solid #ffd24a;background:#ffd24a22;pointer-events:none;box-sizing:border-box}
.tba-mini{padding:3px 8px;border-radius:7px;border:1px solid var(--linha,#4a3d2e);background:var(--tinta-2,#231d17);color:var(--claro,#ebe0c8);cursor:pointer;font-size:.78rem}.tba-zm{display:flex;gap:5px;align-items:center}.tba small{color:var(--claro-2,#c4b79e)}
.tba-msg{margin-left:auto;font-size:.85rem;color:var(--latao-2,#dcbb66)}
@media(max-width:900px){.tba-corpo{grid-template-columns:1fr;grid-template-rows:42vh 1fr}}`;
    let cssOk = false;

    /* ---------- tileset embutido, desenhado por código ---------- */
    const hs = (a, b, s) => { let h = (a * 374761393 + b * 668265263 + s * 1442695041) | 0; h = (h ^ (h >>> 13)) * 1274126177 | 0; h ^= h >>> 16; return (h >>> 0) / 4294967296; };
    const vn = (u, v, per, s) => { const xi = Math.floor(u), yi = Math.floor(v), xf = u - xi, yf = v - yi, sx = xf * xf * (3 - 2 * xf), sy = yf * yf * (3 - 2 * yf), a = (i, j) => hs(((i % per) + per) % per, ((j % per) + per) % per, s); return a(xi, yi) * (1 - sx) * (1 - sy) + a(xi + 1, yi) * sx * (1 - sy) + a(xi, yi + 1) * (1 - sx) * sy + a(xi + 1, yi + 1) * sx * sy; };
    const fb = (x, y, w, h, s) => { let t = 0, a = .5, tot = 0; for (let o = 0; o < 4; o++) { const f = 4 << o; t += a * vn(x / w * f, y / h * f, f, s + o); tot += a; a *= .5; } return t / tot; };
    const RAMPAS = {
        grama: [[48, 92, 38], [70, 124, 50], [96, 150, 60]], grama2: [[30, 60, 28], [44, 84, 36], [62, 106, 46]], seca: [[110, 110, 50], [150, 140, 70], [184, 170, 92]],
        terra: [[84, 60, 38], [112, 82, 52], [140, 106, 68]], areia: [[200, 176, 120], [224, 202, 146], [240, 224, 172]], neve: [[196, 212, 230], [228, 238, 248], [250, 253, 255]],
        pedra: [[84, 84, 90], [116, 116, 122], [150, 148, 150]], lama: [[44, 48, 30], [66, 70, 40], [88, 92, 52]], agua: [[24, 90, 140], [40, 128, 172], [84, 176, 200]],
        gelo: [[150, 200, 225], [190, 226, 242], [225, 244, 252]], madeira: [[104, 66, 36], [140, 96, 54], [170, 120, 70]], masmorra: [[56, 54, 60], [84, 82, 88], [110, 108, 112]],
        calcada: [[96, 92, 86], [128, 122, 114], [156, 150, 140]], trigo: [[170, 130, 50], [208, 168, 70], [232, 198, 100]], tapete: [[110, 18, 28], [140, 28, 38], [170, 44, 52]], lava: [[120, 20, 0], [220, 80, 10], [255, 200, 60]],
        marmore: [[170, 168, 166], [206, 204, 200], [232, 230, 226]], cascalho: [[90, 86, 80], [120, 114, 104], [150, 142, 130]], tabua: [[74, 50, 30], [104, 72, 42], [130, 94, 56]], caverna: [[30, 27, 30], [48, 43, 46], [66, 60, 62]]
    };
    const TEXTURAS = [['grama', 'Grama'], ['grama2', 'Grama escura'], ['seca', 'Capim seco'], ['terra', 'Terra'], ['areia', 'Areia'], ['neve', 'Neve'], ['pedra', 'Rocha'], ['lama', 'Lama'], ['agua', 'Água'], ['gelo', 'Gelo'], ['madeira', 'Piso de madeira'], ['masmorra', 'Piso de masmorra'], ['calcada', 'Calçada'], ['trigo', 'Plantação'], ['tapete', 'Tapete'], ['lava', 'Lava'], ['marmore', 'Mármore'], ['cascalho', 'Cascalho'], ['tabua', 'Convés / tábuas'], ['caverna', 'Rocha escura']];
    function textura(nome, w, h, seed) {
        const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'), im = x.createImageData(w, h), d = im.data, rp = RAMPAS[nome], T = TBGEN.util.ramp;
        for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
            const n = fb(i, j, w, h, seed), g = fb(i * 3 % w, j * 3 % h, w, h, seed + 9);
            let t = n * 1.15 - .08 + (hs(i, j, seed) - .5) * .08; if (nome === 'agua' || nome === 'gelo') t = .25 + n * .6 + .15 * Math.sin((i / w * 6.283 * 2) + n * 5);
            const k = T(rp, t); let m = 1; if (nome === 'madeira' || nome === 'tabua') { const b = Math.floor(j / 12); m = .86 + hs(b, 0, seed) * .22; if (j % 12 === 0) m = .55; if ((i + b * 29) % 48 === 0) m = .6; }
            if (nome === 'masmorra') { m = (i % 24 === 0 || j % 24 === 0) ? .5 : .9 + hs(Math.floor(i / 24), Math.floor(j / 24), seed) * .25; }
            if (nome === 'calcada') { const gx = Math.floor(i / 16), gy = Math.floor(j / 12), ox = (gy % 2) * 8, lx = (i + ox) % 16, ly = j % 12; m = (lx < 1.5 || ly < 1.5) ? .5 : .82 + hs(gx + (gy % 2), gy, seed) * .3; }
            if (nome === 'trigo') { m = (i % 6 < 2) ? .82 : 1; }
            if (nome === 'tapete') { const e = Math.min(i % w, j % h, w - 1 - i, h - 1 - j); m = (i % 12 < 1 || j % 12 < 1) ? 1.25 : 1; }
            const o = (j * w + i) * 4; d[o] = Math.min(255, k[0] * m); d[o + 1] = Math.min(255, k[1] * m); d[o + 2] = Math.min(255, k[2] * m); d[o + 3] = 255;
        }
        x.putImageData(im, 0, 0); return c;
    }
    /* bloco de autotile 2x3 tiles (formato A2 do RPG Maker): peças de borda, cantos e miolo */
    function bloco(nome, tw, seed) {
        const W = 2 * tw, H = 3 * tw, h = tw / 2, r = h * .75, T = textura(nome, W, H, seed);
        const M = document.createElement('canvas'); M.width = W; M.height = H; const m = M.getContext('2d'); m.fillStyle = '#fff';
        m.beginPath(); m.roundRect ? m.roundRect(0, tw, W, W, r) : m.rect(0, tw, W, W); m.fill();           // região de bordas (4x4 meias-peças)
        m.fillRect(tw, 0, tw, tw); m.globalCompositeOperation = 'destination-out';                          // região de cantos internos
        [[tw, 0], [2 * tw, 0], [tw, tw], [2 * tw, tw]].forEach(([cx, cy]) => { m.beginPath(); m.arc(cx, cy, r, 0, 6.2832); m.fill(); });
        m.globalCompositeOperation = 'source-over'; m.fillRect(0, 0, tw, tw);                              // amostra completa
        const o = document.createElement('canvas'); o.width = W; o.height = H; const x = o.getContext('2d'); x.drawImage(T, 0, 0); x.globalCompositeOperation = 'destination-in'; x.drawImage(M, 0, 0);
        x.globalCompositeOperation = 'source-atop'; x.strokeStyle = 'rgba(0,0,0,.38)'; x.lineWidth = Math.max(2, tw / 12) * 2;
        x.beginPath(); x.roundRect ? x.roundRect(0, tw, W, W, r) : x.rect(0, tw, W, W); x.stroke();
        [[tw, 0], [2 * tw, 0], [tw, tw], [2 * tw, tw]].forEach(([cx, cy]) => { x.beginPath(); x.arc(cx, cy, r, 0, 6.2832); x.stroke(); });
        x.strokeStyle = 'rgba(255,255,255,.12)'; x.lineWidth = 2; x.beginPath(); x.roundRect ? x.roundRect(3, tw + 3, W - 6, W - 6, r) : x.rect(3, tw + 3, W - 6, W - 6); x.stroke();
        x.globalCompositeOperation = 'source-over'; x.drawImage(T, 0, 0, tw, tw, 0, 0, tw, tw);   /* amostra limpa, sem arcos de contorno */
        return o;
    }
    function folhaChao() { const tw = 48, c = document.createElement('canvas'); c.width = 8 * 2 * tw; c.height = 3 * 3 * tw; const x = c.getContext('2d'); TEXTURAS.forEach(([n], i) => x.drawImage(bloco(n, tw, 11 + i * 7), (i % 8) * 2 * tw, Math.floor(i / 8) * 3 * tw)); return c; }
    function folhaObjetos() {
        const tw = 48, c = document.createElement('canvas'); c.width = 16 * tw; c.height = 14 * tw; const x = c.getContext('2d'), u = TBGEN.util, R = u.rng(5);
        const em = (cx, cy, fn) => { x.save(); x.beginPath(); x.rect(cx * tw, cy * tw, 0, 0); x.restore(); fn(cx * tw, cy * tw); };
        em(0, 0, (px, py) => u.arvore(x, px + tw, py + tw, 44, R, 'copa')); em(2, 0, (px, py) => u.arvore(x, px + tw, py + tw, 44, R, 'pinheiro')); em(4, 0, (px, py) => u.arvore(x, px + tw, py + tw, 42, R, 'seca')); em(6, 0, (px, py) => u.arvore(x, px + tw, py + tw, 44, R, 'palmeira')); em(8, 0, (px, py) => u.arvore(x, px + tw, py + tw, 44, R, 'neve'));
        em(10, 0, (px, py) => u.arvore(x, px + tw / 2, py + tw / 2, 22, R, 'copa')); em(11, 0, (px, py) => u.arvore(x, px + tw / 2, py + tw / 2, 20, R, 'copa')); em(12, 0, (px, py) => u.arvore(x, px + tw / 2, py + tw / 2, 22, R, 'seca'));
        for (let i = 0; i < 4; i++) em(i, 2, (px, py) => u.pedra(x, px + tw / 2, py + tw / 2, 12 + i * 3, R, [118, 116, 110]));
        em(4, 2, (px, py) => u.barril(x, px + tw / 2, py + tw / 2, 18)); em(5, 2, (px, py) => u.caixa(x, px + tw / 2, py + tw / 2, 34, 30, .1)); em(6, 2, (px, py) => u.caixa(x, px + tw / 2, py + tw / 2, 28, 24, -.3));
        em(7, 2, (px, py) => { u.luz(x, px + tw / 2, py + tw / 2, 42, [255, 190, 90], .5); x.fillStyle = '#2a2a2e'; x.beginPath(); x.arc(px + tw / 2, py + tw / 2, 5, 0, 6.3); x.fill(); x.fillStyle = '#ffd58a'; x.beginPath(); x.arc(px + tw / 2, py + tw / 2, 3, 0, 6.3); x.fill(); });
        em(8, 2, (px, py) => { u.luz(x, px + tw / 2, py + tw / 2, 54, [255, 130, 40], .6); for (let k = 0; k < 3; k++) { x.save(); x.translate(px + tw / 2, py + tw / 2); x.rotate(k * 2.1); x.fillStyle = '#4a2c14'; x.fillRect(-14, -3, 28, 6); x.restore(); } u.luz(x, px + tw / 2, py + tw / 2, 16, [255, 220, 120], .95); });
        em(9, 2, (px, py) => { u.sombra(x, () => { x.fillStyle = '#777'; x.beginPath(); x.arc(px + tw / 2, py + tw / 2, 17, 0, 6.3); x.fill(); }, 3, 4, .5, 4); x.fillStyle = '#8d8a82'; x.beginPath(); x.arc(px + tw / 2, py + tw / 2, 17, 0, 6.3); x.fill(); x.fillStyle = '#2f7aa0'; x.beginPath(); x.arc(px + tw / 2, py + tw / 2, 10, 0, 6.3); x.fill(); });
        em(10, 2, (px, py) => { x.fillStyle = '#6a4a26'; x.fillRect(px + 8, py + 20, 32, 8); x.fillStyle = '#8a6a3a'; x.fillRect(px + 8, py + 20, 32, 3); x.fillStyle = '#5a3a1a'; x.fillRect(px + 8, py + 10, 4, 24); x.fillRect(px + 36, py + 10, 4, 24); });
        em(11, 2, (px, py) => { x.fillStyle = '#5a3a1a'; x.fillRect(px + 20, py + 8, 8, 32); x.fillStyle = '#8a6a3a'; x.fillRect(px + 20, py + 8, 8, 3); x.fillStyle = '#6a4a26'; x.fillRect(px + 8, py + 8, 32, 8); });
        ['#e8d34a', '#e8e8f0', '#d56a8a', '#8a6ad0'].forEach((cor, i) => em(12 + i, 2, (px, py) => { x.fillStyle = '#2f6a2a'; for (let k = 0; k < 6; k++) { x.beginPath(); x.arc(px + 10 + (k % 3) * 14, py + 14 + ((k / 3) | 0) * 18, 6, 0, 6.3); x.fill(); } x.fillStyle = cor; for (let k = 0; k < 6; k++) { x.beginPath(); x.arc(px + 10 + (k % 3) * 14, py + 14 + ((k / 3) | 0) * 18, 3, 0, 6.3); x.fill(); } }));
        [[0, [168, 76, 54]], [4, [90, 90, 110]], [8, [150, 100, 62]]].forEach(([cx, cor]) => em(cx, 4, (px, py) => u.telhado(x, px + 8, py + 8, 4 * tw - 16, 3 * tw - 20, cor, R, false)));
        em(12, 4, (px, py) => u.mesa(x, px + tw, py + tw, 14, R)); em(14, 4, (px, py) => { u.sombra(x, () => { x.fillStyle = '#111'; x.fillRect(px + 6, py + 8, 84, 76); }, 5, 7, .5, 6); x.fillStyle = '#c9b88a'; x.fillRect(px + 6, py + 8, 84, 76); x.fillStyle = '#a8966a'; x.fillRect(px + 48, py + 8, 42, 76); x.strokeStyle = 'rgba(0,0,0,.4)'; x.lineWidth = 3; x.strokeRect(px + 6, py + 8, 84, 76); });
        em(0, 7, (px, py) => { x.fillStyle = '#d8d2c0'; for (let k = 0; k < 6; k++) { x.beginPath(); x.arc(px + 8 + R() * 32, py + 8 + R() * 32, 2 + R() * 3, 0, 6.3); x.fill(); } });
        em(1, 7, (px, py) => { x.fillStyle = '#e8e0cc'; x.beginPath(); x.arc(px + 24, py + 22, 11, 0, 6.3); x.fill(); x.fillStyle = '#222'; x.beginPath(); x.arc(px + 20, py + 21, 3, 0, 6.3); x.arc(px + 28, py + 21, 3, 0, 6.3); x.fill(); x.fillRect(px + 18, py + 30, 12, 4); });
        em(2, 7, (px, py) => { u.sombra(x, () => { x.fillStyle = '#222'; x.fillRect(px + 6, py + 12, 36, 24); }, 3, 4, .5, 3); x.fillStyle = '#7a4a22'; x.fillRect(px + 6, py + 12, 36, 24); x.fillStyle = '#c9a24a'; x.fillRect(px + 6, py + 20, 36, 4); x.fillRect(px + 21, py + 18, 6, 10); });
        em(3, 7, (px, py) => { x.fillStyle = '#9a9a96'; x.fillRect(px + 14, py + 8, 20, 32); x.beginPath(); x.arc(px + 24, py + 10, 10, Math.PI, 0); x.fill(); x.strokeStyle = 'rgba(0,0,0,.4)'; x.lineWidth = 2; x.beginPath(); x.moveTo(px + 18, py + 22); x.lineTo(px + 30, py + 22); x.moveTo(px + 24, py + 15); x.lineTo(px + 24, py + 32); x.stroke(); });
                const roda = (px, py, w, h, fn) => fn(px, py);
        em(4, 7, (px, py) => { u.sombra(x, () => { x.fillStyle = '#222'; x.fillRect(px + 18, py + 8, 12, 34); }, 3, 3, .5, 3); x.fillStyle = '#3f8a45'; x.fillRect(px + 18, py + 8, 12, 34); x.fillRect(px + 8, py + 18, 10, 6); x.fillRect(px + 8, py + 12, 6, 12); x.fillRect(px + 30, py + 22, 10, 6); x.fillRect(px + 34, py + 14, 6, 14); x.fillStyle = '#6cc070'; x.fillRect(px + 21, py + 8, 3, 34); });
        em(5, 7, (px, py) => { [[16, 28, 10], [32, 22, 8], [26, 36, 7]].forEach(([a, b, r]) => { x.fillStyle = '#e8dcc4'; x.fillRect(px + a - 2, py + b, 4, 6); x.fillStyle = '#b8342c'; x.beginPath(); x.arc(px + a, py + b, r, 0, 6.3); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(px + a - 3, py + b - 2, 1.8, 0, 6.3); x.arc(px + a + 3, py + b + 1, 1.5, 0, 6.3); x.fill(); }); });
        em(6, 7, (px, py) => { u.sombra(x, () => { x.fillStyle = '#777'; x.beginPath(); x.arc(px + 24, py + 24, 16, 0, 6.3); x.fill(); }, 4, 5, .5, 4); x.fillStyle = '#b9b6ac'; x.beginPath(); x.arc(px + 24, py + 24, 16, 0, 6.3); x.fill(); x.strokeStyle = '#6f6c64'; x.lineWidth = 3; x.beginPath(); x.arc(px + 24, py + 24, 10, 0, 6.3); x.stroke(); x.fillStyle = '#d8d5cb'; x.beginPath(); x.arc(px + 21, py + 21, 5, 0, 6.3); x.fill(); });
        em(7, 7, (px, py) => { u.sombra(x, () => { x.fillStyle = '#333'; x.fillRect(px + 9, py + 9, 30, 30); }, 3, 4, .5, 4); x.fillStyle = '#8c8a84'; x.fillRect(px + 9, py + 9, 30, 30); x.fillStyle = '#b4b1a8'; x.beginPath(); x.arc(px + 24, py + 20, 9, 0, 6.3); x.fill(); x.fillRect(px + 14, py + 24, 20, 6); x.strokeStyle = 'rgba(0,0,0,.4)'; x.lineWidth = 2; x.strokeRect(px + 9, py + 9, 30, 30); });
        em(8, 7, (px, py) => { u.luz(x, px + 24, py + 24, 36, [90, 170, 255], .55); [[24, 24, 14, '#6fc8ff'], [14, 30, 8, '#4a9be0'], [34, 30, 9, '#8fdcff']].forEach(([a, b, h, c]) => { x.fillStyle = c; x.beginPath(); x.moveTo(px + a, py + b - h); x.lineTo(px + a + h * .5, py + b + 2); x.lineTo(px + a - h * .5, py + b + 2); x.closePath(); x.fill(); x.fillStyle = 'rgba(255,255,255,.45)'; x.fillRect(px + a - 1, py + b - h + 3, 2, h - 3); }); });
        em(9, 7, (px, py) => { u.sombra(x, () => { x.fillStyle = '#222'; x.beginPath(); x.moveTo(px + 6, py + 40); x.lineTo(px + 18, py + 8); x.lineTo(px + 28, py + 40); x.fill(); }, 3, 4, .5, 4); [[6, 40, 18, 8, 28, 40, '#6b6460'], [24, 40, 34, 16, 44, 40, '#58514d']].forEach(([a, b, c, d, e, f, col]) => { x.fillStyle = col; x.beginPath(); x.moveTo(px + a, py + b); x.lineTo(px + c, py + d); x.lineTo(px + e, py + f); x.fill(); x.fillStyle = 'rgba(255,255,255,.18)'; x.beginPath(); x.moveTo(px + c, py + d); x.lineTo(px + c + 5, py + f - 8); x.lineTo(px + c - 2, py + f - 10); x.fill(); }); });
        em(10, 7, (px, py) => { for (let k = 0; k < 9; k++) { const a = 8 + (k * 5) % 34, h = 22 + (k * 7) % 16; x.strokeStyle = k % 2 ? '#3f7a3a' : '#5a9a48'; x.lineWidth = 2.4; x.beginPath(); x.moveTo(px + a, py + 44); x.quadraticCurveTo(px + a + (k % 3 - 1) * 6, py + 44 - h / 2, px + a + (k % 3 - 1) * 4, py + 44 - h); x.stroke(); if (k % 3 === 0) { x.fillStyle = '#6a4a26'; x.fillRect(px + a + (k % 3 - 1) * 4 - 2, py + 44 - h - 6, 4, 9); } } });
        em(11, 7, (px, py) => { x.fillStyle = '#f0c8c0'; x.beginPath(); x.moveTo(px + 24, py + 38); x.arc(px + 24, py + 38, 22, Math.PI * 1.15, Math.PI * 1.85); x.closePath(); x.fill(); x.strokeStyle = '#c9887c'; x.lineWidth = 2; for (let k = 0; k < 5; k++) { const a = Math.PI * (1.2 + k * .15); x.beginPath(); x.moveTo(px + 24, py + 38); x.lineTo(px + 24 + Math.cos(a) * 22, py + 38 + Math.sin(a) * 22); x.stroke(); } });
        em(12, 7, (px, py) => { x.fillStyle = '#5a4a38'; x.beginPath(); x.ellipse(px + 24, py + 36, 16, 6, 0, 0, 6.3); x.fill(); u.sombra(x, () => { x.fillStyle = '#222'; x.fillRect(px + 21, py + 6, 6, 30); x.fillRect(px + 12, py + 14, 24, 6); }, 3, 3, .5, 3); x.fillStyle = '#9a968c'; x.fillRect(px + 21, py + 6, 6, 30); x.fillRect(px + 12, py + 14, 24, 6); });
        em(13, 7, (px, py) => { u.sombra(x, () => { x.fillStyle = '#222'; x.fillRect(px + 4, py + 12, 40, 22); }, 3, 4, .5, 4); x.fillStyle = '#6a4424'; x.fillRect(px + 4, py + 12, 40, 22); ['#b8342c', '#3a6aa8', '#d4b04a', '#3f8a45', '#8a4aa8', '#c9c0a8'].forEach((c, i) => { x.fillStyle = c; x.fillRect(px + 7 + i * 6, py + 15, 4, 16); }); x.strokeStyle = '#3a2410'; x.lineWidth = 2; x.strokeRect(px + 4, py + 12, 40, 22); });
        em(14, 7, (px, py) => { u.sombra(x, () => { x.fillStyle = '#222'; x.beginPath(); x.arc(px + 24, py + 28, 15, 0, 6.3); x.fill(); }, 3, 4, .5, 4); x.fillStyle = '#c9b48a'; x.beginPath(); x.arc(px + 24, py + 28, 15, 0, 6.3); x.fill(); x.beginPath(); x.moveTo(px + 18, py + 16); x.lineTo(px + 30, py + 16); x.lineTo(px + 27, py + 8); x.lineTo(px + 21, py + 8); x.fill(); x.strokeStyle = '#6a5a3a'; x.lineWidth = 2; x.beginPath(); x.moveTo(px + 17, py + 17); x.lineTo(px + 31, py + 17); x.stroke(); });
        em(15, 7, (px, py) => { x.fillStyle = '#4a3a24'; x.fillRect(px + 22, py + 4, 4, 40); x.fillStyle = '#a8262c'; x.fillRect(px + 12, py + 8, 24, 28); x.beginPath(); x.moveTo(px + 12, py + 36); x.lineTo(px + 24, py + 44); x.lineTo(px + 36, py + 36); x.fill(); x.strokeStyle = '#d4b04a'; x.lineWidth = 2; x.strokeRect(px + 14, py + 10, 20, 24); x.fillStyle = '#d4b04a'; x.beginPath(); x.arc(px + 24, py + 22, 5, 0, 6.3); x.fill(); });
        em(0, 9, (px, py) => { u.sombra(x, () => { x.fillStyle = '#333'; x.beginPath(); x.arc(px + 48, py + 48, 40, 0, 6.3); x.fill(); }, 5, 6, .5, 6); x.fillStyle = '#8d8a82'; x.beginPath(); x.arc(px + 48, py + 48, 40, 0, 6.3); x.fill(); x.fillStyle = '#6f6c64'; x.beginPath(); x.arc(px + 48, py + 48, 34, 0, 6.3); x.fill(); const g = x.createRadialGradient(px + 48, py + 48, 4, px + 48, py + 48, 32); g.addColorStop(0, '#9be0f4'); g.addColorStop(1, '#2f7aa0'); x.fillStyle = g; x.beginPath(); x.arc(px + 48, py + 48, 31, 0, 6.3); x.fill(); x.fillStyle = '#b9b6ac'; x.beginPath(); x.arc(px + 48, py + 48, 9, 0, 6.3); x.fill(); x.strokeStyle = 'rgba(255,255,255,.5)'; x.lineWidth = 1.5; for (let k = 0; k < 3; k++) { x.beginPath(); x.arc(px + 48, py + 48, 14 + k * 6, 0, 6.3); x.stroke(); } });
        em(2, 9, (px, py) => { u.sombra(x, () => { x.fillStyle = '#111'; x.fillRect(px + 8, py + 8, 80, 78); }, 5, 7, .5, 6); x.fillStyle = '#c4a870'; x.fillRect(px + 8, py + 8, 40, 78); x.fillStyle = '#a88c58'; x.fillRect(px + 48, py + 8, 40, 78); x.strokeStyle = '#6a5428'; x.lineWidth = 3; x.beginPath(); x.moveTo(px + 48, py + 8); x.lineTo(px + 48, py + 86); x.stroke(); x.strokeRect(px + 8, py + 8, 80, 78); x.fillStyle = '#2a1e12'; x.beginPath(); x.moveTo(px + 38, py + 86); x.lineTo(px + 48, py + 62); x.lineTo(px + 58, py + 86); x.fill(); });
        em(4, 9, (px, py) => { const hull = (k, c) => { x.fillStyle = c; x.beginPath(); x.moveTo(px + 48, py + 4 + k); x.quadraticCurveTo(px + 94 - k, py + 50, px + 88 - k, py + 150); x.lineTo(px + 80 - k, py + 186 - k); x.lineTo(px + 16 + k, py + 186 - k); x.lineTo(px + 8 + k, py + 150); x.quadraticCurveTo(px + 2 + k, py + 50, px + 48, py + 4 + k); x.fill(); }; u.sombra(x, () => hull(0, '#222'), 6, 8, .5, 8); hull(0, '#5a3418'); hull(6, '#9a6c3e'); x.strokeStyle = 'rgba(60,34,14,.55)'; x.lineWidth = 2; for (let k = 20; k < 186; k += 14) { x.beginPath(); x.moveTo(px + 6, py + k); x.lineTo(px + 90, py + k); x.stroke(); } x.fillStyle = '#4a2e16'; x.fillRect(px + 14, py + 120, 68, 6); x.fillRect(px + 22, py + 60, 52, 6); x.beginPath(); x.arc(px + 48, py + 96, 7, 0, 6.3); x.fill(); });
        em(6, 9, (px, py) => { u.sombra(x, () => { x.fillStyle = '#222'; x.fillRect(px + 8, py + 6, 32, 38); }, 3, 4, .5, 4); x.fillStyle = '#3a2410'; x.fillRect(px + 8, py + 6, 32, 10); x.fillStyle = '#a8262c'; x.fillRect(px + 10, py + 18, 28, 22); x.strokeStyle = '#d4b04a'; x.lineWidth = 3; x.strokeRect(px + 9, py + 17, 30, 24); x.fillStyle = '#d4b04a'; x.fillRect(px + 8, py + 6, 32, 3); });
        em(7, 9, (px, py) => { u.sombra(x, () => { x.fillStyle = '#222'; x.fillRect(px + 6, py + 4, 36, 88); }, 3, 4, .5, 4); x.fillStyle = '#5a3a1c'; x.fillRect(px + 6, py + 4, 36, 88); x.fillStyle = '#e8e4da'; x.fillRect(px + 10, py + 8, 28, 80); x.fillStyle = '#fff'; x.beginPath(); x.ellipse(px + 24, py + 18, 11, 7, 0, 0, 6.3); x.fill(); x.fillStyle = '#3a5a9a'; x.fillRect(px + 10, py + 44, 28, 44); x.strokeStyle = 'rgba(0,0,0,.25)'; x.lineWidth = 2; x.beginPath(); x.moveTo(px + 10, py + 44); x.lineTo(px + 38, py + 44); x.stroke(); });
        em(8, 9, (px, py) => { u.sombra(x, () => { x.fillStyle = '#222'; x.beginPath(); x.ellipse(px + 48, py + 48, 42, 16, .35, 0, 6.3); x.fill(); }, 4, 6, .5, 6); x.fillStyle = '#ece4cc'; x.beginPath(); x.ellipse(px + 48, py + 48, 42, 16, .35, 0, 6.3); x.fill(); x.fillStyle = 'rgba(150,130,90,.35)'; x.beginPath(); x.ellipse(px + 48, py + 53, 38, 9, .35, 0, 6.3); x.fill(); x.fillStyle = '#4a2e16'; x.beginPath(); x.arc(px + 48, py + 48, 8, 0, 6.3); x.fill(); });
        em(10, 9, (px, py) => { u.sombra(x, () => { x.fillStyle = '#222'; x.fillRect(px + 12, py + 14, 72, 66); }, 4, 6, .5, 6); x.fillStyle = '#2a1a10'; [[6, 12], [6, 56], [78, 12], [78, 56]].forEach(([a, b]) => x.fillRect(px + a, py + b, 12, 26)); x.fillStyle = '#6a4424'; x.fillRect(px + 14, py + 16, 68, 62); x.fillStyle = '#d8ceb0'; x.beginPath(); x.roundRect ? x.roundRect(px + 20, py + 22, 56, 50, 8) : x.rect(px + 20, py + 22, 56, 50); x.fill(); x.strokeStyle = '#a89c78'; x.lineWidth = 2; for (let k = 1; k < 4; k++) { x.beginPath(); x.moveTo(px + 20 + k * 14, py + 22); x.lineTo(px + 20 + k * 14, py + 72); x.stroke(); } });
        em(12, 9, (px, py) => { x.fillStyle = '#6f6c64'; x.fillRect(px + 4, py + 4, 40, 40); x.fillStyle = '#16100c'; x.fillRect(px + 10, py + 10, 28, 28); u.luz(x, px + 24, py + 24, 44, [255, 150, 50], .7); x.fillStyle = '#ff8a2a'; x.beginPath(); x.arc(px + 24, py + 26, 8, 0, 6.3); x.fill(); x.fillStyle = '#ffd36a'; x.beginPath(); x.arc(px + 24, py + 27, 4, 0, 6.3); x.fill(); x.strokeStyle = '#4a4640'; x.lineWidth = 3; x.strokeRect(px + 4, py + 4, 40, 40); });
        return c;
    }
    const FOLHAS = { 'builtin:chao': folhaChao, 'builtin:objetos': folhaObjetos, 'builtin:px-terrenos': () => TBPIX.folhaTerrenos(), 'builtin:px-natureza': () => TBPIX.folhaNatureza(), 'builtin:px-objetos': () => TBPIX.folhaObjetos(), 'builtin:px-arquitetura': () => TBPIX.folhaArquitetura(), 'builtin:px-masmorra': () => TBPIX.folhaMasmorra(), 'builtin:px-magia': () => TBPIX.folhaMagia() };
    const EMBUTIDOS_PX = [{ nome: 'Verden Pixel · terrenos (autotile)', url: 'builtin:px-terrenos', tw: 48, auto: true }, { nome: 'Verden Pixel · natureza', url: 'builtin:px-natureza', tw: 48 }, { nome: 'Verden Pixel · objetos', url: 'builtin:px-objetos', tw: 48 }, { nome: 'Verden Pixel · arquitetura', url: 'builtin:px-arquitetura', tw: 48 }, { nome: 'Verden Pixel · masmorra', url: 'builtin:px-masmorra', tw: 48 }, { nome: 'Verden Pixel · magia', url: 'builtin:px-magia', tw: 48 }];
    const EMBUTIDOS = [{ nome: 'Verden · terrenos (autotile)', url: 'builtin:chao', tw: 48, auto: true }, { nome: 'Verden · objetos', url: 'builtin:objetos', tw: 48 }];

    /* ---------- autotile: escolhe as 4 meias-peças conforme os vizinhos ---------- */
    function quartos(i) {
        const U = i(0, -1), D = i(0, 1), L = i(-1, 0), R = i(1, 0), UL = i(-1, -1), UR = i(1, -1), DL = i(-1, 1), DR = i(1, 1);
        return [(!U && !L) ? [0, 2] : !U ? [2, 2] : !L ? [0, 4] : !UL ? [2, 0] : [2, 4],
        (!U && !R) ? [3, 2] : !U ? [1, 2] : !R ? [3, 4] : !UR ? [3, 0] : [1, 4],
        (!D && !L) ? [0, 5] : !D ? [2, 5] : !L ? [0, 3] : !DL ? [2, 1] : [2, 3],
        (!D && !R) ? [3, 5] : !D ? [1, 5] : !R ? [3, 3] : !DR ? [3, 1] : [1, 3]];
    }
    const celula = v => { if (!v) return null; const p = String(v).split('.'); return { ts: +p[0], tx: +p[1], ty: +p[2], a: p[3] === 'a' }; };

    /* ---------- imagens dos tilesets ---------- */
    const cacheImg = {};
    function carregaImg(url) {
        if (cacheImg[url]) return cacheImg[url];
        return cacheImg[url] = new Promise((ok, no) => {
            if (FOLHAS[url]) return ok(FOLHAS[url]());
            const im = new Image(); im.crossOrigin = 'anonymous'; im.onload = () => ok(im); im.onerror = () => no(new Error('Não consegui abrir o tileset (' + url.slice(-30) + ')')); im.src = url;
        });
    }


    /* ---------- noite, render sem editor e modelos prontos ---------- */
    function noiteFx(ctx, proj, z) {
        if (!proj.noite) return; ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = 'rgb(88,104,168)'; ctx.fillRect(0, 0, proj.cols * z, proj.rows * z); ctx.restore();
        const o = proj.cam[2]; for (let y = 0; y < proj.rows; y++) for (let x = 0; x < proj.cols; x++) { const v = o[y * proj.cols + x]; if (v === '1.8.2') TBGEN.util.luz(ctx, (x + .5) * z, (y + .5) * z, z * 3.4, [255, 170, 70], .75); else if (v === '1.7.2' || v === '1.12.9') TBGEN.util.luz(ctx, (x + .5) * z, (y + .5) * z, z * 2.4, [255, 190, 100], .65); else if (v === '4.3.0') TBGEN.util.luz(ctx, (x + .5) * z, (y + .5) * z, z * 3.4, [255, 170, 70], .75); else if (v === '4.1.1') TBGEN.util.luz(ctx, (x + .5) * z, (y + .5) * z, z * 2.4, [255, 190, 100], .65); else if (v === '1.8.7') TBGEN.util.luz(ctx, (x + .5) * z, (y + .5) * z, z * 2.2, [110, 190, 255], .6); }
    }
    async function imagens(proj) { const m = {}; await Promise.all(proj.tilesets.map(async (t, i) => { try { m[i] = await carregaImg(t.url); } catch (e) { } })); return m; }
    function desenhaBase(ctx, src, W, H, ajuste) {
        const sw = src.naturalWidth || src.width, sh = src.naturalHeight || src.height; if (!sw || !sh) return;
        if (ajuste === 'esticar') { ctx.drawImage(src, 0, 0, W, H); return; }
        const k = Math.max(W / sw, H / sh), dw = sw * k, dh = sh * k; ctx.drawImage(src, (W - dw) / 2, (H - dh) / 2, dw, dh);
    }
    const cacheBase = {};
    const carregaBase = url => cacheBase[url] || (cacheBase[url] = new Promise((ok, no) => { const im = new Image(); im.crossOrigin = 'anonymous'; im.onload = () => ok(im); im.onerror = () => { delete cacheBase[url]; no(new Error('Não consegui abrir a imagem de fundo.')); }; im.src = url; }));
    function renderProj(proj, z, imgs, baseCv) {
        const cv = document.createElement('canvas'); cv.width = proj.cols * z; cv.height = proj.rows * z; const ctx = cv.getContext('2d'); ctx.fillStyle = proj.base.cor || '#1b1612'; ctx.fillRect(0, 0, cv.width, cv.height); if (baseCv) desenhaBase(ctx, baseCv, cv.width, cv.height, proj.base.ajuste); ctx.imageSmoothingEnabled = false;
        proj.cam.forEach((cam, k) => { for (let y = 0; y < proj.rows; y++) for (let x = 0; x < proj.cols; x++) {
            const v = cam[y * proj.cols + x]; if (!v) continue; const c = celula(v), im = imgs[c.ts], ts = proj.tilesets[c.ts]; if (!im || !ts) continue; const tw = ts.tw;
            if (!c.a) { ctx.drawImage(im, c.tx * tw, c.ty * tw, tw, tw, x * z, y * z, z, z); continue; }
            const q = quartos((dx, dy) => { if (k === 0) return true; const xx = x + dx, yy = y + dy; return (xx < 0 || yy < 0 || xx >= proj.cols || yy >= proj.rows) ? true : cam[yy * proj.cols + xx] === v; }), h = tw / 2, hz = z / 2;
            for (let i = 0; i < 4; i++) ctx.drawImage(im, c.tx * tw + q[i][0] * h, c.ty * tw + q[i][1] * h, h, h, x * z + (i % 2) * hz, y * z + (i >> 1) * hz, hz + .5, hz + .5);
        } });
        ctx.fillStyle = 'rgba(0,0,0,.5)'; const hz = z / 2; for (let y = 0; y < proj.rows; y++) for (let x = 0; x < proj.cols; x++) { const b = (proj.sombra || [])[y * proj.cols + x]; if (!b) continue; for (let q = 0; q < 4; q++) if (b & (1 << q)) ctx.fillRect(x * z + (q % 2) * hz, y * z + (q >> 1) * hz, hz, hz); }
        noiteFx(ctx, proj, z); return cv;
    }
    const OBJ = { arvore: [0, 0, 2, 2], pinheiro: [2, 0, 2, 2], arvseca: [4, 0, 2, 2], palmeira: [6, 0, 2, 2], arvneve: [8, 0, 2, 2], arbusto: [10, 0], arbusto2: [11, 0], arbustoseco: [12, 0], pedra1: [0, 2], pedra2: [1, 2], pedra3: [2, 2], pedra4: [3, 2], barril: [4, 2], caixa: [5, 2], caixa2: [6, 2], poste: [7, 2], fogueira: [8, 2], poco: [9, 2], bancoH: [10, 2], bancoV: [11, 2], flor1: [12, 2], flor2: [13, 2], flor3: [14, 2], flor4: [15, 2], casaV: [0, 4, 4, 3], casaC: [4, 4, 4, 3], casaM: [8, 4, 4, 3], mesa: [12, 4, 2, 2], leito: [14, 4, 2, 2], ossos: [0, 7], caveira: [1, 7], bau: [2, 7], lapide: [3, 7], cacto: [4, 7], cogumelo: [5, 7], coluna: [6, 7], estatua: [7, 7], cristal: [8, 7], estalagmite: [9, 7], junco: [10, 7], concha: [11, 7], cruz: [12, 7], estante: [13, 7], saco: [14, 7], estandarte: [15, 7], chafariz: [0, 9, 2, 2], tenda: [2, 9, 2, 2], barco: [4, 9, 2, 4], trono: [6, 9], cama: [7, 9, 1, 2], mastro: [8, 9, 2, 2], carroca: [10, 9, 2, 2], lareira: [12, 9] };
    const [GR, GE, SE, TE, AR, NE, PE, LA, AG, GL, MA, MD, CA, TR, TP, LV, MR, CS, TB, CV] = Array.from({ length: 20 }, (_, i) => i);
    const MODELOS = {};
    function ctxModelo(seed) {
        const cols = 30, rows = 20, N = cols * rows, R = TBGEN.util.rng(seed * 7 + 3), L = [0, 1, 2, 3].map(() => Array(N).fill(null)), occ = new Uint8Array(N), W = new Uint8Array(N), sh = new Array(N).fill(0);
        const ix = (x, y) => y * cols + x, ok = (x, y) => x >= 0 && y >= 0 && x < cols && y < rows, T = t => `0.${(t % 8) * 2}.${Math.floor(t / 8) * 3}.a`, nz = (x, y, o) => fb(x, y, 30, 20, seed * 3 + (o || 0));
        const c = {
            cols, rows, R, L, sh, ok, ix, W, occ, rnd: (a, b) => a + Math.floor(R() * (b - a + 1)),
            pxmode: false, TT(t) { return c.pxmode ? `2.${t * 2}.0.a` : T(t); },
            fill(t) { L[0].fill(c.TT(t)); },
            ter(t, x, y, l = 1) { if (!ok(x, y)) return; L[l][ix(x, y)] = c.TT(t); if (c.pxmode ? t === 4 : (t === AG || t === LV)) W[ix(x, y)] = 1; },
            rect(t, x0, y0, x1, y1, l = 1) { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) c.ter(t, x, y, l); },
            blob(t, cx, cy, rx, ry, l = 1, o = 0) { for (let y = Math.floor(cy - ry - 2); y <= cy + ry + 2; y++) for (let x = Math.floor(cx - rx - 2); x <= cx + rx + 2; x++) { const d = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2; if (d < .72 + (nz(x, y, o) - .5) * 1.1) c.ter(t, x, y, l); } },
            path(pts, t, w, l = 1, o = 0) { for (let i = 0; i < pts.length - 1; i++) { const [x0, y0] = pts[i], [x1, y1] = pts[i + 1], n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) * 2; for (let k = 0; k <= n; k++) { const x = x0 + (x1 - x0) * k / n, y = y0 + (y1 - y0) * k / n, r = w / 2 + (nz(x, y, o + 5) - .5) * .8; for (let yy = Math.floor(y - r - 1); yy <= y + r + 1; yy++) for (let xx = Math.floor(x - r - 1); xx <= x + r + 1; xx++) if ((xx - x) ** 2 + (yy - y) ** 2 <= r * r) c.ter(t, xx, yy, l); } } },
            wave(y0, amp, l, t) { for (let x = 0; x < cols; x++) { const y1 = Math.round(y0 + Math.sin(x * .45 + seed) * amp + (nz(x, 3) - .5) * amp); for (let y = 0; y < rows; y++) if (y < y1) c.ter(t, x, y, l); } },
            libre(n, x, y) { const [tx, ty, w = 1, h = 1] = OBJ[n]; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { if (!ok(x + i, y + j)) return false; const k = ix(x + i, y + j); if (occ[k] || W[k] || (L[1][k] && !(c.pxmode && L[1][k] === '2.2.0.a'))) return false; } return true; },
            putPx(n, x, y, force) { const [ts, tx, ty, w, h] = TBPIX.CAT[n]; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { if (!ok(x + i, y + j)) return false; const k = ix(x + i, y + j); if (!force && (occ[k] || W[k] || (L[1][k] && L[1][k] !== '2.2.0.a'))) return false; } for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { L[2][ix(x + i, y + j)] = `${ts}.${tx + i}.${ty + j}`; occ[ix(x + i, y + j)] = 1; } return true; },
            scatterPx(ns, q, b, f) { let put = 0; for (let t = 0; t < q * 25 && put < q; t++) { const nm = ns[Math.floor(R() * ns.length)], x = c.rnd(b ? b[0] : 0, b ? b[2] : cols - 1), y = c.rnd(b ? b[1] : 0, b ? b[3] : rows - 1); if (f && !f(x, y)) continue; if (c.putPx(nm, x, y)) put++; } return put; },
            put(n, x, y, force) { const [tx, ty, w = 1, h = 1] = OBJ[n]; if (!force && !c.libre(n, x, y)) return false; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (ok(x + i, y + j)) { L[2][ix(x + i, y + j)] = `1.${tx + i}.${ty + j}`; occ[ix(x + i, y + j)] = 1; } return true; },
            scatter(n, q, b, f) { let put = 0; const arr = Array.isArray(n) ? n : [n]; for (let t = 0; t < q * 25 && put < q; t++) { const nm = arr[Math.floor(R() * arr.length)], x = c.rnd(b ? b[0] : 0, (b ? b[2] : cols - 1)), y = c.rnd(b ? b[1] : 0, (b ? b[3] : rows - 1)); if (f && !f(x, y)) continue; if (c.put(nm, x, y)) put++; } return put; },
            sombra(x, y, q) { if (ok(x, y)) sh[ix(x, y)] |= (q == null ? 15 : q); },
            ring(t, x0, y0, x1, y1, l = 1) { for (let x = x0; x <= x1; x++) { c.ter(t, x, y0, l); c.ter(t, x, y1, l); } for (let y = y0; y <= y1; y++) { c.ter(t, x0, y, l); c.ter(t, x1, y, l); } },
            reserva(x0, y0, x1, y1) { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (ok(x, y)) occ[ix(x, y)] = 1; },
            fim(cor, noite) { return { cols, rows, base: { tipo: 'cor', seed, noite: false, cor: cor || '#1b1612' }, noite: !!noite, tilesets: EMBUTIDOS.concat(EMBUTIDOS_PX).map(e => Object.assign({}, e)), cam: L, sombra: sh }; }
        };
        return c;
    }
    const grama = c => (x, y) => !c.L[1][c.ix(x, y)];
    MODELOS.floresta = c => { c.fill(GR); for (let i = 0; i < 6; i++) c.blob(GE, c.rnd(2, 27), c.rnd(2, 17), c.rnd(3, 6), c.rnd(2, 4), 0, i); c.path([[0, 10], [8, 12], [16, 8], [29, 11]], TE, 2.4, 1, 1); c.scatter(['arvore', 'pinheiro'], 22, null); c.scatter(['arbusto', 'arbusto2'], 12); c.scatter(['flor1', 'flor2', 'flor3', 'flor4'], 10); c.scatter(['pedra1', 'pedra2', 'pedra3'], 6); c.scatter('cogumelo', 3); };
    MODELOS.estrada = c => { c.fill(GR); c.blob(GE, 6, 4, 6, 3, 0, 2); c.blob(GE, 24, 16, 6, 3, 0, 3); c.path([[0, 9], [10, 10], [20, 9], [29, 10]], CS, 4.2, 1, 4); c.path([[0, 9], [10, 10], [20, 9], [29, 10]], TE, 2.6, 1, 6); c.scatter(['arvore', 'pinheiro'], 18, [0, 0, 29, 6]); c.scatter(['arvore', 'pinheiro'], 18, [0, 14, 29, 19]); c.scatter(['arbusto', 'arbusto2'], 8); c.scatter(['pedra1', 'pedra2', 'pedra4'], 6); c.put('carroca', 12, 9, true); c.put('barril', 10, 11, true); c.put('caixa', 15, 8, true); c.put('ossos', 18, 10, true); c.put('saco', 14, 11, true); };
    MODELOS.campo = c => { c.fill(GR); c.blob(GE, 22, 4, 7, 3, 0, 1); c.rect(TR, 3, 3, 12, 8); c.rect(TR, 3, 11, 12, 16); c.reserva(2, 2, 13, 17); c.path([[0, 9], [29, 9]], TE, 1.8, 1, 2); c.put('casaC', 18, 2, true); c.put('poco', 19, 7, true); c.scatter(['arvore'], 6, [14, 11, 29, 19]); c.scatter(['arbusto', 'arbusto2'], 8); c.scatter(['flor1', 'flor2', 'flor3', 'flor4'], 8, [14, 10, 29, 19]); c.put('barril', 24, 6, true); c.put('carroca', 22, 12, true); };
    MODELOS.taverna = c => { c.fill(MA); c.rect(PE, 0, 0, 29, 1, 1); c.rect(PE, 0, 18, 29, 19, 1); c.rect(PE, 0, 0, 1, 19, 1); c.rect(PE, 28, 0, 29, 19, 1); c.rect(TP, 12, 2, 17, 17, 1); for (let i = 0; i < 6; i++) c.put('estante', 3 + i * 2, 2, true), c.put('barril', 3 + i, 17, true); c.put('lareira', 14, 2, true); c.reserva(10, 3, 20, 15); [[4, 5], [4, 10], [6, 13], [22, 5], [22, 10], [20, 13]].forEach(([x, y]) => c.put('mesa', x, y, true)); c.put('bancoH', 5, 8, true); c.put('bancoH', 23, 8, true); c.put('barril', 27, 3, true); c.put('barril', 27, 4, true); c.put('caixa', 3, 16, true); c.put('bau', 26, 16, true); c.put('poste', 9, 3, true); c.put('poste', 20, 3, true); };
    MODELOS.masmorra = c => { c.fill(CV); c.rect(MD, 2, 2, 9, 8); c.rect(MD, 14, 3, 27, 9); c.rect(MD, 3, 12, 14, 17); c.rect(MD, 19, 12, 26, 17); c.rect(MD, 9, 5, 14, 6); c.rect(MD, 20, 9, 21, 12); c.rect(MD, 6, 8, 7, 12); c.rect(MD, 14, 14, 19, 15); c.reserva(0, 0, 0, 0); const m = (x, y) => c.L[1][c.ix(x, y)]; c.scatter(['coluna'], 6, [3, 3, 8, 7], m); c.scatter(['ossos', 'caveira'], 6, [3, 3, 27, 17], m); c.scatter(['bau'], 2, [15, 4, 26, 8], m); c.scatter(['barril', 'caixa'], 6, [3, 12, 25, 16], m); c.put('poste', 2, 2, true); c.put('poste', 9, 2, true); c.put('poste', 14, 3, true); c.put('poste', 27, 3, true); c.put('estatua', 20, 4, true); c.scatter(['cogumelo'], 2, [3, 12, 14, 17], m); };
    MODELOS.caverna = c => { c.fill(CV); c.blob(CS, 15, 10, 12, 7, 1, 1); c.blob(CS, 5, 4, 4, 3, 1, 2); c.blob(CS, 25, 16, 4, 3, 1, 4); c.blob(AG, 20, 8, 3.5, 2.5, 1, 6); const m = (x, y) => c.L[1][c.ix(x, y)] && c.L[1][c.ix(x, y)] === c.L[1][c.ix(15, 10)]; c.scatter(['estalagmite', 'pedra1', 'pedra3'], 16, null, (x, y) => !c.L[1][c.ix(x, y)] || true); c.scatter(['cristal'], 6); c.scatter(['cogumelo'], 5); c.scatter(['ossos'], 2); };
    MODELOS.deserto = c => { c.fill(AR); for (let i = 0; i < 6; i++) c.blob(SE, c.rnd(2, 27), c.rnd(2, 17), c.rnd(3, 6), c.rnd(2, 3), 0, i + 2); c.blob(AG, 22, 14, 3.5, 2.2, 1, 3); c.blob(GR, 22, 14, 5.2, 3.6, 0, 4); c.blob(AG, 22, 14, 3.5, 2.2, 1, 3); c.put('palmeira', 18, 11, true); c.put('palmeira', 25, 11, true); c.put('palmeira', 24, 16, true); c.put('tenda', 6, 5, true); c.put('fogueira', 9, 7, true); c.scatter(['cacto'], 7); c.scatter(['pedra1', 'pedra2', 'pedra4'], 6); c.scatter(['ossos', 'caveira'], 3); c.scatter(['arbustoseco'], 6); };
    MODELOS.neve = c => { c.fill(NE); c.blob(GL, 21, 13, 6.5, 3.5, 1, 1); c.blob(GL, 6, 4, 3.5, 2, 1, 2); c.scatter(['arvneve', 'pinheiro'], 18, null); c.scatter(['pedra1', 'pedra2', 'pedra3'], 8); c.put('tenda', 6, 11, true); c.put('fogueira', 9, 13, true); c.put('bancoH', 8, 15, true); c.scatter(['ossos'], 2); c.scatter(['arbusto'], 3); };
    MODELOS.pantano = c => { c.fill(LA); for (let i = 0; i < 5; i++) c.blob(GE, c.rnd(2, 27), c.rnd(2, 17), c.rnd(3, 5), c.rnd(2, 4), 0, i + 1); for (let i = 0; i < 7; i++) c.blob(AG, c.rnd(2, 27), c.rnd(2, 17), c.rnd(2, 5), c.rnd(1.5, 3), 1, i + 9); c.scatter(['arvseca', 'arvore'], 9); c.scatter(['junco'], 22); c.scatter(['cogumelo'], 6); c.scatter(['ossos', 'caveira'], 3); c.scatter(['pedra2', 'pedra3'], 4); c.scatter(['arbustoseco'], 5); };
    MODELOS.praia = c => { c.fill(AR); c.wave(7, 2.4, 1, AG); c.blob(SE, 8, 15, 6, 2, 0, 1); c.blob(GR, 26, 17, 4, 2.5, 0, 2); c.put('barco', 4, 3, true); c.scatter(['palmeira'], 5, [0, 10, 29, 19]); c.scatter(['concha'], 8, [0, 10, 29, 19]); c.scatter(['pedra1', 'pedra2', 'pedra4'], 7, [0, 8, 29, 19]); c.put('caixa', 14, 13, true); c.put('barril', 15, 13, true); c.put('fogueira', 20, 13, true); c.put('ossos', 10, 11, true); };
    MODELOS.praca = c => { c.fill(GR); c.rect(CA, 4, 4, 25, 15, 0); c.rect(MR, 11, 7, 18, 12, 1); c.put('chafariz', 14, 8, true); c.reserva(10, 6, 19, 13); c.put('casaV', 0, 0, true); c.put('casaC', 5, 0, true); c.put('casaM', 11, 0, true); c.put('casaV', 17, 0, true); c.put('casaC', 23, 0, true); c.put('casaM', 0, 16, true); c.put('casaV', 24, 16, true); [[6, 6], [22, 6], [6, 13], [22, 13]].forEach(([x, y]) => c.put('poste', x, y, true)); c.put('bancoH', 12, 5, true); c.put('bancoH', 16, 5, true); c.put('bancoH', 12, 14, true); c.put('bancoH', 16, 14, true); c.put('tenda', 5, 8, true); c.put('tenda', 23, 8, true); c.put('barril', 8, 9, true); c.put('caixa', 21, 10, true); c.scatter(['arvore'], 3, [0, 7, 3, 15]); c.scatter(['flor1', 'flor2', 'flor3'], 8, [0, 5, 29, 19]); c.scatter(['arbusto', 'arbusto2'], 5, [0, 4, 29, 19]); };
    MODELOS.rio = c => { c.fill(GR); c.blob(GE, 6, 4, 6, 3, 0, 1); c.path([[13, 0], [16, 6], [12, 12], [15, 19]], AG, 4.6, 1, 3); c.rect(TB, 10, 8, 19, 10, 3); c.reserva(9, 8, 20, 10); c.scatter(['arvore', 'pinheiro'], 16, [0, 0, 29, 19]); c.scatter(['arbusto', 'junco'], 10, [0, 0, 29, 19]); c.scatter(['pedra1', 'pedra2', 'pedra3'], 8); c.scatter(['flor1', 'flor2', 'flor3', 'flor4'], 6); c.put('barril', 5, 11, true); c.put('caixa', 24, 7, true); };
    MODELOS.montanha = c => { c.fill(CS); c.blob(PE, 15, 6, 11, 5, 1, 1); c.blob(CV, 15, 5, 5, 2.5, 1, 4); c.blob(NE, 15, 3, 3, 1.6, 1, 3); c.blob(GR, 4, 16, 6, 3, 0, 2); c.blob(GR, 26, 16, 5, 3, 0, 3); c.path([[2, 19], [10, 15], [18, 14], [26, 12]], TE, 2, 1, 5); c.scatter(['pedra1', 'pedra2', 'pedra3', 'pedra4'], 18); c.scatter(['pinheiro'], 10, [0, 10, 29, 19]); c.scatter(['estalagmite'], 5, [8, 1, 22, 9]); c.scatter(['arbusto'], 4, [0, 12, 29, 19]); c.put('fogueira', 9, 16, true); c.put('tenda', 11, 15, true); };
    MODELOS.navio = c => { c.fill(AG); c.rect(TB, 8, 2, 21, 17, 1); c.rect(TB, 10, 0, 19, 1, 1); c.rect(TB, 11, 18, 18, 19, 1); c.reserva(0, 0, 7, 19); c.reserva(22, 0, 29, 19); c.put('mastro', 13, 5, true); c.put('mastro', 13, 11, true); c.put('barril', 9, 3, true); c.put('barril', 10, 3, true); c.put('caixa', 19, 3, true); c.put('caixa2', 20, 4, true); c.put('bau', 19, 15, true); c.put('barril', 9, 15, true); c.put('saco', 20, 15, true); c.put('leito', 15, 15, true); c.put('estandarte', 15, 3, true); c.put('poste', 12, 17, true); c.put('poste', 17, 17, true); c.put('barco', 2, 6, true); c.put('barco', 26, 4, true); };
    MODELOS.salao = c => { c.fill(MR); c.rect(PE, 0, 0, 29, 1, 1); c.rect(PE, 0, 18, 29, 19, 1); c.rect(PE, 0, 0, 1, 19, 1); c.rect(PE, 28, 0, 29, 19, 1); c.rect(TP, 13, 4, 16, 17, 1); c.rect(TP, 11, 2, 18, 3, 1); c.put('trono', 14, 2, true); c.put('trono', 15, 2, true); for (let i = 0; i < 5; i++) { c.put('coluna', 6, 5 + i * 3, true); c.put('coluna', 23, 5 + i * 3, true); } c.put('estandarte', 9, 2, true); c.put('estandarte', 20, 2, true); c.put('estandarte', 4, 2, true); c.put('estandarte', 25, 2, true); c.put('estatua', 3, 8, true); c.put('estatua', 26, 8, true); c.put('poste', 12, 4, true); c.put('poste', 17, 4, true); c.put('poste', 12, 15, true); c.put('poste', 17, 15, true); c.put('bau', 3, 16, true); c.put('bau', 26, 16, true); };
    MODELOS.cemiterio = c => { c.fill(GE); c.blob(TE, 15, 11, 9, 5, 0, 1); c.path([[15, 19], [15, 8]], CS, 2, 1, 3); for (let y = 0; y < 3; y++) for (let x = 0; x < 5; x++) { c.put(c.R() > .4 ? 'lapide' : 'cruz', 5 + x * 3 + (x > 2 ? 3 : 0), 6 + y * 3); } c.put('casaM', 12, 0, true); c.scatter(['arvseca'], 8); c.scatter(['ossos', 'caveira'], 4); c.scatter(['estatua'], 2, [2, 2, 27, 17]); c.put('poste', 14, 17, true); c.put('poste', 16, 17, true); c.scatter(['arbustoseco'], 6); };
    MODELOS.ruinas = c => { c.fill(GR); c.blob(CS, 15, 10, 11, 6, 0, 1); c.rect(MR, 8, 6, 21, 13, 1); for (let i = 0; i < 12; i++) { const x = c.rnd(8, 21), y = c.rnd(6, 13); if (c.R() > .5) c.ter(GR, x, y, 1); } for (let i = 0; i < 7; i++) c.put('coluna', 8 + i * 2, 6); for (let i = 0; i < 4; i++) c.put('coluna', 8 + i * 4, 13, true); c.put('estatua', 15, 9, true); c.scatter(['pedra1', 'pedra2', 'pedra3', 'pedra4'], 14); c.scatter(['arvore', 'arvseca'], 10, [0, 0, 29, 19]); c.scatter(['arbusto', 'arbusto2', 'junco'], 12); c.scatter(['ossos', 'caveira'], 3); c.put('bau', 19, 11, true); };
    MODELOS.porto = c => { c.fill(CA); c.rect(AG, 0, 12, 29, 19, 1); c.rect(TB, 3, 11, 5, 17, 1); c.rect(TB, 12, 11, 14, 17, 1); c.rect(TB, 21, 11, 23, 17, 1); c.rect(TB, 0, 11, 29, 11, 1); c.reserva(0, 12, 29, 19); c.put('barco', 7, 13, true); c.put('barco', 16, 14, true); c.put('barco', 26, 13, true); c.put('casaV', 1, 1, true); c.put('casaC', 8, 1, true); c.put('casaM', 15, 1, true); c.put('casaV', 22, 1, true); c.scatter(['barril', 'caixa', 'caixa2', 'saco'], 14, [0, 5, 29, 10]); c.put('poste', 6, 11, true); c.put('poste', 17, 11, true); c.put('poste', 25, 11, true); c.put('mastro', 9, 16, true); c.put('bancoH', 10, 6, true); };
    MODELOS.acampamento = c => { c.fill(GR); c.blob(TE, 15, 10, 6, 4, 0, 1); c.reserva(12, 8, 18, 12); c.put('fogueira', 15, 10, true); c.put('bancoH', 12, 9, true); c.put('bancoH', 17, 12, true); c.put('tenda', 8, 5, true); c.put('tenda', 20, 5, true); c.put('tenda', 21, 13, true); c.put('barril', 12, 14, true); c.put('caixa', 13, 14, true); c.put('saco', 18, 8, true); c.put('carroca', 5, 12, true); c.scatter(['arvore', 'pinheiro'], 18, null, (x, y) => (x < 5 || x > 25 || y < 3 || y > 16)); c.scatter(['arbusto', 'arbusto2'], 8); c.scatter(['flor1', 'flor2', 'flor3', 'flor4'], 6); c.scatter(['pedra1', 'pedra2'], 4); };
    MODELOS.demopx = c => {
        c.pxmode = true; c.fill(0); c.blob(1, 6, 5, 7, 4.2, 1, 1); c.blob(1, 24, 16, 7, 3.6, 1, 2); c.blob(1, 3, 17, 4, 2.6, 1, 3);
        c.path([[0, 12], [9, 11], [18, 13], [29, 12]], 2, 2.4, 1, 2);
        c.blob(3, 22, 6, 5.4, 3.6, 1, 3); c.blob(4, 22, 6, 3.2, 2, 3, 6);
        c.rect(5, 4, 3, 11, 8, 1); c.rect(7, 14, 14, 21, 18, 1); c.blob(6, 26, 14, 3.6, 3, 1, 5);
        c.putPx('fogueira', 7, 5, true); c.putPx('cadeira', 5, 5, true); c.putPx('cadeira', 9, 5, true); c.putPx('mesa', 5, 7, true); c.putPx('tocha', 4, 3, true); c.putPx('tocha', 11, 3, true); c.putPx('barril', 10, 7, true); c.putPx('saco', 4, 8, true);
        c.putPx('mesa', 16, 15, true); c.putPx('cadeira', 15, 16, true); c.putPx('cadeira', 18, 16, true); c.putPx('bau', 20, 15, true); c.putPx('caixa', 8, 15, true); c.putPx('placa', 12, 13, true); c.putPx('barril', 8, 16, true);
        c.putPx('pinheiroNeve', 25, 12, true); c.putPx('pinheiroNeve', 27, 15, true); c.putPx('pedra', 24, 16, true);
        c.scatterPx(['carvalho', 'carvalho', 'pinheiro', 'outono', 'cerejeira'], 14, [0, 0, 29, 19]); c.scatterPx(['arbusto', 'arbustoBagas', 'arbustoOutono'], 10); c.scatterPx(['floresBrancas', 'floresRosas', 'floresAzuis', 'floresLaranja'], 16); c.scatterPx(['pedra', 'pedraMusgo'], 6); c.scatterPx(['cogumelo'], 4);
    };
    const CORES = { demopx: '#2c5a2c', floresta: '#2c5a2c', estrada: '#2c5a2c', campo: '#3a6a30', taverna: '#2a1c10', masmorra: '#0c0a0a', caverna: '#0c0a0a', deserto: '#c8b078', neve: '#dfe8f0', pantano: '#2a3420', praia: '#d8c08a', praca: '#6a665c', rio: '#2c5a2c', montanha: '#5a5650', navio: '#1c5a88', salao: '#c8c6c0', cemiterio: '#2a3a24', ruinas: '#4a6a3a', porto: '#6a665c', acampamento: '#2c5a2c' };
    function montar(id, seed, noite) { const c = ctxModelo(seed || 1), f = MODELOS[id] || MODELOS.floresta; f(c); return c.fim(CORES[id], noite); }
    async function cena(id, seed, noite) { const proj = montar(id, seed, noite), imgs = await imagens(proj), cv = renderProj(proj, PX, imgs), blob = await new Promise(r => cv.toBlob(r, 'image/jpeg', .92)); return { blob, tiles: proj }; }
    async function miniatura(id, seed, noite) { const proj = montar(id, seed, noite); return renderProj(proj, 9, await imagens(proj)); }

    /* ---------- editor ---------- */
    async function abrir(opc) {
        if (!cssOk) { document.head.append(Object.assign(document.createElement('style'), { textContent: CSS })); cssOk = true; }
        const proj = JSON.parse(JSON.stringify(opc.tiles || {}));
        proj.cols = proj.cols || 30; proj.rows = proj.rows || 20; proj.base = proj.base || { tipo: 'floresta', seed: 1 + Math.floor(Math.random() * 9000), noite: false, cor: '#1b1612' };
        proj.tilesets = (proj.tilesets && proj.tilesets.length) ? proj.tilesets : EMBUTIDOS.slice();
        EMBUTIDOS.slice().reverse().forEach(e => { if (!proj.tilesets.some(t => t.url === e.url)) proj.tilesets.unshift(e); });
        EMBUTIDOS_PX.forEach(e => { if (!proj.tilesets.some(t => t.url === e.url)) proj.tilesets.push(Object.assign({}, e)); });
        const N = () => proj.cols * proj.rows;
        proj.cam = proj.cam || [];
        if (proj.cam.length === 3) proj.cam = [proj.cam[0], [], proj.cam[1], proj.cam[2]];
        for (let k = 0; k < 4; k++) { const a = proj.cam[k] || []; proj.cam[k] = Array.from({ length: N() }, (_, i) => a[i] || null); }
        proj.sombra = Array.from({ length: N() }, (_, i) => (proj.sombra && proj.sombra[i]) || 0);

        const ov = document.createElement('div'); ov.className = 'tba';
        ov.innerHTML = `<div class="tba-top"><h2>🧱 Ateliê de cenário</h2>
            <label>Largura <input id="ta-c" type="number" min="8" max="60"></label><label>Altura <input id="ta-r" type="number" min="6" max="40"></label><small>(em tiles · cada tile = 1 casa)</small>
            <label>Fundo <select id="ta-bt"><option value="gerado">Cenário gerado</option><option value="cor">Cor lisa</option><option value="imagem">Imagem enviada</option></select></label><span id="ta-bi" style="display:none;align-items:center;gap:6px"><input id="ta-bf" type="file" accept="image/*" style="max-width:170px;font-size:.75rem"><select id="ta-ba"><option value="cobrir">Cobrir</option><option value="esticar">Esticar</option></select><small id="ta-bs"></small></span>
            <label>Modelo <select id="ta-md"><option value="">carregar…</option></select></label><label><input id="ta-nt" type="checkbox"> 🌙 Noite</label><span id="ta-bg"><select id="ta-bc"></select> <button id="ta-bv" title="Gerar outra versão">🎲</button> <label><input id="ta-bn" type="checkbox"> Noite</label></span><input id="ta-bk" type="color" style="display:none">
            <span style="flex:1"></span><span class="tba-zm"><button id="ta-zm" title="Diminuir (-)">−</button><input id="ta-zs" type="range" min="8" max="144" value="48" style="width:110px"><button id="ta-zp" title="Aumentar (+)">+</button><b id="ta-zv" style="min-width:44px;text-align:center;font-size:.8rem">100%</b><button id="ta-zf" title="Ajustar o mapa à tela (F)">Ajustar</button><button id="ta-z1" title="100%">1:1</button></span><button id="ta-un" title="Desfazer (Ctrl+Z)">↶</button><button id="ta-re" title="Refazer (Ctrl+Y)">↷</button><span class="tba-msg" id="ta-msg"></span><button class="pri" id="ta-sv">Salvar na cena</button><button id="ta-x">Fechar</button></div>
          <div class="tba-corpo"><div class="tba-lado">
            <div><label style="display:flex;gap:6px;align-items:center;font-size:.85rem">Tileset <select id="ta-ts" style="flex:1"></select></label><button id="ta-bb" title="Biblioteca de recursos" style="margin-top:6px;width:100%;padding:7px 10px;border-radius:8px;border:1px solid var(--latao,#b8923f);background:var(--tinta-2,#231d17);color:var(--claro,#ebe0c8);cursor:pointer">📚 Biblioteca de recursos</button>
              <div style="display:flex;gap:6px;margin-top:6px;align-items:center;flex-wrap:wrap"><input id="ta-tf" type="file" accept="image/png,image/webp,image/gif" style="max-width:170px;font-size:.75rem"><select id="ta-tw" title="Tamanho de cada tile no arquivo"><option>16</option><option>24</option><option>32</option><option selected>48</option><option>64</option></select><button id="ta-ta" style="padding:5px 10px;border-radius:8px;border:1px solid var(--latao,#b8923f);background:var(--tinta-2,#231d17);color:var(--claro,#ebe0c8);cursor:pointer">Adicionar</button></div>
              <label style="display:flex;gap:6px;align-items:center;margin-top:6px;font-size:.82rem"><input id="ta-au" type="checkbox"> Autotile (bloco 2×3, como as folhas A1/A2 do RPG Maker)</label></div>
            <div class="tba-pal" id="ta-pal"><div class="in" id="ta-pin"><canvas id="ta-pc"></canvas><div class="tba-selr" id="ta-sr"></div></div></div>
            <div><div id="ta-pn" style="min-height:1.3em;font-size:.82rem;color:var(--latao-2,#dcbb66);margin-bottom:4px"></div><div class="tba-ferr" id="ta-fe"></div><div class="tba-cam" id="ta-ca" style="margin-top:8px"></div><div style="margin-top:8px;display:flex;gap:8px;align-items:center;font-size:.82rem"><label><input id="ta-gr" type="checkbox" checked> Grade</label><label title="Com uma área de vários tiles selecionada, cada clique põe um tile sorteado dela"><input id="ta-vr" type="checkbox"> 🎲 Variação</label><button id="ta-hp" title="Atalhos (?)" style="padding:2px 9px;border-radius:7px;border:1px solid var(--latao,#b8923f);background:none;color:inherit;cursor:pointer">?</button><label><input id="ta-rl" type="checkbox"> Realçar camada ativa</label></div><div style="margin-top:6px;font-size:.8rem;display:flex;gap:6px;flex-wrap:wrap"><button id="ta-lc" class="tba-mini">Limpar camada</button><button id="ta-pr" class="tba-mini">Preencher camada</button><button id="ta-fh" class="tba-mini" title="Espelha o desenho da camada">Espelhar ↔</button></div><small id="ta-co" style="display:block;margin-top:6px"></small>
            <small id="ta-dica" style="display:block;margin-top:6px">Escolha um tile na paleta e clique ou arraste no mapa para pintar. Dê duplo clique numa camada para esconder.</small></div></div>
            <div class="tba-mapa" id="ta-mapa"><div class="in" id="ta-min"><canvas id="ta-mc"></canvas><div class="tba-hov" id="ta-hv" style="display:none"></div><div class="tba-selr" id="ta-rc" style="display:none;border-style:dashed;border-color:#7fd0ff;background:#7fd0ff22"></div></div></div></div>`;
        document.body.append(ov); const $ = id => ov.querySelector('#' + id); document.body.style.overflow = 'hidden';
        const st = { rl: false, ferr: 'pincel', cam: 0, vis: [true, true, true, true], z: 48, ts: 0, sel: null, imgs: {}, base: null, desf: [], refaz: [], grade: true, pintando: false, ini: null };
        const msg = t => { $('ta-msg').textContent = t || ''; };

        /* base gerada */
        const baseCache = {};
        const fazBase = () => { const b = proj.base; if (b.tipo === 'cor') return null; if (b.tipo === 'imagem') return st.imgFundo && st.imgFundo.url === b.url ? st.imgFundo.im : null; const k = [b.tipo, b.seed, b.noite].join('|'); return baseCache[k] || (baseCache[k] = TBGEN.gerar(b.tipo, b.seed, .5, b.noite)); };
        const bc = $('ta-bc'); TBGEN.CENARIOS.forEach(([id, nome, em]) => bc.append(new Option(em + ' ' + nome, id)));
        const syncBase = () => { const tp = proj.base.tipo; $('ta-bt').value = tp === 'cor' ? 'cor' : tp === 'imagem' ? 'imagem' : 'gerado'; $('ta-bg').style.display = (tp === 'cor' || tp === 'imagem') ? 'none' : ''; $('ta-bk').style.display = tp === 'cor' ? '' : 'none'; $('ta-bi').style.display = tp === 'imagem' ? 'inline-flex' : 'none'; $('ta-ba').value = proj.base.ajuste || 'cobrir'; $('ta-bs').textContent = tp === 'imagem' ? (proj.base.url ? 'imagem carregada' : 'escolha um arquivo') : ''; if (tp !== 'cor' && tp !== 'imagem') bc.value = tp; $('ta-bn').checked = !!proj.base.noite; $('ta-bk').value = proj.base.cor || '#1b1612'; };
        $('ta-bt').onchange = async e => { const v = e.target.value; proj.base.tipo = v === 'cor' ? 'cor' : v === 'imagem' ? 'imagem' : (bc.value || 'floresta'); if (v === 'imagem' && proj.base.url) await usaImagem(proj.base.url); syncBase(); redesenha(); };
        const usaImagem = async url => { try { st.imgFundo = { url, im: await carregaBase(url) }; } catch (er) { msg(er.message); } };
        $('ta-ba').onchange = e => { proj.base.ajuste = e.target.value; redesenha(); };
        $('ta-bf').onchange = async e => { const f = e.target.files[0]; if (!f) return; $('ta-bs').textContent = 'enviando…'; try { const url = await API.enviarImagem(f, 2400); proj.base.url = url; proj.base.tipo = 'imagem'; await usaImagem(url); syncBase(); redesenha(); msg('Imagem de fundo aplicada.'); } catch (er) { $('ta-bs').textContent = 'erro'; msg('Erro: ' + er.message); } };
        bc.onchange = () => { proj.base.tipo = bc.value; redesenha(); };
        $('ta-bv').onclick = () => { proj.base.seed = 1 + Math.floor(Math.random() * 99999); redesenha(); };
        $('ta-bn').onchange = e => { proj.base.noite = e.target.checked; redesenha(); };
        $('ta-bk').oninput = e => { proj.base.cor = e.target.value; redesenha(); };
        TBGEN.CENARIOS.forEach(([id, nome, em]) => $('ta-md').append(new Option(em + ' ' + nome, id))); $('ta-md').append(new Option('✨ Demonstração Verden Pixel', 'demopx'));
        $('ta-nt').checked = !!proj.noite; $('ta-nt').onchange = e => { proj.noite = e.target.checked; redesenha(); };
        $('ta-md').onchange = async e => {
            const id = e.target.value; e.target.value = ''; if (!id) return; if (st.desf.length || proj.cam.some(a => a.some(v => v))) if (!confirm('Carregar o modelo substitui o que está no mapa. Continuar?')) return;
            snap(); const m = montar(id, 1 + Math.floor(Math.random() * 9000), proj.noite); proj.cols = m.cols; proj.rows = m.rows; proj.cam = m.cam; proj.sombra = m.sombra; proj.base = m.base;
            m.tilesets.forEach((t, i) => { const j = proj.tilesets.findIndex(x => x.url === t.url); if (j !== i) msg('Aviso: ordem de tilesets diferente.'); });
            $('ta-c').value = proj.cols; $('ta-r').value = proj.rows; await Promise.all(proj.tilesets.map((_, i) => garante(i))); redesenha(); ajusta(); msg('Modelo carregado. Edite à vontade!');
        };
        $('ta-c').value = proj.cols; $('ta-r').value = proj.rows;
        const redim = () => {
            const c = Math.max(8, Math.min(60, +$('ta-c').value || 30)), r = Math.max(6, Math.min(40, +$('ta-r').value || 20)); if (c === proj.cols && r === proj.rows) return; snap();
            const re = (a, vz) => Array.from({ length: c * r }, (_, i) => { const x = i % c, y = (i / c) | 0; return x < proj.cols && y < proj.rows ? a[y * proj.cols + x] : vz; }); proj.cam = proj.cam.map(a => re(a, null)); proj.sombra = re(proj.sombra, 0); proj.cols = c; proj.rows = r; redesenha();
        };
        $('ta-c').onchange = redim; $('ta-r').onchange = redim;

        /* desfazer */
        const snap = () => { st.desf.push(JSON.stringify([proj.cols, proj.rows, proj.cam, proj.sombra])); if (st.desf.length > 40) st.desf.shift(); st.refaz = []; };
        const volta = (de, para) => { if (!de.length) return; para.push(JSON.stringify([proj.cols, proj.rows, proj.cam, proj.sombra])); const [c, r, cam, sb] = JSON.parse(de.pop()); proj.cols = c; proj.rows = r; proj.cam = cam; proj.sombra = sb; $('ta-c').value = c; $('ta-r').value = r; redesenha(); };
        $('ta-un').onclick = () => volta(st.desf, st.refaz); $('ta-re').onclick = () => volta(st.refaz, st.desf);
        const tecla = e => { if (!e.ctrlKey && !e.metaKey) return; if (e.key === 'z') { e.preventDefault(); $('ta-un').click(); } else if (e.key === 'y') { e.preventDefault(); $('ta-re').click(); } };
        document.addEventListener('keydown', tecla);

        /* desenho do mapa */
        const mc = $('ta-mc');
        const iguais = (cam, x, y, v) => (x < 0 || y < 0 || x >= proj.cols || y >= proj.rows) ? true : cam[y * proj.cols + x] === v;
        function pinta(ctx, z, comBase, baseCv) {
            ctx.imageSmoothingEnabled = true; const W = proj.cols * z, H = proj.rows * z;
            ctx.fillStyle = proj.base.cor || '#1b1612'; ctx.fillRect(0, 0, W, H);
            if (comBase && baseCv) desenhaBase(ctx, baseCv, W, H, proj.base.ajuste);
            ctx.imageSmoothingEnabled = false;
            for (let k = 0; k < proj.cam.length; k++) {
                if (st.vis && !st.vis[k] && !st.final) continue; const cam = proj.cam[k]; ctx.globalAlpha = (!st.final && st.rl && k !== st.cam) ? .5 : 1;
                for (let y = 0; y < proj.rows; y++) for (let x = 0; x < proj.cols; x++) {
                    const v = cam[y * proj.cols + x]; if (!v) continue; const c = celula(v), im = st.imgs[c.ts], ts = proj.tilesets[c.ts]; if (!im || !ts) continue; const tw = ts.tw;
                    if (!c.a) { ctx.drawImage(im, c.tx * tw, c.ty * tw, tw, tw, x * z, y * z, z, z); continue; }
                    const q = quartos((dx, dy) => k === 0 || iguais(cam, x + dx, y + dy, v)), h = tw / 2, hz = z / 2;
                    for (let i = 0; i < 4; i++) ctx.drawImage(im, c.tx * tw + q[i][0] * h, c.ty * tw + q[i][1] * h, h, h, x * z + (i % 2) * hz, y * z + (i >> 1) * hz, hz + .5, hz + .5);
                }
            }
            ctx.globalAlpha = 1; ctx.fillStyle = 'rgba(0,0,0,.5)'; const hz = z / 2;
            for (let y = 0; y < proj.rows; y++) for (let x = 0; x < proj.cols; x++) { const b = proj.sombra[y * proj.cols + x]; if (!b) continue; for (let q = 0; q < 4; q++) if (b & (1 << q)) ctx.fillRect(x * z + (q % 2) * hz, y * z + (q >> 1) * hz, hz, hz); }
            noiteFx(ctx, proj, z);
        }
        const baseAtual = () => st.base = fazBase();
        function redesenha() {
            syncBase(); const z = st.z; mc.width = proj.cols * z; mc.height = proj.rows * z; baseAtual(); pinta(mc.getContext('2d'), z, true, st.base);
            if (st.grade) { const g = mc.getContext('2d'); g.strokeStyle = 'rgba(255,255,255,.14)'; g.lineWidth = 1; g.beginPath(); for (let x = 0; x <= proj.cols; x++) { g.moveTo(x * z + .5, 0); g.lineTo(x * z + .5, proj.rows * z); } for (let y = 0; y <= proj.rows; y++) { g.moveTo(0, y * z + .5); g.lineTo(proj.cols * z, y * z + .5); } g.stroke(); }
        }
        let raf = 0; const agenda = () => { if (raf) return; raf = requestAnimationFrame(() => { raf = 0; redesenha(); }); };

        /* paleta */
        const pc = $('ta-pc'), sr = $('ta-sr');
        const tsAtual = () => proj.tilesets[st.ts];
        function nomeBloco(i) { const ts = tsAtual(); if (ts.url === 'builtin:chao') return (TEXTURAS[i] || [0, 'Terreno ' + (i + 1)])[1]; if (ts.url === 'builtin:px-terrenos') return (TBPIX.ORDEM_TER[i] || [0, 'Terreno ' + (i + 1)])[1]; return 'Autotile ' + (i + 1); }
        function mostraPaleta() {
            const ts = tsAtual(), im = st.imgs[st.ts]; if (!ts || !im) return;
            st.swatch = $('ta-au').checked;
            if (st.swatch) {                                              /* autotiles: uma amostra por bloco, como no RPG Maker */
                const SW = 60, cols = Math.max(1, Math.floor(im.width / (2 * ts.tw))), rows = Math.max(1, Math.floor(im.height / (3 * ts.tw))); st.SW = SW; st.bc = cols; st.pz = 1;
                pc.width = Math.max(cols, 5) * SW; pc.height = rows * SW; const g = pc.getContext('2d'); g.imageSmoothingEnabled = false; g.fillStyle = '#16120f'; g.fillRect(0, 0, pc.width, pc.height);
                for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const x = c * SW + 4, y = r * SW + 4; g.fillStyle = '#0c0a08'; g.fillRect(x - 1, y - 1, SW - 6, SW - 6); g.drawImage(im, c * 2 * ts.tw, r * 3 * ts.tw, ts.tw, ts.tw, x, y, SW - 8, SW - 8); g.strokeStyle = 'rgba(255,255,255,.22)'; g.strokeRect(x - .5, y - .5, SW - 7, SW - 7); }
                marcaSel(); return;
            } const pz = Math.max(.5, Math.min(2, Math.floor(330 / im.width * 4) / 4)) || 1;
            st.pz = pz; pc.width = im.width * pz; pc.height = im.height * pz; const g = pc.getContext('2d'); g.imageSmoothingEnabled = false; g.fillStyle = '#16120f'; g.fillRect(0, 0, pc.width, pc.height);
            g.fillStyle = '#1e1a16'; for (let y = 0; y < im.height / ts.tw; y++) for (let x = 0; x < im.width / ts.tw; x++) if ((x + y) % 2) g.fillRect(x * ts.tw * pz, y * ts.tw * pz, ts.tw * pz, ts.tw * pz);
            g.drawImage(im, 0, 0, pc.width, pc.height);
            g.strokeStyle = 'rgba(255,255,255,.16)'; g.beginPath(); for (let x = 0; x <= im.width / ts.tw; x++) { g.moveTo(x * ts.tw * pz + .5, 0); g.lineTo(x * ts.tw * pz + .5, pc.height); } for (let y = 0; y <= im.height / ts.tw; y++) { g.moveTo(0, y * ts.tw * pz + .5); g.lineTo(pc.width, y * ts.tw * pz + .5); } g.stroke();
            if (ts.auto) { g.strokeStyle = 'rgba(255,210,74,.35)'; g.beginPath(); for (let x = 0; x <= im.width / ts.tw; x += 2) { g.moveTo(x * ts.tw * pz + .5, 0); g.lineTo(x * ts.tw * pz + .5, pc.height); } for (let y = 0; y <= im.height / ts.tw; y += 3) { g.moveTo(0, y * ts.tw * pz + .5); g.lineTo(pc.width, y * ts.tw * pz + .5); } g.stroke(); }
            marcaSel();
        }
        function marcaSel() { const s = st.sel; if (!s || s.ts !== st.ts) { sr.style.display = 'none'; return; } if (st.swatch && s.a) { const SW = st.SW, c = s.x / 2, r = s.y / 3; sr.style.display = ''; sr.style.cssText += `;left:${c * SW + 2}px;top:${r * SW + 2}px;width:${SW - 4}px;height:${SW - 4}px`; return; } const tw = tsAtual().tw * st.pz; sr.style.display = ''; sr.style.cssText += `;left:${s.x * tw}px;top:${s.y * tw}px;width:${s.w * tw}px;height:${s.h * tw}px`; }
        let pdr = null;
        const celPal = e => { const r = pc.getBoundingClientRect(), tw = tsAtual().tw * st.pz, im = st.imgs[st.ts]; return [Math.max(0, Math.min(Math.floor(im.width / tsAtual().tw) - 1, Math.floor((e.clientX - r.left) / tw))), Math.max(0, Math.min(Math.floor(im.height / tsAtual().tw) - 1, Math.floor((e.clientY - r.top) / tw)))]; };
        pc.onpointerdown = e => { if (st.swatch) { const r = pc.getBoundingClientRect(), c = Math.floor((e.clientX - r.left) / st.SW), rw = Math.floor((e.clientY - r.top) / st.SW); if (c >= st.bc) return; st.sel = { ts: st.ts, x: c * 2, y: rw * 3, w: 2, h: 3, a: true }; if (st.ferr === 'borracha') setFerr('pincel'); marcaSel(); $('ta-pn').textContent = nomeBloco(rw * st.bc + c); return; } pc.setPointerCapture(e.pointerId); pdr = celPal(e); const auto = $('ta-au').checked; if (auto) { const bx = pdr[0] - pdr[0] % 2, by = pdr[1] - pdr[1] % 3; st.sel = { ts: st.ts, x: bx, y: by, w: 2, h: 3, a: true }; pdr = null; } else st.sel = { ts: st.ts, x: pdr[0], y: pdr[1], w: 1, h: 1, a: false }; if (st.ferr === 'borracha') setFerr('pincel'); marcaSel(); };
        pc.onpointermove = e => { if (st.swatch) { const r = pc.getBoundingClientRect(), c = Math.floor((e.clientX - r.left) / st.SW), rw = Math.floor((e.clientY - r.top) / st.SW); if (c < st.bc) $('ta-pn').textContent = nomeBloco(rw * st.bc + c); return; } if (!pdr) return; const c = celPal(e); st.sel = { ts: st.ts, x: Math.min(pdr[0], c[0]), y: Math.min(pdr[1], c[1]), w: Math.abs(c[0] - pdr[0]) + 1, h: Math.abs(c[1] - pdr[1]) + 1, a: false }; marcaSel(); };
        pc.onpointerup = () => { pdr = null; };
        const listaTS = () => { const s = $('ta-ts'); s.textContent = ''; proj.tilesets.forEach((t, i) => s.append(new Option(t.nome, i))); s.value = st.ts; $('ta-au').checked = !!(tsAtual() && tsAtual().auto); };
        $('ta-au').onchange = () => mostraPaleta();
        $('ta-ts').onchange = async e => { st.ts = +e.target.value; $('ta-au').checked = !!tsAtual().auto; await garante(st.ts); mostraPaleta(); };
        async function garante(i) { if (st.imgs[i]) return; const t = proj.tilesets[i]; try { st.imgs[i] = await carregaImg(t.url); } catch (e) { msg(e.message); } }

        /* ---------- BIBLIOTECA DE RECURSOS ---------- */
        const PXURL = { 2: 'builtin:px-terrenos', 3: 'builtin:px-natureza', 4: 'builtin:px-objetos', 5: 'builtin:px-arquitetura', 6: 'builtin:px-masmorra', 7: 'builtin:px-magia' };
        const NAT = { carvalho: ['Carvalho', 'Vegetação'], pinheiro: ['Pinheiro', 'Vegetação'], outono: ['Árvore de outono', 'Vegetação'], pinheiroNeve: ['Pinheiro nevado', 'Vegetação'], cerejeira: ['Cerejeira', 'Vegetação'], arbusto: ['Arbusto', 'Vegetação'], arbustoBagas: ['Arbusto com bagas', 'Vegetação'], arbustoOutono: ['Arbusto de outono', 'Vegetação'], cogumelo: ['Cogumelo', 'Vegetação'], floresBrancas: ['Flores brancas', 'Vegetação'], floresRosas: ['Flores rosas', 'Vegetação'], floresAzuis: ['Flores azuis', 'Vegetação'], floresLaranja: ['Flores laranja', 'Vegetação'], pedra: ['Pedra', 'Decoração'], pedraMusgo: ['Pedra com musgo', 'Decoração'], barril: ['Barril', 'Objetos'], caixa: ['Caixa', 'Objetos'], bau: ['Baú', 'Objetos'], fogueira: ['Fogueira', 'Objetos'], mesa: ['Mesa', 'Objetos'], cadeira: ['Cadeira', 'Objetos'], placa: ['Placa', 'Objetos'], saco: ['Saco', 'Objetos'], tocha: ['Tocha', 'Objetos'] };
        const CATS = ['Terrenos', 'Vegetação', 'Construções', 'Objetos', 'Decoração', 'Masmorras', 'Mágicos'];
        const BIB = [];
        TBPIX.ORDEM_TER.forEach(([, nome], i) => BIB.push({ id: `${PXURL[2]}|${(i % 8) * 2}|${Math.floor(i / 8) * 3}|2|3|1`, nome, cat: 'Terrenos', url: PXURL[2], x: (i % 8) * 2, y: Math.floor(i / 8) * 3, w: 2, h: 3, a: true }));
        Object.keys(NAT).forEach(k => { const c = TBPIX.CAT[k]; if (c) BIB.push({ id: `${PXURL[c[0]]}|${c[1]}|${c[2]}|${c[3]}|${c[4]}|0`, nome: NAT[k][0], cat: NAT[k][1], url: PXURL[c[0]], x: c[1], y: c[2], w: c[3], h: c[4], a: false }); });
        TBPIX.DEFS.forEach(d => BIB.push({ id: `${PXURL[{ arq: 5, mas: 6, mag: 7 }[d.sheet]]}|${d.x}|${d.y}|${d.w}|${d.h}|0`, nome: d.nome, cat: d.cat, url: PXURL[{ arq: 5, mas: 6, mag: 7 }[d.sheet]], x: d.x, y: d.y, w: d.w, h: d.h, a: false }));
        const lsGet = (k, v) => { try { return JSON.parse(localStorage.getItem(k)) || v; } catch (e) { return v; } }, lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } };
        const ST = { fav: lsGet('verden.tb.fav', []), pal: lsGet('verden.tb.paletas', {}), cat: 'Terrenos', q: '', pa: '' };
        const bibPorId = id => BIB.find(b => b.id === id) || (() => { const [url, x, y, w, h, a] = id.split('|'); return { id, nome: 'Seleção', cat: '', url, x: +x, y: +y, w: +w, h: +h, a: a === '1' }; })();
        function bibThumb(b) {
            const i = proj.tilesets.findIndex(t => t.url === b.url), im = st.imgs[i], ts = proj.tilesets[i], cv = document.createElement('canvas'); cv.width = cv.height = 52;
            if (!im || !ts) return cv; const g = cv.getContext('2d'); g.imageSmoothingEnabled = false; g.fillStyle = '#4a7a3a'; g.fillRect(0, 0, 52, 52);
            const sw = b.a ? 1 : b.w, sh = b.a ? 1 : b.h, k = Math.min(48 / (sw * ts.tw), 48 / (sh * ts.tw)), z = Math.max(.25, Math.floor(k * 4) / 4), dw = sw * ts.tw * z, dh = sh * ts.tw * z;
            g.drawImage(im, b.x * ts.tw, b.y * ts.tw, sw * ts.tw, sh * ts.tw, (52 - dw) / 2, (52 - dh) / 2, dw, dh); return cv;
        }
        function bibEscolhe(b) {
            const i = proj.tilesets.findIndex(t => t.url === b.url); if (i < 0) return; st.ts = i; $('ta-ts').value = i; $('ta-au').checked = !!b.a;
            st.sel = { ts: i, x: b.x, y: b.y, w: b.w, h: b.h, a: !!b.a }; if (st.ferr === 'borracha' || st.ferr === 'selecionar') setFerr('pincel'); mostraPaleta(); $('ta-pn').textContent = b.nome; msg('Selecionado: ' + b.nome);
        }
        async function abreBiblioteca() {
            if (ov.querySelector('.tba-bib')) return;
            const idxs = [...new Set(BIB.map(b => proj.tilesets.findIndex(t => t.url === b.url)).filter(i => i >= 0))]; for (const i of idxs) await garante(i);
            const bx = document.createElement('div'); bx.className = 'tba-bib'; bx.style.cssText = 'position:absolute;inset:0;z-index:30;background:rgba(10,8,6,.86);display:flex;align-items:center;justify-content:center';
            bx.innerHTML = `<div style="width:min(860px,94vw);height:min(600px,88vh);background:var(--tinta,#17120e);border:1px solid var(--latao,#b8923f);border-radius:14px;display:flex;flex-direction:column;overflow:hidden;box-shadow:0 20px 60px #000a;color:var(--claro,#ebe0c8)">
              <div style="display:flex;gap:10px;align-items:center;padding:12px 14px;border-bottom:1px solid #fff2"><b style="font-size:1.05rem">📚 Biblioteca de recursos</b><input id="bb-q" placeholder="Buscar… (ex: telhado, cristal)" style="flex:1;padding:7px 10px;border-radius:8px;border:1px solid #fff3;background:#0006;color:inherit"><button id="bb-x" style="padding:6px 12px;border-radius:8px;border:1px solid #fff3;background:#0006;color:inherit;cursor:pointer">Fechar</button></div>
              <div style="display:flex;flex:1;min-height:0"><div id="bb-cats" style="width:190px;padding:10px;border-right:1px solid #fff2;overflow:auto;display:flex;flex-direction:column;gap:4px"></div>
              <div style="flex:1;display:flex;flex-direction:column;min-width:0"><div id="bb-bar" style="padding:8px 12px;font-size:.82rem;display:flex;gap:8px;align-items:center;flex-wrap:wrap;border-bottom:1px solid #fff1"></div><div id="bb-grid" style="flex:1;overflow:auto;padding:12px;display:grid;grid-template-columns:repeat(auto-fill,minmax(86px,1fr));gap:10px;align-content:start"></div></div></div></div>`;
            ov.append(bx); const $b = i => bx.querySelector('#' + i), fecha = () => bx.remove(); $b('bb-x').onclick = fecha; bx.onclick = e => { if (e.target === bx) fecha(); };
            const btn = 'padding:4px 9px;border-radius:7px;border:1px solid #fff3;background:#0006;color:inherit;cursor:pointer;font-size:.8rem';
            const salvaPal = () => lsSet('verden.tb.paletas', ST.pal), salvaFav = () => lsSet('verden.tb.fav', ST.fav);
            function lista() {
                if (ST.cat === '★') return ST.fav.map(bibPorId); if (ST.cat.startsWith('P:')) return (ST.pal[ST.cat.slice(2)] || []).map(bibPorId);
                return BIB.filter(b => ST.cat === 'Todos' || b.cat === ST.cat);
            }
            function desenha() {
                const cats = $b('bb-cats'); cats.textContent = '';
                const mk = (id, rot) => { const b = document.createElement('button'); b.textContent = rot; b.style.cssText = btn + ';text-align:left;padding:8px 10px;' + (ST.cat === id ? 'background:var(--latao,#b8923f);color:#1a120a;font-weight:700' : ''); b.onclick = () => { ST.cat = id; desenha(); }; cats.append(b); };
                mk('Todos', 'Todos (' + BIB.length + ')'); mk('★', '★ Favoritos (' + ST.fav.length + ')'); CATS.forEach(c => mk(c, c + ' (' + BIB.filter(b => b.cat === c).length + ')'));
                const sep = document.createElement('div'); sep.textContent = 'Minhas paletas'; sep.style.cssText = 'margin-top:10px;font-size:.75rem;opacity:.7'; cats.append(sep);
                Object.keys(ST.pal).forEach(n => mk('P:' + n, '🎨 ' + n + ' (' + ST.pal[n].length + ')'));
                const np = document.createElement('button'); np.textContent = '＋ Nova paleta'; np.style.cssText = btn + ';margin-top:6px'; np.onclick = () => { const n = (prompt('Nome da paleta (ex: Floresta Gron):') || '').trim().slice(0, 40); if (!n) return; if (!ST.pal[n]) ST.pal[n] = []; ST.pa = n; ST.cat = 'P:' + n; salvaPal(); desenha(); }; cats.append(np);
                const bar = $b('bb-bar'); bar.textContent = '';
                const sel = document.createElement('select'); sel.style.cssText = 'padding:4px 8px;border-radius:7px;background:#0008;color:inherit;border:1px solid #fff3;width:auto;font-size:.8rem;min-width:0'; sel.append(new Option('Paleta para adicionar…', '')); Object.keys(ST.pal).forEach(n => sel.append(new Option(n, n))); sel.value = ST.pal[ST.pa] ? ST.pa : ''; sel.onchange = () => { ST.pa = sel.value; }; bar.append('Clique = usar · ★ = favorito · ＋ = adicionar à paleta: ', sel);
                const bs = document.createElement('button'); bs.textContent = 'Adicionar seleção atual'; bs.style.cssText = btn; bs.onclick = () => { if (!st.sel) return; if (!ST.pal[ST.pa]) { msg('Escolha ou crie uma paleta primeiro.'); return; } const u = proj.tilesets[st.sel.ts].url, id = `${u}|${st.sel.x}|${st.sel.y}|${st.sel.w}|${st.sel.h}|${st.sel.a ? 1 : 0}`; if (!ST.pal[ST.pa].includes(id)) ST.pal[ST.pa].push(id); salvaPal(); desenha(); }; bar.append(bs);
                if (ST.cat.startsWith('P:')) { const bd = document.createElement('button'); bd.textContent = 'Excluir paleta'; bd.style.cssText = btn; bd.onclick = () => { if (!confirm('Excluir a paleta "' + ST.cat.slice(2) + '"?')) return; delete ST.pal[ST.cat.slice(2)]; ST.cat = 'Todos'; salvaPal(); desenha(); }; bar.append(bd); }
                const q = ST.q.trim().toLowerCase(), itens = lista().filter(b => !q || b.nome.toLowerCase().includes(q) || b.cat.toLowerCase().includes(q)), gr = $b('bb-grid'); gr.textContent = '';
                if (!itens.length) { gr.style.display = 'block'; gr.textContent = ST.cat === '★' ? 'Nenhum favorito ainda. Clique na ★ de um item.' : ST.cat.startsWith('P:') ? 'Paleta vazia. Use ＋ nos itens ou "Adicionar seleção atual".' : 'Nada encontrado.'; return; } gr.style.display = 'grid';
                itens.forEach(b => {
                    const c = document.createElement('div'); c.style.cssText = 'position:relative;border:1px solid #fff2;border-radius:10px;padding:6px 4px 4px;text-align:center;cursor:pointer;background:#0004'; c.title = b.nome;
                    const th = bibThumb(b); th.style.cssText = 'width:52px;height:52px;border-radius:6px'; const nm = document.createElement('div'); nm.textContent = b.nome; nm.style.cssText = 'font-size:.7rem;margin-top:4px;line-height:1.15;height:2.3em;overflow:hidden'; c.append(th, nm);
                    const fv = document.createElement('button'); fv.textContent = ST.fav.includes(b.id) ? '★' : '☆'; fv.title = 'Favorito'; fv.style.cssText = 'position:absolute;top:2px;left:2px;border:0;background:none;color:#ffd24a;cursor:pointer;font-size:.95rem'; fv.onclick = e => { e.stopPropagation(); const k = ST.fav.indexOf(b.id); if (k >= 0) ST.fav.splice(k, 1); else ST.fav.push(b.id); salvaFav(); desenha(); };
                    const pl = document.createElement('button'); pl.textContent = ST.cat.startsWith('P:') ? '✕' : '＋'; pl.title = ST.cat.startsWith('P:') ? 'Tirar da paleta' : 'Adicionar à paleta'; pl.style.cssText = 'position:absolute;top:2px;right:2px;border:0;background:none;color:inherit;cursor:pointer;font-size:.95rem'; pl.onclick = e => { e.stopPropagation(); if (ST.cat.startsWith('P:')) { const a = ST.pal[ST.cat.slice(2)], k = a.indexOf(b.id); if (k >= 0) a.splice(k, 1); } else { if (!ST.pal[ST.pa]) { msg('Escolha ou crie uma paleta primeiro.'); return; } if (!ST.pal[ST.pa].includes(b.id)) ST.pal[ST.pa].push(b.id); } salvaPal(); desenha(); };
                    c.onclick = () => { bibEscolhe(b); fecha(); }; c.append(fv, pl); gr.append(c);
                });
            }
            $b('bb-q').oninput = e => { ST.q = e.target.value; desenha(); }; $b('bb-q').value = ST.q; desenha(); $b('bb-q').focus();
        }
        $('ta-bb').onclick = abreBiblioteca;
        $('ta-ta').onclick = async () => {
            const f = $('ta-tf').files[0]; if (!f) { msg('Escolha o arquivo do tileset primeiro.'); return; } const tw = +$('ta-tw').value; msg('Enviando…');
            try {
                const caminho = `${API._me.id}/tileset-${Date.now()}-${Math.random().toString(36).slice(2, 6)}.png`; const blob = f.type === 'image/png' ? f : f;
                const r = await API.sb.storage.from('midia').upload(caminho, blob, { contentType: f.type || 'image/png', cacheControl: '31536000' }); if (r.error) throw new Error(r.error.message);
                const url = API.sb.storage.from('midia').getPublicUrl(caminho).data.publicUrl; proj.tilesets.push({ nome: f.name.replace(/\.[^.]+$/, '').slice(0, 40), url, tw, auto: false }); st.ts = proj.tilesets.length - 1; await garante(st.ts); listaTS(); mostraPaleta(); $('ta-tf').value = ''; msg('Tileset adicionado.');
            } catch (e) { msg('Erro: ' + e.message); }
        };

        /* ferramentas */
        const FER = [['pincel', '🖌️ Pincel'], ['retangulo', '▭ Retângulo'], ['elipse', '⬭ Elipse'], ['linha', '╱ Linha'], ['balde', '🪣 Balde'], ['borracha', '🧽 Borracha'], ['sombra', '🌓 Sombra'], ['selecionar', '⬚ Selecionar'], ['conta', '💧 Conta-gotas']];
        const setFerr = f => { st.ferr = f; $('ta-fe').querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.f === f)); };
        FER.forEach(([k, n]) => { const b = document.createElement('button'); b.dataset.f = k; b.textContent = n; b.onclick = () => setFerr(k); $('ta-fe').append(b); }); setFerr('pincel');
        const camBt = () => { const c = $('ta-ca'); c.textContent = ''; CAM.forEach((n, k) => { const b = document.createElement('button'); b.textContent = (st.vis[k] ? '👁 ' : '🚫 ') + n; b.className = st.cam === k ? 'on' : ''; b.onclick = () => { st.cam = k; camBt(); }; b.ondblclick = () => { st.vis[k] = !st.vis[k]; camBt(); redesenha(); }; c.append(b); }); };
        camBt();
        $('ta-gr').onchange = e => { st.grade = e.target.checked; redesenha(); };

        const valor = (dx, dy) => { const s = st.sel; if (!s) return null; if (s.a) return `${s.ts}.${s.x}.${s.y}.a`; return `${s.ts}.${s.x + (dx % s.w)}.${s.y + (dy % s.h)}`; };
        const celMapa = e => { const r = mc.getBoundingClientRect(); return [Math.max(0, Math.min(proj.cols - 1, Math.floor((e.clientX - r.left) / st.z))), Math.max(0, Math.min(proj.rows - 1, Math.floor((e.clientY - r.top) / st.z)))]; };
        const poe = (x, y, v) => { if (x < 0 || y < 0 || x >= proj.cols || y >= proj.rows) return; proj.cam[st.cam][y * proj.cols + x] = v; };
        function carimba(cx, cy) {
            const s = st.sel; if (!s) { msg('Escolha um tile na paleta.'); return; }
            if (st.ferr === 'borracha') { poe(cx, cy, null); return; }
            if (s.a) { poe(cx, cy, valor(0, 0)); return; }
            if ($('ta-vr').checked && s.w * s.h > 1) { poe(cx, cy, valor(Math.floor(Math.random() * s.w), Math.floor(Math.random() * s.h))); return; }
            for (let dy = 0; dy < s.h; dy++) for (let dx = 0; dx < s.w; dx++) poe(cx + dx, cy + dy, valor(dx, dy));
        }
        function balde(cx, cy) {
            const cam = proj.cam[st.cam], alvo = cam[cy * proj.cols + cx], s = st.sel; if (!s && st.ferr !== 'borracha') return; const novo = st.ferr === 'borracha' ? null : null;
            const visit = new Set(), pilha = [[cx, cy]]; while (pilha.length) { const [x, y] = pilha.pop(); if (x < 0 || y < 0 || x >= proj.cols || y >= proj.rows) continue; const i = y * proj.cols + x; if (visit.has(i) || cam[i] !== alvo) continue; visit.add(i); pilha.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]); }
            visit.forEach(i => { const x = i % proj.cols, y = (i / proj.cols) | 0; cam[i] = s ? (s.a ? valor(0, 0) : valor(((x - cx) % s.w + s.w) % s.w, ((y - cy) % s.h + s.h) % s.h)) : null; });
        }
        function ajuda() {
            if (ov.querySelector('.tba-aj')) return; const d = document.createElement('div'); d.className = 'tba-aj'; d.style.cssText = 'position:absolute;inset:0;z-index:40;background:rgba(10,8,6,.86);display:flex;align-items:center;justify-content:center';
            const L = [['1–9', 'Trocar de ferramenta'], ['Ctrl+Z / Ctrl+Y', 'Desfazer / refazer'], ['Ctrl+C / X / V', 'Copiar, recortar, colar'], ['Delete', 'Apagar seleção'], ['Roda do mouse', 'Zoom no ponto do cursor'], ['Espaço + arrastar', 'Mover o mapa (ou botão do meio)'], ['+ / −', 'Aproximar / afastar'], ['F', 'Ajustar o mapa à tela'], ['B (biblioteca)', 'Clique em 📚 para escolher recursos'], ['🎲 Variação', 'Sorteia um tile da área selecionada'], ['?', 'Abrir esta ajuda']];
            d.innerHTML = '<div style="background:var(--tinta,#17120e);border:1px solid var(--latao,#b8923f);border-radius:14px;padding:18px 22px;min-width:340px;color:var(--claro,#ebe0c8)"><b style="font-size:1.05rem">⌨️ Atalhos do Ateliê</b><table style="margin-top:10px;border-collapse:collapse;font-size:.88rem">' + L.map(([k, v]) => `<tr><td style="padding:4px 14px 4px 0;color:var(--latao-2,#dcbb66);white-space:nowrap">${k}</td><td>${v}</td></tr>`).join('') + '</table><div style="margin-top:12px;text-align:right"><button style="padding:6px 14px;border-radius:8px;border:1px solid #fff3;background:#0006;color:inherit;cursor:pointer">Fechar</button></div></div>';
            d.onclick = e => { if (e.target === d || e.target.tagName === 'BUTTON') d.remove(); }; ov.append(d);
        }
        $('ta-hp').onclick = ajuda; document.addEventListener('keydown', ev => { if (ev.key === '?' && !/INPUT|SELECT|TEXTAREA/.test(ev.target.tagName) && document.body.contains(ov)) ajuda(); });
        const mapa = $('ta-mapa'), hv = $('ta-hv'), rc = $('ta-rc');
        /* zoom */
        const zMax = () => Math.max(12, Math.min(144, Math.floor(Math.sqrt(2.4e7 / (proj.cols * proj.rows)))));
        function setZ(z, ax, ay) {
            z = Math.max(8, Math.min(zMax(), Math.round(z))); if (z === st.z) return;
            const r = mc.getBoundingClientRect(), mr = mapa.getBoundingClientRect(); ax = ax == null ? mr.left + mr.width / 2 : ax; ay = ay == null ? mr.top + mr.height / 2 : ay;
            const fx = (ax - r.left) / st.z, fy = (ay - r.top) / st.z; st.z = z; redesenha();
            const r2 = mc.getBoundingClientRect(); mapa.scrollLeft += (r2.left + fx * z) - ax; mapa.scrollTop += (r2.top + fy * z) - ay; zUI();
        }
        const zUI = () => { $('ta-zs').max = zMax(); $('ta-zs').value = st.z; $('ta-zv').textContent = Math.round(st.z / 48 * 100) + '%'; };
        const ajusta = () => { const mr = mapa.getBoundingClientRect(); st.z = 48; setZ(Math.min((mr.width - 40) / proj.cols, (mr.height - 40) / proj.rows), null, null); st.z = Math.max(8, Math.min(zMax(), Math.floor(Math.min((mr.width - 40) / proj.cols, (mr.height - 40) / proj.rows)))); redesenha(); zUI(); mapa.scrollLeft = mapa.scrollTop = 0; };
        $('ta-zm').onclick = () => setZ(st.z / 1.25); $('ta-zp').onclick = () => setZ(st.z * 1.25); $('ta-zs').oninput = e => setZ(+e.target.value); $('ta-zf').onclick = ajusta; $('ta-z1').onclick = () => setZ(48);
        mapa.addEventListener('wheel', e => { e.preventDefault(); setZ(st.z * (e.deltaY < 0 ? 1.15 : 1 / 1.15), e.clientX, e.clientY); }, { passive: false });
        /* pan: botão do meio ou Espaço + arrastar */
        let pan = null, esp = false; const kd = e => { if (e.code === 'Space' && !/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) { esp = true; mc.style.cursor = 'grab'; e.preventDefault(); } if (/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return; if (e.key === '+' || e.key === '=') setZ(st.z * 1.25); else if (e.key === '-') setZ(st.z / 1.25); else if (e.key.toLowerCase() === 'f' && !e.ctrlKey) ajusta(); else if (e.ctrlKey || e.metaKey) { const k = e.key.toLowerCase(); if (k === 'c' || k === 'x') { copia(k === 'x'); e.preventDefault(); } else if (k === 'v' && st.clip) { setFerr('colar'); e.preventDefault(); } } else if ((e.key === 'Delete' || e.key === 'Backspace') && st.rec) { snap(); recFor((x, y) => poe(x, y, null)); redesenha(); } else { const i = '12345678'.indexOf(e.key); if (i >= 0 && i < FER.length) setFerr(FER[i][0]); } };
        const ku = e => { if (e.code === 'Space') { esp = false; mc.style.cursor = ''; } };
        document.addEventListener('keydown', kd); document.addEventListener('keyup', ku); ov._rm = () => { document.removeEventListener('keydown', kd); document.removeEventListener('keyup', ku); };
        /* seleção / copiar / colar */
        const recFor = fn => { const r = st.rec; if (!r) return; for (let y = r.y0; y <= r.y1; y++) for (let x = r.x0; x <= r.x1; x++) fn(x, y); };
        const caixa = (el, x0, y0, x1, y1) => { el.style.display = ''; el.style.left = x0 * st.z + 'px'; el.style.top = y0 * st.z + 'px'; el.style.width = (x1 - x0 + 1) * st.z + 'px'; el.style.height = (y1 - y0 + 1) * st.z + 'px'; };
        const copia = corta => { const r = st.rec; if (!r) { msg('Use a ferramenta Selecionar primeiro.'); return; } const w = r.x1 - r.x0 + 1, h = r.y1 - r.y0 + 1, cel = []; recFor((x, y) => cel.push(proj.cam[st.cam][y * proj.cols + x])); st.clip = { w, h, cel }; if (corta) { snap(); recFor((x, y) => poe(x, y, null)); redesenha(); } msg(corta ? 'Recortado. Ctrl+V para colar.' : 'Copiado. Ctrl+V para colar.'); };
        $('ta-lc').onclick = () => { if (!confirm('Limpar toda a camada ' + CAM[st.cam] + '?')) return; snap(); proj.cam[st.cam].fill(null); redesenha(); };
        $('ta-pr').onclick = () => { if (!st.sel) { msg('Escolha um tile na paleta.'); return; } snap(); const s = st.sel; for (let y = 0; y < proj.rows; y++) for (let x = 0; x < proj.cols; x++) poe(x, y, s.a ? valor(0, 0) : valor(x % s.w, y % s.h)); redesenha(); };
        $('ta-fh').onclick = () => { snap(); const c = proj.cam[st.cam]; for (let y = 0; y < proj.rows; y++) for (let x = 0; x < (proj.cols >> 1); x++) { const a = y * proj.cols + x, b = y * proj.cols + proj.cols - 1 - x, t = c[a]; c[a] = c[b]; c[b] = t; } redesenha(); };
        $('ta-rl').onchange = e => { st.rl = e.target.checked; redesenha(); };
        const linha = (x0, y0, x1, y1, fn) => { let dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1, er = dx + dy; for (; ;) { fn(x0, y0); if (x0 === x1 && y0 === y1) break; const e2 = 2 * er; if (e2 >= dy) { er += dy; x0 += sx; } if (e2 <= dx) { er += dx; y0 += sy; } } };
        const elipse = (x0, y0, x1, y1, fn) => { const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, rx = (x1 - x0 + 1) / 2, ry = (y1 - y0 + 1) / 2; for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1) fn(x, y); };
        const sombraEm = (e, cx, cy) => { const r = mc.getBoundingClientRect(), fx = (e.clientX - r.left) / st.z - cx, fy = (e.clientY - r.top) / st.z - cy, q = (fx > .5 ? 1 : 0) + (fy > .5 ? 2 : 0), i = cy * proj.cols + cx; if (st.apaga) proj.sombra[i] &= ~(1 << q); else proj.sombra[i] |= (1 << q); };
        const dentro = (x, y) => x >= 0 && y >= 0 && x < proj.cols && y < proj.rows;
        mc.onpointermove = e => {
            const [cx, cy] = celMapa(e); $('ta-co').textContent = `Tile ${cx + 1}, ${cy + 1} · ${proj.cols}×${proj.rows}`;
            if (pan) { mapa.scrollLeft = pan.sl - (e.clientX - pan.x); mapa.scrollTop = pan.st - (e.clientY - pan.y); return; }
            const s = st.sel, grande = (st.ferr === 'pincel' && s && !s.a), w = grande ? s.w : (st.ferr === 'colar' && st.clip ? st.clip.w : 1), h = grande ? s.h : (st.ferr === 'colar' && st.clip ? st.clip.h : 1);
            if (st.ferr !== 'retangulo' && st.ferr !== 'elipse' && st.ferr !== 'linha' && st.ferr !== 'selecionar' || !st.pintando) caixa(hv, cx, cy, cx + w - 1, cy + h - 1);
            if (!st.pintando) return;
            if (st.ferr === 'pincel' || st.ferr === 'borracha') { carimba(cx, cy); agenda(); }
            else if (st.ferr === 'sombra') { sombraEm(e, cx, cy); agenda(); }
            else if ((st.ferr === 'retangulo' || st.ferr === 'elipse' || st.ferr === 'linha' || st.ferr === 'selecionar') && st.ini) { const x0 = Math.min(st.ini[0], cx), y0 = Math.min(st.ini[1], cy), x1 = Math.max(st.ini[0], cx), y1 = Math.max(st.ini[1], cy); caixa(st.ferr === 'selecionar' ? rc : hv, x0, y0, x1, y1); }
        };
        mc.onpointerleave = () => { hv.style.display = 'none'; };
        mc.onpointerdown = e => {
            e.preventDefault(); mc.setPointerCapture(e.pointerId);
            if (e.button === 1 || esp) { pan = { x: e.clientX, y: e.clientY, sl: mapa.scrollLeft, st: mapa.scrollTop }; mc.style.cursor = 'grabbing'; return; }
            const [cx, cy] = celMapa(e); st.apaga = e.button === 2; snap(); st.pintando = true; st.ini = [cx, cy];
            if (e.button === 2 && st.ferr !== 'sombra') { st.tmp = st.ferr; st.ferr = 'borracha'; }
            if (st.ferr === 'conta') { const v = proj.cam[st.cam][cy * proj.cols + cx]; const c = celula(v); if (c) { st.ts = c.ts; $('ta-ts').value = c.ts; garante(c.ts).then(() => { st.sel = { ts: c.ts, x: c.tx, y: c.ty, w: c.a ? 2 : 1, h: c.a ? 3 : 1, a: c.a }; $('ta-au').checked = c.a; mostraPaleta(); }); setFerr('pincel'); } st.pintando = false; st.desf.pop(); return; }
            if (st.ferr === 'balde') { balde(cx, cy); st.pintando = false; redesenha(); return; }
            if (st.ferr === 'colar') { const c = st.clip; if (c) c.cel.forEach((v, i) => { if (v) poe(cx + i % c.w, cy + ((i / c.w) | 0), v); }); st.pintando = false; redesenha(); return; }
            if (st.ferr === 'selecionar') { st.st0 = true; st.desf.pop(); return; }
            if (st.ferr === 'sombra') { sombraEm(e, cx, cy); agenda(); return; }
            if (st.ferr === 'pincel' || st.ferr === 'borracha') { carimba(cx, cy); agenda(); }
        };
        mc.oncontextmenu = e => e.preventDefault();
        mc.onpointerup = e => {
            if (pan) { pan = null; mc.style.cursor = esp ? 'grab' : ''; return; }
            const [cx, cy] = celMapa(e);
            if (st.pintando && st.ini) {
                const x0 = Math.min(st.ini[0], cx), y0 = Math.min(st.ini[1], cy), x1 = Math.max(st.ini[0], cx), y1 = Math.max(st.ini[1], cy), s = st.sel;
                if (st.ferr === 'selecionar') { st.rec = { x0, y0, x1, y1 }; caixa(rc, x0, y0, x1, y1); }
                else if (s && st.ferr === 'retangulo') { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) poe(x, y, s.a ? valor(0, 0) : valor((x - x0) % s.w, (y - y0) % s.h)); redesenha(); }
                else if (s && st.ferr === 'elipse') { elipse(x0, y0, x1, y1, (x, y) => poe(x, y, s.a ? valor(0, 0) : valor((x - x0) % s.w, (y - y0) % s.h))); redesenha(); }
                else if (s && st.ferr === 'linha') { linha(st.ini[0], st.ini[1], cx, cy, (x, y) => carimba(x, y)); redesenha(); }
            }
            if (st.tmp) { st.ferr = st.tmp; st.tmp = null; } st.pintando = false; st.ini = null; hv.style.display = 'none';
        };
        /* salvar */
        $('ta-sv').onclick = async () => {
            const bt = $('ta-sv'); bt.disabled = true; msg('Montando a imagem…');
            try {
                const W = proj.cols * PX, H = proj.rows * PX, cv = document.createElement('canvas'); cv.width = W; cv.height = H; st.final = true;
                const base = proj.base.tipo === 'cor' ? null : proj.base.tipo === 'imagem' ? (st.imgFundo && st.imgFundo.im) : TBGEN.gerar(proj.base.tipo, proj.base.seed, 1, proj.base.noite); pinta(cv.getContext('2d'), PX, true, base); st.final = false;
                const blob = await new Promise(r => cv.toBlob(r, 'image/jpeg', .92)); msg('Enviando…');
                const url = await API._enviarBlob(blob);
                const tiles = { cols: proj.cols, rows: proj.rows, sombra: proj.sombra, noite: !!proj.noite, base: proj.base, tilesets: proj.tilesets.filter(t => !FOLHAS[t.url]).concat([]).length ? proj.tilesets : proj.tilesets, cam: proj.cam };
                await opc.salvar({ fundo: url, grade: PX, tiles }); msg('Salvo na cena!'); setTimeout(() => msg(''), 3000);
            } catch (e) { msg('Erro: ' + e.message); console.error(e); }
            bt.disabled = false;
        };
        const fecha = () => { document.removeEventListener('keydown', tecla); ov._rm && ov._rm(); document.body.style.overflow = ''; ov.remove(); };
        $('ta-x').onclick = () => { if (st.desf.length && !confirm('Fechar o ateliê? Alterações não salvas serão perdidas.')) return; fecha(); };

        /* partida */
        if (proj.base.tipo === 'imagem' && proj.base.url) await usaImagem(proj.base.url); syncBase(); listaTS(); zUI(); msg('Carregando tilesets…');
        await Promise.all(proj.tilesets.map((_, i) => garante(i)));
        const aut = proj.tilesets.findIndex(t => t.auto); st.ts = aut >= 0 ? aut : 0; $('ta-ts').value = st.ts; $('ta-au').checked = !!tsAtual().auto;
        st.sel = { ts: st.ts, x: 0, y: 0, w: 2, h: 3, a: !!tsAtual().auto }; mostraPaleta(); redesenha(); ajusta(); msg('');
        return { fecha };
    }
    return { abrir, EMBUTIDOS_PX, montar, cena, miniatura, MODELOS, quartos, celula, EMBUTIDOS, folhaChao, folhaObjetos };
})();
