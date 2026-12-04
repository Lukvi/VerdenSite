/* =====================================================
   EXTRAS 6 — histórico de versões, links automáticos com cartão, início (ordem + blocos),
   galeria (álbuns + visualizador), avisos (agrupados + preferências)
   ===================================================== */

/* ---------- Histórico de versões ---------- */
function textoVersao(titulo, blocos) {
    const l = [String(titulo || '')]; (blocos || []).forEach(b => { if (b.titulo) l.push('# ' + b.titulo); if (b.texto) String(b.texto).split('\n').forEach(x => l.push(x)); if (b.legenda) l.push('(legenda) ' + b.legenda); if (b.url) l.push('[' + b.tipo + '] ' + b.url); if (b.urls) l.push('[galeria] ' + b.urls.length + ' imagens'); if (b.autor) l.push('— ' + b.autor); });
    return l.filter(x => x !== '');
}
function diffLinhas(a, b) {
    const n = a.length, m = b.length, t = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
    for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) t[i][j] = a[i] === b[j] ? t[i + 1][j + 1] + 1 : Math.max(t[i + 1][j], t[i][j + 1]);
    const out = []; let i = 0, j = 0;
    while (i < n && j < m) { if (a[i] === b[j]) { out.push(['=', a[i]]); i++; j++; } else if (t[i + 1][j] >= t[i][j + 1]) { out.push(['-', a[i++]]); } else { out.push(['+', b[j++]]); } }
    while (i < n) out.push(['-', a[i++]]); while (j < m) out.push(['+', b[j++]]); return out;
}
(function () {
    const _v = vPost;
    vPost = async function (id) { const r = await _v.apply(this, arguments);
        if (r && r.html && S._post && S._post.id === id && podeMexer(S._post.post.autor_id)) r.html = r.html.replace('<button class="btn" data-acao="copiar-link">Copiar link</button>', `<button class="btn" data-acao="versoes-abrir" data-id="${esc(id)}">Histórico</button><button class="btn" data-acao="copiar-link">Copiar link</button>`);
        return r; };
})();
Object.assign(ACOES_EDITOR, {
    async 'versoes-abrir'(el) {
        const id = el.dataset.id, vs = await API.versoesPost(id);
        abrirModal(`<h2>Histórico de versões</h2>${vs.length ? `<p class="dica">Cada vez que o texto muda, a versão anterior fica guardada (até 30).</p><ul class="ver-lista">${vs.map(v => `<li><span>${quando(v.criado)}${v.autor_id && S.perfis.get(v.autor_id) ? ` · editado por ${esc(perfil(v.autor_id).nome)}` : ''}<small>${esc(v.titulo || 'Sem título')}</small></span><span><button class="btn btn-peq" data-acao="versao-ver" data-id="${esc(id)}" data-v="${esc(v.id)}">Comparar</button><button class="btn btn-peq" data-acao="versao-voltar" data-v="${esc(v.id)}">Restaurar</button></span></li>`).join('')}</ul><div id="ver-diff"></div>` : '<p class="dica">Este texto ainda não foi editado, então não há versões anteriores.</p>'}
            <div class="modal-acoes"><button class="btn" data-acao="fechar-modal">Fechar</button></div>`);
    },
    async 'versao-ver'(el) {
        const [atual, vs] = await Promise.all([API.post(el.dataset.id), API.versoesPost(el.dataset.id)]), v = vs.find(x => x.id === el.dataset.v); if (!v || !atual) return;
        const df = diffLinhas(textoVersao(v.titulo, v.blocos), textoVersao(atual.titulo, atual.blocos));
        $('#ver-diff').innerHTML = `<h3>Antiga → atual</h3><div class="ver-diff">${df.length ? df.map(([t, x]) => `<div class="d${t === '+' ? 'a' : t === '-' ? 'r' : 'i'}"><b>${t === '=' ? '' : t}</b>${esc(x)}</div>`).join('') : '<p class="dica">Sem diferenças.</p>'}</div><p class="dica">Verde: entrou depois. Vermelho: estava na versão antiga e saiu.</p>`;
    },
    async 'versao-voltar'(el) { if (!await confirmar('Restaurar esta versão?', 'O texto atual vira uma versão anterior, então nada se perde.', 'Restaurar')) return; await API.restaurarVersao(el.dataset.v); fecharModal(); toast('Versão restaurada.'); await rotear(true); },
});

