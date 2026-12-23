/* ===== Extras 13: Tabuleiro v2 (mesa virtual: cenários, tokens, névoa, iniciativa, áreas, desenho, clima, narração) ===== */
const TB = { m: null };
(function () {
    const css = `
.tb-cab{display:flex;gap:10px;align-items:center;margin:0 0 10px}
.tb-cab h1{font-size:1.3rem;margin:0;letter-spacing:.02em}
.tb-palco{display:grid;grid-template-columns:62px minmax(0,1fr) 340px;gap:10px;height:calc(100vh - 128px);min-height:540px}
.tb-palco.sem-painel{grid-template-columns:62px minmax(0,1fr) 0}.tb-palco.sem-painel .tb-painel{display:none}
.tb-palco:fullscreen{height:100vh;padding:10px;background:var(--noite,#100e0c)}
.tb-rail{display:flex;flex-direction:column;gap:3px;padding:8px 5px;background:var(--painel);border:1px solid var(--linha);border-radius:12px;overflow:auto}
.tb-rail button{display:flex;flex-direction:column;align-items:center;gap:2px;padding:7px 1px;border-radius:9px;border:1px solid transparent;background:none;color:var(--claro-2);cursor:pointer;font-family:var(--f-titulo);font-size:.6rem;letter-spacing:.02em;line-height:1.1}
.tb-rail button b{font-size:1.25rem;font-weight:400;line-height:1}
.tb-rail button:hover{background:var(--tinta-2);color:var(--claro)}
.tb-rail button.on{background:var(--tinta-2);border-color:var(--latao);color:var(--latao-2);box-shadow:inset 0 0 0 1px #0006}
.tb-rail i{display:block;height:1px;background:var(--linha);margin:5px 6px}
.tb-mapa{position:relative;min-width:0;min-height:0}
.tb-vp{position:absolute;inset:0;overflow:hidden;border-radius:12px;background:#14110f;border:1px solid var(--linha);touch-action:none;cursor:grab;user-select:none}
.tb-vp.nevoa,.tb-vp.regua,.tb-vp.area,.tb-vp.desenho,.tb-vp.marcar,.tb-vp.parede{cursor:crosshair}
.tb-sub{position:absolute;top:12px;left:50%;transform:translateX(-50%);z-index:12;display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:center;max-width:92%;padding:7px 14px;background:var(--painel);backdrop-filter:blur(6px);border:1px solid var(--latao);border-radius:99px;font-size:.88rem;color:var(--claro)}
.tb-sub input,.tb-sub select{width:auto;padding:3px 8px}.tb-sub small{opacity:.75}
.tb-ini{position:absolute;top:12px;left:12px;z-index:11;display:flex;flex-direction:column;gap:3px;max-width:230px;padding:8px;background:var(--painel);backdrop-filter:blur(6px);border:1px solid var(--linha);border-radius:12px;font-size:.88rem;color:var(--claro)}
.tb-ini small{font-family:var(--f-titulo);color:var(--latao-2);letter-spacing:.04em;padding:0 4px 2px}
.tb-ini div{display:flex;gap:7px;align-items:center;padding:2px 6px;border-radius:7px}
.tb-ini div.at{background:#b8923f44;font-weight:700;color:var(--latao-2)}.tb-ini b{min-width:24px;text-align:right}
.tb-ini .btn{padding:0 6px;font-size:.75rem;line-height:1.4}
.tb-toast{position:absolute;left:14px;bottom:78px;z-index:11;display:flex;flex-direction:column;gap:4px;max-width:min(420px,60%);pointer-events:none}
.tb-toast div{background:var(--painel);backdrop-filter:blur(6px);border:1px solid var(--linha);border-left:3px solid var(--latao);border-radius:8px;padding:6px 10px;font-size:.9rem;color:var(--claro);animation:tbtoast 7s forwards}
@keyframes tbtoast{0%{opacity:0;transform:translateY(8px)}6%{opacity:1;transform:none}85%{opacity:1}100%{opacity:0}}
.tb-dock{position:absolute;left:50%;bottom:14px;transform:translateX(-50%);z-index:12;display:flex;gap:5px;align-items:center;padding:7px 10px;background:var(--painel);backdrop-filter:blur(8px);border:1px solid var(--latao);border-radius:99px;max-width:96%;flex-wrap:wrap;justify-content:center}
.tb-dock button{min-width:34px;padding:4px 8px;border-radius:99px;border:1px solid var(--linha);background:var(--tinta-2);color:var(--claro);cursor:pointer;font-family:var(--f-titulo);font-size:.8rem}
.tb-dock button:hover{border-color:var(--latao);color:var(--latao-2)}
.tb-dock input{width:96px;padding:4px 10px;border-radius:99px}
.tb-dock .rol{background:var(--selo);border-color:var(--selo-2)}
.tb-painel{display:flex;flex-direction:column;min-height:0;background:var(--painel);border:1px solid var(--linha);border-radius:12px;overflow:hidden}
.tb-abas{display:flex;border-bottom:1px solid var(--linha)}
.tb-abas button{flex:1;padding:10px 4px;background:none;border:0;border-bottom:2px solid transparent;color:var(--claro-2);cursor:pointer;font-family:var(--f-titulo);font-size:.85rem}
.tb-abas button.on{color:var(--latao-2);border-bottom-color:var(--latao)}
.tb-pane{display:none;flex:1;min-height:0;overflow:auto;padding:12px;flex-direction:column;gap:12px}.tb-pane.on{display:flex}
.tb-box h3,.tb-acc summary{margin:0 0 6px;font-size:.92rem;font-family:var(--f-titulo);color:var(--latao-2);letter-spacing:.03em}
.tb-box+.tb-box{padding-top:12px;border-top:1px solid var(--linha)}
.tb-acc{border:1px solid var(--linha);border-radius:10px;padding:8px 10px;background:var(--tinta)}.tb-acc summary{cursor:pointer;margin:0}.tb-acc[open] summary{margin-bottom:6px}
.tb-pane label{display:block;font-size:.8rem;color:var(--claro-2);margin-top:8px}
.tb-pane input:not([type=checkbox]):not([type=range]),.tb-pane select,.tb-pane textarea{width:100%;box-sizing:border-box}
.tb-mundo{position:absolute;left:0;top:0;transform-origin:0 0}
.tb-fundo{position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none}
.tb-grade,.tb-fog,.tb-svg{position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none}
.tb-tk{position:absolute;border-radius:50%;box-shadow:0 2px 8px #000a;transition:left .09s linear,top .09s linear;cursor:pointer;touch-action:none}
.tb-tk.eu{cursor:grab}.tb-tk.arr{transition:none;cursor:grabbing;z-index:5}
.tb-tk .im{width:100%;height:100%;border-radius:50%;border:3px solid var(--c,#c9a24a);background:#2a2420 center/cover no-repeat;display:flex;align-items:center;justify-content:center;color:#fff;font-weight:700;overflow:hidden;box-sizing:border-box}
.tb-tk.sel .im{box-shadow:0 0 0 3px #fff,0 0 14px 4px var(--c,#c9a24a)}
.tb-tk.ocu{opacity:.45}.tb-tk.morto .im{filter:grayscale(1) brightness(.6)}
.tb-tk.turno{animation:tbturno 1.2s ease-in-out infinite}
@keyframes tbturno{0%,100%{box-shadow:0 0 0 3px #ffd24a,0 0 10px 3px #ffd24a88}50%{box-shadow:0 0 0 5px #ffd24a,0 0 26px 10px #ffd24acc}}
.tb-tk .nm{position:absolute;left:50%;top:100%;transform:translateX(-50%);margin-top:2px;white-space:nowrap;font-size:12px;color:#fff;text-shadow:0 1px 3px #000,0 0 3px #000;pointer-events:none}
.tb-tk .hp{position:absolute;left:8%;right:8%;bottom:-3px;height:5px;border-radius:3px;background:#000a;overflow:hidden;pointer-events:none}
.tb-tk .hp i{display:block;height:100%;background:#4caf50}
.tb-tk .es{position:absolute;left:50%;bottom:100%;transform:translateX(-50%);white-space:nowrap;font-size:14px;pointer-events:none;text-shadow:0 1px 2px #000}
.tb-pin{position:absolute;transform:translate(-50%,-50%);display:flex;align-items:center;justify-content:center;border-radius:50%;background:#000a;border:2px solid #ffd24a;cursor:pointer;z-index:3;animation:tbpin 2.4s ease-in-out infinite}
.tb-pin.oc{border-style:dashed;opacity:.75;animation:none}
@keyframes tbpin{0%,100%{box-shadow:0 0 0 0 #ffd24a99}50%{box-shadow:0 0 0 10px #ffd24a00}}
.tb-regt{position:absolute;transform:translate(-50%,-140%);background:#000c;color:#ffd24a;padding:2px 8px;border-radius:99px;font-size:13px;white-space:nowrap;pointer-events:none;z-index:9}
.tb-atm{position:absolute;inset:0;pointer-events:none;z-index:6;width:100%;height:100%}
.tb-narra{position:absolute;left:8%;right:8%;bottom:90px;z-index:8;text-align:center;font:italic 1.4rem/1.45 Georgia,serif;color:#f6ecd2;text-shadow:0 2px 12px #000,0 0 3px #000;background:linear-gradient(transparent,#000a 40%,transparent);padding:22px 10px;opacity:0;transition:opacity 1.2s;pointer-events:none}
.tb-narra.on{opacity:1}
.tb-flash{position:absolute;inset:0;background:#fff;opacity:0;pointer-events:none;z-index:7}
.tb-lista button{display:flex;gap:8px;align-items:center;width:100%;text-align:left;background:none;border:0;padding:4px;border-radius:8px;cursor:pointer;color:inherit}
.tb-lista button:hover,.tb-lista button.sel{background:var(--tinta-2)}
.tb-lista .bol{width:22px;height:22px;border-radius:50%;background:#2a2420 center/cover;border:2px solid var(--c,#c9a24a);flex:none}
.tb-log{max-height:260px;overflow:auto;font-size:.88rem}.tb-log div{padding:3px 0;border-top:1px solid var(--linha)}
.tb-est{display:flex;flex-wrap:wrap;gap:4px;margin-top:4px}.tb-est button{padding:2px 6px;font-size:1rem;border-radius:8px;border:1px solid var(--linha);background:none;cursor:pointer}.tb-est button.on{background:#b8923f55;border-color:var(--latao)}
.tb-sala{display:flex;gap:12px;align-items:center;padding:10px;border-radius:12px;border:1px solid var(--linha);margin:8px 0}
.tb-sala .mi{width:110px;height:74px;border-radius:8px;background:#2a2420 center/cover;flex:none}.tb-sala .tx{flex:1;min-width:0}
.tb-gal{display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:8px;margin:8px 0}
.tb-gal button{border:2px solid transparent;border-radius:10px;padding:0;background:none;cursor:pointer;color:inherit;overflow:hidden;text-align:center}
.tb-gal button.on{border-color:var(--latao-2)}.tb-gal canvas{width:100%;display:block;aspect-ratio:3/2;background:#222}.tb-gal span{display:block;font-size:.8rem;padding:3px 2px}
.tb-box{border:0;padding:0;background:none}
.tb-pane .tb-gal{grid-template-columns:repeat(2,1fr)}
@media(max-width:1000px){.tb-palco{grid-template-columns:54px minmax(0,1fr);grid-template-rows:62vh auto;height:auto}.tb-painel{grid-column:1/-1;max-height:none}.tb-palco.sem-painel{grid-template-columns:54px 1fr}}`;
    document.head.append(Object.assign(document.createElement('style'), { textContent: css }));
})();

