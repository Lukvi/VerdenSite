/* ===== Verden Pixel: pacote de pixel art (16 px nativos, ampliado 3x para tiles de 48) =====
   Tudo é desenhado por código, com paletas fixas, contorno interno, luz vinda do canto superior esquerdo
   e sombras no chão. Arte original, sem arquivos externos e sem problema de licença. */
const TBPIX = (function () {
    const N = 16, ESC = 3;                                              // tile nativo e ampliação (16 → 48)
    const rgb = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
    const hash = (x, y, s) => { let h = (x * 374761393 + y * 668265263 + (s || 0) * 1442695041) | 0; h = (h ^ (h >>> 13)) * 1274126177 | 0; h ^= h >>> 16; return (h >>> 0) / 4294967296; };
    const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
    const bay = (x, y) => (BAYER[(y & 3) * 4 + (x & 3)] + .5) / 16;
    const mixc = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
    const escurece = (c, t) => mixc(c, [14, 12, 24], t), clareia = (c, t) => mixc(c, [255, 244, 214], t);
    /* ruído de valor periódico (período P pixels, sc células) */
    function vn(x, y, P, sc, s) { const u = x / P * sc, v = y / P * sc, xi = Math.floor(u), yi = Math.floor(v), xf = u - xi, yf = v - yi, g = (i, j) => hash(((i % sc) + sc) % sc, ((j % sc) + sc) % sc, s), sx = xf * xf * (3 - 2 * xf), sy = yf * yf * (3 - 2 * yf); return g(xi, yi) * (1 - sx) * (1 - sy) + g(xi + 1, yi) * sx * (1 - sy) + g(xi, yi + 1) * (1 - sx) * sy + g(xi + 1, yi + 1) * sx * sy; }

    class Pix {
        constructor(w, h) { this.w = w; this.h = h; this.d = new Uint8ClampedArray(w * h * 4); }
        set(x, y, c, a) { x |= 0; y |= 0; if (x < 0 || y < 0 || x >= this.w || y >= this.h) return; const i = (y * this.w + x) * 4; this.d[i] = c[0]; this.d[i + 1] = c[1]; this.d[i + 2] = c[2]; this.d[i + 3] = a == null ? 255 : a; }
        get(x, y) { if (x < 0 || y < 0 || x >= this.w || y >= this.h) return null; const i = (y * this.w + x) * 4; return this.d[i + 3] ? [this.d[i], this.d[i + 1], this.d[i + 2], this.d[i + 3]] : null; }
        solid(x, y) { return x >= 0 && y >= 0 && x < this.w && y < this.h && this.d[(y * this.w + x) * 4 + 3] > 200; }
        /* contorno interno: pixel opaco encostado em transparente fica escuro (matiz do próprio pixel) */
        contorno(forca, extra) {
            const marca = [];
            for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) { if (!this.solid(x, y)) continue; if (!this.solid(x - 1, y) || !this.solid(x + 1, y) || !this.solid(x, y - 1) || !this.solid(x, y + 1)) marca.push([x, y]); }
            marca.forEach(([x, y]) => { const c = this.get(x, y); this.set(x, y, escurece([c[0], c[1], c[2]], forca == null ? .62 : forca)); });
        }
        sombraChao(cx, cy, rx, ry, a) { for (let y = cy - ry; y <= cy + ry; y++) for (let x = cx - rx; x <= cx + rx; x++) { const d = ((x + .5 - cx) / rx) ** 2 + ((y + .5 - cy) / ry) ** 2; if (d <= 1 && !this.get(x, y) && bay(x, y) < (1 - d * .6)) this.set(x, y, [8, 10, 20], a || 74); } }
        canvas(esc) { const c = document.createElement('canvas'); c.width = this.w * esc; c.height = this.h * esc; const t = document.createElement('canvas'); t.width = this.w; t.height = this.h; t.getContext('2d').putImageData(new ImageData(this.d, this.w, this.h), 0, 0); const x = c.getContext('2d'); x.imageSmoothingEnabled = false; x.drawImage(t, 0, 0, c.width, c.height); return c; }
    }
    const luz = [-.55, -.7, .45]; const ln = Math.hypot(...luz); luz[0] /= ln; luz[1] /= ln; luz[2] /= ln;

    /* ---------- TERRENOS ---------- */
    const rampa = (hs) => hs.map(rgb);
    const TER = {
        grama: { r: rampa(['#2e5a2c', '#3d7634', '#4f9340', '#6bb04c']), borda: '#1c3a20', bisel: true },
        floresta: { r: rampa(['#1d3b26', '#285232', '#356a3c', '#468448']), borda: '#10261a', bisel: true },
        terra: { r: rampa(['#57402b', '#6f5237', '#876444', '#a07e56']), borda: '#2e2014', bisel: true },
        areia: { r: rampa(['#c2a064', '#d6b97b', '#e6cf94', '#f3e3ae']), borda: '#7a6034', bisel: true },
        agua: { r: rampa(['#1c5a8a', '#2878a8', '#3f94c0', '#86c4de']), borda: '#123e66', espuma: '#c4e8f2' },
        pedra: { r: rampa(['#4c4a50', '#6a6870', '#8a8890', '#aaa8ae']), borda: '#24222a', bisel: true },
        neve: { r: rampa(['#b4c8de', '#cddcec', '#e6f0f8', '#ffffff']), borda: '#6f8cae', bisel: true },
        madeira: { r: rampa(['#5a3a22', '#73502e', '#8e693c', '#a9824c']), borda: '#2a180c', bisel: true },
        lava: { r: rampa(['#5a1006', '#a82a0a', '#e8601c', '#ffc040']), borda: '#240804', espuma: '#ff9a30' },
        gelo: { r: rampa(['#6f9ac0', '#9cc0de', '#c4def0', '#f0f8ff']), borda: '#3e6088', bisel: true },
        cascalho: { r: rampa(['#4a463e', '#68625a', '#847c70', '#a49c8c']), borda: '#24201a', bisel: true },
        marmore: { r: rampa(['#b2b0b0', '#cccaca', '#e4e2e0', '#f8f6f4']), borda: '#6a6870', bisel: true },
        masmorra: { r: rampa(['#2a2830', '#3c3a44', '#52505c', '#6c6a78']), borda: '#100e14', bisel: true },
        caverna: { r: rampa(['#1a161a', '#272126', '#362e33', '#483e44']), borda: '#080608', bisel: false },
        capim: { r: rampa(['#66662c', '#86863a', '#a4a24c', '#c6c26e']), borda: '#3a3a18', bisel: true },
        tapete: { r: rampa(['#521018', '#741a22', '#962830', '#b8404a']), borda: '#2a080c', bisel: true }
    };
    /* 16x16 periódico: devolve matriz de cores */
    function tex16(nome, seed) {
        const T = TER[nome], r = T.r, out = [], s = seed || 7;
        const px = (x, y) => out[((y % N) + N) % N * N + ((x % N) + N) % N];
        const put = (x, y, c) => { out[((y % N) + N) % N * N + ((x % N) + N) % N] = c; };
        for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
            let n = vn(x, y, N, 4, s) * .75 + vn(x, y, N, 8, s + 3) * .25, t = .1 + n * .8 + (bay(x, y) - .5) * (nome === 'grama' || nome === 'floresta' ? .14 : .26);
            if (nome === 'agua') t = .45 + (vn(x, y, N, 4, s) - .5) * .5 + (bay(x, y) - .5) * .2;
            if (nome === 'neve') t = .62 + (n - .5) * .55 + (bay(x, y) - .5) * .22;
            const i = Math.max(0, Math.min(3, Math.floor(t * 4))); out[y * N + x] = r[i];
        }
        const R = (a, b, k) => hash(a, b, s + k);
        if (nome === 'grama' || nome === 'floresta') {
            const claro = r[3], escuro = r[0], m = r[2];
            for (let k = 0; k < (nome === 'floresta' ? 5 : 3); k++) { const x = (R(k, 1, 1) * N) | 0, y = (R(k, 2, 1) * N) | 0; put(x, y, escuro); put(x - 1, y - 1, escuro); put(x + 1, y - 1, escuro); put(x, y - 1, claro); put(x, y - 2, m); }
            if (nome === 'grama') for (let k = 0; k < 2; k++) { const x = (R(k, 5, 2) * N) | 0, y = (R(k, 6, 2) * N) | 0; put(x, y, rgb(k ? '#f4e27a' : '#f0f0e8')); put(x, y + 1, r[0]); }
            else for (let k = 0; k < 3; k++) { const x = (R(k, 7, 3) * N) | 0, y = (R(k, 8, 3) * N) | 0; put(x, y, rgb('#6a4a2c')); put(x + 1, y, rgb('#4a3220')); }
        } else if (nome === 'terra') {
            for (let k = 0; k < 5; k++) { const x = (R(k, 1, 4) * N) | 0, y = (R(k, 2, 4) * N) | 0; put(x, y, r[3]); put(x + 1, y, r[3]); put(x, y + 1, r[0]); put(x + 1, y + 1, r[0]); }
            for (let k = 0; k < 3; k++) { const x = (R(k, 3, 5) * N) | 0, y = (R(k, 4, 5) * N) | 0; put(x, y, r[0]); put(x + 1, y + 1, r[0]); put(x + 2, y + 1, r[0]); }
        } else if (nome === 'areia') {
            for (let k = 0; k < 4; k++) { const x = (R(k, 1, 6) * N) | 0, y = (R(k, 2, 6) * N) | 0; put(x, y, r[0]); put(x + 1, y, r[0]); put(x + 2, y, r[1]); put(x + 1, y - 1, r[3]); put(x + 2, y - 1, r[3]); }
            for (let k = 0; k < 6; k++) put((R(k, 9, 7) * N) | 0, (R(k, 8, 7) * N) | 0, r[3]);
        } else if (nome === 'agua') {
            for (let k = 0; k < 5; k++) { const x = (R(k, 1, 8) * N) | 0, y = (R(k, 2, 8) * N) | 0; put(x, y, r[3]); put(x + 1, y, r[3]); put(x + 2, y, r[3]); put(x - 1, y + 1, r[2]); put(x + 3, y + 1, r[2]); put(x + 1, y + 2, r[0]); put(x + 2, y + 2, r[0]); }
        } else if (nome === 'neve') {
            for (let k = 0; k < 5; k++) put((R(k, 1, 9) * N) | 0, (R(k, 2, 9) * N) | 0, rgb('#ffffff'));
            for (let k = 0; k < 3; k++) { const x = (R(k, 3, 9) * N) | 0, y = (R(k, 4, 9) * N) | 0; put(x, y, r[0]); put(x + 1, y, r[0]); put(x + 2, y + 1, r[0]); }
        } else if (nome === 'pedra') {
            const mort = rgb('#2c2a32');
            for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
                const row = y >> 3, ox = row ? 4 : 0, lx = (x + ox) % 8, ly = y % 8, bx = Math.floor((x + ox) / 8), id = hash(bx, row, s);
                const base = r[1 + (id * 2.4 | 0) % 3 > 3 ? 3 : (1 + (id * 3 | 0)) % 4]; let c = base;
                if (ly === 0 || lx === 0) c = mort; else if (ly === 1 || lx === 1) c = clareia(base, .22); else if (ly === 7 || lx === 7) c = escurece(base, .22);
                else if (hash(x, y, s + 5) < .1) c = escurece(base, .12); put(x, y, c);
            }
        } else if (nome === 'lava') {
            for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const v = vn(x, y, N, 4, s + 2); if (Math.abs(v - .5) < .045) put(x, y, r[3]); else if (Math.abs(v - .5) < .09) put(x, y, r[2]); }
            for (let k = 0; k < 4; k++) put((R(k, 1, 12) * N) | 0, (R(k, 2, 12) * N) | 0, r[0]);
        } else if (nome === 'gelo') {
            for (let k = 0; k < 3; k++) { const x = (R(k, 1, 13) * N) | 0, y = (R(k, 2, 13) * N) | 0; for (let i = 0; i < 6; i++) put(x + i, y + (i >> 1), r[3]); put(x + 2, y + 2, r[0]); }
            for (let k = 0; k < 4; k++) put((R(k, 5, 13) * N) | 0, (R(k, 6, 13) * N) | 0, rgb('#ffffff'));
        } else if (nome === 'cascalho') {
            for (let k = 0; k < 9; k++) { const x = (R(k, 1, 14) * N) | 0, y = (R(k, 2, 14) * N) | 0; put(x, y, r[3]); put(x + 1, y, r[2]); put(x, y + 1, r[0]); put(x + 1, y + 1, r[0]); }
        } else if (nome === 'marmore') {
            for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { if (x === 0 || y === 0) put(x, y, r[0]); else if (x === 1 || y === 1) put(x, y, r[3]); }
            for (let k = 0; k < 2; k++) { const x = (R(k, 1, 15) * 10 + 3) | 0, y = (R(k, 2, 15) * 10 + 3) | 0; for (let i = 0; i < 6; i++) put(x + i, y + ((i * 2) >> 1), r[0]); }
        } else if (nome === 'masmorra') {
            for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { if (x === 0 || y === 0) put(x, y, rgb('#14121a')); else if (x === 1 || y === 1) put(x, y, r[3]); else if (x === 15 || y === 15) put(x, y, r[0]); }
            for (let k = 0; k < 2; k++) { const x = (R(k, 1, 16) * 8 + 3) | 0, y = (R(k, 2, 16) * 8 + 3) | 0; put(x, y, r[0]); put(x + 1, y + 1, r[0]); put(x + 1, y + 2, r[0]); put(x + 2, y + 3, r[0]); }
        } else if (nome === 'caverna') {
            for (let k = 0; k < 8; k++) { const x = (R(k, 1, 17) * N) | 0, y = (R(k, 2, 17) * N) | 0; put(x, y, r[3]); put(x + 1, y, r[1]); }
        } else if (nome === 'capim') {
            for (let k = 0; k < 6; k++) { const x = (R(k, 1, 18) * N) | 0, y = (R(k, 2, 18) * N) | 0; put(x, y, r[0]); put(x, y - 1, r[3]); put(x - 1, y - 1, r[2]); put(x + 1, y - 2, r[3]); }
        } else if (nome === 'tapete') {
            for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const d = Math.abs(x - 8) + Math.abs(y - 8); if (d === 6) put(x, y, rgb('#d4a82a')); else if (d === 2) put(x, y, r[3]); }
        } else if (nome === 'madeira') {
            for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
                const row = y >> 2, ly = y & 3, ox = (row * 5) % 8, bx = Math.floor((x + ox) / 8), id = hash(bx, row, s), base = r[(id * 4 | 0) % 4 === 3 ? 2 : (id * 4 | 0) % 3 + 1]; let c = base;
                if (ly === 3) c = escurece(r[0], .35); else if (ly === 0) c = clareia(base, .16); else if ((x + ox) % 8 === 0) c = escurece(base, .4); else if (hash(x, y, s + 2) < .09) c = escurece(base, .18);
                if (ly === 1 && ((x + ox) % 8 === 2 || (x + ox) % 8 === 6) && hash(x, row, s + 9) < .5) c = r[0];
                put(x, y, c);
            }
        }
        return out;
    }

    /* bloco autotile 2x3 tiles (32x48 nativos), mesmo formato A2 do RPG Maker */
    function bloco(nome, seed) {
        const T = TER[nome], P = new Pix(32, 48), tex = tex16(nome, seed), rr = 5;
        const regiao = (x, y) => y < 16 ? (x < 16 ? 'B' : 'C') : 'A';
        const circ = (x, y, cx, cy, r) => (x + .5 - cx) ** 2 + (y + .5 - cy) ** 2 < r * r;
        const M = (x, y) => {
            if (y >= 16) {                                                    // A: quadrado arredondado
                if (x < 0 || x >= 32 || y >= 48) return false;
                const cx = x < rr ? rr : x >= 32 - rr ? 32 - rr : x, cy = y < 16 + rr ? 16 + rr : y >= 48 - rr ? 48 - rr : y;
                return (x + .5 - cx) ** 2 + (y + .5 - cy) ** 2 <= rr * rr + .5 || (cx === x + .5 && cy === y + .5) || ((x >= rr && x < 32 - rr) || (y >= 16 + rr && y < 48 - rr));
            }
            if (x < 16) return true;
            if (x >= 32 || y < 0) return false;
            return !(circ(x, y, 16, 0, rr) || circ(x, y, 32, 0, rr) || circ(x, y, 16, 16, rr) || circ(x, y, 32, 16, rr));
        };
        const viz = (x, y, R) => regiao(x, y) === R && x >= 0 && x < 32 && y >= 0 && y < 48 ? M(x, y) : (R === 'A' ? false : true);
        const dist = (x, y, R) => { for (let d = 1; d <= 3; d++) for (const [dx, dy] of [[-d, 0], [d, 0], [0, -d], [0, d]]) if (!viz(x + dx, y + dy, R)) return [d, dx, dy]; return [9, 0, 0]; };
        for (let y = 0; y < 48; y++) for (let x = 0; x < 32; x++) {
            if (!M(x, y)) continue; const R = regiao(x, y); let c = tex[(y % 16) * 16 + (x % 16)];
            if (R !== 'B') {
                const [d, dx, dy] = dist(x, y, R);
                if (d === 1) c = rgb(T.borda);
                else if (d === 2) { if (T.espuma) c = rgb(T.espuma); else if (T.bisel) c = (dx < 0 || dy < 0) ? clareia(c, .26) : escurece(c, .2); }
                else if (d === 3 && T.bisel && (dx < 0 || dy < 0)) c = clareia(c, .08);
            }
            P.set(x, y, c);
        }
        return P;
    }
    const ORDEM_TER = [['grama', 'Grama'], ['floresta', 'Mata escura'], ['terra', 'Terra'], ['areia', 'Areia'], ['agua', 'Água'], ['pedra', 'Calçada de pedra'], ['neve', 'Neve'], ['madeira', 'Tábuas'], ['lava', 'Lava'], ['gelo', 'Gelo'], ['cascalho', 'Cascalho'], ['marmore', 'Mármore'], ['masmorra', 'Piso de masmorra'], ['caverna', 'Rocha escura'], ['capim', 'Capim seco'], ['tapete', 'Tapete real']];
    function folhaTerrenos() { const P = new Pix(8 * 32, 96); ORDEM_TER.forEach(([n], i) => { const b = bloco(n, 11 + i * 5), ox = (i % 8) * 32, oy = Math.floor(i / 8) * 48; for (let y = 0; y < 48; y++) for (let x = 0; x < 32; x++) { const c = b.get(x, y); if (c) P.set(ox + x, oy + y, c); } }); return P.canvas(ESC); }

    /* ---------- VEGETAÇÃO ---------- */
    const VERDES = { carvalho: rampa(['#17331f', '#235030', '#34703c', '#4b9145', '#79b95a']), outono: rampa(['#4a1e14', '#7a2c18', '#b04a1c', '#d8801e', '#f0b43c']), pinheiro: rampa(['#10291f', '#1b4230', '#296041', '#3d7e52']), geada: rampa(['#324f66', '#52768c', '#86aabc', '#bcd8e4', '#f2faff']), cerejeira: rampa(['#4a2036', '#7a3452', '#b05276', '#d880a0', '#f6bcd0']) };
    const MADEIRAS = rampa(['#2e1c10', '#47301c', '#664628', '#865e36']);
    function copa(P, clumps, ramp, seed) {
        const nv = ramp.length;
        for (let y = 0; y < P.h; y++) for (let x = 0; x < P.w; x++) {
            let best = null, bz = -9;
            clumps.forEach(([cx, cy, r]) => { const dx = x + .5 - cx, dy = y + .5 - cy, d2 = dx * dx + dy * dy; if (d2 > r * r) return; const z = Math.sqrt(r * r - d2), zz = z / r + cy * .02; if (zz > bz) { bz = zz; best = [cx, cy, r, dx, dy, z]; } });
            if (!best) continue; const [cx, cy, r, dx, dy, z] = best, sh = (dx * luz[0] + dy * luz[1] + z * luz[2]) / r;
            let t = (sh + .25) / 1.2 + (bay(x, y) - .5) * .22 + (hash(x, y, seed) - .5) * .16 + (cy - 14) * -.004; let i = Math.max(0, Math.min(nv - 1, Math.floor(t * nv)));
            P.set(x, y, ramp[i]);
        }
        /* folhinhas claras */
        for (let k = 0; k < clumps.length * 3; k++) { const [cx, cy, r] = clumps[k % clumps.length], a = hash(k, 1, seed) * 6.28, d = hash(k, 2, seed) * r * .6, x = (cx - r * .25 + Math.cos(a) * d) | 0, y = (cy - r * .3 + Math.sin(a) * d) | 0; if (P.solid(x, y) && P.solid(x + 1, y)) { P.set(x, y, ramp[nv - 1]); P.set(x + 1, y, ramp[nv - 2]); } }
        for (let k = 0; k < clumps.length * 3; k++) { const [cx, cy, r] = clumps[k % clumps.length], a = hash(k, 3, seed) * 6.28, d = hash(k, 4, seed) * r * .7, x = (cx + r * .15 + Math.cos(a) * d) | 0, y = (cy + r * .35 + Math.sin(a) * d) | 0; if (P.solid(x, y) && P.solid(x, y + 1)) { P.set(x, y, ramp[0]); P.set(x, y + 1, ramp[1]); } }
    }
    function arvore(tipo, seed) {
        const P = new Pix(32, 32), ramp = VERDES[tipo] || VERDES.carvalho;
        P.sombraChao(16, 27, 12, 3.6, 70);
        for (let y = 19; y < 29; y++) for (let x = 12; x < 20; x++) { const w = y > 25 ? 4 : 2.6; if (Math.abs(x + .5 - 16) > w + (y > 26 ? 1 : 0)) continue; const t = (x + .5 - 16) / w; P.set(x, y, MADEIRAS[t < -.25 ? 3 : t > .4 ? 1 : 2]); if (hash(x, y, seed) < .12) P.set(x, y, MADEIRAS[0]); }
        copa(P, [[16, 11, 8.6], [9, 15, 6.6], [23, 15, 6.6], [16, 18.5, 7.6], [11, 9.5, 5.4], [21, 9.5, 5.4]], ramp, seed);
        for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) { const c = P.get(x, y); if (c && c[3] === 255 && y > 25 && x > 11 && x < 21 && c[0] < 120 && c[1] < 100 && ramp !== null && MADEIRAS.some(m => m[0] === c[0] && m[1] === c[1])) { /* tronco já tem contorno abaixo */ } }
        P.contorno(.6); return P;
    }
    function pinheiro(tipo, seed) {
        const P = new Pix(32, 32), ramp = VERDES[tipo === 'neve' ? 'geada' : 'pinheiro'], nv = ramp.length;
        P.sombraChao(16, 28, 10, 3, 70);
        for (let y = 24; y < 30; y++) for (let x = 14; x < 18; x++) P.set(x, y, MADEIRAS[x < 16 ? 2 : 1]);
        const tiers = [[3, 11, 7], [8, 17, 10], [14, 24, 13]];                 // [topo, base, meia-largura]
        tiers.slice().reverse().forEach(([t, b, hw], ti) => {
            for (let y = t; y <= b; y++) { const k = (y - t) / (b - t), w = hw * (.12 + .88 * k), esc = y > b - 2 ? 1.2 : 0; for (let x = Math.floor(16 - w - esc); x <= Math.ceil(16 + w + esc); x++) {
                const lx = (x + .5 - 16) / Math.max(1, w), tt = (-lx * .55 + (.35 - k * .5) + (bay(x, y) - .5) * .3 + (hash(x, y, seed) - .5) * .14) + .45; let i = Math.max(0, Math.min(nv - 1, Math.floor(tt * nv * .85)));
                if (y >= b - 1 && ti < 3) i = Math.max(0, i - 1); P.set(x, y, ramp[i]); } }
            for (let k = 0; k < 7; k++) { const y = t + 2 + ((hash(k, ti, seed) * (b - t - 2)) | 0), w = hw * (.12 + .88 * ((y - t) / (b - t))), x = (16 - w * .6 + hash(k, 9, seed) * w * .4) | 0; if (P.solid(x, y) && P.solid(x + 1, y + 1)) { P.set(x, y, ramp[nv - 1]); P.set(x + 1, y, ramp[nv - 2]); } }
        });
        P.contorno(.6); return P;
    }
    function arbusto(tipo, seed, baga) {
        const P = new Pix(16, 16), ramp = VERDES[tipo || 'carvalho'];
        P.sombraChao(8, 13, 6.5, 2, 70); copa(P, [[8, 8.5, 5], [4.5, 10, 3.8], [11.5, 10, 3.8]], ramp, seed);
        if (baga) [[6, 8], [10, 10], [5, 11]].forEach(([x, y], i) => { if (P.solid(x, y)) { P.set(x, y, rgb(baga)); P.set(x + 1, y - 1 + (i % 2), clareia(rgb(baga), .5)); } });
        P.contorno(.6); return P;
    }
    function flores(c1, c2, seed) {
        const P = new Pix(16, 16), v = rgb('#3d7634'), vd = rgb('#2a5a28');
        [[4, 10, c1], [10, 8, c2], [8, 13, c1], [12, 12, c2], [3, 6, c2]].forEach(([x, y, c], i) => { const col = rgb(c); P.set(x, y + 2, vd); P.set(x, y + 1, v); P.set(x - 1, y + 2, v); P.set(x + 1, y + 1, v); P.set(x, y, col); P.set(x - 1, y, clareia(col, .35)); P.set(x + 1, y, escurece(col, .2)); P.set(x, y - 1, clareia(col, .35)); P.set(x, y + 1, col); P.set(x, y, rgb('#f6dc6a')); });
        return P;
    }
    function pedra(seed, musgo) {
        const P = new Pix(16, 16), ramp = rampa(['#3c3a44', '#5a5864', '#7c7a86', '#a2a0aa', '#c8c6cc']);
        P.sombraChao(8, 13, 6.5, 2, 70);
        const cl = [[8, 9, 5.6], [5, 10.5, 3.4], [11.5, 10.5, 3.6]];
        for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { let b = null, bz = -9; cl.forEach(([cx, cy, r]) => { const dx = (x + .5 - cx), dy = (y + .5 - cy) * 1.15, d2 = dx * dx + dy * dy; if (d2 > r * r) return; const z = Math.sqrt(r * r - d2); if (z > bz) { bz = z; b = [r, dx, dy, z]; } }); if (!b) continue; const [r, dx, dy, z] = b, sh = (dx * luz[0] + dy * luz[1] + z * luz[2]) / r; let t = (sh + .1) / 1.1 + (bay(x, y) - .5) * .25 + (hash(x, y, seed) - .5) * .12; P.set(x, y, ramp[Math.max(0, Math.min(4, Math.floor(t * 5)))]); }
        for (let k = 0; k < 3; k++) { const x = 6 + k * 2, y = 7 + (k % 2); if (P.solid(x, y)) P.set(x, y, ramp[0]); }
        if (musgo) [[5, 8], [6, 8], [6, 9], [10, 9]].forEach(([x, y]) => { if (P.solid(x, y)) P.set(x, y, rgb(hash(x, y, 3) < .5 ? '#4f9340' : '#3d7634')); });
        P.contorno(.6); return P;
    }
    function cogumelo() {
        const P = new Pix(16, 16); P.sombraChao(8, 13, 5, 1.6, 70);
        [[5, 9, 3.4, 0], [10.5, 8, 4.2, 1]].forEach(([cx, cy, r, big]) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { if (y > cy + 1) continue; const dx = x + .5 - cx, dy = (y + .5 - cy) * 1.25, d2 = dx * dx + dy * dy; if (d2 > r * r) continue; const sh = (dx * luz[0] + dy * luz[1]) / r; P.set(x, y, [rgb('#7a1a1e'), rgb('#b02a2c'), rgb('#d84a3a'), rgb('#f27a58')][Math.max(0, Math.min(3, Math.floor((sh + 1) * 2 + (bay(x, y) - .5) * .8)))]); } for (let y = cy + 1; y <= cy + 4; y++) for (let x = Math.floor(cx - 1); x <= Math.floor(cx); x++) P.set(x, y, rgb(x === Math.floor(cx) ? '#c8bca0' : '#ece0c4')); P.set(Math.floor(cx - 1), Math.floor(cy - 1), rgb('#fff4e0')); if (big) { P.set(Math.floor(cx + 1), Math.floor(cy), rgb('#fff4e0')); } });
        P.contorno(.6); return P;
    }

    /* ---------- OBJETOS ---------- */
    const MAD = rampa(['#3a2414', '#5a3a22', '#7a5230', '#9c6e40', '#bf9058']), FERRO = rampa(['#24222a', '#44424c', '#6a6874', '#9a98a4']), OURO = rampa(['#6a4a10', '#a47a1a', '#d4a82a', '#f6dc6a']);
    function barril() {
        const P = new Pix(16, 16); P.sombraChao(8, 14, 6, 1.8, 74);
        for (let y = 3; y <= 13; y++) { const k = (y - 3) / 10, hw = 5.2 + Math.sin(k * 3.14) * 1.4; for (let x = Math.floor(8 - hw); x <= Math.ceil(8 + hw - 1); x++) { const t = (x + .5 - 8) / hw; let i = t < -.55 ? 4 : t < -.1 ? 3 : t < .45 ? 2 : 1; if ((x & 1) === 0 && Math.abs(t) < .9 && hash(x, 1, 3) < .3) i = Math.max(0, i - 1); P.set(x, y, MAD[i]); } }
        for (let y = 2; y <= 5; y++) for (let x = 2; x <= 13; x++) { const dx = (x + .5 - 8) / 5.6, dy = (y + .5 - 4) / 2.3; if (dx * dx + dy * dy <= 1) P.set(x, y, dx * dx + dy * dy > .55 ? MAD[2] : MAD[4]); }
        [5, 11].forEach(y => { for (let x = 2; x <= 13; x++) { const c = P.get(x, y); if (c && y >= 5) P.set(x, y, FERRO[x < 6 ? 3 : x < 10 ? 2 : 1]); } });
        for (let x = 4; x < 12; x++) if (P.solid(x, 3)) P.set(x, 3, MAD[1]);
        P.contorno(.6); return P;
    }
    function caixa() {
        const P = new Pix(16, 16); P.sombraChao(8, 14, 6.5, 1.8, 74);
        for (let y = 3; y <= 13; y++) for (let x = 2; x <= 13; x++) { let c; if (y <= 6) c = (x === 2 || y === 3) ? MAD[4] : MAD[3]; else { c = ((x - 2) % 4 === 3) ? MAD[1] : MAD[2]; if (x >= 12) c = MAD[1]; if (y === 7) c = MAD[3]; if (y === 13) c = MAD[0]; } if (y > 6 && Math.abs((x - 2) - (y - 7) * 1.6) < .7) c = MAD[1]; P.set(x, y, c); }
        [[2, 3], [13, 3], [2, 13], [13, 13]].forEach(([x, y]) => { P.set(x, y, FERRO[2]); P.set(x + (x < 8 ? 1 : -1), y, FERRO[3]); });
        for (let x = 3; x <= 12; x++) { P.set(x, 7, FERRO[1]); }
        P.contorno(.6); return P;
    }
    function bau() {
        const P = new Pix(16, 16); P.sombraChao(8, 14, 6.8, 1.8, 74);
        for (let y = 3; y <= 13; y++) for (let x = 2; x <= 13; x++) { const lid = y <= 7; let c; if (lid) { const k = (y - 3) / 4, curva = k < .35 ? 1.6 : 0; if ((x === 2 || x === 13) && y === 3) continue; c = k < .3 ? MAD[4] : k < .7 ? MAD[3] : MAD[2]; if (x >= 12) c = MAD[2]; } else { c = x === 2 ? MAD[3] : x >= 12 ? MAD[0] : MAD[2]; if (y === 13) c = MAD[0]; if ((y - 8) % 3 === 2) c = MAD[1]; } P.set(x, y, c); }
        [4, 11].forEach(x => { for (let y = 3; y <= 13; y++) if (P.solid(x, y)) P.set(x, y, FERRO[x < 8 ? 3 : 1]); });
        for (let y = 7; y <= 9; y++) for (let x = 7; x <= 8; x++) P.set(x, y, OURO[y === 7 ? 3 : y === 8 ? 2 : 1]);
        P.set(7, 8, OURO[0]); P.contorno(.6); return P;
    }
    function fogueira() {
        const P = new Pix(16, 16), pe = rampa(['#3a383e', '#5a5860', '#86848e', '#aeacb4']);
        P.sombraChao(8, 13, 7, 2, 70);
        for (let a = 0; a < 9; a++) { const ang = a / 9 * 6.28, cx = 8 + Math.cos(ang) * 5.2, cy = 11 + Math.sin(ang) * 2.8; for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) if (x * x + y * y <= 1.6) P.set(cx + x, cy + y, pe[(x + y < 0) ? 3 : (x + y > 0) ? 1 : 2]); }
        for (let i = 0; i < 6; i++) { P.set(4 + i, 11 + (i < 3 ? 0 : 0), MAD[i % 2 + 1]); P.set(5 + i, 10, MAD[2]); P.set(11 - i, 12, MAD[1]); }
        const chama = [[8, 3, '#fff0a0'], [7, 4, '#ffd24a'], [8, 4, '#ffe680'], [9, 4, '#ffd24a'], [7, 5, '#ff9a2a'], [8, 5, '#ffd24a'], [9, 5, '#ff9a2a'], [6, 6, '#e8601c'], [7, 6, '#ff9a2a'], [8, 6, '#ffd24a'], [9, 6, '#ff9a2a'], [10, 6, '#e8601c'], [6, 7, '#e8601c'], [7, 7, '#ff9a2a'], [8, 7, '#ffd24a'], [9, 7, '#ff9a2a'], [10, 7, '#e8601c'], [6, 8, '#c8401c'], [7, 8, '#e8601c'], [8, 8, '#ff9a2a'], [9, 8, '#e8601c'], [10, 8, '#c8401c'], [7, 9, '#a8301c'], [8, 9, '#c8401c'], [9, 9, '#a8301c']];
        chama.forEach(([x, y, c]) => P.set(x, y, rgb(c))); P.set(8, 2, rgb('#fff6c0')); P.set(7, 3, rgb('#ffb040'));
        return P;
    }
    function mesa() {
        const P = new Pix(32, 16); P.sombraChao(16, 14, 14, 1.8, 70);
        for (let y = 3; y <= 10; y++) for (let x = 1; x <= 30; x++) { const topo = y <= 7; let c = topo ? MAD[3 + (hash(Math.floor((x + y * 3) / 5), 0, 4) < .35 ? 1 : 0) - (hash(Math.floor(x / 4), 2, 5) < .3 ? 1 : 0)] : MAD[1]; if (topo && y === 3) c = MAD[4]; if (topo && (x + 2) % 8 === 0) c = MAD[2]; if (!topo && y === 8) c = MAD[2]; P.set(x, y, c); }
        [[2, 11], [28, 11]].forEach(([x, y]) => { for (let k = 0; k < 3; k++) { P.set(x, y + k, MAD[1]); P.set(x + 1, y + k, MAD[0]); } });
        P.contorno(.6); return P;
    }
    function cadeira() {
        const P = new Pix(16, 16); P.sombraChao(8, 13.5, 5, 1.6, 70);
        for (let y = 2; y <= 6; y++) for (let x = 4; x <= 11; x++) P.set(x, y, y === 2 ? MAD[4] : y === 6 ? MAD[1] : MAD[2 + (x < 6 ? 1 : 0)]);
        for (let y = 7; y <= 9; y++) for (let x = 3; x <= 12; x++) P.set(x, y, y === 7 ? MAD[4] : y === 9 ? MAD[1] : MAD[3]);
        [[4, 10], [11, 10]].forEach(([x, y]) => { for (let k = 0; k < 4; k++) P.set(x, y + k, MAD[1 + (k > 1 ? -1 : 0) + (x < 8 ? 1 : 0)]); });
        P.contorno(.6); return P;
    }
    function placa() {
        const P = new Pix(16, 16); P.sombraChao(8, 14, 4, 1.3, 70);
        for (let y = 8; y <= 14; y++) for (let x = 7; x <= 8; x++) P.set(x, y, MAD[x === 7 ? 3 : 1]);
        for (let y = 2; y <= 8; y++) for (let x = 2; x <= 13; x++) { let c = y === 2 ? MAD[4] : y === 8 ? MAD[1] : MAD[3]; if (x === 2) c = MAD[4]; if (x === 13) c = MAD[2]; if (y === 4 || y === 6) if (x > 3 && x < 12 && hash(x, y, 6) < .75) c = MAD[0]; P.set(x, y, c); }
        P.contorno(.6); return P;
    }
    function tocha() {
        const P = new Pix(16, 16); P.sombraChao(8, 14, 4, 1.3, 70);
        for (let y = 7; y <= 14; y++) { P.set(7, y, MAD[3]); P.set(8, y, MAD[1]); }
        for (let y = 5; y <= 7; y++) for (let x = 5; x <= 10; x++) P.set(x, y, FERRO[x < 7 ? 3 : x < 9 ? 2 : 1]);
        [[8, 1, '#fff0a0'], [7, 2, '#ffd24a'], [8, 2, '#ffe680'], [9, 2, '#ffd24a'], [6, 3, '#ff9a2a'], [7, 3, '#ffd24a'], [8, 3, '#ffd24a'], [9, 3, '#ff9a2a'], [10, 3, '#e8601c'], [6, 4, '#e8601c'], [7, 4, '#ff9a2a'], [8, 4, '#ff9a2a'], [9, 4, '#e8601c'], [10, 4, '#c8401c']].forEach(([x, y, c]) => P.set(x, y, rgb(c)));
        P.contorno(.6); return P;
    }
    function saco() {
        const P = new Pix(16, 16), r = rampa(['#7a6444', '#a08a62', '#c4ad82', '#e0cca0']); P.sombraChao(8, 14, 5.5, 1.7, 72);
        for (let y = 4; y <= 13; y++) { const k = (y - 4) / 9, hw = y < 6 ? 2.2 + (y - 4) * .6 : 3 + Math.sin(k * 3) * 3.2; for (let x = Math.floor(8 - hw); x <= Math.ceil(8 + hw - 1); x++) { const t = (x + .5 - 8) / hw; P.set(x, y, r[t < -.4 ? 3 : t < .2 ? 2 : t < .6 ? 1 : 0]); } }
        for (let x = 6; x <= 9; x++) P.set(x, 5, rgb('#5a3a22')); P.set(5, 3, r[1]); P.set(10, 3, r[0]); P.set(6, 3, r[2]); P.set(9, 3, r[1]);
        P.contorno(.6); return P;
    }

    /* ---------- FOLHAS ---------- */
    function folha(w, h, itens) { const P = new Pix(w * N, h * N); itens.forEach(([tx, ty, spr]) => { for (let y = 0; y < spr.h; y++) for (let x = 0; x < spr.w; x++) { const c = spr.get(x, y); if (c) P.set(tx * N + x, ty * N + y, c, c[3]); } }); return P.canvas(ESC); }
    function folhaNatureza() { return folha(16, 3, [[0, 0, arvore('carvalho', 3)], [2, 0, pinheiro('pinheiro', 4)], [4, 0, arvore('outono', 5)], [6, 0, pinheiro('neve', 6)], [8, 0, arvore('cerejeira', 7)], [10, 0, arbusto('carvalho', 8)], [11, 0, arbusto('carvalho', 9, '#d8384a')], [12, 0, arbusto('outono', 10)], [13, 0, pedra(11, false)], [14, 0, pedra(12, true)], [15, 0, cogumelo()], [0, 2, flores('#f2f2ee', '#f6dc6a', 1)], [1, 2, flores('#e45a7a', '#f0a0c0', 2)], [2, 2, flores('#6a8af0', '#b8c8ff', 3)], [3, 2, flores('#f08a2a', '#f6dc6a', 4)]]); }
    function folhaObjetos() { return folha(8, 2, [[0, 0, barril()], [1, 0, caixa()], [2, 0, bau()], [3, 0, fogueira()], [4, 0, mesa()], [6, 0, cadeira()], [7, 0, placa()], [0, 1, saco()], [1, 1, tocha()]]); }

    /* catálogo para os modelos e para a biblioteca (índices dos tilesets: 2 terrenos, 3 natureza, 4 objetos) */
    const CAT = { carvalho: [3, 0, 0, 2, 2], pinheiro: [3, 2, 0, 2, 2], outono: [3, 4, 0, 2, 2], pinheiroNeve: [3, 6, 0, 2, 2], cerejeira: [3, 8, 0, 2, 2], arbusto: [3, 10, 0, 1, 1], arbustoBagas: [3, 11, 0, 1, 1], arbustoOutono: [3, 12, 0, 1, 1], pedra: [3, 13, 0, 1, 1], pedraMusgo: [3, 14, 0, 1, 1], cogumelo: [3, 15, 0, 1, 1], floresBrancas: [3, 0, 2, 1, 1], floresRosas: [3, 1, 2, 1, 1], floresAzuis: [3, 2, 2, 1, 1], floresLaranja: [3, 3, 2, 1, 1], barril: [4, 0, 0, 1, 1], caixa: [4, 1, 0, 1, 1], bau: [4, 2, 0, 1, 1], fogueira: [4, 3, 0, 1, 1], mesa: [4, 4, 0, 2, 1], cadeira: [4, 6, 0, 1, 1], placa: [4, 7, 0, 1, 1], saco: [4, 0, 1, 1, 1], tocha: [4, 1, 1, 1, 1] };
    /* ---------- ARQUITETURA, MASMORRAS E ELEMENTOS MÁGICOS ---------- */
    const PED = rampa(['#2e2c36', '#484652', '#686674', '#908e9c', '#b8b6c4']), REB = rampa(['#8a7c68', '#b0a088', '#d0c4a8', '#eee4cc']), VID = rampa(['#1a3452', '#356490', '#78acce', '#c4e6f4']);
    const TEJ = { vermelho: rampa(['#44121a', '#74222a', '#a43a3c', '#cc5c4a', '#ea8c68']), azul: rampa(['#18284a', '#2a4478', '#40649c', '#6690c0', '#9cc0e0']), palha: rampa(['#54401c', '#76602e', '#9e803e', '#c6a856', '#e6cf7e']) };
    const ARC = rampa(['#1a1248', '#36288a', '#5a48c6', '#8a7cee', '#c6beff']);
    VERDES.arcana = ARC;
    const T16 = () => new Pix(16, 16), T1x2 = () => new Pix(16, 32), T2x1 = () => new Pix(32, 16), T2x2 = () => new Pix(32, 32);
    const rc = (P, x, y, w, h, c) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) P.set(x + i, y + j, c); };
    const poli = (P, pts, fn) => { let x0 = 99, y0 = 99, x1 = -1, y1 = -1; pts.forEach(([x, y]) => { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }); for (let y = Math.floor(y0); y <= y1; y++) for (let x = Math.floor(x0); x <= x1; x++) { let d = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [xi, yi] = pts[i], [xj, yj] = pts[j]; if (((yi > y + .5) !== (yj > y + .5)) && (x + .5 < (xj - xi) * (y + .5 - yi) / (yj - yi) + xi)) d = !d; } if (d) P.set(x, y, fn(x, y)); } };
    function telhado(tipo, parte) {
        const P = T16(), r = TEJ[tipo], topo = parte[0] === 'T', esq = parte.endsWith('L'), dir = parte.endsWith('R'), s = tipo.length;
        for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
            const b = y >> 2, ox = (b % 2) * 4, sx = (x + ox) % 8, id = hash(Math.floor((x + ox) / 8), b + (topo ? 0 : 5), s);
            let c = r[id < .3 ? 1 : id > .75 ? 3 : 2]; if (y % 4 === 3) c = r[1]; else if (y % 4 === 0) c = r[3]; if (sx === 0) c = r[1];
            if (topo && y < 4) c = y < 2 ? r[4] : r[3]; if (topo && y === 4) c = r[0];
            if (!topo && y >= 13) c = y === 15 ? r[0] : r[1];
            if (esq && x === 0) c = r[0]; if (dir && x === 15) c = r[0]; P.set(x, y, c);
        } return P;
    }
    function parede(mat, vari) {
        const P = T16(); const pedra = mat === 'pedra';
        for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
            let c;
            if (pedra) { const b = y >> 2, ox = (b % 2) * 4, lx = (x + ox) % 8, id = hash(Math.floor((x + ox) / 8), b, 3); c = PED[id > .6 ? 3 : id < .3 ? 1 : 2]; if (y % 4 === 3 || lx === 7) c = PED[1]; else if (y % 4 === 0) c = PED[3]; if (y < 2) c = PED[0]; if (y === 15) c = PED[0]; }
            else { c = REB[2 + (hash(x >> 2, y >> 2, 4) > .7 ? 1 : 0)]; if (x < 2 || x > 13) c = MAD[1]; if (y < 2) c = MAD[1]; if (y === 15) c = MAD[0]; if (Math.abs((x - 8) - (y - 8)) < 1.2 && y > 2 && x > 2 && x < 13) c = MAD[2]; if (y === 2) c = MAD[0]; if (x === 2 || x === 13) c = MAD[2]; }
            P.set(x, y, c);
        }
        if (vari === 'janela') { rc(P, 3, 3, 10, 9, MAD[1]); rc(P, 4, 4, 8, 7, VID[1]); rc(P, 4, 4, 3, 3, VID[3]); rc(P, 5, 5, 1, 1, [255, 255, 255]); rc(P, 7, 4, 1, 7, MAD[1]); rc(P, 4, 7, 8, 1, MAD[1]); rc(P, 3, 12, 10, 1, MAD[3]); }
        if (vari === 'porta') { rc(P, 3, 3, 10, 13, MAD[0]); rc(P, 4, 4, 8, 12, MAD[2]); rc(P, 5, 3, 6, 1, MAD[2]); rc(P, 4, 4, 2, 12, MAD[3]); rc(P, 8, 4, 1, 12, MAD[1]); rc(P, 10, 10, 1, 2, OURO[3]); rc(P, 3, 2, 10, 1, PED[0]); }
        return P;
    }
    function cerca(tipo) {
        const P = T16();
        if (tipo === 'h') { rc(P, 0, 5, 16, 2, MAD[3]); rc(P, 0, 7, 16, 1, MAD[1]); rc(P, 0, 10, 16, 2, MAD[3]); rc(P, 0, 12, 16, 1, MAD[1]); rc(P, 6, 3, 4, 11, MAD[2]); rc(P, 6, 3, 1, 11, MAD[4]); rc(P, 9, 3, 1, 11, MAD[1]); rc(P, 6, 3, 4, 1, MAD[4]); }
        if (tipo === 'v') { rc(P, 5, 0, 2, 16, MAD[3]); rc(P, 9, 0, 2, 16, MAD[2]); rc(P, 5, 0, 1, 16, MAD[4]); rc(P, 10, 0, 1, 16, MAD[1]); for (let y = 3; y < 16; y += 8) rc(P, 4, y, 8, 2, MAD[2]); }
        if (tipo === 'poste') { rc(P, 6, 4, 4, 11, MAD[2]); rc(P, 6, 4, 1, 11, MAD[4]); rc(P, 9, 4, 1, 11, MAD[1]); rc(P, 5, 3, 6, 2, MAD[3]); }
        if (tipo === 'portao') { rc(P, 0, 4, 3, 11, MAD[2]); rc(P, 13, 4, 3, 11, MAD[2]); rc(P, 3, 6, 10, 2, MAD[3]); rc(P, 3, 11, 10, 2, MAD[3]); rc(P, 3, 6, 2, 7, MAD[2]); rc(P, 11, 6, 2, 7, MAD[2]); poli(P, [[3, 13], [13, 6], [13, 8], [3, 15]], () => MAD[1]); }
        P.contorno(.6); return P;
    }
    function ponte(dir) {
        const P = T16();
        for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const k = dir === 'h' ? x : y; let c = MAD[(k >> 2) % 2 ? 3 : 2]; if (k % 4 === 3) c = MAD[0]; else if (k % 4 === 0) c = MAD[4]; const e = dir === 'h' ? y : x; if (e < 3 || e > 12) c = e < 2 || e > 13 ? MAD[0] : MAD[1]; P.set(x, y, c); }
        return P;
    }
    function escada() { const P = T16(); for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const d = y % 4; P.set(x, y, d === 0 ? PED[4] : d === 3 ? PED[0] : PED[2 + (y >> 2) % 2]); if (x < 1 || x > 14) P.set(x, y, PED[1]); } return P; }
    function chamine() { const P = T16(); rc(P, 2, 2, 12, 13, PED[2]); rc(P, 2, 2, 12, 2, PED[4]); rc(P, 4, 4, 8, 5, PED[0]); rc(P, 2, 9, 12, 1, PED[1]); rc(P, 2, 13, 12, 2, PED[1]); P.contorno(.6); return P; }
    function muralha(cap) {
        if (!cap) return parede('pedra', 'liso');
        const P = T16();
        for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { if (!(y >= 4 || (x % 8 < 4))) continue; let c = y < 6 ? PED[4] : y > 13 ? PED[1] : PED[3]; if (x % 8 === 0) c = PED[2]; P.set(x, y, c); }
        P.contorno(.6); return P;
    }
    /* masmorra */
    const MS = rampa(['#14121a', '#24222c', '#383640', '#4e4c58', '#6a6876']);
    function mTopo() { const P = T16(); for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { let c = MS[Math.max(0, 2 + (hash(x >> 1, y >> 1, 21) > .7 ? 1 : 0) - (hash(x >> 1, y >> 1, 22) < .2 ? 1 : 0))]; if (y === 0 || x === 0) c = MS[4]; else if (y === 15 || x === 15) c = MS[0]; P.set(x, y, c); } return P; }
    function mFace(tocha) {
        const P = T16(); for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const b = y >> 2, ox = (b % 2) * 4, lx = (x + ox) % 8; let c = MS[2 + (hash(Math.floor((x + ox) / 8), b, 23) > .6 ? 1 : 0)]; if (y % 4 === 3 || lx === 7) c = MS[1]; else if (y % 4 === 0) c = MS[3]; if (y < 2) c = MS[0]; if (y > 13) c = MS[0]; P.set(x, y, c); }
        if (tocha) { rc(P, 7, 7, 2, 6, MAD[2]); rc(P, 6, 6, 4, 2, FERRO[2]); [[8, 2, '#fff0a0'], [7, 3, '#ffd24a'], [8, 3, '#ffd24a'], [9, 3, '#ff9a2a'], [7, 4, '#ff9a2a'], [8, 4, '#ffd24a'], [9, 4, '#e8601c'], [7, 5, '#e8601c'], [8, 5, '#ff9a2a'], [9, 5, '#c8401c']].forEach(([x, y, c]) => P.set(x, y, rgb(c))); }
        return P;
    }
    function grade() { const P = T16(); rc(P, 0, 0, 16, 16, MS[0]); for (let x = 1; x < 16; x += 4) { rc(P, x, 0, 2, 16, FERRO[2]); rc(P, x, 0, 1, 16, FERRO[3]); } rc(P, 0, 2, 16, 2, FERRO[1]); rc(P, 0, 11, 16, 2, FERRO[1]); return P; }
    function escadaDesc() { const P = T16(); for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const d = y % 4, n = y >> 2; P.set(x, y, d === 0 ? MS[4 - n] : d === 3 ? MS[0] : MS[Math.max(0, 3 - n)]); if (x < 2 || x > 13) P.set(x, y, MS[2]); } return P; }
    function alcapao() { const P = T16(); rc(P, 2, 2, 12, 12, MAD[1]); for (let x = 2; x < 14; x += 4) rc(P, x, 2, 1, 12, MAD[0]); rc(P, 2, 2, 12, 1, MAD[3]); rc(P, 2, 13, 12, 1, MAD[0]); rc(P, 7, 7, 2, 2, FERRO[3]); rc(P, 7, 9, 2, 1, FERRO[1]); P.contorno(.6); return P; }
    function ossosP() { const P = T16(); P.sombraChao(8, 12, 6, 2, 50); [[3, 10, 6, 0], [5, 8, 5, 1], [4, 12, 8, 0]].forEach(([x, y, l, d]) => { for (let i = 0; i < l; i++) P.set(x + i, y + (d ? (i >> 1) : 0), rgb(i % 3 ? '#e4dcc4' : '#c8bea4')); P.set(x, y - 1, rgb('#f0ead8')); P.set(x + l, y + 1, rgb('#f0ead8')); }); poli(P, [[10, 3], [14, 3], [14, 7], [10, 7]], (x, y) => rgb((x + y) % 3 ? '#e8e0cc' : '#cfc6ad')); P.set(11, 4, MS[0]); P.set(13, 4, MS[0]); P.set(12, 6, MS[1]); P.contorno(.55); return P; }
    function teia() { const P = T16(), c = rgb('#e0e0e8'); for (let i = 0; i < 12; i++) { P.set(i, 0, c); P.set(0, i, c); P.set(i, i, c); P.set(i >> 1, i, c); P.set(i, i >> 1, c); } for (let k = 3; k <= 9; k += 3) { P.set(k, 1, c); P.set(1, k, c); P.set(k - 1, k - 2, c); P.set(k - 2, k - 1, c); } return P; }
    function caixao() { const P = T1x2(); P.sombraChao(8, 29, 7, 2, 60); poli(P, [[3, 3], [13, 3], [14, 9], [11, 29], [5, 29], [2, 9]], (x) => MAD[x < 7 ? 3 : x > 10 ? 1 : 2]); rc(P, 7, 8, 2, 12, MAD[4]); rc(P, 5, 11, 6, 2, MAD[4]); P.contorno(.6); return P; }
    function altar() { const P = T2x1(); P.sombraChao(16, 14, 14, 1.8, 60); rc(P, 2, 5, 28, 8, PED[2]); rc(P, 2, 5, 28, 2, PED[4]); rc(P, 2, 12, 28, 2, PED[0]); rc(P, 6, 5, 20, 4, rgb('#8a1c28')); rc(P, 6, 5, 20, 1, rgb('#b8343c')); [[8, 1], [22, 1]].forEach(([x, y]) => { rc(P, x, y + 3, 2, 3, rgb('#e8e0c8')); P.set(x, y + 2, rgb('#ffd24a')); P.set(x, y + 1, rgb('#ff9a2a')); }); P.contorno(.6); return P; }
    function estante() { const P = T16(); rc(P, 1, 1, 14, 14, MAD[1]); rc(P, 2, 2, 12, 5, MAD[0]); rc(P, 2, 8, 12, 5, MAD[0]); ['#a8262c', '#3a6aa8', '#d4b04a', '#3f8a45', '#8a4aa8', '#c9c0a8'].forEach((c, i) => { rc(P, 2 + i * 2, 3 + (i % 3 === 0 ? 0 : 1), 2, 4 - (i % 3 === 0 ? 0 : 1), rgb(c)); rc(P, 2 + i * 2, 9 + (i % 2), 2, 4 - (i % 2), rgb(c)); }); rc(P, 1, 7, 14, 1, MAD[3]); rc(P, 1, 13, 14, 2, MAD[3]); P.contorno(.6); return P; }
    function vela() { const P = T16(); P.sombraChao(8, 13, 4, 1.4, 60); rc(P, 6, 8, 4, 6, rgb('#e8e0c8')); rc(P, 6, 8, 1, 6, rgb('#fffaf0')); rc(P, 9, 8, 1, 6, rgb('#bdb49c')); rc(P, 5, 13, 6, 1, OURO[1]); [[8, 4, '#fff6c0'], [8, 5, '#ffd24a'], [7, 6, '#ff9a2a'], [8, 6, '#ffd24a'], [9, 6, '#ff9a2a'], [8, 7, '#e8601c']].forEach(([x, y, c]) => P.set(x, y, rgb(c))); P.contorno(.6); return P; }
    function jarro() { const P = T16(); P.sombraChao(8, 14, 5, 1.6, 60); const cs = ['#d49058', '#a8663a', '#7a4426']; poli(P, [[6, 3], [10, 3], [12, 8], [11, 14], [5, 14], [4, 8]], (x) => rgb(cs[x < 7 ? 0 : x > 9 ? 2 : 1])); rc(P, 6, 3, 4, 1, rgb('#4a2a16')); rc(P, 5, 7, 6, 1, rgb('#6a3a20')); P.contorno(.6); return P; }
    function correntes() { const P = T16(); for (let y = 0; y < 14; y++) { P.set(5, y, FERRO[y % 4 < 2 ? 3 : 1]); P.set(6, y, FERRO[y % 4 < 2 ? 2 : 0]); } for (let y = 3; y < 16; y++) { P.set(11, y, FERRO[y % 4 < 2 ? 2 : 3]); P.set(10, y, FERRO[y % 4 < 2 ? 1 : 2]); } rc(P, 4, 13, 4, 3, FERRO[2]); rc(P, 9, 15, 4, 1, FERRO[2]); return P; }
    function runa() { const P = T16(); for (let a = 0; a < 6.28; a += .08) P.set(8 + Math.cos(a) * 6, 8 + Math.sin(a) * 6, rgb('#5ab0f0')); for (let a = 0; a < 6.28; a += .06) P.set(8 + Math.cos(a) * 4, 8 + Math.sin(a) * 4, rgb('#9ad4ff')); [[8, 3], [8, 12], [3, 8], [12, 8], [8, 6], [8, 10]].forEach(([x, y]) => P.set(x, y, rgb('#d8f0ff'))); return P; }
    function espinhos() { const P = T16(); rc(P, 0, 12, 16, 4, MS[1]); for (let i = 0; i < 4; i++) { const x = 1 + i * 4; poli(P, [[x, 13], [x + 3, 13], [x + 1.5, 2]], (xx) => FERRO[xx < x + 1.5 ? 3 : 1]); } P.contorno(.6); return P; }
    function bauAberto() { const P = T16(); P.sombraChao(8, 14, 6.8, 1.8, 74); for (let y = 6; y <= 13; y++) for (let x = 2; x <= 13; x++) P.set(x, y, y === 6 ? MAD[4] : x < 3 || x > 12 ? MAD[1] : (y - 7) % 3 === 2 ? MAD[1] : MAD[2]); rc(P, 3, 7, 10, 3, OURO[2]); [[4, 7], [6, 8], [9, 7], [11, 8], [7, 9]].forEach(([x, y]) => { P.set(x, y, OURO[3]); P.set(x + 1, y, OURO[1]); }); rc(P, 2, 2, 12, 4, MAD[2]); rc(P, 2, 2, 12, 1, MAD[4]); rc(P, 3, 5, 10, 1, MAD[0]); P.contorno(.6); return P; }
    /* mágicos */
    function cristal(cor, grande) {
        const rs = { azul: rampa(['#1c3a8a', '#2e66d0', '#5aa0f0', '#a0d8ff', '#e8faff']), roxo: rampa(['#3a1a6a', '#6a34b0', '#9a5ce0', '#c898ff', '#f0e0ff']), verde: rampa(['#0e4a2a', '#1a8a48', '#3cc870', '#8ef0a8', '#e0ffe8']) }[cor], k = grande ? 2 : 1, P = grande ? T2x2() : T16();
        P.sombraChao(8 * k, 14 * k, 6 * k, 1.8 * k, 64);
        const c = [[[8, 1], [11, 6], [10, 13], [6, 13], [5, 6]], [[4, 5], [6, 8], [5, 13], [2, 13], [2, 8]], [[12, 6], [14, 9], [14, 13], [10, 13], [10, 8]]];
        c.forEach((pts, i) => { const f = pts.map(([x, y]) => [x * k, y * k]), mn = Math.min(...f.map(q => q[0])), mx = Math.max(...f.map(q => q[0])); poli(P, f, (x, y) => { const t = (x - mn) / Math.max(1, mx - mn); return rs[Math.max(0, Math.min(4, Math.round((1 - t) * 3 + (i === 0 ? 1 : 0) + hash(x, y, 31) * .8 - .3)))]; }); });
        P.contorno(.6); return P;
    }
    function circuloArcano() { const P = T2x2(); for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) { const dx = x + .5 - 16, dy = y + .5 - 16, d = Math.hypot(dx, dy), a = Math.atan2(dy, dx); if (d < 14.5 && d > 12.5) P.set(x, y, ARC[3]); if (d < 11 && d > 10) P.set(x, y, ARC[2]); if (d < 13.5 && d > 11 && Math.sin(a * 12) > .55) P.set(x, y, ARC[4]); } for (let i = 0; i < 5; i++) { const a0 = i / 5 * 6.28 - 1.57, a1 = (i + 2) / 5 * 6.28 - 1.57; for (let t = 0; t <= 1; t += .02) P.set(16 + Math.cos(a0 + (a1 - a0) * t) * 10, 16 + Math.sin(a0 + (a1 - a0) * t) * 10, ARC[3]); } for (let i = 0; i < 5; i++) { const a = i / 5 * 6.28 - 1.57; P.set(16 + Math.cos(a) * 10, 16 + Math.sin(a) * 10, ARC[4]); } rc(P, 15, 15, 2, 2, ARC[4]); return P; }
    function portal() { const P = T2x2(); for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) { const dx = (x + .5 - 16) / 13, dy = (y + .5 - 16) / 15.5, d = Math.hypot(dx, dy); if (d > .98 && d < 1.1) P.set(x, y, PED[x < 16 ? 3 : 1]); } for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) { const dx = (x + .5 - 16) / 11, dy = (y + .5 - 16) / 14, d = Math.hypot(dx, dy); if (d > 1.02) continue; const a = Math.atan2(dy, dx), sp = Math.sin(a * 3 + d * 8) * .5 + .5; const i = d > .92 ? 4 : Math.floor((1 - d) * 3 + sp * 1.6); P.set(x, y, ARC[Math.max(0, Math.min(4, i))]); } P.contorno(.55); return P; }
    function orbe() { const P = T16(); P.sombraChao(8, 14, 4, 1.2, 50); for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const dx = x + .5 - 8, dy = y + .5 - 7, d = Math.hypot(dx, dy); if (d > 4.5) continue; const sh = (dx * luz[0] + dy * luz[1]) / 4.5 + .4; P.set(x, y, ARC[Math.max(0, Math.min(4, Math.floor((sh + .4) * 3.2)))]); } P.set(6, 5, [255, 255, 255]); P.set(7, 5, rgb('#e8e0ff')); P.contorno(.55); return P; }
    function obelisco() { const P = T1x2(); P.sombraChao(8, 29, 6, 1.8, 64); poli(P, [[8, 1], [12, 7], [13, 29], [3, 29], [4, 7]], (x) => PED[x < 6 ? 4 : x < 9 ? 3 : x < 11 ? 2 : 1]); [[8, 10], [7, 13], [9, 13], [8, 16], [7, 20], [9, 20], [8, 24]].forEach(([x, y]) => { P.set(x, y, ARC[4]); P.set(x, y + 1, ARC[3]); }); P.contorno(.6); return P; }
    function altarMagico() { const P = T16(); P.sombraChao(8, 14, 6, 1.6, 64); rc(P, 3, 7, 10, 7, PED[2]); rc(P, 3, 7, 10, 2, PED[4]); rc(P, 2, 12, 12, 2, PED[1]); rc(P, 5, 4, 6, 3, PED[3]); P.set(8, 3, ARC[4]); P.set(7, 4, ARC[3]); P.set(9, 4, ARC[3]); P.set(8, 5, ARC[2]); P.contorno(.6); return P; }
    function cogumeloBrilho() { const P = T16(); P.sombraChao(8, 13, 5, 1.5, 50); const cc = ['#1a7a8a', '#2ab0c0', '#6ae0e8', '#c0faff']; [[5, 9, 3], [10, 8, 4]].forEach(([cx, cy, r]) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { if (y > cy + 1) continue; const dx = x + .5 - cx, dy = (y + .5 - cy) * 1.25; if (dx * dx + dy * dy > r * r) continue; P.set(x, y, rgb(cc[Math.max(0, Math.min(3, Math.floor(((dx * luz[0] + dy * luz[1]) / r + 1) * 2)))])); } rc(P, Math.floor(cx - 1), cy + 2, 2, 3, rgb('#c8e8e8')); }); P.set(5, 7, [255, 255, 255]); P.set(11, 6, [255, 255, 255]); P.contorno(.55); return P; }
    function pocao(cor) { const P = T16(), c = rampa(cor === 'vermelha' ? ['#6a1020', '#b02840', '#e85a6a', '#ffb0b8'] : cor === 'azul' ? ['#1a3a8a', '#2e6ad0', '#5aa8f0', '#b0e0ff'] : ['#1a6a2a', '#38b050', '#78e088', '#c8ffd0']); P.sombraChao(8, 14, 4, 1.3, 54); poli(P, [[7, 7], [9, 7], [12, 12], [11, 14], [5, 14], [4, 12]], (x, y) => c[Math.max(0, Math.min(3, Math.floor((1 - (x - 4) / 8) * 3 + (y > 11 ? -.6 : 0))))]); rc(P, 7, 3, 2, 4, rgb('#c8d8e0')); rc(P, 7, 2, 2, 1, MAD[3]); P.set(6, 11, [255, 255, 255]); P.contorno(.6); return P; }
    function caldeirao() { const P = T16(); P.sombraChao(8, 14, 6, 1.8, 64); poli(P, [[3, 6], [13, 6], [14, 11], [11, 14], [5, 14], [2, 11]], (x) => FERRO[x < 6 ? 3 : x < 10 ? 2 : 1]); rc(P, 3, 5, 10, 2, FERRO[3]); rc(P, 4, 5, 8, 1, rgb('#4ae070')); P.set(6, 4, rgb('#9af0b0')); P.set(9, 3, rgb('#c8ffd0')); P.set(10, 4, rgb('#7af090')); P.contorno(.6); return P; }
    function livroMagico() { const P = T16(); P.sombraChao(8, 13, 6, 1.4, 54); rc(P, 3, 5, 10, 8, rgb('#3a2a78')); rc(P, 3, 5, 10, 1, rgb('#5a48c8')); rc(P, 4, 6, 8, 6, rgb('#e8dcc0')); rc(P, 8, 5, 1, 8, rgb('#3a2a78')); P.set(6, 8, ARC[3]); P.set(7, 9, ARC[3]); P.set(10, 8, ARC[3]); P.set(11, 9, ARC[3]); P.set(8, 3, ARC[4]); P.set(7, 4, ARC[3]); P.contorno(.6); return P; }
    function florBrilho() { const P = T16(); [[5, 10, '#6ae0e8'], [10, 8, '#ff9aff'], [8, 12, '#c0faff']].forEach(([x, y, c]) => { rc(P, x, y + 2, 1, 3, rgb('#2a7a58')); P.set(x, y, rgb(c)); P.set(x - 1, y, rgb(c)); P.set(x + 1, y, rgb(c)); P.set(x, y - 1, [255, 255, 255]); P.set(x, y + 1, rgb(c)); }); return P; }
    function gargula() { const P = T16(); P.sombraChao(8, 14, 6, 1.6, 64); rc(P, 4, 11, 8, 3, PED[2]); poli(P, [[8, 2], [11, 4], [12, 11], [4, 11], [5, 4]], (x) => PED[x < 7 ? 3 : x < 9 ? 2 : 1]); poli(P, [[2, 4], [5, 6], [5, 10], [2, 8]], () => PED[1]); poli(P, [[14, 4], [11, 6], [11, 10], [14, 8]], () => PED[1]); P.set(7, 5, rgb('#e04040')); P.set(10, 5, rgb('#e04040')); rc(P, 7, 8, 3, 1, PED[0]); P.contorno(.6); return P; }

    const DEFS = [];
    const def = (sheet, id, nome, cat, x, y, w, h, spr) => DEFS.push({ sheet, id, nome, cat, x, y, w, h, spr });
    [['vermelho', 'Telhado vermelho', 0], ['azul', 'Telhado azul', 3], ['palha', 'Telhado de palha', 6]].forEach(([t, n, x0]) => ['TL', 'T', 'TR', 'BL', 'B', 'BR'].forEach((p, i) => def('arq', `tel-${t}-${p}`, `${n} (${p})`, 'Construções', x0 + i % 3, i >= 3 ? 1 : 0, 1, 1, () => telhado(t, p))));
    def('arq', 'pedra-liso', 'Parede de pedra', 'Construções', 0, 2, 1, 1, () => parede('pedra', 'liso')); def('arq', 'pedra-janela', 'Parede de pedra com janela', 'Construções', 1, 2, 1, 1, () => parede('pedra', 'janela')); def('arq', 'pedra-porta', 'Porta (pedra)', 'Construções', 2, 2, 1, 1, () => parede('pedra', 'porta'));
    def('arq', 'reboco-liso', 'Parede de madeira e reboco', 'Construções', 3, 2, 1, 1, () => parede('reboco', 'liso')); def('arq', 'reboco-janela', 'Reboco com janela', 'Construções', 4, 2, 1, 1, () => parede('reboco', 'janela')); def('arq', 'reboco-porta', 'Porta (reboco)', 'Construções', 5, 2, 1, 1, () => parede('reboco', 'porta'));
    def('arq', 'cerca-h', 'Cerca horizontal', 'Construções', 0, 4, 1, 1, () => cerca('h')); def('arq', 'cerca-v', 'Cerca vertical', 'Construções', 1, 4, 1, 1, () => cerca('v')); def('arq', 'cerca-poste', 'Poste de cerca', 'Construções', 2, 4, 1, 1, () => cerca('poste')); def('arq', 'portao', 'Portão', 'Construções', 3, 4, 1, 1, () => cerca('portao'));
    def('arq', 'ponte-h', 'Ponte (horizontal)', 'Construções', 4, 4, 1, 1, () => ponte('h')); def('arq', 'ponte-v', 'Ponte (vertical)', 'Construções', 5, 4, 1, 1, () => ponte('v')); def('arq', 'escada', 'Escada', 'Construções', 6, 4, 1, 1, escada); def('arq', 'chamine', 'Chaminé', 'Construções', 7, 4, 1, 1, chamine);
    def('arq', 'ameia', 'Muralha (topo com ameias)', 'Construções', 0, 5, 1, 1, () => muralha(true)); def('arq', 'muralha', 'Muralha (face)', 'Construções', 1, 5, 1, 1, () => muralha(false));
    def('mas', 'm-topo', 'Parede de masmorra (topo)', 'Masmorras', 0, 0, 1, 1, mTopo); def('mas', 'm-face', 'Parede de masmorra (face)', 'Masmorras', 1, 0, 1, 1, () => mFace(false)); def('mas', 'm-tocha', 'Parede com tocha', 'Masmorras', 2, 0, 1, 1, () => mFace(true)); def('mas', 'grade', 'Grade de ferro', 'Masmorras', 3, 0, 1, 1, grade);
    def('mas', 'esc-desc', 'Escada para baixo', 'Masmorras', 4, 0, 1, 1, escadaDesc); def('mas', 'alcapao', 'Alçapão', 'Masmorras', 5, 0, 1, 1, alcapao); def('mas', 'ossos', 'Ossos e caveira', 'Masmorras', 6, 0, 1, 1, ossosP); def('mas', 'teia', 'Teia de aranha', 'Masmorras', 7, 0, 1, 1, teia);
    def('mas', 'caixao', 'Caixão', 'Masmorras', 0, 1, 1, 2, caixao); def('mas', 'altar', 'Altar sombrio', 'Masmorras', 1, 1, 2, 1, altar); def('mas', 'estante', 'Estante de livros', 'Masmorras', 3, 1, 1, 1, estante); def('mas', 'vela', 'Vela', 'Masmorras', 4, 1, 1, 1, vela);
    def('mas', 'jarro', 'Jarro de barro', 'Masmorras', 5, 1, 1, 1, jarro); def('mas', 'correntes', 'Correntes', 'Masmorras', 6, 1, 1, 1, correntes); def('mas', 'runa', 'Runa no chão', 'Masmorras', 7, 1, 1, 1, runa); def('mas', 'espinhos', 'Espinhos', 'Masmorras', 1, 2, 1, 1, espinhos); def('mas', 'bau-aberto', 'Baú aberto', 'Masmorras', 2, 2, 1, 1, bauAberto);
    def('mag', 'cr-azul', 'Cristal azul', 'Mágicos', 0, 0, 1, 1, () => cristal('azul')); def('mag', 'cr-roxo', 'Cristal roxo', 'Mágicos', 1, 0, 1, 1, () => cristal('roxo')); def('mag', 'cr-verde', 'Cristal verde', 'Mágicos', 2, 0, 1, 1, () => cristal('verde')); def('mag', 'cr-grande', 'Cristal grande', 'Mágicos', 0, 1, 2, 2, () => cristal('azul', true)); def('mag', 'cr-grande-roxo', 'Cristal grande roxo', 'Mágicos', 2, 1, 2, 2, () => cristal('roxo', true));
    def('mag', 'arcano', 'Círculo arcano', 'Mágicos', 4, 2, 2, 2, circuloArcano); def('mag', 'portal', 'Portal', 'Mágicos', 6, 2, 2, 2, portal); def('mag', 'orbe', 'Orbe flutuante', 'Mágicos', 3, 0, 1, 1, orbe); def('mag', 'obelisco', 'Obelisco rúnico', 'Mágicos', 4, 0, 1, 2, obelisco);
    def('mag', 'altar-m', 'Altar mágico', 'Mágicos', 5, 0, 1, 1, altarMagico); def('mag', 'cog-brilho', 'Cogumelo luminoso', 'Mágicos', 6, 0, 1, 1, cogumeloBrilho); def('mag', 'flor-brilho', 'Flores luminosas', 'Mágicos', 7, 0, 1, 1, florBrilho);
    def('mag', 'poc-verm', 'Poção vermelha', 'Mágicos', 0, 4, 1, 1, () => pocao('vermelha')); def('mag', 'poc-azul', 'Poção azul', 'Mágicos', 1, 4, 1, 1, () => pocao('azul')); def('mag', 'poc-verde', 'Poção verde', 'Mágicos', 2, 4, 1, 1, () => pocao('verde')); def('mag', 'caldeirao', 'Caldeirão', 'Mágicos', 3, 4, 1, 1, caldeirao); def('mag', 'livro', 'Livro mágico', 'Mágicos', 4, 4, 1, 1, livroMagico); def('mag', 'gargula', 'Gárgula', 'Mágicos', 5, 4, 1, 1, gargula);
    def('mag', 'arv-magica', 'Árvore arcana', 'Mágicos', 0, 5, 2, 2, () => arvore('arcana', 90));
    const MAPA_FOLHAS = { arq: [8, 6], mas: [8, 3], mag: [8, 7] };
    const folhaDe = (s) => folha(MAPA_FOLHAS[s][0], MAPA_FOLHAS[s][1], DEFS.filter(d => d.sheet === s).map(d => [d.x, d.y, d.spr()]));
    const folhaArquitetura = () => folhaDe('arq'), folhaMasmorra = () => folhaDe('mas'), folhaMagia = () => folhaDe('mag');
    const IDX = { arq: 5, mas: 6, mag: 7 };
    DEFS.forEach(d => { CAT[d.id] = [IDX[d.sheet], d.x, d.y, d.w, d.h]; });

    return { folhaTerrenos, folhaNatureza, folhaObjetos, folhaArquitetura, folhaMasmorra, folhaMagia, DEFS, ORDEM_TER, CAT, Pix, bloco, tex16 };
})();