/* ---------- Links automáticos + cartão ao passar o mouse ---------- */
const _alCache = { t: 0, itens: [] };
async function alIndice() {
    if (Date.now() - _alCache.t < 20000 && _alCache.itens.length) return _alCache.itens;
    const itens = [];
    try { const w = await carregarWiki(); w.posts.filter(p => p.tipo === 'verbete').forEach(p => itens.push({ nome: p.titulo, href: '#/post/' + p.id, tipo: 'Verbete', desc: (meta(p).resumo || (((p.blocos || []).find(b => b.tipo === 'texto') || {}).texto) || '').replace(/[#*_\[\]>`]/g, '').slice(0, 160), img: p.capa })); } catch (e) { }
    try { (await API.npcs()).forEach(n => itens.push({ nome: n.nome, href: '#/npcs/' + n.id, tipo: 'NPC', desc: n.resumo || '', img: n.retrato })); } catch (e) { }
    _alCache.t = Date.now(); _alCache.itens = itens.filter(i => String(i.nome || '').trim().length >= 3).sort((a, b) => b.nome.length - a.nome.length); return _alCache.itens;
}
async function autoLigar() {
    const alvos = [...document.querySelectorAll('#vista .bloco')]; if (!alvos.length) return;
    const itens = await alIndice(), aqui = (S._post && S._post.post && S._post.post.titulo) || ''; const lista = itens.filter(i => normWiki(i.nome) !== normWiki(aqui)); if (!lista.length) return;
    const esc_ = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), re = new RegExp('(?<![\\p{L}\\p{N}])(' + lista.map(i => esc_(i.nome)).join('|') + ')(?![\\p{L}\\p{N}])', 'giu'), usados = new Set(); let total = 0;
    alvos.forEach(raiz => { const w = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT, { acceptNode: n => n.parentElement && !n.parentElement.closest('a,button,textarea,input,code,pre,h1,h2,h3,.autolink,.b-doc .assina,figcaption') && n.nodeValue.trim().length > 2 ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT }), nos = [];
        while (w.nextNode()) nos.push(w.currentNode);
        nos.forEach(no => { if (total >= 60) return; const txt = no.nodeValue; re.lastIndex = 0; let ult = 0, m, frag = null;
            while ((m = re.exec(txt)) && total < 60) { const it = lista.find(i => normWiki(i.nome) === normWiki(m[1])); if (!it || usados.has(it.href)) continue; usados.add(it.href); total++;
                frag = frag || document.createDocumentFragment(); frag.appendChild(document.createTextNode(txt.slice(ult, m.index)));
                const a = document.createElement('a'); a.className = 'autolink'; a.href = it.href; a.textContent = m[1]; a.dataset.al = lista.indexOf(it); frag.appendChild(a); ult = m.index + m[1].length; }
            if (frag) { frag.appendChild(document.createTextNode(txt.slice(ult))); no.parentNode.replaceChild(frag, no); } }); });
}
let _alCartao = null;
function alFechar() { if (_alCartao) { _alCartao.remove(); _alCartao = null; } }
document.addEventListener('mouseover', ev => { const a = ev.target.closest && ev.target.closest('a.autolink'); if (!a) return; const it = _alCache.itens[+a.dataset.al]; if (!it) return; alFechar();
    const c = document.createElement('div'); c.className = 'al-cartao papel'; c.innerHTML = `${urlSegura(it.img) ? `<div class="al-img" ${bg(it.img)}></div>` : ''}<div><b>${esc(it.nome)}</b><small>${esc(it.tipo)}</small>${it.desc ? `<p>${esc(it.desc)}</p>` : ''}</div>`;
    document.body.appendChild(c); const r = a.getBoundingClientRect(); c.style.left = Math.max(8, Math.min(innerWidth - c.offsetWidth - 8, r.left)) + 'px'; c.style.top = (r.bottom + 8 + c.offsetHeight > innerHeight ? Math.max(8, r.top - c.offsetHeight - 8) : r.bottom + 8) + 'px'; _alCartao = c; });
document.addEventListener('mouseout', ev => { if (ev.target.closest && ev.target.closest('a.autolink')) alFechar(); });
document.addEventListener('click', alFechar, true);

/* ---------- Início: ordem e blocos novos ---------- */
INICIO_BLOCOS.push(['proxima', 'Próxima sessão (lateral)'], ['saldo', 'Seu saldo (lateral)']);
const INI_ORDEM = [['proxima', 'Próxima sessão', 'Próxima sessão'], ['saldo', 'Seu saldo', 'Seu saldo'], ['checkin', 'Presença diária', 'Presença diária'], ['missoes', 'Missões em aberto', 'Missões em aberto'], ['personagens', 'Personagens recentes', 'Personagens recentes'], ['rascunhos', 'Seus rascunhos', 'Seus rascunhos'], ['tags', 'Tags', 'Tags']];
const iniOrdem = () => { let o = []; try { o = JSON.parse(localStorage.getItem('verden_ini_ordem') || '[]') || []; } catch (e) { } const ks = INI_ORDEM.map(x => x[0]); return [...o.filter(k => ks.includes(k)), ...ks.filter(k => !o.includes(k))]; };
async function iniAjustar() {
    const q = document.querySelector('#vista .quadro'); if (!q) return;
    if (inicioOn('proxima') && !q.querySelector('[data-ini="proxima"]')) { try { const ss = (await API.sessoes()).filter(s => new Date(s.quando) > Date.now()).sort((a, b) => a.quando.localeCompare(b.quando)), s = ss[0];
        const d = document.createElement('div'); d.className = 'quadro-bloco'; d.dataset.ini = 'proxima'; d.innerHTML = `<h3>Próxima sessão</h3>${s ? `<p style="margin:0"><b>${esc(s.titulo)}</b><br><small>${new Date(s.quando).toLocaleString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })}</small></p><a class="btn btn-peq" style="margin-top:8px" href="#/agenda">Ver agenda</a>` : '<p class="dica" style="margin:0">Nenhuma sessão marcada.</p>'}`; q.appendChild(d); } catch (e) { } }
    if (inicioOn('saldo') && !q.querySelector('[data-ini="saldo"]') && API.modo === 'real') { try { const sd = await meuSaldo(); if (sd != null) { const d = document.createElement('div'); d.className = 'quadro-bloco'; d.dataset.ini = 'saldo'; d.innerHTML = `<h3>Seu saldo</h3><p style="margin:0;font-size:1.3rem"><b>${monters(sd)}</b></p><a class="btn btn-peq" style="margin-top:8px" href="#/loja">Ir à loja</a>`; q.appendChild(d); } } catch (e) { } }
    const ord = iniOrdem(); const chave = b => { const h = (b.querySelector('h3') || {}).textContent || ''; const f = INI_ORDEM.find(x => h.trim().startsWith(x[1])); return f ? f[0] : null; };
    [...q.children].map(b => [chave(b), b]).filter(x => x[0]).sort((x, y) => ord.indexOf(x[0]) - ord.indexOf(y[0])).forEach(x => q.appendChild(x[1]));
}
Object.assign(ACOES_EDITOR, { 'ini-mover'(el) { const o = iniOrdem(), i = o.indexOf(el.dataset.k), j = i + (+el.dataset.d); if (i < 0 || j < 0 || j >= o.length) return; [o[i], o[j]] = [o[j], o[i]]; try { localStorage.setItem('verden_ini_ordem', JSON.stringify(o)); } catch (e) { } rotear(true); } });

/* ---------- Galeria: álbuns por tag + visualizador ---------- */
(function () {
    const _v = vGaleria; vGaleria = async function () { const r = await _v.apply(this, arguments); if (!r || !/galeria-grade/.test(r.html)) return r;
        const w = await carregarWiki(), mapa = new Map(w.posts.filter(p => p.tipo === 'arte').map(p => [p.id, p.tags || []])), tags = new Set(); mapa.forEach(t => t.forEach(x => tags.add(x)));
        r.html = r.html.replace(/<figure class="g-item">([\s\S]*?href="#\/post\/([^"]+)")/g, (m, resto, id) => `<figure class="g-item" data-tags="${esc((mapa.get(id) || []).join('|'))}">${resto}`);
        if (tags.size) r.html = r.html.replace('<div class="galeria-grade">', `<div class="filtros" id="gal-albuns"><button class="filtro on" data-acao="gal-album" data-t="">Todos</button>${[...tags].sort().map(t => `<button class="filtro" data-acao="gal-album" data-t="${esc(t)}">${esc(t)}</button>`).join('')}</div><div class="galeria-grade">`);
        return r; }; })();
Object.assign(ACOES_EDITOR, { 'gal-album'(el) { const t = el.dataset.t; document.querySelectorAll('#gal-albuns .filtro').forEach(b => b.classList.toggle('on', b === el)); document.querySelectorAll('.galeria-grade .g-item').forEach(f => { f.hidden = !!t && !(f.dataset.tags || '').split('|').includes(t); }); } });
const LB = { lista: [], i: 0, z: 1, x: 0, y: 0 };
function lbAbrir(el) {
    const raiz = el.closest('.galeria-grade,.b-galeria') || document.getElementById('vista') || document, imgs = [...raiz.querySelectorAll('img[data-acao="ampliar"]')].filter(i => !i.closest('[hidden]'));
    LB.lista = imgs.map(i => ({ src: i.src, leg: (i.closest('figure') && i.closest('figure').querySelector('figcaption') || {}).textContent || i.alt || '' })); LB.i = Math.max(0, imgs.indexOf(el)); if (!LB.lista.length) LB.lista = [{ src: el.src, leg: el.alt || '' }];
    let d = document.getElementById('lb2'); if (!d) { d = document.createElement('div'); d.id = 'lb2'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-label', 'Imagem ampliada'); document.body.appendChild(d); }
    d.innerHTML = '<button class="lb2-x" data-lb="x" aria-label="Fechar">✕</button><button class="lb2-n lb2-p" data-lb="p" aria-label="Anterior">‹</button><img alt=""><button class="lb2-n lb2-s" data-lb="n" aria-label="Próxima">›</button><div class="lb2-leg"></div><div class="lb2-barra"><button data-lb="-">−</button><button data-lb="0">100%</button><button data-lb="+">＋</button></div>'; d.hidden = false; lbMostrar(); }
function lbMostrar() { const d = document.getElementById('lb2'); if (!d) return; const it = LB.lista[LB.i]; LB.z = 1; LB.x = LB.y = 0; const im = d.querySelector('img'); im.src = it.src; lbAplicar();
    d.querySelector('.lb2-leg').textContent = (it.leg ? it.leg + ' · ' : '') + (LB.i + 1) + ' / ' + LB.lista.length; d.querySelector('.lb2-p').hidden = d.querySelector('.lb2-s').hidden = LB.lista.length < 2; }
function lbAplicar() { const im = document.querySelector('#lb2 img'); if (im) im.style.transform = `translate(${LB.x}px,${LB.y}px) scale(${LB.z})`; }
function lbIr(d) { LB.i = (LB.i + d + LB.lista.length) % LB.lista.length; lbMostrar(); }
function lbFechar() { const d = document.getElementById('lb2'); if (d) { d.hidden = true; d.innerHTML = ''; } }
ACOES.ampliar = lbAbrir;
document.addEventListener('click', ev => { const b = ev.target.closest && ev.target.closest('[data-lb]'); const d = document.getElementById('lb2'); if (!d || d.hidden) return;
    if (b) { const k = b.dataset.lb; if (k === 'x') lbFechar(); else if (k === 'p') lbIr(-1); else if (k === 'n') lbIr(1); else if (k === '+') { LB.z = Math.min(5, LB.z + .5); lbAplicar(); } else if (k === '-') { LB.z = Math.max(1, LB.z - .5); if (LB.z === 1) LB.x = LB.y = 0; lbAplicar(); } else { LB.z = 1; LB.x = LB.y = 0; lbAplicar(); } return; }
    if (ev.target === d) lbFechar(); }, true);
document.addEventListener('keydown', ev => { const d = document.getElementById('lb2'); if (!d || d.hidden) return; if (ev.key === 'Escape') lbFechar(); else if (ev.key === 'ArrowLeft') lbIr(-1); else if (ev.key === 'ArrowRight') lbIr(1); else if (ev.key === '+') { LB.z = Math.min(5, LB.z + .5); lbAplicar(); } else if (ev.key === '-') { LB.z = Math.max(1, LB.z - .5); lbAplicar(); } });
document.addEventListener('wheel', ev => { const d = document.getElementById('lb2'); if (!d || d.hidden) return; ev.preventDefault(); LB.z = Math.max(1, Math.min(5, LB.z + (ev.deltaY < 0 ? .3 : -.3))); if (LB.z === 1) LB.x = LB.y = 0; lbAplicar(); }, { passive: false });
document.addEventListener('dblclick', ev => { const d = document.getElementById('lb2'); if (!d || d.hidden || ev.target.tagName !== 'IMG') return; LB.z = LB.z > 1 ? 1 : 2.5; if (LB.z === 1) LB.x = LB.y = 0; lbAplicar(); });
(function () { let ini = null, tocs = new Map(), dist0 = 0, z0 = 1;
    document.addEventListener('pointerdown', ev => { const d = document.getElementById('lb2'); if (!d || d.hidden || ev.target.tagName !== 'IMG') return; tocs.set(ev.pointerId, [ev.clientX, ev.clientY]); ini = { x: ev.clientX, y: ev.clientY, ox: LB.x, oy: LB.y }; if (tocs.size === 2) { const [a, b] = [...tocs.values()]; dist0 = Math.hypot(a[0] - b[0], a[1] - b[1]); z0 = LB.z; } });
    document.addEventListener('pointermove', ev => { if (!tocs.has(ev.pointerId)) return; tocs.set(ev.pointerId, [ev.clientX, ev.clientY]); if (tocs.size === 2) { const [a, b] = [...tocs.values()]; LB.z = Math.max(1, Math.min(5, z0 * Math.hypot(a[0] - b[0], a[1] - b[1]) / dist0)); lbAplicar(); } else if (ini && LB.z > 1) { LB.x = ini.ox + ev.clientX - ini.x; LB.y = ini.oy + ev.clientY - ini.y; lbAplicar(); } });
    const fim = ev => { if (!tocs.has(ev.pointerId)) return; const [x0] = [ini && ini.x]; tocs.delete(ev.pointerId); if (!tocs.size && ini && LB.z === 1 && LB.lista.length > 1) { const dx = ev.clientX - ini.x; if (Math.abs(dx) > 60 && Math.abs(ev.clientY - ini.y) < 80) lbIr(dx < 0 ? 1 : -1); } if (!tocs.size) ini = null; };
    document.addEventListener('pointerup', fim); document.addEventListener('pointercancel', fim); })();

/* ---------- Avisos: agrupados + filtro por tipo ---------- */
const AVISO_TIPOS = [['reacao', 'Reações aos meus posts'], ['comentario', 'Comentários nos meus posts'], ['resposta', 'Respostas aos meus comentários'], ['seguiu', 'Novos seguidores'], ['recado', 'Recados no perfil'], ['mencao', 'Menções'], ['honra', 'Honra e reputação'], ['lance', 'Leilão (lances e vendas)']];
(function () {
    const _n = API.notificacoes.bind(API);
    API.notificacoes = async function () { const [lista, pr] = await Promise.all([_n(), API.prefsAvisos().catch(() => ({ tipos_off: [] }))]), off = new Set(pr.tipos_off || []);
        const vis = lista.filter(n => !off.has(n.tipo)), grupos = new Map(), saida = [];
        vis.forEach(n => { if ((n.tipo === 'reacao' || n.tipo === 'comentario') && n.post_id) { const k = n.tipo + ':' + n.post_id; if (grupos.has(k)) { const g = grupos.get(k); g.n++; g.lida = g.lida && n.lida; g.quem.add(n.de_id); return; } const g = Object.assign({}, n, { n: 1, quem: new Set([n.de_id]) }); grupos.set(k, g); saida.push(g); } else saida.push(n); });
        return saida.map(g => { if (!g.n || g.n < 2) return g; const outros = g.quem.size - 1; return Object.assign({}, g, { texto: outros > 0 ? `e mais ${outros} ${outros > 1 ? 'pessoas' : 'pessoa'} ${g.tipo === 'reacao' ? 'reagiram ao seu post' : 'comentaram no seu post'}` : (g.tipo === 'reacao' ? `reagiu ${g.n} vezes ao seu post` : `comentou ${g.n} vezes no seu post`) }); }); };
})();
Object.assign(ACOES_EDITOR, {
    async 'prefs-salvar'() { const off = [...document.querySelectorAll('[data-pref-tipo]')].filter(c => !c.checked).map(c => c.dataset.prefTipo), ini = $('#pf-ini').value, fim = $('#pf-fim').value;
        await API.salvarPrefsAvisos({ tipos_off: off, sil_ini: ini === '' ? null : +ini, sil_fim: fim === '' ? null : +fim, tz_min: -new Date().getTimezoneOffset() }); toast('Preferências de avisos salvas.'); },
});
(function () {
    const _v = vConfig; vConfig = async function () { const r = await _v.apply(this, arguments), pr = await API.prefsAvisos().catch(() => ({ tipos_off: [], sil_ini: null, sil_fim: null })), off = new Set(pr.tipos_off || []);
        const horas = sel => `<option value="">—</option>${Array.from({ length: 24 }, (_, h) => `<option value="${h}" ${sel === h ? 'selected' : ''}>${String(h).padStart(2, '0')}:00</option>`).join('')}`;
        const mover = INI_ORDEM.map(([k, n], _i) => ''), ord = iniOrdem();
        r.html += `<section class="cfg-sec"><h2>Quais avisos receber</h2><p class="dica">Desmarque o que você não quer ver no sino nem no celular. Reações e comentários no mesmo post chegam juntos.</p><div class="cfg-blocos">${AVISO_TIPOS.map(([k, n]) => `<label class="cfg-bloco"><input type="checkbox" data-pref-tipo="${k}" ${off.has(k) ? '' : 'checked'}> ${esc(n)}</label>`).join('')}</div>
            <div class="campo"><label for="pf-ini">Silêncio no celular: de</label><select id="pf-ini">${horas(pr.sil_ini)}</select></div><div class="campo"><label for="pf-fim">até</label><select id="pf-fim">${horas(pr.sil_fim)}</select></div>
            <div class="barra-acoes"><button class="btn btn-primario" data-acao="prefs-salvar">Salvar preferências</button></div></section>
            <section class="cfg-sec"><h2>Ordem da barra lateral do Início</h2><p class="dica">Suba ou desça os blocos que aparecem ao lado do mural.</p><ul class="ini-ordem">${ord.map((k, i) => `<li><span>${esc(INI_ORDEM.find(x => x[0] === k)[1])}</span><span><button class="btn btn-peq" data-acao="ini-mover" data-k="${k}" data-d="-1" ${i === 0 ? 'disabled' : ''} aria-label="Subir">↑</button><button class="btn btn-peq" data-acao="ini-mover" data-k="${k}" data-d="1" ${i === ord.length - 1 ? 'disabled' : ''} aria-label="Descer">↓</button></span></li>`).join('')}</ul></section>`; return r; }; })();

/* ---------- após cada pintura ---------- */
(function () {
    const _p = pintar; pintar = function () { _p.apply(this, arguments); setTimeout(() => { try { autoLigar(); iniAjustar(); } catch (e) { } }, 60); };
})();