const _tbOk = r => { if (r.error) { const e = new Error(r.error.message); e.tabela = /does not exist|schema cache|relation|column/i.test(r.error.message); throw e; } return r.data; };
const _tbCores = ['#c9a24a', '#4aa3c9', '#c94a6a', '#6ac94a', '#a04ac9', '#c9774a', '#4ac9a9', '#c9c94a'];
const _tbCor = id => { let h = 0; String(id || '').split('').forEach(c => h = (h * 31 + c.charCodeAt(0)) >>> 0); return _tbCores[h % _tbCores.length]; };
const _tbImg = u => (typeof u === 'string' && /^https:\/\//.test(u)) ? u : null;
const _tbEmo = u => (typeof u === 'string' && u.startsWith('emoji:')) ? u.slice(6) : null;
const _TB_MONSTROS = [['Lobo', '🐺', 11, 1], ['Lobo atroz', '🐺', 37, 2], ['Goblin', '👺', 7, 1], ['Orc', '👹', 15, 1], ['Bandido', '🥷', 11, 1], ['Guarda', '💂', 11, 1], ['Cultista', '🧙', 9, 1], ['Esqueleto', '💀', 13, 1], ['Zumbi', '🧟', 22, 1], ['Fantasma', '👻', 22, 1], ['Vampiro', '🧛', 82, 1], ['Aranha gigante', '🕷️', 26, 2], ['Rato gigante', '🐀', 7, .5], ['Morcego', '🦇', 5, .5], ['Cobra', '🐍', 10, .5], ['Javali', '🐗', 11, 1], ['Urso', '🐻', 34, 2], ['Cavalo', '🐴', 19, 2], ['Corvo', '🐦', 1, .5], ['Slime', '🟢', 22, 1], ['Ogro', '🧌', 59, 2], ['Golem', '🗿', 93, 3], ['Demônio', '😈', 60, 2], ['Wyvern', '🐲', 110, 3], ['Dragão', '🐉', 200, 3], ['Caranguejo gigante', '🦀', 13, 1], ['Tubarão', '🦈', 45, 2], ['Kraken', '🦑', 180, 3]];
const _TB_SONS = [['', 'Sem som'], ['chuva', '🌧️ Chuva'], ['tempestade', '⛈️ Tempestade'], ['vento', '💨 Vento'], ['fogo', '🔥 Fogueira'], ['taverna', '🍺 Taverna'], ['caverna', '🕳️ Caverna'], ['floresta', '🌲 Floresta'], ['mar', '🌊 Mar'], ['noite', '🌙 Noite (grilos)']];
const TBSOM = {
    ctx: null, g: null, nos: [], tm: [], k: '', vol: .5,
    _ruido(tipo, f, q, ganho, lfo) {
        const c = this.ctx, n = c.sampleRate * 2, b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
        const s = c.createBufferSource(); s.buffer = b; s.loop = true; const fl = c.createBiquadFilter(); fl.type = tipo; fl.frequency.value = f; fl.Q.value = q; const gn = c.createGain(); gn.gain.value = ganho; s.connect(fl); fl.connect(gn); gn.connect(this.g); s.start(); this.nos.push(s, fl, gn);
        if (lfo) { const o = c.createOscillator(); o.frequency.value = lfo[0]; const og = c.createGain(); og.gain.value = lfo[1]; o.connect(og); og.connect(lfo[2] === 'f' ? fl.frequency : gn.gain); o.start(); this.nos.push(o, og); }
        return gn;
    },
    _pulso(fn, min, max) { const t = () => { if (!this.k) return; fn(); this.tm.push(setTimeout(t, min + Math.random() * (max - min))); }; this.tm.push(setTimeout(t, min)); },
    _tom(f0, f1, dur, ganho, tipo) { const c = this.ctx, o = c.createOscillator(), g = c.createGain(); o.type = tipo || 'sine'; o.frequency.setValueAtTime(f0, c.currentTime); o.frequency.exponentialRampToValueAtTime(f1, c.currentTime + dur); g.gain.setValueAtTime(ganho, c.currentTime); g.gain.exponentialRampToValueAtTime(.0001, c.currentTime + dur); o.connect(g); g.connect(this.g); o.start(); o.stop(c.currentTime + dur + .05); },
    _estalo(f, dur, ganho) { const c = this.ctx, n = Math.floor(c.sampleRate * dur), b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2); const s = c.createBufferSource(); s.buffer = b; const fl = c.createBiquadFilter(); fl.type = f > 1000 ? 'highpass' : 'lowpass'; fl.frequency.value = f; const g = c.createGain(); g.gain.value = ganho; s.connect(fl); fl.connect(g); g.connect(this.g); s.start(); },
    parar() { this.tm.forEach(clearTimeout); this.tm = []; this.nos.forEach(n => { try { n.stop && n.stop(); } catch (e) { } try { n.disconnect(); } catch (e) { } }); this.nos = []; },
    tocar(k) {
        this.parar(); this.k = k || ''; if (!k) return;
        try {
            if (!this.ctx) { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); this.g = this.ctx.createGain(); this.g.connect(this.ctx.destination); }
            this.ctx.resume(); this.g.gain.value = this.vol;
            if (k === 'chuva' || k === 'tempestade') { this._ruido('bandpass', 3200, .4, .35); this._ruido('lowpass', 700, .5, .3); if (k === 'tempestade') { this._ruido('bandpass', 500, 1, .15, [.1, .1, 'g']); this._pulso(() => { this._estalo(160, 3, 1.2); this.tm.push(setTimeout(() => this._estalo(90, 2.4, .8), 600)); }, 7000, 18000); } }
            else if (k === 'vento') { this._ruido('bandpass', 420, 1.2, .4, [.12, 260, 'f']); this._ruido('lowpass', 250, .5, .3, [.07, .15, 'g']); }
            else if (k === 'fogo') { this._ruido('lowpass', 500, .6, .18); this._pulso(() => this._estalo(2200 + Math.random() * 2500, .03 + Math.random() * .05, .5), 60, 380); }
            else if (k === 'taverna') { this._ruido('bandpass', 520, .7, .3, [.35, .1, 'g']); this._ruido('bandpass', 900, .9, .12, [.6, .06, 'g']); this._pulso(() => this._tom(2400, 1800, .25, .06), 2500, 7000); this._pulso(() => this._tom(180, 140, .4, .1, 'triangle'), 4000, 11000); }
            else if (k === 'caverna') { this._tom(55, 54, 3600, .08); this._tom(82, 80, 3600, .05); this._ruido('lowpass', 180, .5, .18, [.05, .08, 'g']); this._pulso(() => this._tom(1300, 700, .18, .08), 2500, 7000); }
            else if (k === 'floresta') { this._ruido('bandpass', 380, 1, .2, [.1, 120, 'f']); this._pulso(() => { const f = 2400 + Math.random() * 1500, n = 2 + Math.floor(Math.random() * 3); for (let i = 0; i < n; i++) this.tm.push(setTimeout(() => this._tom(f, f * 1.35, .1, .05), i * 150)); }, 1800, 6000); }
            else if (k === 'mar') { this._ruido('lowpass', 520, .6, .3, [.11, .22, 'g']); this._ruido('bandpass', 1800, .5, .05, [.11, .04, 'g']); }
            else if (k === 'noite') { this._ruido('bandpass', 300, 1, .12, [.08, 100, 'f']); this._pulso(() => { for (let i = 0; i < 6; i++) this.tm.push(setTimeout(() => this._tom(4300, 4300, .05, .018), i * 70)); }, 350, 900); }
        } catch (e) { console.error('som', e); }
    }
};
const _estK = s => String(s).split(':')[0], _estN = s => +String(s).split(':')[1] || 0;
const _TB_EST = [['morto', '💀', 'Morto'], ['atordoado', '💫', 'Atordoado'], ['envenenado', '🤢', 'Envenenado'], ['caido', '⬇️', 'Caído'], ['queimando', '🔥', 'Queimando'], ['congelado', '🧊', 'Congelado'], ['cego', '🙈', 'Cego'], ['medo', '😱', 'Com medo'], ['sono', '💤', 'Dormindo'], ['abencoado', '✨', 'Abençoado'], ['protegido', '🛡️', 'Protegido'], ['sangrando', '🩸', 'Sangrando']];
const _TB_MARC = [['armadilha', '🪤', 'Armadilha'], ['tesouro', '💰', 'Tesouro'], ['porta', '🚪', 'Porta secreta'], ['pista', '🔎', 'Pista'], ['perigo', '⚠️', 'Perigo'], ['nota', '📌', 'Nota'], ['alavanca', '🔧', 'Mecanismo'], ['olho', '👁️', 'Observador']];
const _TB_ATMO = [['', 'Nenhuma'], ['noite', '🌙 Noite'], ['chuva', '🌧️ Chuva'], ['tempestade', '⛈️ Tempestade'], ['neve', '❄️ Nevasca'], ['neblina', '🌫️ Neblina'], ['tocha', '🔥 Luz de tocha'], ['sombrio', '🕯️ Sombrio']];

/* ---------- escolha de cenário (galeria de gerados) ---------- */
function _tbGaleria(cont, aoMudar) {
    const est = { id: 'floresta', seed: 1 + Math.floor(Math.random() * 9000) };
    cont.innerHTML = '<div class="tb-gal"></div><div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><button class="btn" data-var="1">🎲 Variar</button><label style="margin:0;display:flex;gap:4px;align-items:center"><input type="checkbox" data-noite="1" style="width:auto"> 🌙 Noite</label><input data-lugar="1" list="tb-lugares" placeholder="Estilo de um lugar do Atlas…" style="flex:1;min-width:150px"><datalist id="tb-lugares">' + (typeof LUGARES_MAPA !== 'undefined' ? LUGARES_MAPA.filter(x => !/^(mar-|rio-|lago-)/.test(x[1])).map(x => `<option value="${esc(x[0])}"></option>`).join('') : '') + '</datalist></div>';
    const gal = cont.querySelector('.tb-gal'), btns = {};
    const pinta = (id, cv) => { const c = btns[id].querySelector('canvas'), x = c.getContext('2d'); x.drawImage(cv, 0, 0, c.width, c.height); };
    TBGEN.CENARIOS.forEach(([id, nome, em]) => {
        const b = document.createElement('button'); b.type = 'button'; b.innerHTML = `<canvas width="260" height="173"></canvas><span>${em} ${esc(nome)}</span>`; gal.append(b); btns[id] = b;
        b.onclick = () => { est.id = id; sel(); if (!b.dataset.ok) { b.dataset.ok = 1; } aoMudar(est); };
    });
    const sel = () => Object.keys(btns).forEach(k => btns[k].classList.toggle('on', k === est.id));
    const render = id => { TBATELIE.miniatura(id, est.seed, id === est.id && est.noite).then(cv => pinta(id, cv)).catch(e => console.error(e)); };
    let i = 0; const fila = () => { if (i >= TBGEN.CENARIOS.length) return; render(TBGEN.CENARIOS[i++][0]); setTimeout(fila, 20); }; setTimeout(fila, 30);
    cont.querySelector('[data-var]').onclick = () => { est.seed = 1 + Math.floor(Math.random() * 99999); render(est.id); aoMudar(est); };
    cont.querySelector('[data-noite]').onchange = e => { est.noite = e.target.checked; render(est.id); aoMudar(est); };
    cont.querySelector('[data-lugar]').onchange = e => { const nome = e.target.value.trim(); if (!nome) return; const r = TBGEN.porLugar(nome); est.id = r.id; est.seed = r.seed; sel(); render(est.id); aoMudar(est); };
    sel(); aoMudar(est); return est;
}
async function _tbGerarUrl(est) {
    const r = await TBATELIE.cena(est.id, est.seed, est.noite); est._tiles = r.tiles;
    return API._enviarBlob(r.blob);
}

async function vTabuleiro(id) {
    if (!(window.API && API.sb)) return { ativo: 'tabuleiro', html: vazio('Tabuleiro', 'Entre com sua conta para usar a mesa virtual.', '') };
    if (id) return _tbSala(id);
    let salas = [];
    try { salas = _tbOk(await API.sb.from('tab_salas').select('id,nome,fundo,criado').order('criado', { ascending: false })); }
    catch (e) { return { ativo: 'tabuleiro', html: vazio('O Tabuleiro ainda não foi ativado', e.tabela ? 'Falta rodar o arquivo supabase-tabuleiro.sql no Supabase (SQL Editor → colar → Run).' : e.message, '') }; }
    const m = ehMestre();
    const itens = salas.map(s => `<div class="tb-sala"><div class="mi" ${_tbImg(s.fundo) ? `style="background-image:url('${esc(s.fundo)}')"` : ''}></div><div class="tx"><b>${esc(s.nome)}</b></div><a class="btn btn-primario" href="#/tabuleiro/${s.id}">Entrar</a>${m ? `<button class="btn" data-tbdel="${s.id}">Apagar</button>` : ''}</div>`).join('');
    const novo = m ? `<section class="tb-box" style="margin-top:14px"><h3>Nova cena</h3><label>Nome</label><input id="tb-nn" placeholder="Ex.: Emboscada na estrada"><label>Cenário pronto</label><div id="tb-gal"></div><label>Ou envie seu mapa (opcional, substitui o cenário pronto)</label><input id="tb-nf" type="file" accept="image/*"><p style="margin:10px 0 0"><button class="btn btn-primario" id="tb-criar">Criar cena</button> <button class="btn" id="tb-branco" title="Cena vazia para montar do zero no editor de tiles">🧱 Cena em branco (montar no editor)</button> <label style="display:inline-flex;gap:5px;align-items:center;font-size:.8rem;margin-left:6px">Cor <input id="tb-bc" type="color" value="#2f5a2a" style="width:36px;padding:0"></label> <small id="tb-msg"></small></p></section>` : '';
    return {
        ativo: 'tabuleiro',
        html: `<div class="cab-vista"><div><h1>Tabuleiro</h1><p>Mesa virtual para imaginar a cena: cenários prontos, tokens ao vivo, névoa, iniciativa, áreas de efeito, clima e narração.</p></div></div>
        <section class="cartao">${itens || '<p>Nenhuma cena criada ainda.' + (m ? '' : ' O Mestre vai criar uma.') + '</p>'}</section>${novo}`,
        depois() {
            document.querySelectorAll('[data-tbdel]').forEach(b => b.onclick = async () => {
                if (!confirm('Apagar esta cena e todos os tokens dela?')) return;
                try { _tbOk(await API.sb.from('tab_salas').delete().eq('id', b.dataset.tbdel)); rotear(); } catch (e) { alert(e.message); }
            });
            const cr = document.getElementById('tb-criar'); if (!cr) return;
            const est = _tbGaleria(document.getElementById('tb-gal'), () => { });
            document.getElementById('tb-branco').onclick = async () => {
                const msg = document.getElementById('tb-msg'), nome = document.getElementById('tb-nn').value.trim() || 'Cena em branco', cor = document.getElementById('tb-bc').value; cr.disabled = true; msg.textContent = 'Criando…';
                try {
                    const cv = document.createElement('canvas'); cv.width = 2100; cv.height = 1400; const g = cv.getContext('2d'); g.fillStyle = cor; g.fillRect(0, 0, 2100, 1400);
                    const url = await API._enviarBlob(await new Promise(r => cv.toBlob(r, 'image/jpeg', .9)));
                    const s = _tbOk(await API.sb.from('tab_salas').insert({ nome, fundo: url, grade: 70, extra: { tiles: { cols: 30, rows: 20, base: { tipo: 'cor', seed: 1, noite: false, cor } } } }).select('id').single());
                    try { sessionStorage.setItem('tb-abrir-ed', String(s.id)); } catch (e) { } location.hash = '#/tabuleiro/' + s.id;
                } catch (e) { msg.textContent = 'Erro: ' + e.message; cr.disabled = false; }
            };
            cr.onclick = async () => {
                const msg = document.getElementById('tb-msg'), nome = document.getElementById('tb-nn').value.trim() || 'Nova cena', f = document.getElementById('tb-nf').files[0];
                cr.disabled = true; msg.textContent = f ? 'Enviando imagem…' : 'Desenhando o cenário…';
                try {
                    const fundo = f ? await API.enviarImagem(f, 2400) : await _tbGerarUrl(est);
                    const s = _tbOk(await API.sb.from('tab_salas').insert(f || !est._tiles ? { nome, fundo } : { nome, fundo, grade: 70, extra: { tiles: est._tiles } }).select('id').single());
                    location.hash = '#/tabuleiro/' + s.id;
                } catch (e) { msg.textContent = 'Erro: ' + e.message; cr.disabled = false; }
            };
        }
    };
}

