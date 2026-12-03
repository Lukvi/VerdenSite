/* =====================================================
   RELAÇÕES — quem conhece quem (personagens, facções, guildas, lugares)
   Todos veem; só o Mestre edita (arrastar, ligar, renomear, apagar).
   ===================================================== */
const REL_TIPOS = { personagem: ['Personagem', '#c9a24a'], faccao: ['Facção', '#b33a3a'], guilda: ['Guilda', '#4a78b8'], lugar: ['Lugar', '#4e8a52'] };
const REL = { dados: { nos: [], arestas: [] }, modo: '', origem: null };

function relSvg(edit) {
    const { nos, arestas } = REL.dados, por = new Map(nos.map(n => [n.id, n]));
    const linhas = arestas.map((a, i) => { const p = por.get(a.de), q = por.get(a.para); if (!p || !q) return '';
        const mx = (p.x + q.x) / 2, my = (p.y + q.y) / 2;
        return `<g class="rel-aresta" data-i="${i}"><line x1="${p.x}" y1="${p.y}" x2="${q.x}" y2="${q.y}"/>${a.rotulo ? `<text x="${mx}" y="${my - 5}" text-anchor="middle" ${edit ? `data-acao="rel-aresta" data-i="${i}"` : ''}>${esc(a.rotulo)}</text>` : (edit ? `<circle cx="${mx}" cy="${my}" r="6" data-acao="rel-aresta" data-i="${i}"/>` : '')}</g>`; }).join('');
    const bolas = nos.map(n => { const c = (REL_TIPOS[n.tipo] || REL_TIPOS.personagem)[1], sel = REL.origem === n.id;
        return `<g class="rel-no ${sel ? 'sel' : ''}" data-id="${esc(n.id)}" transform="translate(${n.x},${n.y})"><circle r="26" fill="${c}"/><text class="rel-letra" y="7" text-anchor="middle">${esc(String(n.nome).charAt(0).toUpperCase())}</text><text class="rel-nome" y="46" text-anchor="middle">${esc(n.nome)}</text></g>`; }).join('');
    return `<svg id="rel-svg" viewBox="0 0 1000 620" role="img" aria-label="Mapa de relações">${linhas}${bolas}</svg>`;
}
async function vRelacoes() {
    const mestre = ehMestre();
    try { REL.dados = await API.relacoes(); } catch (e) { REL.dados = { nos: [], arestas: [] }; }
    REL.modo = ''; REL.origem = null;
    const leg = Object.values(REL_TIPOS).map(([n, c]) => `<span class="rel-leg"><i style="background:${c}"></i>${n}</span>`).join('');
    const barra = mestre ? `<div class="barra-acoes"><button class="btn btn-peq" data-acao="rel-novo">+ Novo nó</button><button class="btn btn-peq" id="rel-ligar" data-acao="rel-ligar">Ligar dois nós</button><span class="dica">Arraste os nós para organizar. Toque no nome da linha para editar.</span></div>` : '';
    return { ativo: 'relacoes', html: `<div class="cab-vista"><div><h1>Relações</h1><p>Quem conhece quem em Verden.</p></div></div>${barra}
        <div class="rel-leg-box">${leg}</div>${!REL.dados.nos.length ? vazio('Nenhuma relação ainda', mestre ? 'Crie o primeiro nó para começar.' : 'O Mestre ainda não desenhou as relações.') : ''}
        <div class="rel-quadro papel" id="rel-quadro">${relSvg(mestre)}</div>`, depois: relLigar };
}
function relRedesenhar() { const q = $('#rel-quadro'); if (q) { q.innerHTML = relSvg(ehMestre()); relLigar(); } }
async function relSalvar() { try { await API.salvarRelacoes(REL.dados); } catch (e) { toast(e.message || 'Não consegui salvar', true); } }
function relLigar() {
    const svg = $('#rel-svg'); if (!svg) return; const mestre = ehMestre();
    const ponto = ev => { const r = svg.getBoundingClientRect(); return { x: Math.max(30, Math.min(970, (ev.clientX - r.left) / r.width * 1000)), y: Math.max(30, Math.min(580, (ev.clientY - r.top) / r.height * 620)) }; };
    svg.querySelectorAll('.rel-no').forEach(g => {
        let arrasta = false, mexeu = false;
        g.addEventListener('pointerdown', ev => { if (!mestre || REL.modo === 'ligar') return; arrasta = true; mexeu = false; g.setPointerCapture(ev.pointerId); });
        g.addEventListener('pointermove', ev => { if (!arrasta) return; mexeu = true; const p = ponto(ev), n = REL.dados.nos.find(x => x.id === g.dataset.id); n.x = Math.round(p.x); n.y = Math.round(p.y); g.setAttribute('transform', `translate(${n.x},${n.y})`);
            svg.querySelectorAll('.rel-aresta').forEach(l => { const a = REL.dados.arestas[+l.dataset.i], P = REL.dados.nos.find(x => x.id === a.de), Q = REL.dados.nos.find(x => x.id === a.para); if (!P || !Q) return; const ln = l.querySelector('line'); ln.setAttribute('x1', P.x); ln.setAttribute('y1', P.y); ln.setAttribute('x2', Q.x); ln.setAttribute('y2', Q.y); const t = l.querySelector('text,circle'); if (t) { if (t.tagName === 'text') { t.setAttribute('x', (P.x + Q.x) / 2); t.setAttribute('y', (P.y + Q.y) / 2 - 5); } else { t.setAttribute('cx', (P.x + Q.x) / 2); t.setAttribute('cy', (P.y + Q.y) / 2); } } }); });
        g.addEventListener('pointerup', async () => { if (!arrasta) return; arrasta = false; if (mexeu) await relSalvar(); else relClicar(g.dataset.id); });
        g.addEventListener('click', () => { if (REL.modo === 'ligar') relClicar(g.dataset.id); });
    });
}
function relClicar(id) {
    if (!ehMestre()) return;
    if (REL.modo === 'ligar') {
        if (!REL.origem) { REL.origem = id; toast('Agora toque no segundo nó.'); relRedesenhar(); return; }
        if (REL.origem === id) { REL.origem = null; relRedesenhar(); return; }
        const de = REL.origem; REL.origem = null; REL.modo = ''; const b = $('#rel-ligar'); if (b) b.classList.remove('btn-primario');
        abrirModal(`<h2>Nova ligação</h2><label>Como se relacionam<input id="rel-rot" maxlength="40" placeholder="Ex.: aliados, rivais, irmãos"></label><div class="modal-acoes"><button class="btn" data-acao="fechar-modal">Cancelar</button><button class="btn btn-primario" data-acao="rel-ligar-ok" data-de="${esc(de)}" data-para="${esc(id)}">Ligar</button></div>`); return;
    }
    const n = REL.dados.nos.find(x => x.id === id); if (!n) return;
    abrirModal(`<h2>Editar nó</h2><label>Nome<input id="rel-n" maxlength="40" value="${esc(n.nome)}"></label><label>Tipo<select id="rel-t">${Object.entries(REL_TIPOS).map(([k, v]) => `<option value="${k}" ${n.tipo === k ? 'selected' : ''}>${v[0]}</option>`).join('')}</select></label>
        <div class="modal-acoes"><button class="btn btn-perigo" data-acao="rel-no-apagar" data-id="${esc(id)}">Apagar</button><button class="btn" data-acao="fechar-modal">Cancelar</button><button class="btn btn-primario" data-acao="rel-no-salvar" data-id="${esc(id)}">Salvar</button></div>`);
}
Object.assign(ACOES_EDITOR, {
    'rel-novo'() { abrirModal(`<h2>Novo nó</h2><label>Nome<input id="rel-n" maxlength="40" placeholder="Nome do personagem, facção, guilda ou lugar"></label><label>Tipo<select id="rel-t">${Object.entries(REL_TIPOS).map(([k, v]) => `<option value="${k}">${v[0]}</option>`).join('')}</select></label><div class="modal-acoes"><button class="btn" data-acao="fechar-modal">Cancelar</button><button class="btn btn-primario" data-acao="rel-novo-ok">Criar</button></div>`); },
    async 'rel-novo-ok'() { const nome = $('#rel-n').value.trim(); if (!nome) return toast('Dê um nome ao nó.', true); const i = REL.dados.nos.length;
        REL.dados.nos.push({ id: 'n' + Date.now().toString(36), nome, tipo: $('#rel-t').value, x: 150 + (i * 140) % 700, y: 120 + Math.floor(i / 5) * 140 }); fecharModal(); await relSalvar(); await rotear(true); },
    'rel-ligar'(el) { REL.modo = REL.modo === 'ligar' ? '' : 'ligar'; REL.origem = null; el.classList.toggle('btn-primario', REL.modo === 'ligar'); if (REL.modo === 'ligar') toast('Toque no primeiro nó.'); relRedesenhar(); },
    async 'rel-ligar-ok'(el) { REL.dados.arestas.push({ de: el.dataset.de, para: el.dataset.para, rotulo: $('#rel-rot').value.trim() }); fecharModal(); await relSalvar(); relRedesenhar(); },
    async 'rel-no-salvar'(el) { const n = REL.dados.nos.find(x => x.id === el.dataset.id); n.nome = $('#rel-n').value.trim() || n.nome; n.tipo = $('#rel-t').value; fecharModal(); await relSalvar(); relRedesenhar(); },
    async 'rel-no-apagar'(el) { const id = el.dataset.id; REL.dados.nos = REL.dados.nos.filter(x => x.id !== id); REL.dados.arestas = REL.dados.arestas.filter(a => a.de !== id && a.para !== id); fecharModal(); await relSalvar(); await rotear(true); },
    'rel-aresta'(el) { const a = REL.dados.arestas[+el.dataset.i]; if (!a) return; abrirModal(`<h2>Editar ligação</h2><label>Como se relacionam<input id="rel-rot" maxlength="40" value="${esc(a.rotulo || '')}"></label><div class="modal-acoes"><button class="btn btn-perigo" data-acao="rel-aresta-apagar" data-i="${esc(el.dataset.i)}">Apagar</button><button class="btn" data-acao="fechar-modal">Cancelar</button><button class="btn btn-primario" data-acao="rel-aresta-salvar" data-i="${esc(el.dataset.i)}">Salvar</button></div>`); },
    async 'rel-aresta-salvar'(el) { REL.dados.arestas[+el.dataset.i].rotulo = $('#rel-rot').value.trim(); fecharModal(); await relSalvar(); relRedesenhar(); },
    async 'rel-aresta-apagar'(el) { REL.dados.arestas.splice(+el.dataset.i, 1); fecharModal(); await relSalvar(); relRedesenhar(); },
});
