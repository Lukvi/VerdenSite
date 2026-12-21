/* ===== Extras 13: Tabuleiro (mesa virtual: mapa, tokens, névoa, régua e dados) ===== */
const TB = { m: null };
(function () {
    const css = `
.tb-top{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:0 0 10px}
.tb-top .btn.on{outline:2px solid var(--selo,#8b2e22)}
.tb-lay{display:grid;grid-template-columns:minmax(0,1fr) 270px;gap:12px}
.tb-vp{position:relative;height:74vh;min-height:420px;overflow:hidden;border-radius:14px;background:#14110f;border:1px solid color-mix(in srgb,currentColor 18%,transparent);touch-action:none;cursor:grab;user-select:none}
.tb-vp.nevoa,.tb-vp.regua{cursor:crosshair}
.tb-mundo{position:absolute;left:0;top:0;transform-origin:0 0}
.tb-fundo{position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none}
.tb-grade{position:absolute;inset:0;pointer-events:none}
.tb-fog{position:absolute;inset:0;pointer-events:none}
.tb-tk{position:absolute;border-radius:50%;box-shadow:0 2px 8px #000a;transition:left .09s linear,top .09s linear;cursor:pointer;touch-action:none}
.tb-tk.eu{cursor:grab}.tb-tk.arr{transition:none;cursor:grabbing;z-index:5}
.tb-tk .im{width:100%;height:100%;border-radius:50%;border:3px solid var(--c,#c9a24a);background:#2a2420 center/cover no-repeat;display:flex;align-items:center;justify-content:center;color:#fff;font-weight:700;overflow:hidden;box-sizing:border-box}
.tb-tk.sel .im{box-shadow:0 0 0 3px #fff,0 0 14px 4px var(--c,#c9a24a)}
.tb-tk.ocu{opacity:.45}
.tb-tk .nm{position:absolute;left:50%;top:100%;transform:translateX(-50%);margin-top:2px;white-space:nowrap;font-size:12px;color:#fff;text-shadow:0 1px 3px #000,0 0 3px #000;pointer-events:none}
.tb-tk .hp{position:absolute;left:8%;right:8%;bottom:-3px;height:5px;border-radius:3px;background:#000a;overflow:hidden;pointer-events:none}
.tb-tk .hp i{display:block;height:100%;background:#4caf50}
.tb-reg{position:absolute;pointer-events:none;z-index:9}
.tb-regl{position:absolute;left:0;top:0;transform-origin:0 50%;height:3px;background:#ffd24a;box-shadow:0 0 4px #000}
.tb-regt{position:absolute;transform:translate(-50%,-140%);background:#000c;color:#ffd24a;padding:2px 8px;border-radius:99px;font-size:13px;white-space:nowrap}
.tb-side{display:flex;flex-direction:column;gap:10px;max-height:74vh;overflow:auto}
.tb-box{border:1px solid color-mix(in srgb,currentColor 16%,transparent);border-radius:12px;padding:10px;background:color-mix(in srgb,currentColor 4%,transparent)}
.tb-box h3{margin:0 0 6px;font-size:.95rem}
.tb-box label{display:block;font-size:.82rem;opacity:.8;margin-top:6px}
.tb-box input,.tb-box select{width:100%;box-sizing:border-box}
.tb-lista button{display:flex;gap:8px;align-items:center;width:100%;text-align:left;background:none;border:0;padding:4px;border-radius:8px;cursor:pointer;color:inherit}
.tb-lista button:hover,.tb-lista button.sel{background:color-mix(in srgb,currentColor 10%,transparent)}
.tb-lista .bol{width:22px;height:22px;border-radius:50%;background:#2a2420 center/cover;border:2px solid var(--c,#c9a24a);flex:none}
.tb-dados{display:flex;flex-wrap:wrap;gap:4px;margin-bottom:6px}
.tb-dados button{flex:1 0 34px;padding:4px 0}
.tb-log{max-height:170px;overflow:auto;font-size:.85rem}.tb-log div{padding:3px 0;border-top:1px solid color-mix(in srgb,currentColor 10%,transparent)}
.tb-sala{display:flex;gap:12px;align-items:center;padding:10px;border-radius:12px;border:1px solid color-mix(in srgb,currentColor 16%,transparent);margin:8px 0}
.tb-sala .mi{width:92px;height:62px;border-radius:8px;background:#2a2420 center/cover;flex:none}
.tb-sala .tx{flex:1;min-width:0}
@media(max-width:900px){.tb-lay{grid-template-columns:1fr}.tb-side{max-height:none}}`;
    document.head.append(Object.assign(document.createElement('style'), { textContent: css }));
})();