async function _tbSala(id) {
    let sala, tokens;
    try {
        sala = _tbOk(await API.sb.from('tab_salas').select('*').eq('id', id).maybeSingle());
        if (!sala) return { ativo: 'tabuleiro', html: vazio('Cena não encontrada', 'Ela pode ter sido apagada.', '<a class="btn" href="#/tabuleiro">Voltar</a>') };
        tokens = _tbOk(await API.sb.from('tab_tokens').select('*').eq('sala', id));
    } catch (e) { return { ativo: 'tabuleiro', html: vazio('Erro no Tabuleiro', e.tabela ? 'Faltou rodar a parte nova do arquivo supabase-tabuleiro.sql (versão 2) no Supabase.' : e.message, '<a class="btn" href="#/tabuleiro">Voltar</a>') }; }
    const mestre = ehMestre(), ex = sala.extra || {};
    const rb = (f, ic, nm, t) => `<button data-f="${f}" title="${t}" class="${f === 'mover' ? 'on' : ''}"><b>${ic}</b>${nm}</button>`;
    const html = `<div class="tb-cab"><a class="btn" href="#/tabuleiro">← Cenas</a><h1 id="tb-titulo"></h1><span style="flex:1"></span><button class="btn" id="tb-pt" title="Mostrar ou esconder o painel lateral">Painel</button><button class="btn" id="tb-fs" title="Tela cheia">Tela cheia</button></div>
    <div class="tb-palco" id="tb-palco">
      <div class="tb-rail">${rb('mover', '✋', 'Mover', 'Mover tokens e arrastar o mapa')}${rb('regua', '📏', 'Régua', 'Medir distância')}${rb('area', '💥', 'Área', 'Área de efeito: círculo, cone, linha, quadrado')}${rb('desenho', '✏️', 'Desenhar', 'Desenhar no mapa')}
        ${mestre ? `<i></i>${rb('revelar', '🔦', 'Revelar', 'Revelar névoa')}${rb('cobrir', '🌑', 'Cobrir', 'Cobrir de névoa')}${rb('marcar', '📍', 'Marcar', 'Marcar um ponto secreto')}${rb('parede', '🧱', 'Paredes', 'Desenhar paredes e portas (bloqueiam a visão)')}` : ''}<i></i>
        <button id="tb-g" class="on" title="Mostrar a grade"><b>▦</b>Grade</button><button id="tb-s" class="on" title="Encaixar tokens na grade"><b>🧲</b>Encaixar</button><button id="tb-fit" title="Ajustar o mapa à tela"><b>⤢</b>Ajustar</button><button id="tb-som" title="Som ambiente"><b>🔇</b>Som</button></div>
      <div class="tb-mapa">
        <div class="tb-vp" id="tb-vp"><div class="tb-mundo" id="tb-mundo"><img class="tb-fundo" id="tb-fundo" alt=""><div class="tb-grade" id="tb-grade"></div><canvas class="tb-fog" id="tb-fog"></canvas><svg class="tb-svg" id="tb-svg" xmlns="http://www.w3.org/2000/svg"></svg><div id="tb-mk"></div><div id="tb-tks"></div></div><canvas class="tb-atm" id="tb-atm"></canvas><div class="tb-flash" id="tb-flash"></div><div class="tb-narra" id="tb-narra"></div></div>
        <div class="tb-sub" id="tb-sub" style="display:none"><label>Forma <select id="tb-af"><option value="circulo">Círculo</option><option value="cone">Cone</option><option value="linha">Linha</option><option value="quadrado">Quadrado</option></select></label><label>Tamanho (casas) <input id="tb-as" type="number" min="1" max="40" value="4" style="width:64px"></label><small>Clique e arraste. A área some em segundos.</small></div>
        <div class="tb-sub" id="tb-sub2" style="display:none"><label>Tipo <select id="tb-mt">${_TB_MARC.map(([k, e, n]) => `<option value="${k}">${e} ${n}</option>`).join('')}</select></label><input id="tb-mx" placeholder="O que os jogadores veem ao descobrir" style="min-width:210px"><label style="display:flex;gap:4px;align-items:center"><input id="tb-ma" type="checkbox" checked style="width:auto"> Revelar ao chegarem perto</label><small>Clique no marcador: revela ou esconde. Shift+clique: apaga.</small></div>
        <div class="tb-sub" id="tb-sub3" style="display:none"><label>Desenhar <select id="tb-pw"><option value="p">Parede</option><option value="d">Porta</option><option value="x">Apagar</option></select></label><small>Arraste de um canto da grade a outro. Com a ferramenta ✋, clique numa porta para abrir ou fechar. Alt = sem encaixe.</small></div>
        <div class="tb-ini" id="tb-ini" style="display:none"></div>
        <div class="tb-toast" id="tb-toast"></div>
        <div class="tb-dock">${[4, 6, 8, 10, 12, 20, 100].map(n => `<button data-d="1d${n}" title="Rolar d${n}">d${n}</button>`).join('')}<input id="tb-dx" placeholder="2d6+3" title="Digite uma fórmula e aperte Enter"><button class="rol" id="tb-rol">Rolar</button></div>
      </div>
      <aside class="tb-painel"><div class="tb-abas"><button data-aba="jogo" class="on">Jogo</button><button data-aba="tokens">Tokens</button>${mestre ? '<button data-aba="mestre">Mestre</button>' : ''}</div>
        <div class="tb-pane on" data-pane="jogo">
          <div class="tb-box"><h3>Conversa e rolagens</h3><div class="tb-log" id="tb-log"></div><input id="tb-chat" placeholder="Falar na cena… (Enter)" style="margin-top:6px"></div>
          <div class="tb-box"><h3>Iniciativa</h3><small id="tb-ini0" style="color:var(--claro-2)">Ninguém na ordem ainda. Selecione um token seu e role.</small><div style="display:flex;gap:6px;margin-top:6px"><input id="tb-ib" type="number" placeholder="Bônus" style="width:80px"><button class="btn" id="tb-ir" style="flex:1">Rolar p/ selecionado</button></div>${mestre ? '<div style="display:flex;gap:6px;margin-top:6px"><button class="btn btn-primario" id="tb-ip" style="flex:1">Próximo turno</button><button class="btn" id="tb-iz">Zerar</button></div>' : ''}</div>
        </div>
        <div class="tb-pane" data-pane="tokens">
          <div class="tb-box" id="tb-sel"></div>
          <div class="tb-box"><h3>Adicionar à cena</h3><label>Meu personagem</label><div style="display:flex;gap:6px"><select id="tb-pj" style="flex:1"></select><button class="btn" id="tb-addpj">Colocar</button></div>
            ${mestre ? `<label>Biblioteca de criaturas</label><select id="tb-lib"><option value="">Escolher modelo…</option>${_TB_MONSTROS.map((m, i) => `<option value="${i}">${m[1]} ${m[0]} (${m[2]} PV)</option>`).join('')}</select><label>Ou criar uma</label><input id="tb-npn" placeholder="Nome (ex.: Lobo sombrio)"><input id="tb-npf" type="file" accept="image/*" style="margin-top:4px"><div style="display:flex;gap:6px;margin-top:6px"><input id="tb-nph" type="number" min="1" placeholder="Vida" style="flex:1"><select id="tb-npt" style="flex:1"><option value="1">Médio</option><option value="2">Grande</option><option value="3">Enorme</option><option value=".5">Pequeno</option></select></div><button class="btn" id="tb-addnp" style="margin-top:6px">Colocar criatura</button>` : ''}</div>
          <div class="tb-box"><h3>Na cena</h3><div class="tb-lista" id="tb-lista"></div></div>
        </div>
        ${mestre ? `<div class="tb-pane" data-pane="mestre">
          <details class="tb-acc" open><summary>📜 Narração</summary><textarea id="tb-nt" rows="3" placeholder="O que os jogadores veem e ouvem… aparece na tela de todos"></textarea><button class="btn btn-primario" id="tb-nb" style="margin-top:6px;width:100%">Narrar para todos</button></details>
          <details class="tb-acc"><summary>🌦️ Ambiente</summary><label>Clima e luz</label><select id="tb-at">${_TB_ATMO.map(([v, n]) => `<option value="${v}" ${ex.atmo === v ? 'selected' : ''}>${n}</option>`).join('')}</select><label>Som ambiente</label><select id="tb-sm">${_TB_SONS.map(([v, n]) => `<option value="${v}" ${ex.som === v ? 'selected' : ''}>${n}</option>`).join('')}</select></details>
          <details class="tb-acc"><summary>🌫️ Névoa e visão</summary><label style="display:flex;gap:6px;align-items:center"><input id="tb-nv" type="checkbox" style="width:auto"> Névoa de guerra ligada</label><label>Visão dos jogadores (casas, 0 = desligada)</label><input id="tb-vi" type="number" min="0" max="30" value="${ex.visao || 0}"><div style="display:flex;gap:6px;margin-top:8px"><button class="btn" id="tb-nvc" style="flex:1">Cobrir tudo</button><button class="btn" id="tb-nvr" style="flex:1">Revelar tudo</button></div><button class="btn" id="tb-dl" style="margin-top:8px;width:100%">Apagar desenhos</button></details>
          <details class="tb-acc"><summary>💾 Encontros e resumo</summary><label>Salvar o que está na cena (criaturas, marcadores, clima e som)</label><div style="display:flex;gap:6px"><input id="tb-en" placeholder="Nome do encontro" style="flex:1"><button class="btn" id="tb-es">Salvar</button></div><label>Encontros salvos</label><div style="display:flex;gap:6px"><select id="tb-el" style="flex:1"></select><button class="btn" id="tb-ec">Carregar</button><button class="btn" id="tb-ed">✕</button></div><button class="btn" id="tb-rs" style="margin-top:10px;width:100%">📄 Baixar resumo da sessão</button></details>
          <details class="tb-acc"><summary>🗺️ Cena e grade</summary><label>Nome</label><input id="tb-cn" value="${esc(sala.nome)}"><label>Grade: tamanho (px)</label><input id="tb-cg" type="number" min="20" max="400" value="${sala.grade}"><label>1 casa vale</label><input id="tb-ce" value="${esc(ex.escala || '1,5 m')}"><label>Cor da grade</label><select id="tb-gc">${[['#ffffff', 'Branca'], ['#000000', 'Preta'], ['#ffd24a', 'Dourada'], ['#7fd0ff', 'Azul']].map(([v, n]) => `<option value="${v}" ${(ex.gridCor || '#ffffff') === v ? 'selected' : ''}>${n}</option>`).join('')}</select><label>Força da grade</label><input id="tb-go" type="range" min="5" max="80" value="${Math.round((ex.gridOp == null ? .25 : ex.gridOp) * 100)}">
            <button class="btn" id="tb-at2" style="width:100%;margin:8px 0">🧱 Editor de cenário (tiles estilo RPG Maker)</button><label>Trocar cenário</label><div id="tb-gal2"></div><input id="tb-cf" type="file" accept="image/*" style="margin-top:6px"><p style="margin:10px 0 0"><button class="btn btn-primario" id="tb-cs">Salvar cena</button> <small id="tb-cm"></small></p></details>
        </div>` : ''}
      </aside>
    </div>`;
    return { ativo: 'tabuleiro', estreita: false, html, depois() { const v = document.getElementById('vista'); if (v) { v.style.maxWidth = 'none'; v.style.padding = '14px clamp(10px,1.4vw,22px) 18px'; } _tbIniciar(sala, tokens, mestre); try { if (mestre && sessionStorage.getItem('tb-abrir-ed') === String(sala.id)) { sessionStorage.removeItem('tb-abrir-ed'); setTimeout(() => document.getElementById('tb-at2') && document.getElementById('tb-at2').click(), 400); } } catch (e) { } } };
}

