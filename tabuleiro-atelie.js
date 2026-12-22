/* ===== Ateliê de cenários do Tabuleiro: editor de tiles (estilo RPG Maker) misturado ao gerador ===== */
const TBATELIE = (function () {
    const PX = 70;                                   // cada tile vira uma casa de 70 px na cena
    const CAM = ['Chão', 'Objetos', 'Topo'];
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
        calcada: [[96, 92, 86], [128, 122, 114], [156, 150, 140]], trigo: [[170, 130, 50], [208, 168, 70], [232, 198, 100]], tapete: [[110, 18, 28], [140, 28, 38], [170, 44, 52]], lava: [[120, 20, 0], [220, 80, 10], [255, 200, 60]]
    };
    const TEXTURAS = [['grama', 'Grama'], ['grama2', 'Grama escura'], ['seca', 'Capim seco'], ['terra', 'Terra'], ['areia', 'Areia'], ['neve', 'Neve'], ['pedra', 'Rocha'], ['lama', 'Lama'], ['agua', 'Água'], ['gelo', 'Gelo'], ['madeira', 'Piso de madeira'], ['masmorra', 'Piso de masmorra'], ['calcada', 'Calçada'], ['trigo', 'Plantação'], ['tapete', 'Tapete'], ['lava', 'Lava']];
    function textura(nome, w, h, seed) {
        const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'), im = x.createImageData(w, h), d = im.data, rp = RAMPAS[nome], T = TBGEN.util.ramp;
        for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
            const n = fb(i, j, w, h, seed), g = fb(i * 3 % w, j * 3 % h, w, h, seed + 9);
            let t = n * 1.15 - .08 + (hs(i, j, seed) - .5) * .08; if (nome === 'agua' || nome === 'gelo') t = .25 + n * .6 + .15 * Math.sin((i / w * 6.283 * 2) + n * 5);
            const k = T(rp, t); let m = 1; if (nome === 'madeira') { const b = Math.floor(j / 12); m = .86 + hs(b, 0, seed) * .22; if (j % 12 === 0) m = .55; if ((i + b * 29) % 48 === 0) m = .6; }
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
        return o;
    }
    function folhaChao() { const tw = 48, c = document.createElement('canvas'); c.width = 8 * 2 * tw; c.height = 2 * 3 * tw; const x = c.getContext('2d'); TEXTURAS.forEach(([n], i) => x.drawImage(bloco(n, tw, 11 + i * 7), (i % 8) * 2 * tw, Math.floor(i / 8) * 3 * tw)); return c; }
    function folhaObjetos() {
        const tw = 48, c = document.createElement('canvas'); c.width = 16 * tw; c.height = 12 * tw; const x = c.getContext('2d'), u = TBGEN.util, R = u.rng(5);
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
        return c;
    }
    const FOLHAS = { 'builtin:chao': folhaChao, 'builtin:objetos': folhaObjetos };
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

    /* ---------- editor ---------- */
    async function abrir(opc) {
        if (!cssOk) { document.head.append(Object.assign(document.createElement('style'), { textContent: CSS })); cssOk = true; }
        const proj = JSON.parse(JSON.stringify(opc.tiles || {}));
        proj.cols = proj.cols || 30; proj.rows = proj.rows || 20; proj.base = proj.base || { tipo: 'floresta', seed: 1 + Math.floor(Math.random() * 9000), noite: false, cor: '#1b1612' };
        proj.tilesets = (proj.tilesets && proj.tilesets.length) ? proj.tilesets : EMBUTIDOS.slice();
        EMBUTIDOS.forEach(e => { if (!proj.tilesets.some(t => t.url === e.url)) proj.tilesets.unshift(e); });
        const N = () => proj.cols * proj.rows;
        proj.cam = proj.cam || [];
        for (let k = 0; k < 3; k++) { const a = proj.cam[k] || []; proj.cam[k] = Array.from({ length: N() }, (_, i) => a[i] || null); }
        proj.sombra = Array.from({ length: N() }, (_, i) => (proj.sombra && proj.sombra[i]) || 0);

        const ov = document.createElement('div'); ov.className = 'tba';
        ov.innerHTML = `<div class="tba-top"><h2>🧱 Ateliê de cenário</h2>
            <label>Largura <input id="ta-c" type="number" min="8" max="60"></label><label>Altura <input id="ta-r" type="number" min="6" max="40"></label><small>(em tiles · cada tile = 1 casa)</small>
            <label>Fundo <select id="ta-bt"><option value="gerado">Cenário gerado</option><option value="cor">Cor lisa</option></select></label>
            <span id="ta-bg"><select id="ta-bc"></select> <button id="ta-bv" title="Gerar outra versão">🎲</button> <label><input id="ta-bn" type="checkbox"> Noite</label></span><input id="ta-bk" type="color" style="display:none">
            <span style="flex:1"></span><span class="tba-zm"><button id="ta-zm" title="Diminuir (-)">−</button><input id="ta-zs" type="range" min="8" max="144" value="48" style="width:110px"><button id="ta-zp" title="Aumentar (+)">+</button><b id="ta-zv" style="min-width:44px;text-align:center;font-size:.8rem">100%</b><button id="ta-zf" title="Ajustar o mapa à tela (F)">Ajustar</button><button id="ta-z1" title="100%">1:1</button></span><button id="ta-un" title="Desfazer (Ctrl+Z)">↶</button><button id="ta-re" title="Refazer (Ctrl+Y)">↷</button><span class="tba-msg" id="ta-msg"></span><button class="pri" id="ta-sv">Salvar na cena</button><button id="ta-x">Fechar</button></div>
          <div class="tba-corpo"><div class="tba-lado">
            <div><label style="display:flex;gap:6px;align-items:center;font-size:.85rem">Tileset <select id="ta-ts" style="flex:1"></select></label>
              <div style="display:flex;gap:6px;margin-top:6px;align-items:center;flex-wrap:wrap"><input id="ta-tf" type="file" accept="image/png,image/webp,image/gif" style="max-width:170px;font-size:.75rem"><select id="ta-tw" title="Tamanho de cada tile no arquivo"><option>16</option><option>24</option><option>32</option><option selected>48</option><option>64</option></select><button id="ta-ta" style="padding:5px 10px;border-radius:8px;border:1px solid var(--latao,#b8923f);background:var(--tinta-2,#231d17);color:var(--claro,#ebe0c8);cursor:pointer">Adicionar</button></div>
              <label style="display:flex;gap:6px;align-items:center;margin-top:6px;font-size:.82rem"><input id="ta-au" type="checkbox"> Autotile (bloco 2×3, como as folhas A1/A2 do RPG Maker)</label></div>
            <div class="tba-pal" id="ta-pal"><div class="in" id="ta-pin"><canvas id="ta-pc"></canvas><div class="tba-selr" id="ta-sr"></div></div></div>
            <div><div class="tba-ferr" id="ta-fe"></div><div class="tba-cam" id="ta-ca" style="margin-top:8px"></div><div style="margin-top:8px;display:flex;gap:8px;align-items:center;font-size:.82rem"><label><input id="ta-gr" type="checkbox" checked> Grade</label><label><input id="ta-rl" type="checkbox" checked> Realçar camada ativa</label></div><div style="margin-top:6px;font-size:.8rem;display:flex;gap:6px;flex-wrap:wrap"><button id="ta-lc" class="tba-mini">Limpar camada</button><button id="ta-pr" class="tba-mini">Preencher camada</button><button id="ta-fh" class="tba-mini" title="Espelha o desenho da camada">Espelhar ↔</button></div><small id="ta-co" style="display:block;margin-top:6px"></small>
            <small id="ta-dica" style="display:block;margin-top:6px">Escolha um tile na paleta e clique ou arraste no mapa para pintar. Dê duplo clique numa camada para esconder.</small></div></div>
            <div class="tba-mapa" id="ta-mapa"><div class="in" id="ta-min"><canvas id="ta-mc"></canvas><div class="tba-hov" id="ta-hv" style="display:none"></div><div class="tba-selr" id="ta-rc" style="display:none;border-style:dashed;border-color:#7fd0ff;background:#7fd0ff22"></div></div></div></div>`;
        document.body.append(ov); const $ = id => ov.querySelector('#' + id); document.body.style.overflow = 'hidden';
        const st = { rl: true, ferr: 'pincel', cam: 0, vis: [true, true, true], z: 48, ts: 0, sel: null, imgs: {}, base: null, desf: [], refaz: [], grade: true, pintando: false, ini: null };
        const msg = t => { $('ta-msg').textContent = t || ''; };

        /* base gerada */
        const baseCache = {};
        const fazBase = () => { const b = proj.base; if (b.tipo === 'cor') return null; const k = [b.tipo, b.seed, b.noite].join('|'); return baseCache[k] || (baseCache[k] = TBGEN.gerar(b.tipo, b.seed, .5, b.noite)); };
        const bc = $('ta-bc'); TBGEN.CENARIOS.forEach(([id, nome, em]) => bc.append(new Option(em + ' ' + nome, id)));
        const syncBase = () => { $('ta-bt').value = proj.base.tipo === 'cor' ? 'cor' : 'gerado'; $('ta-bg').style.display = proj.base.tipo === 'cor' ? 'none' : ''; $('ta-bk').style.display = proj.base.tipo === 'cor' ? '' : 'none'; if (proj.base.tipo !== 'cor') bc.value = proj.base.tipo; $('ta-bn').checked = !!proj.base.noite; $('ta-bk').value = proj.base.cor || '#1b1612'; };
        $('ta-bt').onchange = e => { proj.base.tipo = e.target.value === 'cor' ? 'cor' : (bc.value || 'floresta'); syncBase(); redesenha(); };
        bc.onchange = () => { proj.base.tipo = bc.value; redesenha(); };
        $('ta-bv').onclick = () => { proj.base.seed = 1 + Math.floor(Math.random() * 99999); redesenha(); };
        $('ta-bn').onchange = e => { proj.base.noite = e.target.checked; redesenha(); };
        $('ta-bk').oninput = e => { proj.base.cor = e.target.value; redesenha(); };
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
            if (comBase && baseCv) ctx.drawImage(baseCv, 0, 0, W, H);
            ctx.imageSmoothingEnabled = false;
            for (let k = 0; k < 3; k++) {
                if (st.vis && !st.vis[k] && !st.final) continue; const cam = proj.cam[k]; ctx.globalAlpha = (!st.final && st.rl && k !== st.cam) ? .5 : 1;
                for (let y = 0; y < proj.rows; y++) for (let x = 0; x < proj.cols; x++) {
                    const v = cam[y * proj.cols + x]; if (!v) continue; const c = celula(v), im = st.imgs[c.ts], ts = proj.tilesets[c.ts]; if (!im || !ts) continue; const tw = ts.tw;
                    if (!c.a) { ctx.drawImage(im, c.tx * tw, c.ty * tw, tw, tw, x * z, y * z, z, z); continue; }
                    const q = quartos((dx, dy) => iguais(cam, x + dx, y + dy, v)), h = tw / 2, hz = z / 2;
                    for (let i = 0; i < 4; i++) ctx.drawImage(im, c.tx * tw + q[i][0] * h, c.ty * tw + q[i][1] * h, h, h, x * z + (i % 2) * hz, y * z + (i >> 1) * hz, hz + .5, hz + .5);
                }
            }
            ctx.globalAlpha = 1; ctx.fillStyle = 'rgba(0,0,0,.5)'; const hz = z / 2;
            for (let y = 0; y < proj.rows; y++) for (let x = 0; x < proj.cols; x++) { const b = proj.sombra[y * proj.cols + x]; if (!b) continue; for (let q = 0; q < 4; q++) if (b & (1 << q)) ctx.fillRect(x * z + (q % 2) * hz, y * z + (q >> 1) * hz, hz, hz); }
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
        function mostraPaleta() {
            const ts = tsAtual(), im = st.imgs[st.ts]; if (!ts || !im) return; const pz = Math.max(.5, Math.min(2, Math.floor(330 / im.width * 4) / 4)) || 1;
            st.pz = pz; pc.width = im.width * pz; pc.height = im.height * pz; const g = pc.getContext('2d'); g.imageSmoothingEnabled = false; g.fillStyle = '#16120f'; g.fillRect(0, 0, pc.width, pc.height);
            g.fillStyle = '#1e1a16'; for (let y = 0; y < im.height / ts.tw; y++) for (let x = 0; x < im.width / ts.tw; x++) if ((x + y) % 2) g.fillRect(x * ts.tw * pz, y * ts.tw * pz, ts.tw * pz, ts.tw * pz);
            g.drawImage(im, 0, 0, pc.width, pc.height);
            g.strokeStyle = 'rgba(255,255,255,.16)'; g.beginPath(); for (let x = 0; x <= im.width / ts.tw; x++) { g.moveTo(x * ts.tw * pz + .5, 0); g.lineTo(x * ts.tw * pz + .5, pc.height); } for (let y = 0; y <= im.height / ts.tw; y++) { g.moveTo(0, y * ts.tw * pz + .5); g.lineTo(pc.width, y * ts.tw * pz + .5); } g.stroke();
            if (ts.auto) { g.strokeStyle = 'rgba(255,210,74,.35)'; g.beginPath(); for (let x = 0; x <= im.width / ts.tw; x += 2) { g.moveTo(x * ts.tw * pz + .5, 0); g.lineTo(x * ts.tw * pz + .5, pc.height); } for (let y = 0; y <= im.height / ts.tw; y += 3) { g.moveTo(0, y * ts.tw * pz + .5); g.lineTo(pc.width, y * ts.tw * pz + .5); } g.stroke(); }
            marcaSel();
        }
        function marcaSel() { const s = st.sel; if (!s || s.ts !== st.ts) { sr.style.display = 'none'; return; } const tw = tsAtual().tw * st.pz; sr.style.display = ''; sr.style.cssText += `;left:${s.x * tw}px;top:${s.y * tw}px;width:${s.w * tw}px;height:${s.h * tw}px`; }
        let pdr = null;
        const celPal = e => { const r = pc.getBoundingClientRect(), tw = tsAtual().tw * st.pz, im = st.imgs[st.ts]; return [Math.max(0, Math.min(Math.floor(im.width / tsAtual().tw) - 1, Math.floor((e.clientX - r.left) / tw))), Math.max(0, Math.min(Math.floor(im.height / tsAtual().tw) - 1, Math.floor((e.clientY - r.top) / tw)))]; };
        pc.onpointerdown = e => { pc.setPointerCapture(e.pointerId); pdr = celPal(e); const auto = $('ta-au').checked; if (auto) { const bx = pdr[0] - pdr[0] % 2, by = pdr[1] - pdr[1] % 3; st.sel = { ts: st.ts, x: bx, y: by, w: 2, h: 3, a: true }; pdr = null; } else st.sel = { ts: st.ts, x: pdr[0], y: pdr[1], w: 1, h: 1, a: false }; if (st.ferr === 'borracha') setFerr('pincel'); marcaSel(); };
        pc.onpointermove = e => { if (!pdr) return; const c = celPal(e); st.sel = { ts: st.ts, x: Math.min(pdr[0], c[0]), y: Math.min(pdr[1], c[1]), w: Math.abs(c[0] - pdr[0]) + 1, h: Math.abs(c[1] - pdr[1]) + 1, a: false }; marcaSel(); };
        pc.onpointerup = () => { pdr = null; };
        const listaTS = () => { const s = $('ta-ts'); s.textContent = ''; proj.tilesets.forEach((t, i) => s.append(new Option(t.nome, i))); s.value = st.ts; $('ta-au').checked = !!(tsAtual() && tsAtual().auto); };
        $('ta-ts').onchange = async e => { st.ts = +e.target.value; $('ta-au').checked = !!tsAtual().auto; await garante(st.ts); mostraPaleta(); };
        async function garante(i) { if (st.imgs[i]) return; const t = proj.tilesets[i]; try { st.imgs[i] = await carregaImg(t.url); } catch (e) { msg(e.message); } }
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
            for (let dy = 0; dy < s.h; dy++) for (let dx = 0; dx < s.w; dx++) poe(cx + dx, cy + dy, valor(dx, dy));
        }
        function balde(cx, cy) {
            const cam = proj.cam[st.cam], alvo = cam[cy * proj.cols + cx], s = st.sel; if (!s && st.ferr !== 'borracha') return; const novo = st.ferr === 'borracha' ? null : null;
            const visit = new Set(), pilha = [[cx, cy]]; while (pilha.length) { const [x, y] = pilha.pop(); if (x < 0 || y < 0 || x >= proj.cols || y >= proj.rows) continue; const i = y * proj.cols + x; if (visit.has(i) || cam[i] !== alvo) continue; visit.add(i); pilha.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]); }
            visit.forEach(i => { const x = i % proj.cols, y = (i / proj.cols) | 0; cam[i] = s ? (s.a ? valor(0, 0) : valor(((x - cx) % s.w + s.w) % s.w, ((y - cy) % s.h + s.h) % s.h)) : null; });
        }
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
                const base = proj.base.tipo === 'cor' ? null : TBGEN.gerar(proj.base.tipo, proj.base.seed, 1, proj.base.noite); pinta(cv.getContext('2d'), PX, true, base); st.final = false;
                const blob = await new Promise(r => cv.toBlob(r, 'image/jpeg', .92)); msg('Enviando…');
                const url = await API._enviarBlob(blob);
                const tiles = { cols: proj.cols, rows: proj.rows, sombra: proj.sombra, base: proj.base, tilesets: proj.tilesets.filter(t => !FOLHAS[t.url]).concat([]).length ? proj.tilesets : proj.tilesets, cam: proj.cam };
                await opc.salvar({ fundo: url, grade: PX, tiles }); msg('Salvo na cena!'); setTimeout(() => msg(''), 3000);
            } catch (e) { msg('Erro: ' + e.message); console.error(e); }
            bt.disabled = false;
        };
        const fecha = () => { document.removeEventListener('keydown', tecla); ov._rm && ov._rm(); document.body.style.overflow = ''; ov.remove(); };
        $('ta-x').onclick = () => { if (st.desf.length && !confirm('Fechar o ateliê? Alterações não salvas serão perdidas.')) return; fecha(); };

        /* partida */
        syncBase(); listaTS(); zUI(); msg('Carregando tilesets…');
        await Promise.all(proj.tilesets.map((_, i) => garante(i)));
        const aut = proj.tilesets.findIndex(t => t.auto); st.ts = aut >= 0 ? aut : 0; $('ta-ts').value = st.ts; $('ta-au').checked = !!tsAtual().auto;
        st.sel = { ts: st.ts, x: 0, y: 0, w: 2, h: 3, a: !!tsAtual().auto }; mostraPaleta(); redesenha(); ajusta(); msg('');
        return { fecha };
    }
    return { abrir, quartos, celula, EMBUTIDOS, folhaChao, folhaObjetos };
})();