const _tbOk = r => { if (r.error) { const e = new Error(r.error.message); e.tabela = /does not exist|schema cache|relation/i.test(r.error.message); throw e; } return r.data; };
const _tbCores = ['#c9a24a', '#4aa3c9', '#c94a6a', '#6ac94a', '#a04ac9', '#c9774a', '#4ac9a9', '#c9c94a'];
const _tbCor = id => { let h = 0; String(id || '').split('').forEach(c => h = (h * 31 + c.charCodeAt(0)) >>> 0); return _tbCores[h % _tbCores.length]; };
const _tbImg = u => (typeof u === 'string' && /^https:\/\//.test(u)) ? u : null;

async function vTabuleiro(id) {
    if (!(window.API && API.sb)) return { ativo: 'tabuleiro', html: vazio('Tabuleiro', 'Entre com sua conta para usar a mesa virtual.', '') };
    if (id) return _tbSala(id);
    let salas = [];
    try { salas = _tbOk(await API.sb.from('tab_salas').select('id,nome,fundo,criado').order('criado', { ascending: false })); }
    catch (e) {
        return { ativo: 'tabuleiro', html: vazio('O Tabuleiro ainda não foi ativado', e.tabela ? 'Falta rodar o arquivo supabase-tabuleiro.sql no Supabase (SQL Editor → colar → Run).' : e.message, '') };
    }
    const m = ehMestre();
    const itens = salas.map(s => `<div class="tb-sala"><div class="mi" ${_tbImg(s.fundo) ? `style="background-image:url('${esc(s.fundo)}')"` : ''}></div><div class="tx"><b>${esc(s.nome)}</b></div><a class="btn btn-primario" href="#/tabuleiro/${s.id}">Entrar</a>${m ? `<button class="btn" data-tbdel="${s.id}">Apagar</button>` : ''}</div>`).join('');
    const novo = m ? `<section class="tb-box" style="margin-top:14px"><h3>Nova cena</h3><label>Nome</label><input id="tb-nn" placeholder="Ex.: Emboscada na estrada"><label>Imagem do mapa (opcional)</label><input id="tb-nf" type="file" accept="image/*"><p style="margin:10px 0 0"><button class="btn btn-primario" id="tb-criar">Criar cena</button> <small id="tb-msg"></small></p></section>` : '';
    return {
        ativo: 'tabuleiro',
        html: `<div class="cab-vista"><div><h1>Tabuleiro</h1><p>Mesa virtual: o Mestre monta a cena com um mapa, e todos movem seus personagens ao vivo, com régua, dados e névoa.</p></div></div>
        <section class="cartao">${itens || '<p>Nenhuma cena criada ainda.' + (m ? '' : ' O Mestre vai criar uma.') + '</p>'}</section>${novo}`,
        depois() {
            document.querySelectorAll('[data-tbdel]').forEach(b => b.onclick = async () => {
                if (!confirm('Apagar esta cena e todos os tokens dela?')) return;
                try { _tbOk(await API.sb.from('tab_salas').delete().eq('id', b.dataset.tbdel)); rotear(); } catch (e) { alert(e.message); }
            });
            const cr = document.getElementById('tb-criar'); if (!cr) return;
            cr.onclick = async () => {
                const msg = document.getElementById('tb-msg'), nome = document.getElementById('tb-nn').value.trim() || 'Nova cena', f = document.getElementById('tb-nf').files[0];
                cr.disabled = true; msg.textContent = 'Criando…';
                try {
                    const fundo = f ? await API.enviarImagem(f, 2400) : null;
                    const s = _tbOk(await API.sb.from('tab_salas').insert({ nome, fundo }).select('id').single());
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
    } catch (e) { return { ativo: 'tabuleiro', html: vazio('Erro no Tabuleiro', e.message, '<a class="btn" href="#/tabuleiro">Voltar</a>') }; }
    const mestre = ehMestre();
    const html = `<div class="tb-top"><a class="btn" href="#/tabuleiro">← Cenas</a><b style="font-size:1.1rem" id="tb-titulo"></b><span style="flex:1"></span>
        <button class="btn on" data-f="mover">✋ Mover</button><button class="btn" data-f="regua">📏 Régua</button>
        ${mestre ? '<button class="btn" data-f="revelar">🔦 Revelar</button><button class="btn" data-f="cobrir">🌑 Cobrir</button>' : ''}
        <button class="btn on" id="tb-g">▦ Grade</button><button class="btn on" id="tb-s">🧲 Encaixar</button><button class="btn" id="tb-fit">⤢ Ajustar</button></div>
        <div class="tb-lay"><div class="tb-vp" id="tb-vp"><div class="tb-mundo" id="tb-mundo"><img class="tb-fundo" id="tb-fundo" alt=""><div class="tb-grade" id="tb-grade"></div><canvas class="tb-fog" id="tb-fog"></canvas><div id="tb-tks"></div><div class="tb-reg" id="tb-reg" style="display:none"><div class="tb-regl"></div><div class="tb-regt"></div></div></div></div>
        <div class="tb-side">
          <div class="tb-box"><h3>🎲 Dados</h3><div class="tb-dados">${[4, 6, 8, 10, 12, 20, 100].map(n => `<button class="btn" data-d="1d${n}">d${n}</button>`).join('')}</div><div style="display:flex;gap:6px"><input id="tb-dx" placeholder="2d6+3" style="flex:1"><button class="btn btn-primario" id="tb-rol">Rolar</button></div><div class="tb-log" id="tb-log" style="margin-top:8px"></div></div>
          <div class="tb-box" id="tb-sel"></div>
          <div class="tb-box"><h3>Adicionar à cena</h3><label>Meu personagem</label><div style="display:flex;gap:6px"><select id="tb-pj" style="flex:1"></select><button class="btn" id="tb-addpj">Colocar</button></div>
            ${mestre ? '<label>Criatura / NPC</label><input id="tb-npn" placeholder="Nome (ex.: Lobo sombrio)"><input id="tb-npf" type="file" accept="image/*" style="margin-top:4px"><div style="display:flex;gap:6px;margin-top:6px"><input id="tb-nph" type="number" min="1" placeholder="Vida" style="flex:1"><select id="tb-npt" style="flex:1"><option value="1">Médio</option><option value="2">Grande</option><option value="3">Enorme</option><option value=".5">Pequeno</option></select></div><button class="btn" id="tb-addnp" style="margin-top:6px">Colocar NPC</button>' : ''}</div>
          <div class="tb-box"><h3>Na cena</h3><div class="tb-lista" id="tb-lista"></div></div>
          ${mestre ? `<div class="tb-box"><h3>Mestre</h3><label>Nome da cena</label><input id="tb-cn" value="${esc(sala.nome)}"><label>Tamanho da grade (px)</label><input id="tb-cg" type="number" min="20" max="400" value="${sala.grade}"><label>Trocar mapa</label><input id="tb-cf" type="file" accept="image/*"><label style="display:flex;gap:6px;align-items:center"><input id="tb-nv" type="checkbox" style="width:auto"> Névoa de guerra</label><div style="display:flex;gap:6px;margin-top:6px"><button class="btn" id="tb-nvc">Cobrir tudo</button><button class="btn" id="tb-nvr">Revelar tudo</button></div><p style="margin:8px 0 0"><button class="btn btn-primario" id="tb-cs">Salvar</button> <small id="tb-cm"></small></p></div>` : ''}
        </div></div>`;
    return { ativo: 'tabuleiro', estreita: false, html, depois() { _tbIniciar(sala, tokens, mestre); } };
}

function _tbIniciar(sala, tokens, mestre) {
    if (TB.m && TB.m.fim) TB.m.fim();
    const $$ = id => document.getElementById(id);
    const M = TB.m = { sala, tokens, mestre, W: 2000, H: 1400, s: 1, ox: 0, oy: 0, sel: null, f: 'mover', grade: true, snap: true, arr: null, vivo: new Map(), meu: S.me.id, nomeMeu: (S.me && S.me.nome) || 'Alguém' };
    const vp = $$('tb-vp'), mundo = $$('tb-mundo'), fog = $$('tb-fog'), tks = $$('tb-tks');
    $$('tb-titulo').textContent = sala.nome;
    const pode = t => mestre || t.dono === M.meu;
    const dentro = (x, y) => { const n = M.sala.nevoa || {}; if (!n.on) return true; return (n.rev || []).some(c => Math.hypot(c[0] - x, c[1] - y) < c[2] * .85); };

    /* ---------- vista ---------- */
    const aplicar = () => { mundo.style.transform = `translate(${M.ox}px,${M.oy}px) scale(${M.s})`; };
    const ajustar = () => { const r = vp.getBoundingClientRect(); M.s = Math.min(r.width / M.W, r.height / M.H); M.ox = (r.width - M.W * M.s) / 2; M.oy = (r.height - M.H * M.s) / 2; aplicar(); };
    const mundoDe = e => { const r = vp.getBoundingClientRect(); return [(e.clientX - r.left - M.ox) / M.s, (e.clientY - r.top - M.oy) / M.s]; };
    const dimensionar = (w, h) => {
        M.W = w; M.H = h; mundo.style.width = w + 'px'; mundo.style.height = h + 'px'; fog.width = w; fog.height = h;
        desenhaGrade(); desenhaNevoa();
    };
    const desenhaGrade = () => {
        const g = $$('tb-grade'), p = M.sala.grade;
        g.style.display = M.grade ? '' : 'none';
        g.style.backgroundImage = 'linear-gradient(rgba(255,255,255,.22) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.22) 1px,transparent 1px)';
        g.style.backgroundSize = p + 'px ' + p + 'px';
    };
    const carregaFundo = () => {
        const im = $$('tb-fundo');
        if (_tbImg(M.sala.fundo)) {
            im.onload = () => { dimensionar(im.naturalWidth, im.naturalHeight); ajustar(); };
            im.src = M.sala.fundo; im.style.display = '';
        } else { im.style.display = 'none'; mundo.style.background = 'radial-gradient(circle at 50% 40%,#3a3026,#1b1612)'; dimensionar(2000, 1400); ajustar(); }
    };

    /* ---------- névoa ---------- */
    function desenhaNevoa() {
        const c = fog.getContext('2d'), n = M.sala.nevoa || {};
        c.clearRect(0, 0, M.W, M.H);
        if (!n.on) return;
        c.globalCompositeOperation = 'source-over'; c.fillStyle = mestre ? 'rgba(4,4,10,.62)' : 'rgb(4,4,10)'; c.fillRect(0, 0, M.W, M.H);
        c.globalCompositeOperation = 'destination-out';
        (n.rev || []).forEach(([x, y, r]) => { const g = c.createRadialGradient(x, y, r * .55, x, y, r); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 6.2832); c.fill(); });
        c.globalCompositeOperation = 'source-over';
    }
    let svNev = 0;
    const salvaNevoa = () => { clearTimeout(svNev); svNev = setTimeout(async () => { try { _tbOk(await API.sb.from('tab_salas').update({ nevoa: M.sala.nevoa }).eq('id', M.sala.id)); } catch (e) { console.error(e); } }, 400); };
    const pincel = (x, y, revelar) => {
        const n = M.sala.nevoa || (M.sala.nevoa = { on: true, rev: [] }); n.rev = n.rev || []; const r = M.sala.grade * 2.6;
        if (!n.on) { n.on = true; const cb = $$('tb-nv'); if (cb) cb.checked = true; }
        if (revelar) { const u = n.rev[n.rev.length - 1]; if (u && Math.hypot(u[0] - x, u[1] - y) < r * .3) return; n.rev.push([Math.round(x), Math.round(y), Math.round(r)]); if (n.rev.length > 700) n.rev.shift(); }
        else n.rev = n.rev.filter(c => Math.hypot(c[0] - x, c[1] - y) > r * .7);
        desenhaNevoa(); desenhaTokens(); salvaNevoa();
    };

    /* ---------- tokens ---------- */
    function desenhaTokens() {
        const ids = new Set();
        M.tokens.forEach(t => {
            ids.add(t.id);
            let el = tks.querySelector(`[data-id="${t.id}"]`);
            if (!el) { el = document.createElement('div'); el.className = 'tb-tk'; el.dataset.id = t.id; el.innerHTML = '<div class="im"></div><div class="nm"></div><div class="hp" style="display:none"><i></i></div>'; tks.append(el); ligaToken(el); }
            const p = M.vivo.get(t.id), x = p ? p[0] : t.x, y = p ? p[1] : t.y, tam = t.tam * M.sala.grade;
            el.style.cssText = `left:${x - tam / 2}px;top:${y - tam / 2}px;width:${tam}px;height:${tam}px;--c:${t.cor || _tbCor(t.dono || t.id)}`;
            el.classList.toggle('eu', pode(t)); el.classList.toggle('sel', M.sel === t.id); el.classList.toggle('ocu', !!t.oculto);
            el.style.display = (mestre || t.dono === M.meu || dentro(x, y)) ? '' : 'none';
            const im = el.firstChild; const u = _tbImg(t.img); im.style.backgroundImage = u ? `url('${u}')` : ''; im.textContent = u ? '' : (t.nome || '?').trim().slice(0, 1).toUpperCase(); im.style.fontSize = Math.max(14, tam * .4) + 'px';
            el.querySelector('.nm').textContent = t.nome;
            const hp = el.querySelector('.hp'); if (t.hpmax) { hp.style.display = ''; const f = Math.max(0, Math.min(1, (t.hp || 0) / t.hpmax)); hp.firstChild.style.width = f * 100 + '%'; hp.firstChild.style.background = f > .5 ? '#4caf50' : (f > .25 ? '#e0b030' : '#d04040'); } else hp.style.display = 'none';
        });
        [...tks.children].forEach(el => { if (!ids.has(el.dataset.id)) el.remove(); });
        lista(); painelSel();
    }
    function ligaToken(el) {
        el.addEventListener('pointerdown', e => {
            if (M.f !== 'mover') return;
            e.stopPropagation();
            const t = M.tokens.find(x => x.id === el.dataset.id); if (!t) return;
            M.sel = t.id; painelSel(); document.querySelectorAll('.tb-tk').forEach(x => x.classList.toggle('sel', x === el));
            if (!pode(t)) return;
            el.setPointerCapture(e.pointerId);
            const [mx, my] = mundoDe(e); M.arr = { id: t.id, dx: t.x - mx, dy: t.y - my, mov: false, ult: 0 }; el.classList.add('arr');
        });
        el.addEventListener('pointermove', e => {
            const a = M.arr; if (!a || a.id !== el.dataset.id) return;
            const [mx, my] = mundoDe(e), x = mx + a.dx, y = my + a.dy; a.mov = true; a.x = x; a.y = y; M.vivo.set(a.id, [x, y]);
            const t = M.tokens.find(k => k.id === a.id), tam = t.tam * M.sala.grade; el.style.left = x - tam / 2 + 'px'; el.style.top = y - tam / 2 + 'px';
            const ag = performance.now(); if (ag - a.ult > 60) { a.ult = ag; enviar('mv', { id: a.id, x, y }); }
        });
        const solta = async e => {
            const a = M.arr; if (!a || a.id !== el.dataset.id) return; M.arr = null; el.classList.remove('arr');
            if (!a.mov) { M.vivo.delete(a.id); return; }
            const t = M.tokens.find(k => k.id === a.id); let x = a.x, y = a.y;
            if (M.snap) { const g = M.sala.grade, pares = Math.round(t.tam) % 2 === 1 || t.tam < 1; const o = pares ? g / 2 : 0; x = Math.round((x - o) / g) * g + o; y = Math.round((y - o) / g) * g + o; }
            t.x = x; t.y = y; M.vivo.delete(a.id); enviar('mv', { id: a.id, x, y }); desenhaTokens();
            try { _tbOk(await API.sb.from('tab_tokens').update({ x, y }).eq('id', a.id)); } catch (er) { console.error(er); }
        };
        el.addEventListener('pointerup', solta); el.addEventListener('pointercancel', solta);
    }
    function lista() {
        const l = $$('tb-lista'); if (!l) return; l.innerHTML = '';
        M.tokens.forEach(t => {
            const b = document.createElement('button'); b.className = M.sel === t.id ? 'sel' : ''; const u = _tbImg(t.img);
            b.innerHTML = '<span class="bol"></span><span></span>'; b.firstChild.style.setProperty('--c', t.cor || _tbCor(t.dono || t.id)); if (u) b.firstChild.style.backgroundImage = `url('${u}')`;
            b.lastChild.textContent = t.nome + (t.oculto ? ' (oculto)' : '') + (t.hpmax ? ` · ${t.hp || 0}/${t.hpmax}` : '');
            b.onclick = () => { M.sel = t.id; const r = vp.getBoundingClientRect(); M.ox = r.width / 2 - t.x * M.s; M.oy = r.height / 2 - t.y * M.s; aplicar(); desenhaTokens(); };
            l.append(b);
        });
        if (!M.tokens.length) l.textContent = 'Ninguém na cena ainda.';
    }
    function painelSel() {
        const b = $$('tb-sel'); if (!b) return; const t = M.tokens.find(x => x.id === M.sel);
        if (!t) { b.style.display = 'none'; return; } b.style.display = '';
        const p = pode(t);
        if (b.dataset.id === t.id && b.dataset.hp === String(t.hp) + '|' + t.nome + t.tam + t.oculto + p) return;
        b.dataset.id = t.id; b.dataset.hp = String(t.hp) + '|' + t.nome + t.tam + t.oculto + p;
        b.innerHTML = `<h3></h3>${p ? `<label>Tamanho</label><select data-k="tam">${[['.5', 'Pequeno'], ['1', 'Médio'], ['2', 'Grande'], ['3', 'Enorme']].map(([v, n]) => `<option value="${v}" ${+v === +t.tam ? 'selected' : ''}>${n}</option>`).join('')}</select>
          <label>Vida (atual / máxima)</label><div style="display:flex;gap:4px"><button class="btn" data-hp="-1">−</button><input data-k="hp" type="number" value="${t.hp ?? ''}" style="flex:1"><input data-k="hpmax" type="number" value="${t.hpmax ?? ''}" style="flex:1"><button class="btn" data-hp="1">+</button></div>
          ${mestre ? `<label style="display:flex;gap:6px;align-items:center"><input data-k="oculto" type="checkbox" ${t.oculto ? 'checked' : ''} style="width:auto"> Oculto dos jogadores</label>` : ''}
          <p style="margin:8px 0 0"><button class="btn" data-del="1">Remover da cena</button></p>` : '<p><small>Você não controla este token.</small></p>'}`;
        b.querySelector('h3').textContent = t.nome;
        const salvar = async campos => { Object.assign(t, campos); desenhaTokens(); try { _tbOk(await API.sb.from('tab_tokens').update(campos).eq('id', t.id)); } catch (e) { alert(e.message); } };
        b.querySelectorAll('[data-k]').forEach(i => i.onchange = () => {
            const k = i.dataset.k; let v = i.type === 'checkbox' ? i.checked : (i.type === 'number' ? (i.value === '' ? null : Math.max(0, +i.value)) : +i.value);
            salvar({ [k]: v });
        });
        b.querySelectorAll('[data-hp]').forEach(x => x.onclick = () => { const v = Math.max(0, Math.min(t.hpmax || 9999, (t.hp || 0) + +x.dataset.hp)); salvar({ hp: v }); });
        const d = b.querySelector('[data-del]'); if (d) d.onclick = async () => { if (!confirm('Remover ' + t.nome + '?')) return; M.sel = null; try { _tbOk(await API.sb.from('tab_tokens').delete().eq('id', t.id)); } catch (e) { alert(e.message); } };
    }

    /* ---------- pan, zoom, ferramentas ---------- */
    let pan = null, reg = null, pin = false;
    vp.addEventListener('wheel', e => {
        e.preventDefault(); const r = vp.getBoundingClientRect(), px = e.clientX - r.left, py = e.clientY - r.top, f = e.deltaY < 0 ? 1.12 : 1 / 1.12, ns = Math.max(.08, Math.min(5, M.s * f));
        M.ox = px - (px - M.ox) * (ns / M.s); M.oy = py - (py - M.oy) * (ns / M.s); M.s = ns; aplicar();
    }, { passive: false });
    vp.addEventListener('pointerdown', e => {
        if (e.target.closest('.tb-tk') && M.f === 'mover') return;
        vp.setPointerCapture(e.pointerId);
        if (M.f === 'mover') { M.sel = null; desenhaTokens(); pan = { x: e.clientX, y: e.clientY, ox: M.ox, oy: M.oy }; }
        else if (M.f === 'regua') { reg = mundoDe(e); $$('tb-reg').style.display = ''; }
        else if (mestre) { pin = true; const [x, y] = mundoDe(e); pincel(x, y, M.f === 'revelar'); }
    });
    vp.addEventListener('pointermove', e => {
        if (pan) { M.ox = pan.ox + e.clientX - pan.x; M.oy = pan.oy + e.clientY - pan.y; aplicar(); }
        else if (reg) {
            const [x, y] = mundoDe(e), dx = x - reg[0], dy = y - reg[1], d = Math.hypot(dx, dy), r = $$('tb-reg'), l = r.firstChild, t = r.lastChild;
            l.style.left = reg[0] + 'px'; l.style.top = reg[1] - 1.5 / M.s + 'px'; l.style.width = d + 'px'; l.style.height = 3 / M.s + 'px'; l.style.transform = `rotate(${Math.atan2(dy, dx)}rad)`;
            t.style.left = (reg[0] + x) / 2 + 'px'; t.style.top = (reg[1] + y) / 2 + 'px'; t.style.transform = `translate(-50%,-140%) scale(${1 / M.s})`;
            const c = d / M.sala.grade; t.textContent = (Math.round(c * 10) / 10).toString().replace('.', ',') + ' casas';
        } else if (pin) { const [x, y] = mundoDe(e); pincel(x, y, M.f === 'revelar'); }
    });
    const fim = () => { pan = null; pin = false; if (reg) { reg = null; setTimeout(() => { const r = $$('tb-reg'); if (r && !reg) r.style.display = 'none'; }, 2500); } };
    vp.addEventListener('pointerup', fim); vp.addEventListener('pointercancel', fim);
    document.querySelectorAll('[data-f]').forEach(b => b.onclick = () => { M.f = b.dataset.f; document.querySelectorAll('[data-f]').forEach(x => x.classList.toggle('on', x === b)); vp.className = 'tb-vp ' + (M.f === 'revelar' || M.f === 'cobrir' ? 'nevoa' : (M.f === 'regua' ? 'regua' : '')); });
    $$('tb-g').onclick = e => { M.grade = !M.grade; e.currentTarget.classList.toggle('on', M.grade); desenhaGrade(); };
    $$('tb-s').onclick = e => { M.snap = !M.snap; e.currentTarget.classList.toggle('on', M.snap); };
    $$('tb-fit').onclick = ajustar;

    /* ---------- tempo real ---------- */
    const canal = API.sb.channel('tabuleiro-' + sala.id, { config: { broadcast: { self: false } } });
    const enviar = (ev, payload) => { try { canal.send({ type: 'broadcast', event: ev, payload }); } catch (e) { } };
    let rec = 0;
    const recarrega = () => { clearTimeout(rec); rec = setTimeout(async () => {
        if (M.arr) return recarrega();
        try {
            const s = _tbOk(await API.sb.from('tab_salas').select('*').eq('id', sala.id).maybeSingle());
            if (!s) { alert('Esta cena foi apagada.'); location.hash = '#/tabuleiro'; return; }
            const fundoMudou = s.fundo !== M.sala.fundo; M.sala = s;
            M.tokens = _tbOk(await API.sb.from('tab_tokens').select('*').eq('sala', sala.id));
            $$('tb-titulo').textContent = s.nome; M.vivo.clear();
            if (fundoMudou) carregaFundo(); else { desenhaGrade(); desenhaNevoa(); }
            const nv = $$('tb-nv'); if (nv) nv.checked = !!(s.nevoa && s.nevoa.on);
            desenhaTokens();
        } catch (e) { console.error(e); }
    }, 250); };
    canal.on('broadcast', { event: 'mv' }, ({ payload: p }) => { if (M.arr && M.arr.id === p.id) return; const t = M.tokens.find(x => x.id === p.id); if (!t) return; M.vivo.set(p.id, [p.x, p.y]); desenhaTokens(); });
    canal.on('broadcast', { event: 'dado' }, ({ payload: p }) => logaDado(p));
    ['tab_tokens', 'tab_salas'].forEach(tb => canal.on('postgres_changes', { event: '*', schema: 'public', table: tb }, () => recarrega()));
    canal.subscribe();

    /* ---------- dados ---------- */
    const logaDado = p => { const l = $$('tb-log'); if (!l) return; const d = document.createElement('div'); d.textContent = `${p.quem} rolou ${p.expr}: ${p.det} = ${p.total}`; l.prepend(d); };
    const rolar = txt => {
        const m = String(txt || '').replace(/\s/g, '').toLowerCase().match(/^(\d*)d(\d+)([+-]\d+)?$/); if (!m) { alert('Use o formato 2d6+3'); return; }
        const n = Math.min(50, +m[1] || 1), f = Math.min(1000, +m[2]), b = +(m[3] || 0); if (f < 2) return;
        const r = Array.from({ length: n }, () => 1 + Math.floor(Math.random() * f)), total = r.reduce((a, c) => a + c, 0) + b;
        const p = { quem: M.nomeMeu, expr: `${n}d${f}${b ? (b > 0 ? '+' : '') + b : ''}`, det: '[' + r.join(', ') + ']' + (b ? (b > 0 ? ' +' : ' ') + b : ''), total };
        logaDado(p); enviar('dado', p);
    };
    document.querySelectorAll('[data-d]').forEach(b => b.onclick = () => rolar(b.dataset.d));
    $$('tb-rol').onclick = () => { rolar($$('tb-dx').value); }; $$('tb-dx').onkeydown = e => { if (e.key === 'Enter') rolar(e.target.value); };

    /* ---------- adicionar ---------- */
    const centro = () => { const r = vp.getBoundingClientRect(); return [(r.width / 2 - M.ox) / M.s, (r.height / 2 - M.oy) / M.s]; };
    const inserir = async campos => {
        const [cx, cy] = centro(), g = M.sala.grade, x = Math.round(cx / g) * g + g / 2, y = Math.round(cy / g) * g + g / 2;
        try { const t = _tbOk(await API.sb.from('tab_tokens').insert({ sala: sala.id, x, y, ...campos }).select().single()); if (!M.tokens.some(k => k.id === t.id)) M.tokens.push(t); M.sel = t.id; desenhaTokens(); } catch (e) { alert(e.message); }
    };
    (async () => {
        let pjs = []; try { pjs = (await API.personagens()).filter(p => mestre || p.dono_id === M.meu); } catch (e) { }
        const sel = $$('tb-pj'); if (!sel) return; sel.append(new Option(pjs.length ? 'Escolha…' : 'Você não tem personagem', ''));
        pjs.forEach(p => sel.append(new Option(p.nome + (mestre && p.dono_id !== M.meu ? ' (' + perfil(p.dono_id).nome + ')' : ''), p.id)));
        $$('tb-addpj').onclick = () => { const p = pjs.find(x => x.id === sel.value); if (!p) return; inserir({ nome: p.nome, img: _tbImg(p.avatar), dono: p.dono_id, cor: _tbCor(p.dono_id) }); sel.value = ''; };
    })();
    if (mestre) {
        $$('tb-addnp').onclick = async () => {
            const nome = $$('tb-npn').value.trim() || 'Criatura', f = $$('tb-npf').files[0], hp = +$$('tb-nph').value || null, btn = $$('tb-addnp'); btn.disabled = true;
            try { const img = f ? await API.enviarImagem(f, 400) : null; await inserir({ nome, img, dono: M.meu, tam: +$$('tb-npt').value, hp, hpmax: hp, cor: '#c94a4a' }); $$('tb-npn').value = ''; $$('tb-npf').value = ''; $$('tb-nph').value = ''; } catch (e) { alert(e.message); }
            btn.disabled = false;
        };
        $$('tb-nv').checked = !!(sala.nevoa && sala.nevoa.on);
        $$('tb-nv').onchange = e => { M.sala.nevoa = Object.assign({ rev: [] }, M.sala.nevoa, { on: e.target.checked }); desenhaNevoa(); desenhaTokens(); salvaNevoa(); };
        $$('tb-nvc').onclick = () => { M.sala.nevoa = { on: true, rev: [] }; $$('tb-nv').checked = true; desenhaNevoa(); desenhaTokens(); salvaNevoa(); };
        $$('tb-nvr').onclick = () => { M.sala.nevoa = Object.assign({ rev: [] }, M.sala.nevoa, { on: false }); $$('tb-nv').checked = false; desenhaNevoa(); desenhaTokens(); salvaNevoa(); };
        $$('tb-cs').onclick = async () => {
            const m = $$('tb-cm'), f = $$('tb-cf').files[0]; m.textContent = 'Salvando…';
            try {
                const c = { nome: $$('tb-cn').value.trim() || 'Cena', grade: Math.max(20, Math.min(400, +$$('tb-cg').value || 70)) };
                if (f) c.fundo = await API.enviarImagem(f, 2400);
                _tbOk(await API.sb.from('tab_salas').update(c).eq('id', sala.id)); m.textContent = 'Salvo.'; $$('tb-cf').value = '';
            } catch (e) { m.textContent = 'Erro: ' + e.message; }
        };
    }

    /* ---------- saída ---------- */
    M.fim = () => { try { API.sb.removeChannel(canal); } catch (e) { } window.removeEventListener('hashchange', sai); window.removeEventListener('resize', rsz); if (TB.m === M) TB.m = null; };
    const rsz = () => { if (!M.arr) ajustar(); };
    const sai = () => { if (!location.hash.startsWith('#/tabuleiro/')) M.fim(); };
    window.addEventListener('hashchange', sai); window.addEventListener('resize', rsz);
    carregaFundo(); desenhaTokens();
}