function _tbIniciar(sala, tokens, mestre) {
    if (TB.m && TB.m.fim) TB.m.fim();
    const $$ = id => document.getElementById(id);
    sala.extra = sala.extra || {};
    const M = TB.m = { sala, tokens, mestre, W: 2100, H: 1400, s: 1, ox: 0, oy: 0, sel: null, f: 'mover', grade: true, snap: true, arr: null, vivo: new Map(), reg: [], meu: S.me.id, nomeMeu: (S.me && S.me.nome) || 'Alguém' };
    const vp = $$('tb-vp'), mundo = $$('tb-mundo'), fog = $$('tb-fog'), tks = $$('tb-tks'), svg = $$('tb-svg');
    $$('tb-titulo').textContent = sala.nome;
    const ex = () => M.sala.extra || (M.sala.extra = {});
    const pode = t => mestre || t.dono === M.meu;
    const corMeu = _tbCor(M.meu);
    const raio = () => (ex().visao || 0) * M.sala.grade;
    const dentro = (x, y, ignora) => {
        const n = M.sala.nevoa || {}; if (!n.on) return true;
        if ((n.rev || []).some(c => Math.hypot(c[0] - x, c[1] - y) < c[2] * .85)) return true;
        const r = raio(); if (r && M.tokens.some(t => t.pc && t.id !== ignora && !t.oculto && Math.hypot(t.x - x, t.y - y) < r * .95 && livre(t.x, t.y, x, y))) return true;
        if (luzes().some(l => l.id !== ignora && Math.hypot(l.x - x, l.y - y) < l.r * .95 && livre(l.x, l.y, x, y))) return true;
        return false;
    };

    /* ---------- vista ---------- */
    const aplicar = () => { mundo.style.transform = `translate(${M.ox}px,${M.oy}px) scale(${M.s})`; };
    const ajustar = () => { const r = vp.getBoundingClientRect(); M.s = Math.min(r.width / M.W, r.height / M.H); M.ox = (r.width - M.W * M.s) / 2; M.oy = (r.height - M.H * M.s) / 2; aplicar(); };
    const mundoDe = e => { const r = vp.getBoundingClientRect(); return [(e.clientX - r.left - M.ox) / M.s, (e.clientY - r.top - M.oy) / M.s]; };
    const dimensionar = (w, h) => { M.W = w; M.H = h; mundo.style.width = w + 'px'; mundo.style.height = h + 'px'; fog.width = w; fog.height = h; svg.setAttribute('viewBox', `0 0 ${w} ${h}`); desenhaGrade(); desenhaNevoa(); desenhaTracos(); desenhaParedes(); };
    function desenhaGrade() {
        const g = $$('tb-grade'), p = M.sala.grade, e = ex(), cor = e.gridCor || '#ffffff', op = e.gridOp == null ? .25 : e.gridOp, rgbc = [1, 3, 5].map(i => parseInt(cor.slice(i, i + 2), 16)).join(',');
        g.style.display = M.grade ? '' : 'none';
        g.style.backgroundImage = `linear-gradient(rgba(${rgbc},${op}) 1.5px,transparent 1.5px),linear-gradient(90deg,rgba(${rgbc},${op}) 1.5px,transparent 1.5px)`;
        g.style.backgroundSize = p + 'px ' + p + 'px';
    }
    function carregaFundo() {
        const im = $$('tb-fundo');
        const padrao = () => { im.style.display = 'none'; mundo.style.background = 'radial-gradient(circle at 50% 40%,#3a3026,#1b1612)'; dimensionar(2100, 1400); ajustar(); };
        padrao();
        if (!_tbImg(M.sala.fundo)) return;
        const pre = new Image();
        pre.onload = () => { im.src = M.sala.fundo; im.style.display = ''; mundo.style.background = ''; dimensionar(pre.naturalWidth || 2100, pre.naturalHeight || 1400); ajustar(); };
        pre.onerror = () => { logaSis('Não consegui carregar a imagem do mapa. Tente trocar o cenário.'); };
        pre.src = M.sala.fundo;
    }

    /* ---------- névoa ---------- */
    function desenhaNevoa() {
        const c = fog.getContext('2d'), n = M.sala.nevoa || {};
        c.clearRect(0, 0, M.W, M.H);
        if (!n.on) { c.globalCompositeOperation = 'source-over'; desenhaBrilho(c); desenhaParedes(); return; }
        c.globalCompositeOperation = 'source-over'; c.fillStyle = mestre ? 'rgba(4,4,10,.6)' : 'rgb(4,4,10)'; c.fillRect(0, 0, M.W, M.H);
        c.globalCompositeOperation = 'destination-out';
        const furo = (x, y, r) => { const g = c.createRadialGradient(x, y, r * .55, x, y, r); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 6.2832); c.fill(); };
        (n.rev || []).forEach(([x, y, r]) => furo(x, y, r));
        const r = raio(); if (r) M.tokens.forEach(t => { if (t.pc && !t.oculto) { const p = M.vivo.get(t.id), x = p ? p[0] : t.x, y = p ? p[1] : t.y; if (!segsLos().length) furo(x, y, r); else { const g = c.createRadialGradient(x, y, r * .55, x, y, r); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.beginPath(); visPoly(x, y, r).forEach(([a, b], i) => i ? c.lineTo(a, b) : c.moveTo(a, b)); c.closePath(); c.fill(); } } });
        luzes().forEach(l => { const R = l.r; if (!segsLos().length) furo(l.x, l.y, R); else { const g = c.createRadialGradient(l.x, l.y, R * .55, l.x, l.y, R); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.beginPath(); visPoly(l.x, l.y, R).forEach(([a, b], i) => i ? c.lineTo(a, b) : c.moveTo(a, b)); c.closePath(); c.fill(); } });
        c.globalCompositeOperation = 'source-over'; desenhaBrilho(c); desenhaParedes();
    }
    /* luz própria dos tokens (vela, tocha, lanterna…): fontes guardadas em extra.luz = { idDoToken: {r: casas, c: cor} } */
    function luzes() { const L = ex().luz || {}; return M.tokens.filter(t => L[t.id] && L[t.id].r && !(t.oculto && !mestre)).map(t => { const p = M.vivo.get(t.id); return { id: t.id, x: p ? p[0] : t.x, y: p ? p[1] : t.y, r: L[t.id].r * M.sala.grade, c: L[t.id].c || '#ffb050' }; }); }
    function desenhaBrilho(c) {
        luzes().forEach(l => {
            const [r, g, b] = [1, 3, 5].map(i => parseInt(l.c.slice(i, i + 2), 16)), gr = c.createRadialGradient(l.x, l.y, 0, l.x, l.y, l.r);
            gr.addColorStop(0, `rgba(${r},${g},${b},.30)`); gr.addColorStop(.5, `rgba(${r},${g},${b},.12)`); gr.addColorStop(1, `rgba(${r},${g},${b},0)`); c.fillStyle = gr;
            if (!segsLos().length) { c.beginPath(); c.arc(l.x, l.y, l.r, 0, 6.2832); c.fill(); } else { c.beginPath(); visPoly(l.x, l.y, l.r).forEach(([a, b2], i) => i ? c.lineTo(a, b2) : c.moveTo(a, b2)); c.closePath(); c.fill(); }
        });
    }
    let svNev = 0;
    const salvaExtra = async patch => { Object.assign(ex(), patch); try { _tbOk(await API.sb.from('tab_salas').update({ extra: M.sala.extra }).eq('id', M.sala.id)); } catch (e) { console.error(e); alert('Não consegui salvar: ' + e.message); } };
    const salvaNevoa = () => { clearTimeout(svNev); svNev = setTimeout(async () => { try { _tbOk(await API.sb.from('tab_salas').update({ nevoa: M.sala.nevoa }).eq('id', M.sala.id)); } catch (e) { console.error(e); } }, 400); };
    const pincel = (x, y, revelar) => {
        const n = M.sala.nevoa || (M.sala.nevoa = { on: true, rev: [] }); n.rev = n.rev || []; const r = M.sala.grade * 2.6;
        if (!n.on) { n.on = true; const cb = $$('tb-nv'); if (cb) cb.checked = true; }
        if (revelar) { const u = n.rev[n.rev.length - 1]; if (u && Math.hypot(u[0] - x, u[1] - y) < r * .3) return; n.rev.push([Math.round(x), Math.round(y), Math.round(r)]); if (n.rev.length > 700) n.rev.shift(); }
        else n.rev = n.rev.filter(c => Math.hypot(c[0] - x, c[1] - y) > r * .7);
        desenhaNevoa(); desenhaTokens(); salvaNevoa();
    };

    /* ---------- overlay SVG: desenhos, áreas, pings ---------- */
    const NS = 'http://www.w3.org/2000/svg', mk = (t, a) => { const e = document.createElementNS(NS, t); Object.entries(a || {}).forEach(([k, v]) => e.setAttribute(k, v)); return e; };
    const gDes = mk('g', { id: 'g-des' }), gPar = mk('g', { id: 'g-par' }), gEfe = mk('g'); svg.append(gDes, gPar, gEfe);
    const traco = (pts, cor, w) => mk('polyline', { points: pts.map(p => p.join(',')).join(' '), fill: 'none', stroke: cor, 'stroke-width': w || 5, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', opacity: .92 });
    /* ---------- paredes, portas e linha de visão ---------- */
    function paredes() { return ex().paredes || []; }
    function segsLos() { return paredes().filter(s => s[4] !== 'a'); }
    function rayHit(px, py, dx, dy, s) { const sx = s[2] - s[0], sy = s[3] - s[1], den = dx * sy - dy * sx; if (Math.abs(den) < 1e-9) return null; const t = ((s[0] - px) * sy - (s[1] - py) * sx) / den, u = ((s[0] - px) * dy - (s[1] - py) * dx) / den; return (t >= 0 && u >= -1e-6 && u <= 1 + 1e-6) ? t : null; }
    function livre(ax, ay, bx, by) { const S = segsLos(); if (!S.length) return true; const dx = bx - ax, dy = by - ay, d = Math.hypot(dx, dy) || 1; for (const s of S) { const t = rayHit(ax, ay, dx / d, dy / d, s); if (t != null && t < d - 2) return false; } return true; }
    function visPoly(px, py, r) {
        const S = segsLos(), ang = []; for (let i = 0; i < 90; i++) ang.push(i / 90 * 6.2832 - 3.1416);
        S.forEach(s => { [[s[0], s[1]], [s[2], s[3]]].forEach(([x, y]) => { if (Math.hypot(x - px, y - py) > r * 1.2) return; const a = Math.atan2(y - py, x - px); ang.push(a - 1e-4, a, a + 1e-4); }); });
        ang.sort((a, b) => a - b);
        return ang.map(a => { const dx = Math.cos(a), dy = Math.sin(a); let t = r; for (const s of S) { const h = rayHit(px, py, dx, dy, s); if (h != null && h < t) t = h; } return [px + dx * t, py + dy * t]; });
    }
    function limita(t, x, y, alt) {
        if (mestre && alt) return [x, y]; const S = segsLos(); if (!S.length) return [x, y];
        const dx = x - t.x, dy = y - t.y, d = Math.hypot(dx, dy); if (d < 1) return [x, y]; let m = d;
        S.forEach(s => { const h = rayHit(t.x, t.y, dx / d, dy / d, s); if (h != null && h < m) m = h; });
        if (m >= d) return [x, y]; const k = Math.max(0, m - 8) / d; return [t.x + dx * k, t.y + dy * k];
    }
    function paredeProx(x, y, lim) { let best = -1, bd = lim; paredes().forEach((s, i) => { const vx = s[2] - s[0], vy = s[3] - s[1], l2 = vx * vx + vy * vy || 1, u = Math.max(0, Math.min(1, ((x - s[0]) * vx + (y - s[1]) * vy) / l2)), d = Math.hypot(x - (s[0] + vx * u), y - (s[1] + vy * u)); if (d < bd) { bd = d; best = i; } }); return best; }
    function desenhaParedes() {
        gPar.textContent = '';
        paredes().forEach(s => {
            const [x1, y1, x2, y2, t] = s;
            if (t === 'p') { if (!mestre) return; gPar.append(mk('line', { x1, y1, x2, y2, stroke: '#e0b060', 'stroke-width': 5, 'stroke-linecap': 'round', opacity: .8 })); return; }
            if (!mestre && !dentro((x1 + x2) / 2, (y1 + y2) / 2)) return;
            if (t === 'd') { gPar.append(mk('line', { x1, y1, x2, y2, stroke: '#2a1408', 'stroke-width': 11, 'stroke-linecap': 'round' }), mk('line', { x1, y1, x2, y2, stroke: '#c0702a', 'stroke-width': 7, 'stroke-linecap': 'round' })); }
            else gPar.append(mk('line', { x1, y1, x2, y2, stroke: '#7fd07f', 'stroke-width': 3, 'stroke-dasharray': '3 9', 'stroke-linecap': 'round' }));
        });
    }
    function desenhaTracos() { gDes.textContent = ''; (ex().desenho || []).forEach(t => gDes.append(traco(t.p, t.c, t.w))); }
    function formaArea(a) {
        const g = M.sala.grade, r = a.r * g, cor = a.c || '#ff5a3c', st = { fill: cor, 'fill-opacity': .32, stroke: cor, 'stroke-width': 4 };
        if (a.t === 'circulo') return mk('circle', { cx: a.x, cy: a.y, r, ...st });
        if (a.t === 'quadrado') return mk('rect', { x: a.x - r / 2, y: a.y - r / 2, width: r, height: r, ...st });
        if (a.t === 'linha') { const w = g; const gr = mk('rect', { x: 0, y: -w / 2, width: r, height: w, ...st }); gr.setAttribute('transform', `translate(${a.x},${a.y}) rotate(${a.a * 180 / Math.PI})`); return gr; }
        const k = Math.PI / 6, p = [[0, 0], [Math.cos(-k) * r, Math.sin(-k) * r], [Math.cos(k) * r, Math.sin(k) * r]], gr = mk('path', { d: `M0 0 L${p[1][0]} ${p[1][1]} A${r} ${r} 0 0 1 ${p[2][0]} ${p[2][1]} Z`, ...st }); gr.setAttribute('transform', `translate(${a.x},${a.y}) rotate(${a.a * 180 / Math.PI})`); return gr;
    }
    const mostraArea = a => { const e = formaArea(a); gEfe.append(e); setTimeout(() => { e.style.transition = 'opacity 1.5s'; e.style.opacity = 0; setTimeout(() => e.remove(), 1600); }, 9000); };
    const mostraPing = (x, y, c) => { for (let i = 0; i < 3; i++) { const e = mk('circle', { cx: x, cy: y, r: 10, fill: 'none', stroke: c || '#ffd24a', 'stroke-width': 6 }); gEfe.append(e); const t0 = performance.now() + i * 260; const an = () => { const k = (performance.now() - t0) / 1100; if (k < 0) return requestAnimationFrame(an); if (k >= 1) return e.remove(); e.setAttribute('r', 10 + k * 90); e.setAttribute('opacity', 1 - k); requestAnimationFrame(an); }; requestAnimationFrame(an); } };

    /* ---------- marcadores secretos ---------- */
    const marcs = () => ex().marc || [];
    function desenhaMarc() {
        const c = $$('tb-mk'); if (!c) return; c.textContent = ''; const g = M.sala.grade;
        marcs().forEach(m => {
            if (!m.vis && !mestre) return;
            const d = document.createElement('div'), t = _TB_MARC.find(x => x[0] === m.t) || _TB_MARC[5], tam = g * .62;
            d.className = 'tb-pin' + (m.vis ? '' : ' oc'); d.style.cssText = `left:${m.x}px;top:${m.y}px;width:${tam}px;height:${tam}px;font-size:${tam * .6}px`; d.textContent = t[1]; d.title = t[2] + (m.txt ? ': ' + m.txt : '') + (mestre ? (m.vis ? ' (revelado)' : ' (escondido)') : '');
            d.onpointerdown = e => { e.stopPropagation(); };
            d.onclick = e => { e.stopPropagation(); if (!mestre) { if (m.txt) alert(t[2] + ': ' + m.txt); return; } if (e.shiftKey) { salvaExtra({ marc: marcs().filter(x => x.id !== m.id) }); } else { m.vis = !m.vis; salvaExtra({ marc: marcs() }); if (m.vis) anunciaMarc(m); } desenhaMarc(); };
            c.append(d);
        });
    }
    const anunciaMarc = m => { const t = _TB_MARC.find(x => x[0] === m.t) || _TB_MARC[5], txt = `${t[1]} ${t[2]} descoberto${m.txt ? ': ' + m.txt : ''}`; linha(txt); enviar('msg', { quem: '🔎', txt }); };
    function checaMarc() {
        if (!mestre) return; let mudou = false;
        marcs().forEach(m => { if (m.vis || !m.auto) return; if (M.tokens.some(t => t.pc && !t.oculto && Math.hypot((M.vivo.get(t.id) || [t.x, t.y])[0] - m.x, (M.vivo.get(t.id) || [t.x, t.y])[1] - m.y) < M.sala.grade * 1.3)) { m.vis = true; mudou = true; anunciaMarc(m); } });
        if (mudou) { salvaExtra({ marc: marcs() }); desenhaMarc(); }
    }

    /* ---------- tokens ---------- */
    function desenhaTokens() {
        const ids = new Set(), ini = ex().ini || {}, atual = (ini.lista || [])[ini.turno || 0];
        M.tokens.forEach(t => {
            ids.add(t.id);
            let el = tks.querySelector(`[data-id="${t.id}"]`);
            if (!el) { el = document.createElement('div'); el.className = 'tb-tk'; el.dataset.id = t.id; el.innerHTML = '<div class="es"></div><div class="im"></div><div class="nm"></div><div class="hp" style="display:none"><i></i></div>'; tks.append(el); ligaToken(el); }
            const p = M.vivo.get(t.id), x = p ? p[0] : t.x, y = p ? p[1] : t.y, tam = t.tam * M.sala.grade;
            el.style.cssText = `left:${x - tam / 2}px;top:${y - tam / 2}px;width:${tam}px;height:${tam}px;--c:${t.cor || _tbCor(t.dono || t.id)}`;
            const est = t.estados || [];
            el.classList.toggle('eu', pode(t)); el.classList.toggle('sel', M.sel === t.id); el.classList.toggle('ocu', !!t.oculto); el.classList.toggle('morto', est.some(k => _estK(k) === 'morto')); el.classList.toggle('turno', !!atual && atual.id === t.id);
            el.style.display = (mestre || t.dono === M.meu || dentro(x, y, t.id)) ? '' : 'none';
            const im = el.querySelector('.im'); const u = _tbImg(t.img), em = _tbEmo(t.img); im.style.backgroundImage = u ? `url('${u}')` : (em ? 'radial-gradient(circle,#4a3f36,#241e19)' : ''); im.textContent = u ? '' : (em || (t.nome || '?').trim().slice(0, 1).toUpperCase()); im.style.fontSize = Math.max(14, tam * (em ? .6 : .4)) + 'px';
            el.querySelector('.nm').textContent = t.nome;
            el.querySelector('.es').textContent = est.map(k => ((_TB_EST.find(e => e[0] === _estK(k)) || [])[1] || '') + (_estN(k) ? _estN(k) : '')).join(' ');
            el.querySelector('.es').style.fontSize = Math.max(12, Math.min(24, tam * .3)) + 'px';
            const hp = el.querySelector('.hp'); if (t.hpmax) { hp.style.display = ''; const f = Math.max(0, Math.min(1, (t.hp || 0) / t.hpmax)); hp.firstChild.style.width = f * 100 + '%'; hp.firstChild.style.background = f > .5 ? '#4caf50' : (f > .25 ? '#e0b030' : '#d04040'); } else hp.style.display = 'none';
        });
        [...tks.children].forEach(el => { if (!ids.has(el.dataset.id)) el.remove(); });
        lista(); painelSel(); painelIni(); desenhaMarc(); checaMarc(); if ((raio() || luzes().length) && (M.sala.nevoa || {}).on || luzes().length) desenhaNevoa();
    }
    function ligaToken(el) {
        el.addEventListener('pointerdown', e => {
            if (M.f !== 'mover') return; e.stopPropagation();
            const t = M.tokens.find(x => x.id === el.dataset.id); if (!t) return;
            M.sel = t.id; painelSel(); document.querySelectorAll('.tb-tk').forEach(x => x.classList.toggle('sel', x === el)); if (typeof abre === 'function' && !document.querySelector('[data-pane="tokens"].on')) abre('tokens');
            if (!pode(t)) return; el.setPointerCapture(e.pointerId);
            const [mx, my] = mundoDe(e); M.arr = { id: t.id, dx: t.x - mx, dy: t.y - my, mov: false, ult: 0 }; el.classList.add('arr');
        });
        el.addEventListener('pointermove', e => {
            const a = M.arr; if (!a || a.id !== el.dataset.id) return;
            const [mx, my] = mundoDe(e), tt = M.tokens.find(k => k.id === a.id), [x, y] = limita(tt, mx + a.dx, my + a.dy, e.altKey); a.mov = true; a.x = x; a.y = y; a.alt = e.altKey; M.vivo.set(a.id, [x, y]);
            const t = tt, tam = t.tam * M.sala.grade; el.style.left = x - tam / 2 + 'px'; el.style.top = y - tam / 2 + 'px';
            if ((raio() && t.pc) || (ex().luz || {})[t.id]) desenhaNevoa();
            const ag = performance.now(); if (ag - a.ult > 60) { a.ult = ag; enviar('mv', { id: a.id, x, y }); }
        });
        const solta = async () => {
            const a = M.arr; if (!a || a.id !== el.dataset.id) return; M.arr = null; el.classList.remove('arr');
            if (!a.mov) { M.vivo.delete(a.id); return; }
            const t = M.tokens.find(k => k.id === a.id); let x = a.x, y = a.y;
            if (M.snap) { const g = M.sala.grade, o = (Math.round(t.tam) % 2 === 1 || t.tam < 1) ? g / 2 : 0; x = Math.round((x - o) / g) * g + o; y = Math.round((y - o) / g) * g + o; }
            if (!livre(t.x, t.y, x, y) && !(mestre && a.alt)) { x = t.x; y = t.y; }
            t.x = x; t.y = y; M.vivo.delete(a.id); enviar('mv', { id: a.id, x, y }); desenhaTokens();
            try { _tbOk(await API.sb.from('tab_tokens').update({ x, y }).eq('id', a.id)); } catch (er) { console.error(er); }
        };
        el.addEventListener('pointerup', solta); el.addEventListener('pointercancel', solta);
    }
    function lista() {
        const l = $$('tb-lista'); if (!l) return; l.innerHTML = '';
        M.tokens.forEach(t => {
            const b = document.createElement('button'); b.className = M.sel === t.id ? 'sel' : ''; const u = _tbImg(t.img);
            b.innerHTML = '<span class="bol"></span><span></span>'; b.firstChild.style.setProperty('--c', t.cor || _tbCor(t.dono || t.id)); if (u) b.firstChild.style.backgroundImage = `url('${u}')`; if (_tbEmo(t.img)) { b.firstChild.textContent = _tbEmo(t.img); b.firstChild.style.cssText += ';font-size:13px;text-align:center;line-height:18px'; }
            b.lastChild.textContent = t.nome + (t.oculto ? ' (oculto)' : '') + (t.hpmax ? ` · ${t.hp || 0}/${t.hpmax}` : '') + ' ' + (t.estados || []).map(k => (_TB_EST.find(e => e[0] === _estK(k)) || [])[1] || '').join('');
            b.onclick = () => { M.sel = t.id; const r = vp.getBoundingClientRect(); M.ox = r.width / 2 - t.x * M.s; M.oy = r.height / 2 - t.y * M.s; aplicar(); desenhaTokens(); };
            l.append(b);
        });
        if (!M.tokens.length) l.textContent = 'Ninguém na cena ainda.';
    }
    function painelSel() {
        const b = $$('tb-sel'); if (!b) return; const t = M.tokens.find(x => x.id === M.sel);
        if (!t) { b.style.display = 'none'; b.dataset.k = ''; return; } b.style.display = '';
        const p = pode(t), chave = [t.id, t.hp, t.hpmax, t.nome, t.tam, t.oculto, p, (t.estados || []).join(), JSON.stringify((ex().luz || {})[t.id] || 0)].join('|');
        if (b.dataset.k === chave) return; b.dataset.k = chave;
        b.innerHTML = `<h3></h3>${p ? `<label>Tamanho</label><select data-k="tam">${[['.5', 'Pequeno'], ['1', 'Médio'], ['2', 'Grande'], ['3', 'Enorme']].map(([v, n]) => `<option value="${v}" ${+v === +t.tam ? 'selected' : ''}>${n}</option>`).join('')}</select>
          <label>Vida (atual / máxima)</label><div style="display:flex;gap:4px"><button class="btn" data-hp="-1">−</button><input data-k="hp" type="number" value="${t.hp ?? ''}" style="flex:1"><input data-k="hpmax" type="number" value="${t.hpmax ?? ''}" style="flex:1"><button class="btn" data-hp="1">+</button></div><input data-dm placeholder="Dano ou cura: -8 ou +5, Enter" style="margin-top:4px">
          <label>Condições</label><div style="display:flex;gap:8px;align-items:center;margin-bottom:4px"><input data-dur type="number" min="0" max="99" value="0" title="Rodadas até acabar (0 = até remover)" style="width:64px"><small style="color:var(--claro-2)">rodadas (0 = sem fim)</small></div><div class="tb-est">${_TB_EST.map(([k, e, n]) => { const a = (t.estados || []).find(x => _estK(x) === k); return `<button type="button" title="${n}${a && _estN(a) ? ' · ' + _estN(a) + ' rodadas' : ''}" data-est="${k}" class="${a ? 'on' : ''}">${e}${a && _estN(a) ? '<sub>' + _estN(a) + '</sub>' : ''}</button>`; }).join('')}</div>
          ${mestre ? `<label>Luz própria</label><select data-luz>${[['', 'Nenhuma'], ['2|#ffd9a0', 'Vela (2 casas)'], ['4|#ffb050', 'Tocha (4 casas)'], ['6|#ffe0a0', 'Lanterna (6 casas)'], ['5|#9fd0ff', 'Luz mágica fria (5)'], ['8|#c8a0ff', 'Luz arcana (8)']].map(([v, n]) => `<option value="${v}" ${((ex().luz || {})[t.id] ? (ex().luz[t.id].r + '|' + ex().luz[t.id].c) : '') === v ? 'selected' : ''}>${n}</option>`).join('')}</select><label style="display:flex;gap:6px;align-items:center;margin-top:6px"><input data-k="oculto" type="checkbox" ${t.oculto ? 'checked' : ''} style="width:auto"> Oculto dos jogadores</label><div style="display:flex;gap:6px;margin-top:6px"><button class="btn" data-dup="1">Duplicar</button><button class="btn" data-ini="1">Pôr na iniciativa</button></div>` : ''}
          <p style="margin:8px 0 0"><button class="btn" data-del="1">Remover da cena</button></p>` : '<p><small>Você não controla este token.</small></p>'}`;
        b.querySelector('h3').textContent = t.nome;
        const salvar = async campos => { Object.assign(t, campos); desenhaTokens(); try { _tbOk(await API.sb.from('tab_tokens').update(campos).eq('id', t.id)); } catch (e) { alert(e.message); } };
        b.querySelectorAll('[data-k]').forEach(i => i.onchange = () => { const k = i.dataset.k; salvar({ [k]: i.type === 'checkbox' ? i.checked : (i.type === 'number' ? (i.value === '' ? null : Math.max(0, +i.value)) : +i.value) }); });
        const lzI = b.querySelector('[data-luz]'); if (lzI) lzI.onchange = () => { const L = Object.assign({}, ex().luz || {}); if (!lzI.value) delete L[t.id]; else { const [r, c] = lzI.value.split('|'); L[t.id] = { r: +r, c }; } salvaExtra({ luz: L }); desenhaNevoa(); desenhaTokens(); };
        const dmI = b.querySelector('[data-dm]'); if (dmI) dmI.onkeydown = e => { if (e.key !== 'Enter') return; const v = parseInt(dmI.value.replace(/\s/g, ''), 10); if (!v) return; const hp = Math.max(0, Math.min(t.hpmax || 9999, (t.hp || 0) + v)); salvar({ hp }); const p = { quem: v < 0 ? '🩸' : '💚', txt: `${t.nome} ${v < 0 ? 'sofre ' + (-v) + ' de dano' : 'recupera ' + v + ' de vida'}${t.hpmax ? ` (${hp}/${t.hpmax})` : ''}.` }; logaMsg(p); enviar('msg', p); dmI.value = ''; };
        b.querySelectorAll('[data-hp]').forEach(x => x.onclick = () => salvar({ hp: Math.max(0, Math.min(t.hpmax || 9999, (t.hp || 0) + +x.dataset.hp)) }));
        b.querySelectorAll('[data-est]').forEach(x => x.onclick = () => { const k = x.dataset.est, lista = t.estados || [], tem = lista.some(q => _estK(q) === k), dur = Math.max(0, Math.min(99, +(b.querySelector('[data-dur]') || {}).value || 0)); salvar({ estados: tem ? lista.filter(q => _estK(q) !== k) : lista.concat([dur ? `${k}:${dur}` : k]) }); });
        const d = b.querySelector('[data-del]'); if (d) d.onclick = async () => { if (!confirm('Remover ' + t.nome + '?')) return; M.sel = null; try { _tbOk(await API.sb.from('tab_tokens').delete().eq('id', t.id)); } catch (e) { alert(e.message); } };
        const du = b.querySelector('[data-dup]'); if (du) du.onclick = () => { const base = t.nome.replace(/\s+\d+$/, ''), n = M.tokens.filter(k => k.nome.replace(/\s+\d+$/, '') === base).length + 1; inserirEm({ nome: base + ' ' + n, img: t.img, dono: t.dono, tam: t.tam, hp: t.hpmax, hpmax: t.hpmax, cor: t.cor, pc: false }, t.x + M.sala.grade, t.y); };
        const ii = b.querySelector('[data-ini]'); if (ii) ii.onclick = () => { const v = Math.floor(Math.random() * 20) + 1; iniAdd(t.id, t.nome, v); };
    }

    /* ---------- iniciativa ---------- */
    function iniAdd(id, nome, valor) {
        const ini = Object.assign({ lista: [], turno: 0, rodada: 1 }, ex().ini); ini.lista = ini.lista.filter(x => x.id !== id); ini.lista.push({ id, nome, v: valor }); ini.lista.sort((a, b) => b.v - a.v);
        salvaExtra({ ini });
    }
    function painelIni() {
        const b = $$('tb-ini'); if (!b) return; const ini = ex().ini || {}, l = ini.lista || [];
        b.style.display = l.length ? '' : 'none'; if ($$('tb-ini0')) $$('tb-ini0').style.display = l.length ? 'none' : '';
        b.innerHTML = `<small>Iniciativa · rodada ${ini.rodada || 1}</small>`;
        l.forEach((x, i) => { const d = document.createElement('div'); d.className = i === (ini.turno || 0) ? 'at' : ''; d.innerHTML = '<b></b><span style="flex:1"></span>'; d.firstChild.textContent = x.v; d.lastChild.textContent = (i === (ini.turno || 0) ? '▶ ' : '') + x.nome; if (mestre) { const r = document.createElement('button'); r.className = 'btn'; r.textContent = '✕'; r.onclick = () => { const n = Object.assign({}, ini, { lista: l.filter(y => y.id !== x.id) }); if (n.turno >= n.lista.length) n.turno = 0; salvaExtra({ ini: n }); }; d.append(r); } b.append(d); });
    }

    /* ---------- pan, zoom, ferramentas ---------- */
    let par = null, pan = null, reg = null, pin = false, are = null, des = null, regEl = null, areEl = null, desEl = null;
    vp.addEventListener('wheel', e => { e.preventDefault(); const r = vp.getBoundingClientRect(), px = e.clientX - r.left, py = e.clientY - r.top, f = e.deltaY < 0 ? 1.12 : 1 / 1.12, ns = Math.max(.08, Math.min(5, M.s * f)); M.ox = px - (px - M.ox) * (ns / M.s); M.oy = py - (py - M.oy) * (ns / M.s); M.s = ns; aplicar(); }, { passive: false });
    vp.addEventListener('dblclick', e => { if (e.target.closest('.tb-tk')) return; const [x, y] = mundoDe(e); mostraPing(x, y, corMeu); enviar('ping', { x, y, c: corMeu }); });
    const areaAtual = (x, y) => { const sub = $$('tb-af').value, r = Math.max(1, +$$('tb-as').value || 4); const a = { t: sub, x, y, r, a: 0, c: corMeu }; if (sub === 'cone' || sub === 'linha') { a.x = are[0]; a.y = are[1]; a.a = Math.atan2(y - are[1], x - are[0]); } return a; };
    vp.addEventListener('pointerdown', e => {
        if (e.target.closest('.tb-tk') && M.f === 'mover') return;
        vp.setPointerCapture(e.pointerId);
        if (M.f === 'mover' && mestre) { const [x, y] = mundoDe(e), i = paredeProx(x, y, 16 / M.s); if (i >= 0 && paredes()[i][4] !== 'p') { const l = paredes().map(q => q.slice()); l[i][4] = l[i][4] === 'd' ? 'a' : 'd'; salvaExtra({ paredes: l }); desenhaParedes(); desenhaNevoa(); desenhaTokens(); const pr = { quem: '🚪', txt: l[i][4] === 'a' ? 'Uma porta se abre.' : 'Uma porta se fecha.' }; logaMsg(pr); enviar('msg', pr); return; } }
        const snapV = (pt, livreSnap) => { const g = M.sala.grade; return livreSnap ? [Math.round(pt[0]), Math.round(pt[1])] : [Math.round(pt[0] / g) * g, Math.round(pt[1] / g) * g]; };
        if (M.f === 'parede' && mestre) { const q = snapV(mundoDe(e), e.altKey), modo = $$('tb-pw').value; if (modo === 'x') { const [x, y] = mundoDe(e), i = paredeProx(x, y, 20 / M.s); if (i >= 0) { salvaExtra({ paredes: paredes().filter((_, k) => k !== i) }); desenhaParedes(); desenhaNevoa(); desenhaTokens(); } } else { par = { a: q, t: modo, b: null, l: mk('line', { stroke: '#ffd24a', 'stroke-width': 6, 'stroke-dasharray': '8 6' }) }; par.l.setAttribute('x1', q[0]); par.l.setAttribute('y1', q[1]); par.l.setAttribute('x2', q[0]); par.l.setAttribute('y2', q[1]); gEfe.append(par.l); } return; }
        if (M.f === 'mover') { M.sel = null; desenhaTokens(); pan = { x: e.clientX, y: e.clientY, ox: M.ox, oy: M.oy }; }
        else if (M.f === 'regua') { reg = mundoDe(e); regEl = regEl || mundo.appendChild(Object.assign(document.createElement('div'), { className: 'tb-regt' })); regEl.style.display = ''; }
        else if (M.f === 'marcar' && mestre) { const [x, y] = mundoDe(e); const m = { id: Math.random().toString(36).slice(2, 9), x: Math.round(x), y: Math.round(y), t: $$('tb-mt').value, txt: $$('tb-mx').value.trim(), vis: false, auto: $$('tb-ma').checked }; salvaExtra({ marc: marcs().concat([m]) }); desenhaMarc(); }
        else if (M.f === 'area') { are = mundoDe(e); areEl = mk('g'); gEfe.append(areEl); areEl.append(formaArea(areaAtual(are[0], are[1]))); }
        else if (M.f === 'desenho') { des = [mundoDe(e).map(Math.round)]; desEl = traco(des, corMeu, 5 / Math.max(.5, M.s) + 2); gEfe.append(desEl); }
        else if (mestre) { pin = true; const [x, y] = mundoDe(e); pincel(x, y, M.f === 'revelar'); }
    });
    vp.addEventListener('pointermove', e => {
        if (par) { const g = M.sala.grade, pt = mundoDe(e), q = e.altKey ? [Math.round(pt[0]), Math.round(pt[1])] : [Math.round(pt[0] / g) * g, Math.round(pt[1] / g) * g]; par.b = q; par.l.setAttribute('x2', q[0]); par.l.setAttribute('y2', q[1]); }
        else if (pan) { M.ox = pan.ox + e.clientX - pan.x; M.oy = pan.oy + e.clientY - pan.y; aplicar(); }
        else if (reg) {
            const [x, y] = mundoDe(e), d = Math.hypot(x - reg[0], y - reg[1]), c = d / M.sala.grade, esc2 = ex().escala || '1,5 m', un = parseFloat(String(esc2).replace(',', '.')), suf = String(esc2).replace(/[\d.,\s]/g, '') || 'm';
            regEl.style.left = (reg[0] + x) / 2 + 'px'; regEl.style.top = (reg[1] + y) / 2 + 'px'; regEl.style.transform = `translate(-50%,-140%) scale(${1 / M.s})`;
            regEl.textContent = (Math.round(c * 10) / 10).toString().replace('.', ',') + ' casas' + (un ? ` · ${(Math.round(c * un * 10) / 10).toString().replace('.', ',')} ${suf}` : '');
            if (!reg.l) { reg.l = mk('line', { stroke: '#ffd24a', 'stroke-width': 4, 'stroke-dasharray': '10 8' }); gEfe.append(reg.l); } reg.l.setAttribute('x1', reg[0]); reg.l.setAttribute('y1', reg[1]); reg.l.setAttribute('x2', x); reg.l.setAttribute('y2', y);
        } else if (are) { const [x, y] = mundoDe(e); areEl.textContent = ''; areEl.append(formaArea(areaAtual(x, y))); are.u = [x, y]; }
        else if (des) { const [x, y] = mundoDe(e).map(Math.round), u = des[des.length - 1]; if (Math.hypot(x - u[0], y - u[1]) > 4) { des.push([x, y]); desEl.setAttribute('points', des.map(p => p.join(',')).join(' ')); } }
        else if (pin) { const [x, y] = mundoDe(e); pincel(x, y, M.f === 'revelar'); }
    });
    const fim = () => {
        if (par) { const p = par; par = null; p.l.remove(); if (p.b && (p.b[0] !== p.a[0] || p.b[1] !== p.a[1])) { salvaExtra({ paredes: paredes().concat([[p.a[0], p.a[1], p.b[0], p.b[1], p.t]]).slice(-500) }); desenhaParedes(); desenhaNevoa(); desenhaTokens(); } }
        pan = null; pin = false;
        if (reg) { const l = reg.l; reg = null; setTimeout(() => { if (l) l.remove(); if (regEl && !reg) regEl.style.display = 'none'; }, 3000); }
        if (are) { const u = are.u; if (u) { const a = areaAtual(u[0], u[1]); enviar('area', a); mostraArea(a); } areEl.remove(); are = null; }
        if (des) { const pts = des; des = null; desEl.remove(); if (pts.length > 1) { const t = { p: pts, c: corMeu, w: 5 }; enviar('traco', t); if (mestre) { const l = (ex().desenho || []).concat([t]).slice(-250); ex().desenho = l; desenhaTracos(); salvaExtra({ desenho: l }); } else gDes.append(traco(t.p, t.c, t.w)); } }
    };
    vp.addEventListener('pointerup', fim); vp.addEventListener('pointercancel', fim);
    document.querySelectorAll('[data-f]').forEach(b => b.onclick = () => { M.f = b.dataset.f; document.querySelectorAll('[data-f]').forEach(x => x.classList.toggle('on', x === b)); vp.className = 'tb-vp ' + (M.f === 'revelar' || M.f === 'cobrir' ? 'nevoa' : (M.f === 'mover' ? '' : M.f)); $$('tb-sub').style.display = M.f === 'area' ? '' : 'none'; if ($$('tb-sub2')) $$('tb-sub2').style.display = M.f === 'marcar' ? '' : 'none'; if ($$('tb-sub3')) $$('tb-sub3').style.display = M.f === 'parede' ? '' : 'none'; });
    $$('tb-g').onclick = e => { M.grade = !M.grade; e.currentTarget.classList.toggle('on', M.grade); desenhaGrade(); };
    $$('tb-s').onclick = e => { M.snap = !M.snap; e.currentTarget.classList.toggle('on', M.snap); };
    $$('tb-fit').onclick = ajustar;
    const KT = { v: 'mover', r: 'regua', a: 'area', d: 'desenho', f: 'revelar', c: 'cobrir', m: 'marcar', w: 'parede' };
    document.querySelectorAll('[data-f]').forEach(b => { const k = Object.keys(KT).find(x => KT[x] === b.dataset.f); if (k) b.title += ` (${k.toUpperCase()})`; });
    const kd = e => {
        if (!document.body.contains(vp)) { document.removeEventListener('keydown', kd); return; }
        if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName) || e.ctrlKey || e.metaKey || e.altKey) return; const k = e.key.toLowerCase();
        if (KT[k]) { const b = document.querySelector(`[data-f="${KT[k]}"]`); if (b) { b.click(); e.preventDefault(); } }
        else if (k === 'g') $$('tb-g').click(); else if (k === 'escape') { M.sel = null; desenhaTokens(); }
        else if (k === 'delete' && M.sel) { const d = document.querySelector('[data-del]'); if (d) d.click(); }
    };
    document.addEventListener('keydown', kd);

    /* ---------- tempo real ---------- */
    const canal = API.sb.channel('tabuleiro-' + sala.id, { config: { broadcast: { self: false } } });
    const enviar = (ev, payload) => { try { canal.send({ type: 'broadcast', event: ev, payload }); } catch (e) { } };
    let rec = 0;
    const recarrega = () => { clearTimeout(rec); rec = setTimeout(async () => {
        if (M.arr) return recarrega();
        try {
            const s = _tbOk(await API.sb.from('tab_salas').select('*').eq('id', sala.id).maybeSingle());
            if (!s) { alert('Esta cena foi apagada.'); location.hash = '#/tabuleiro'; return; }
            const fundoMudou = s.fundo !== M.sala.fundo; s.extra = s.extra || {}; M.sala = s;
            M.tokens = _tbOk(await API.sb.from('tab_tokens').select('*').eq('sala', sala.id));
            $$('tb-titulo').textContent = s.nome; M.vivo.clear();
            if (fundoMudou) carregaFundo(); else { desenhaGrade(); desenhaNevoa(); desenhaTracos(); desenhaParedes(); }
            const nv = $$('tb-nv'); if (nv) nv.checked = !!(s.nevoa && s.nevoa.on);
            atmoMuda(); somAtualiza(); desenhaTokens();
        } catch (e) { console.error(e); }
    }, 250); };
    canal.on('broadcast', { event: 'mv' }, ({ payload: p }) => { if (M.arr && M.arr.id === p.id) return; if (!M.tokens.find(x => x.id === p.id)) return; M.vivo.set(p.id, [p.x, p.y]); desenhaTokens(); });
    canal.on('broadcast', { event: 'dado' }, ({ payload: p }) => logaDado(p));
    canal.on('broadcast', { event: 'msg' }, ({ payload: p }) => logaMsg(p));
    canal.on('broadcast', { event: 'ping' }, ({ payload: p }) => mostraPing(p.x, p.y, p.c));
    canal.on('broadcast', { event: 'area' }, ({ payload: p }) => mostraArea(p));
    canal.on('broadcast', { event: 'traco' }, ({ payload: p }) => gDes.append(traco(p.p, p.c, p.w)));
    canal.on('broadcast', { event: 'narra' }, ({ payload: p }) => narra(p.texto));
    canal.on('broadcast', { event: 'ini' }, ({ payload: p }) => { if (mestre) iniAdd(p.id, p.nome, p.v); });
    ['tab_tokens', 'tab_salas'].forEach(tb => canal.on('postgres_changes', { event: '*', schema: 'public', table: tb }, () => recarrega()));
    canal.subscribe();

    /* ---------- dados, chat, narração ---------- */
    const linha = (txt, estilo) => { M.reg.push([new Date(), txt]); const tt = $$('tb-toast'); if (tt && !/^Encontro/.test(txt)) { const d = document.createElement('div'); d.textContent = txt; tt.append(d); setTimeout(() => d.remove(), 7000); while (tt.children.length > 4) tt.firstChild.remove(); } const l = $$('tb-log'); if (!l) return; const d = document.createElement('div'); d.textContent = txt; if (estilo) d.style.cssText = estilo; l.prepend(d); };
    const logaDado = p => linha(`🎲 ${p.quem} rolou ${p.expr}: ${p.det} = ${p.total}`);
    const logaMsg = p => linha(`${p.quem}: ${p.txt}`);
    const logaSis = t => linha('⚠️ ' + t, 'opacity:.8');
    const rolarN = txt => {
        const m = String(txt || '').replace(/\s/g, '').toLowerCase().match(/^(\d*)d(\d+)([+-]\d+)?$/); if (!m) { alert('Use o formato 2d6+3'); return null; }
        const n = Math.min(50, +m[1] || 1), f = Math.min(1000, +m[2]), b = +(m[3] || 0); if (f < 2) return null;
        const r = Array.from({ length: n }, () => 1 + Math.floor(Math.random() * f)), total = r.reduce((a, c) => a + c, 0) + b;
        return { quem: M.nomeMeu, expr: `${n}d${f}${b ? (b > 0 ? '+' : '') + b : ''}`, det: '[' + r.join(', ') + ']' + (b ? (b > 0 ? ' +' : ' ') + b : ''), total };
    };
    const rolar = txt => { const p = rolarN(txt); if (!p) return; logaDado(p); enviar('dado', p); };
    document.querySelectorAll('[data-d]').forEach(b => b.onclick = () => rolar(b.dataset.d));
    $$('tb-rol').onclick = () => rolar($$('tb-dx').value); $$('tb-dx').onkeydown = e => { if (e.key === 'Enter') rolar(e.target.value); };
    $$('tb-chat').onkeydown = e => { if (e.key === 'Enter' && e.target.value.trim()) { const p = { quem: M.nomeMeu, txt: e.target.value.trim().slice(0, 300) }; logaMsg(p); enviar('msg', p); e.target.value = ''; } };
    $$('tb-ir').onclick = () => {
        const t = M.tokens.find(x => x.id === M.sel); if (!t || !pode(t)) { alert('Selecione um token seu.'); return; }
        const b = +$$('tb-ib').value || 0, p = rolarN('1d20' + (b ? (b > 0 ? '+' : '') + b : '')); if (!p) return; p.expr = 'iniciativa de ' + t.nome; logaDado(p); enviar('dado', p);
        if (mestre) iniAdd(t.id, t.nome, p.total); else enviar('ini', { id: t.id, nome: t.nome, v: p.total });
    };
    let nt = 0; function narra(txt) { const e = $$('tb-narra'); if (!e) return; e.textContent = txt; e.classList.add('on'); clearTimeout(nt); nt = setTimeout(() => e.classList.remove('on'), Math.max(5000, Math.min(14000, txt.length * 90))); linha('📜 ' + txt, 'font-style:italic'); }
    if ($$('tb-ip')) {
        const tickEst = async id => {
            const t = M.tokens.find(k => k.id === id); if (!t || !(t.estados || []).some(k => _estN(k))) return; const fim = [];
            const novo = t.estados.map(k => { const n = _estN(k); if (!n) return k; if (n - 1 <= 0) { fim.push((_TB_EST.find(e => e[0] === _estK(k)) || [0, '', _estK(k)])[2]); return null; } return `${_estK(k)}:${n - 1}`; }).filter(Boolean);
            t.estados = novo; desenhaTokens(); try { _tbOk(await API.sb.from('tab_tokens').update({ estados: novo }).eq('id', id)); } catch (e) { console.error(e); }
            if (fim.length) { const p = { quem: '⏳', txt: `${t.nome}: ${fim.join(', ')} terminou.` }; logaMsg(p); enviar('msg', p); }
        };
        $$('tb-ip').onclick = () => { const ini = Object.assign({ lista: [], turno: 0, rodada: 1 }, ex().ini); if (!ini.lista.length) return; const ant = ini.lista[ini.turno || 0]; if (ant) tickEst(ant.id); ini.turno++; if (ini.turno >= ini.lista.length) { ini.turno = 0; ini.rodada++; } salvaExtra({ ini }); const x = ini.lista[ini.turno]; const p = { quem: '⚔️', txt: `Turno de ${x.nome} (rodada ${ini.rodada})` }; logaMsg(p); enviar('msg', p); };
        $$('tb-iz').onclick = () => { if (confirm('Zerar a iniciativa?')) salvaExtra({ ini: { lista: [], turno: 0, rodada: 1 } }); };
        $$('tb-nb').onclick = () => { const t = $$('tb-nt').value.trim(); if (!t) return; narra(t); enviar('narra', { texto: t }); $$('tb-nt').value = ''; };
    }

    /* ---------- clima e luz ---------- */
    const atm = $$('tb-atm'), ac = atm.getContext('2d'); let parts = [], raf = 0, lamp = 0, rsz0 = 0;
    const atmoMuda = () => { parts = []; };
    function atmLoop(t) {
        raf = requestAnimationFrame(atmLoop);
        const w = vp.clientWidth, h = vp.clientHeight; if (atm.width !== w || atm.height !== h) { atm.width = w; atm.height = h; }
        ac.clearRect(0, 0, w, h); const k = ex().atmo || ''; if (!k) return;
        if (k === 'noite') { ac.fillStyle = 'rgba(10,20,60,.5)'; ac.fillRect(0, 0, w, h); }
        if (k === 'sombrio') { const g = ac.createRadialGradient(w / 2, h / 2, h * .15, w / 2, h / 2, h * .85); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.82)'); ac.fillStyle = g; ac.fillRect(0, 0, w, h); }
        if (k === 'tocha') { const f = .9 + .1 * Math.sin(t / 90) + .05 * Math.sin(t / 37); ac.fillStyle = 'rgba(20,6,0,.45)'; ac.fillRect(0, 0, w, h); const g = ac.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, h * .7 * f); g.addColorStop(0, 'rgba(255,170,70,.28)'); g.addColorStop(.6, 'rgba(255,120,30,.08)'); g.addColorStop(1, 'rgba(0,0,0,.6)'); ac.fillStyle = g; ac.fillRect(0, 0, w, h); }
        if (k === 'chuva' || k === 'tempestade' || k === 'neve') {
            const n = k === 'neve' ? 160 : 220; while (parts.length < n) parts.push({ x: Math.random() * w, y: Math.random() * h, v: .6 + Math.random(), s: 1 + Math.random() * 2 });
            if (k !== 'neve') { ac.fillStyle = k === 'tempestade' ? 'rgba(10,20,40,.4)' : 'rgba(20,30,50,.2)'; ac.fillRect(0, 0, w, h); ac.strokeStyle = 'rgba(190,210,235,.5)'; ac.lineWidth = 1.2; ac.beginPath(); parts.forEach(p => { ac.moveTo(p.x, p.y); ac.lineTo(p.x - 4 * p.v, p.y + 16 * p.v); p.y += 16 * p.v; p.x -= 4 * p.v; if (p.y > h) { p.y = -20; p.x = Math.random() * (w + 80); } }); ac.stroke(); }
            else { ac.fillStyle = 'rgba(230,240,255,.18)'; ac.fillRect(0, 0, w, h); ac.fillStyle = 'rgba(255,255,255,.85)'; parts.forEach(p => { p.y += 1.2 * p.v; p.x += Math.sin(t / 700 + p.y / 40) * .6; if (p.y > h) { p.y = -5; p.x = Math.random() * w; } ac.beginPath(); ac.arc(p.x, p.y, p.s, 0, 6.3); ac.fill(); }); }
            if (k === 'tempestade' && Math.random() < .004) { const f = $$('tb-flash'); f.style.transition = 'none'; f.style.opacity = .7; requestAnimationFrame(() => requestAnimationFrame(() => { f.style.transition = 'opacity .6s'; f.style.opacity = 0; })); }
        }
        if (k === 'neblina') { while (parts.length < 14) parts.push({ x: Math.random() * w, y: Math.random() * h, r: 160 + Math.random() * 220, v: .15 + Math.random() * .3 }); parts.forEach(p => { p.x += p.v; if (p.x - p.r > w) p.x = -p.r; const g = ac.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r); g.addColorStop(0, 'rgba(225,230,235,.28)'); g.addColorStop(1, 'rgba(225,230,235,0)'); ac.fillStyle = g; ac.fillRect(p.x - p.r, p.y - p.r, p.r * 2, p.r * 2); }); }
    }
    raf = requestAnimationFrame(atmLoop);

    /* ---------- som ambiente (cada pessoa liga o seu) ---------- */
    let somOn = false; const somBt = $$('tb-som');
    const somAtualiza = () => { if (somOn) { const k = ex().som || ''; if (k !== TBSOM.k) TBSOM.tocar(k); } };
    somBt.onclick = () => { somOn = !somOn; somBt.innerHTML = '<b>' + (somOn ? '🔊' : '🔇') + '</b>Som'; somBt.classList.toggle('on', somOn); if (somOn) { TBSOM.k = '#'; somAtualiza(); if (!ex().som) logaSis('O Mestre ainda não escolheu um som ambiente.'); } else TBSOM.tocar(''); };

    /* ---------- adicionar ---------- */
    const centro = () => { const r = vp.getBoundingClientRect(); return [(r.width / 2 - M.ox) / M.s, (r.height / 2 - M.oy) / M.s]; };
    const inserirEm = async (campos, x, y) => {
        try { const t = _tbOk(await API.sb.from('tab_tokens').insert({ sala: sala.id, x, y, ...campos }).select().single()); if (!M.tokens.some(k => k.id === t.id)) M.tokens.push(t); M.sel = t.id; desenhaTokens(); } catch (e) { alert(e.message); }
    };
    const inserir = campos => { const [cx, cy] = centro(), g = M.sala.grade; return inserirEm(campos, Math.round(cx / g) * g + g / 2, Math.round(cy / g) * g + g / 2); };
    (async () => {
        let pjs = []; try { pjs = (await API.personagens()).filter(p => mestre || p.dono_id === M.meu); } catch (e) { }
        const sel = $$('tb-pj'); if (!sel) return; sel.append(new Option(pjs.length ? 'Escolha…' : 'Você não tem personagem', ''));
        pjs.forEach(p => sel.append(new Option(p.nome + (mestre && p.dono_id !== M.meu ? ' (' + perfil(p.dono_id).nome + ')' : ''), p.id)));
        $$('tb-addpj').onclick = () => { const p = pjs.find(x => x.id === sel.value); if (!p) return; inserir({ nome: p.nome, img: _tbImg(p.avatar), dono: p.dono_id, cor: _tbCor(p.dono_id), pc: true }); sel.value = ''; };
    })();
    if (mestre) {
        $$('tb-addnp').onclick = async () => {
            const lib = _TB_MONSTROS[$$('tb-lib').value], nome = $$('tb-npn').value.trim() || (lib ? lib[0] : 'Criatura'), f = $$('tb-npf').files[0], hp = +$$('tb-nph').value || (lib ? lib[2] : null), btn = $$('tb-addnp'); btn.disabled = true;
            try { const img = f ? await API.enviarImagem(f, 400) : (lib ? 'emoji:' + lib[1] : null); await inserir({ nome, img, dono: M.meu, tam: (lib && !$$('tb-npn').value.trim() && $$('tb-npt').value === '1') ? lib[3] : +$$('tb-npt').value, hp, hpmax: hp, cor: '#c94a4a', pc: false }); $$('tb-lib').value = ''; $$('tb-npn').value = ''; $$('tb-npf').value = ''; $$('tb-nph').value = ''; } catch (e) { alert(e.message); }
            btn.disabled = false;
        };
        $$('tb-nv').checked = !!(sala.nevoa && sala.nevoa.on);
        $$('tb-nv').onchange = e => { M.sala.nevoa = Object.assign({ rev: [] }, M.sala.nevoa, { on: e.target.checked }); desenhaNevoa(); desenhaTokens(); salvaNevoa(); };
        $$('tb-nvc').onclick = () => { M.sala.nevoa = { on: true, rev: [] }; $$('tb-nv').checked = true; desenhaNevoa(); desenhaTokens(); salvaNevoa(); };
        $$('tb-nvr').onclick = () => { M.sala.nevoa = Object.assign({ rev: [] }, M.sala.nevoa, { on: false }); $$('tb-nv').checked = false; desenhaNevoa(); desenhaTokens(); salvaNevoa(); };
        $$('tb-vi').onchange = e => { salvaExtra({ visao: Math.max(0, Math.min(30, +e.target.value || 0)) }); desenhaNevoa(); desenhaTokens(); };
        $$('tb-at').onchange = e => { salvaExtra({ atmo: e.target.value }); atmoMuda(); };
        $$('tb-sm').onchange = e => { salvaExtra({ som: e.target.value }); somAtualiza(); };
        const encLista = () => { const sl = $$('tb-el'); sl.textContent = ''; (ex().enc || []).forEach((e, i) => sl.append(new Option(e.nome + ` (${e.tokens.length} criaturas)`, i))); if (!(ex().enc || []).length) sl.append(new Option('Nenhum encontro salvo', '')); };
        encLista();
        $$('tb-es').onclick = async () => {
            const nome = $$('tb-en').value.trim(); if (!nome) { alert('Dê um nome ao encontro.'); return; }
            const toks = M.tokens.filter(t => !t.pc).map(t => ({ nome: t.nome, img: t.img, x: t.x, y: t.y, tam: t.tam, hp: t.hpmax, hpmax: t.hpmax, cor: t.cor, oculto: t.oculto, estados: [] }));
            const enc = (ex().enc || []).filter(e => e.nome !== nome).concat([{ nome, tokens: toks, marc: marcs().map(m => Object.assign({}, m, { vis: false })), atmo: ex().atmo || '', som: ex().som || '' }]).slice(-30);
            await salvaExtra({ enc }); encLista(); $$('tb-en').value = ''; linha('Encontro salvo: ' + nome);
        };
        $$('tb-ec').onclick = async () => {
            const e = (ex().enc || [])[$$('tb-el').value]; if (!e) return; if (!confirm('Carregar "' + e.nome + '"? As criaturas entram na cena e os marcadores são substituídos.')) return;
            try {
                if (e.tokens.length) { const novos = _tbOk(await API.sb.from('tab_tokens').insert(e.tokens.map(t => Object.assign({}, t, { sala: sala.id, dono: M.meu, pc: false }))).select()); (novos || []).forEach(t => { if (!M.tokens.some(k => k.id === t.id)) M.tokens.push(t); }); }
                await salvaExtra({ marc: e.marc || [], atmo: e.atmo || '', som: e.som || '' }); $$('tb-at').value = e.atmo || ''; $$('tb-sm').value = e.som || ''; atmoMuda(); somAtualiza(); desenhaTokens(); linha('Encontro carregado: ' + e.nome);
            } catch (er) { alert(er.message); }
        };
        $$('tb-ed').onclick = async () => { const i = $$('tb-el').value; const e = (ex().enc || [])[i]; if (!e || !confirm('Apagar o encontro "' + e.nome + '"?')) return; await salvaExtra({ enc: (ex().enc || []).filter((_, k) => k !== +i) }); encLista(); };
        $$('tb-rs').onclick = () => {
            const hh = d => d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }), ini = ex().ini || {};
            const txt = `# Resumo da sessão — ${M.sala.nome}\n${new Date().toLocaleDateString('pt-BR')}\n\n` + (M.tokens.length ? '## Na cena\n' + M.tokens.filter(t => !t.oculto).map(t => `- ${t.nome}${t.hpmax ? ` (${t.hp || 0}/${t.hpmax} PV)` : ''}${(t.estados || []).length ? ' — ' + t.estados.join(', ') : ''}`).join('\n') + '\n\n' : '') + (ini.lista && ini.lista.length ? '## Iniciativa (rodada ' + (ini.rodada || 1) + ')\n' + ini.lista.map(x => `- ${x.v} ${x.nome}`).join('\n') + '\n\n' : '') + '## Registro\n' + (M.reg.length ? M.reg.map(([d, t]) => `[${hh(d)}] ${t}`).join('\n') : '(nada registrado ainda)') + '\n';
            const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([txt], { type: 'text/plain;charset=utf-8' })); a.download = 'resumo-' + M.sala.nome.replace(/[^\w\-]+/g, '-') + '.txt'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
        };
        $$('tb-dl').onclick = () => { if (confirm('Apagar todos os desenhos da cena?')) { salvaExtra({ desenho: [] }); desenhaTracos(); } };
        let est2 = null; const gal2 = $$('tb-gal2'); const abre = document.createElement('button'); abre.className = 'btn'; abre.textContent = 'Escolher cenário pronto'; gal2.append(abre);
        abre.onclick = () => { abre.remove(); est2 = _tbGaleria(gal2, () => { est2.mudou = true; }); est2.mudou = false; };
        $$('tb-at2').onclick = () => TBATELIE.abrir({ tiles: ex().tiles, salvar: async c => { const e2 = Object.assign({}, ex(), { tiles: c.tiles }); _tbOk(await API.sb.from('tab_salas').update({ fundo: c.fundo, grade: c.grade, extra: e2 }).eq('id', sala.id)); } });
        const grade = () => { ex().gridCor = $$('tb-gc').value; ex().gridOp = +$$('tb-go').value / 100; M.sala.grade = Math.max(20, Math.min(400, +$$('tb-cg').value || 70)); desenhaGrade(); desenhaTokens(); };
        ['tb-gc', 'tb-go', 'tb-cg'].forEach(i => $$(i).oninput = grade);
        $$('tb-cs').onclick = async () => {
            const m = $$('tb-cm'), f = $$('tb-cf').files[0]; m.textContent = 'Salvando…';
            try {
                const c = { nome: $$('tb-cn').value.trim() || 'Cena', grade: Math.max(20, Math.min(400, +$$('tb-cg').value || 70)) };
                if (f) c.fundo = await API.enviarImagem(f, 2400); else if (est2 && est2.mudou) { m.textContent = 'Desenhando o cenário…'; c.fundo = await _tbGerarUrl(est2); }
                const e2 = Object.assign({}, ex(), { escala: $$('tb-ce').value.trim() || '1,5 m', gridCor: $$('tb-gc').value, gridOp: +$$('tb-go').value / 100 }); if (f) delete e2.tiles; else if (est2 && est2.mudou && est2._tiles) { e2.tiles = est2._tiles; c.grade = 70; } c.extra = e2;
                _tbOk(await API.sb.from('tab_salas').update(c).eq('id', sala.id)); m.textContent = 'Salvo.'; $$('tb-cf').value = '';
            } catch (e) { m.textContent = 'Erro: ' + e.message; }
        };
    }

    /* ---------- painel, abas, tela cheia ---------- */
    const palco = $$('tb-palco');
    document.querySelectorAll('[data-aba]').forEach(b => b.onclick = () => { document.querySelectorAll('[data-aba]').forEach(x => x.classList.toggle('on', x === b)); document.querySelectorAll('[data-pane]').forEach(p => p.classList.toggle('on', p.dataset.pane === b.dataset.aba)); });
    const abre = nome => { const b = document.querySelector(`[data-aba="${nome}"]`); if (b) b.click(); };
    $$('tb-pt').onclick = () => { palco.classList.toggle('sem-painel'); setTimeout(ajustar, 60); };
    $$('tb-fs').onclick = () => { if (document.fullscreenElement) document.exitFullscreen(); else if (palco.requestFullscreen) palco.requestFullscreen(); };
    document.addEventListener('fullscreenchange', rszFs);
    function rszFs() { setTimeout(ajustar, 80); }
    document.querySelectorAll('[data-f]').forEach(b => b.addEventListener('click', () => { if (M.f === 'marcar') abre('mestre'); }));

    /* ---------- saída ---------- */
    const rsz = () => { if (!M.arr) ajustar(); };
    const sai = () => { if (!location.hash.startsWith('#/tabuleiro/')) M.fim(); };
    M.fim = () => { cancelAnimationFrame(raf); TBSOM.tocar(''); try { API.sb.removeChannel(canal); } catch (e) { } window.removeEventListener('hashchange', sai); document.removeEventListener('fullscreenchange', rszFs); window.removeEventListener('resize', rsz); if (TB.m === M) TB.m = null; };
    window.addEventListener('hashchange', sai); window.addEventListener('resize', rsz);
    carregaFundo(); desenhaTracos(); desenhaTokens();
}
