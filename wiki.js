/* ==========================================================
   VERDEN AF — enciclopédia, crônicas e biblioteca de sistemas
   (usa o mesmo banco dos posts: o que muda fica em post.meta)
   ========================================================== */
'use strict';

const CATEGORIAS = {
    npc: { nome: 'Personagem (NPC)', gl: '♟', campos: ['Raça', 'Idade', 'Origem', 'Afiliação', 'Ocupação', 'Situação'] },
    local: { nome: 'Local', gl: '⌂', campos: ['Região', 'Governante', 'População', 'Clima', 'Fundação'] },
    faccao: { nome: 'Facção', gl: '⚑', campos: ['Líder', 'Sede', 'Fundação', 'Objetivo', 'Símbolo'] },
    item: { nome: 'Item', gl: '⚗', campos: ['Tipo', 'Raridade', 'Origem', 'Portador atual', 'Efeito'] },
    criatura: { nome: 'Criatura', gl: '☠', campos: ['Tipo', 'Habitat', 'Perigo', 'Fraqueza'] },
    evento: { nome: 'Evento', gl: '⌛', campos: ['Data', 'Local', 'Envolvidos', 'Consequência'] },
    religiao: { nome: 'Religião', gl: '☥', campos: ['Divindade', 'Símbolo', 'Domínios', 'Sede'] }
};
const STATUS_SIS = { oficial: 'Oficial', homebrew: 'Homebrew', proposta: 'Proposta' };

const desesc = s => String(s).replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
const normWiki = s => String(s || '').trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

/* ---------- Índice de verbetes e links [[assim]] ---------- */
function linkWiki(alvo, rotuloEsc) {
    const v = S.wiki && S.wiki.idx.get(normWiki(alvo));
    if (v) return `<a class="wiki-link" href="#/post/${esc(v.id)}">${rotuloEsc}</a>`;
    return `<a class="wiki-falta" href="#/novo/verbete/${encodeURIComponent(alvo)}" title="Esse verbete ainda não existe. Clique para criar.">${rotuloEsc}</a>`;
}
async function carregarWiki(forcar) {
    if (!forcar && S.wiki && Date.now() - S.wiki.t < 15000) return S.wiki;
    const posts = (await API.posts()).filter(p => !p.rascunho);
    const idx = new Map(), back = new Map();
    posts.filter(p => p.tipo === 'verbete').forEach(p => idx.set(normWiki(p.titulo), p));
    const re = /\[\[([^\]|]{1,80})(?:\|[^\]]{0,80})?\]\]/g;
    posts.forEach(p => {
        const txt = (p.blocos || []).map(b => b.texto || '').join('\n');
        const vistos = new Set(); let m;
        while ((m = re.exec(txt))) {
            const v = idx.get(normWiki(m[1]));
            if (v && v.id !== p.id && !vistos.has(v.id)) { vistos.add(v.id); if (!back.has(v.id)) back.set(v.id, []); back.get(v.id).push(p); }
        }
    });
    S.wiki = { t: Date.now(), posts, idx, back };
    return S.wiki;
}

/* ---------- Ajudantes ---------- */
const meta = p => p.meta || {};
function dataBonita(iso) {
    if (!iso) return '';
    const d = new Date(iso + 'T12:00:00'); return isNaN(d) ? '' : d.toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' });
}
function situacaoSis(p) { return STATUS_SIS[meta(p).situacao] ? meta(p).situacao : 'homebrew'; }
function etiquetaMeta(p) {
    const m = meta(p);
    if (p.tipo === 'relato' && m.sessao) return `<span class="etq">Sessão ${esc(m.sessao)}</span>`;
    if (p.tipo === 'verbete' && CATEGORIAS[m.categoria]) return `<span class="etq">${CATEGORIAS[m.categoria].gl} ${esc(CATEGORIAS[m.categoria].nome)}</span>`;
    if (p.tipo === 'sistema') return `<span class="etq etq-${situacaoSis(p)}">${esc(STATUS_SIS[situacaoSis(p)])}${m.versao ? ' · v' + esc(m.versao) : ''}</span>`;
    return '';
}
function migalhasPost(post) {
    const m = meta(post);
    if (post.tipo === 'verbete') {
        const c = CATEGORIAS[m.categoria];
        return `<a href="#/">Início</a> / <a href="#/wiki">Enciclopédia</a>${c ? ` / <a href="#/wiki/${esc(m.categoria)}">${esc(c.nome)}</a>` : ''}`;
    }
    if (post.tipo === 'relato') return '<a href="#/">Início</a> / <a href="#/cronicas">Crônicas</a>';
    if (post.tipo === 'mapa') return '<a href="#/">Início</a> / <a href="#/mapa">Mapa</a>';
    if (post.tipo === 'arte') return '<a href="#/">Início</a> / <a href="#/galeria">Galeria</a>';
    if (post.tipo === 'sistema') return '<a href="#/">Início</a> / <a href="#/sistemas">Sistemas</a>';
    return `<a href="#/">Início</a> / ${esc(TIPOS[post.tipo] ? TIPOS[post.tipo].nome : 'Post')}`;
}
function ativoPost(post) { return { verbete: 'wiki', relato: 'cronicas', sistema: 'sistemas', mapa: 'mapa', arte: 'galeria' }[post.tipo] || 'mural'; }

/* ---------- Dentro de um post ---------- */
function metaPost(post) {
    const m = meta(post);
    if (post.tipo === 'verbete') {
        const c = CATEGORIAS[m.categoria];
        const campos = Object.entries(m.campos || {}).filter(([, v]) => String(v || '').trim());
        return `<aside class="infobox" aria-label="Ficha do verbete"><div class="ib-cab">${c ? c.gl + ' ' + esc(c.nome) : 'Verbete'}</div>
            ${campos.length ? `<dl>${campos.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl>` : '<p class="dica" style="padding:10px 12px">Sem dados na ficha.</p>'}</aside>
            ${m.resumo ? `<p class="wiki-lead">${esc(m.resumo)}</p>` : ''}`;
    }
    if (post.tipo === 'relato') {
        const ps = (m.participantes || []).map(id => perfil(id));
        const pend = (m.pendencias || []).filter(Boolean);
        return `<div class="sessao-barra">${m.sessao ? `<span><b>Sessão ${esc(m.sessao)}</b></span>` : ''}${m.data ? `<span>${esc(dataBonita(m.data))}</span>` : ''}
            ${ps.length ? `<span class="sessao-quem">${ps.map(p => `<a href="#/perfil/${esc(p.id)}" title="${esc(p.nome)}">${avatarHtml(p, 'av-pp')}</a>`).join('')}</span>` : ''}</div>
            ${pend.length ? `<div class="pend"><h3>Pendências</h3><ul>${pend.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>` : ''}`;
    }
    if (post.tipo === 'mapa') return mapaHtml(post);
    if (post.tipo === 'sistema') {
        return `<div class="sessao-barra"><span class="etq etq-${situacaoSis(post)}">${esc(STATUS_SIS[situacaoSis(post)])}</span>${m.versao ? `<span>Versão ${esc(m.versao)}</span>` : ''}</div>`;
    }
    return '';
}
function mencoesHtml(post) {
    if (post.tipo !== 'verbete' || !S.wiki) return '';
    const l = S.wiki.back.get(post.id) || [];
    if (!l.length) return '';
    return `<section class="mencoes"><h2>Mencionado em · ${l.length}</h2><ul>${l.map(p => `<li><a href="#/post/${esc(p.id)}">${esc(p.titulo)}</a> <small>${esc(TIPOS[p.tipo] ? TIPOS[p.tipo].nome : '')}</small></li>`).join('')}</ul></section>`;
}

/* ---------- Enciclopédia ---------- */
function cartaoWiki(p) {
    const m = meta(p);
    const resumo = m.resumo || (p.tipo === 'sistema' ? '' : '');
    const t = (p.blocos || []).find(b => b.tipo === 'texto' && (b.texto || '').trim());
    const txt = resumo || (t ? textoPuro(t.texto).slice(0, 150) : '');
    return `<a class="wiki-card papel" href="#/post/${esc(p.id)}" data-busca="${esc(normWiki([p.titulo, txt, (p.tags || []).join(' ')].join(' ')))}">
        ${p.capa ? `<div class="capa" ${bg(p.capa)}></div>` : ''}
        <div class="corpo">${etiquetaMeta(p)}<h3>${esc(p.titulo || 'Sem título')}</h3>${txt ? `<p>${esc(txt)}</p>` : ''}</div></a>`;
}
async function vWiki(cat) {
    const w = await carregarWiki();
    const todos = w.posts.filter(p => p.tipo === 'verbete').sort((a, b) => a.titulo.localeCompare(b.titulo, 'pt-BR'));
    const lista = CATEGORIAS[cat] ? todos.filter(p => meta(p).categoria === cat) : todos;
    const n = id => todos.filter(p => meta(p).categoria === id).length;
    const chips = `<a class="filtro ${!CATEGORIAS[cat] ? 'on' : ''}" href="#/wiki">Tudo · ${todos.length}</a>` +
        Object.entries(CATEGORIAS).map(([id, c]) => `<a class="filtro ${cat === id ? 'on' : ''}" href="#/wiki/${id}"><span class="gl">${c.gl}</span>${esc(c.nome)} · ${n(id)}</a>`).join('');
    const html = `<div class="cab-vista"><div><h1>Enciclopédia</h1><p>Tudo o que a mesa sabe sobre Verden Af. Qualquer membro pode criar um verbete.</p></div>
        <a class="btn btn-primario" href="#/novo/verbete">Novo verbete</a></div>
        <div class="wiki-busca"><input type="search" id="wiki-q" placeholder="Filtrar verbetes…" aria-label="Filtrar verbetes"></div>
        <div class="filtros">${chips}</div>
        ${lista.length ? `<div class="wiki-grade">${lista.map(cartaoWiki).join('')}</div><p class="dica" id="wiki-nada" hidden style="margin-top:14px">Nenhum verbete com esse termo.</p>`
        : vazio('Nenhum verbete aqui ainda', 'Crie o primeiro: um NPC, uma cidade, uma facção ou um item. Para ligar verbetes, escreva [[Nome do verbete]] no texto.', '<a class="btn btn-primario" href="#/novo/verbete">Criar verbete</a>')}`;
    return { html, ativo: 'wiki' };
}
document.addEventListener('input', ev => {
    if (ev.target.id !== 'wiki-q') return;
    const q = normWiki(ev.target.value); let vis = 0;
    $$('.wiki-card').forEach(c => { const o = !!q && !c.dataset.busca.includes(q); c.hidden = o; if (!o) vis++; });
    const n = $('#wiki-nada'); if (n) n.hidden = vis > 0;
});

/* ---------- Crônicas ---------- */
async function vCronicas() {
    const w = await carregarWiki();
    const num = p => +meta(p).sessao || 0;
    const lista = w.posts.filter(p => p.tipo === 'relato').sort((a, b) => (num(b) - num(a)) || b.criado.localeCompare(a.criado));
    const abertas = lista.slice(0, 2).flatMap(p => (meta(p).pendencias || []).filter(Boolean).map(t => ({ t, p })));
    const item = p => {
        const m = meta(p), ps = (m.participantes || []).map(id => perfil(id));
        const t = (p.blocos || []).find(b => b.tipo === 'texto' && (b.texto || '').trim());
        return `<li class="lt-item"><span class="lt-no">${m.sessao ? 'Sessão ' + esc(m.sessao) : 'Crônica'}</span>
            <a class="lt-card papel" href="#/post/${esc(p.id)}">
                <h3>${esc(p.titulo)}</h3>
                <div class="meta">${m.data ? `<span>${esc(dataBonita(m.data))}</span>` : `<span>${quando(p.criado)}</span>`}
                    <span class="sessao-quem">${ps.map(x => avatarHtml(x, 'av-pp')).join('')}</span></div>
                ${t ? `<p class="resumo">${esc(textoPuro(t.texto).slice(0, 220))}${textoPuro(t.texto).length > 220 ? '…' : ''}</p>` : ''}
                ${(m.pendencias || []).filter(Boolean).length ? `<span class="etq">${(m.pendencias || []).filter(Boolean).length} pendência(s)</span>` : ''}</a></li>`;
    };
    const html = `<div class="cab-vista"><div><h1>Crônicas</h1><p>A história da campanha, sessão por sessão.</p></div>
        <a class="btn btn-primario" href="#/novo/relato">Nova crônica</a></div>
        ${abertas.length ? `<div class="pend pend-topo"><h3>Pendências em aberto</h3><ul>${abertas.map(x => `<li>${esc(x.t)} <a href="#/post/${esc(x.p.id)}"><small>${esc(x.p.titulo)}</small></a></li>`).join('')}</ul></div>` : ''}
        ${lista.length ? `<ol class="linha-tempo">${lista.map(item).join('')}</ol>` : vazio('Nenhuma crônica ainda', 'Registre o que aconteceu na última sessão: resumo, quem jogou e o que ficou pendente.', '<a class="btn btn-primario" href="#/novo/relato">Escrever a primeira</a>')}`;
    return { html, ativo: 'cronicas', estreita: true };
}

/* ---------- Sistemas ---------- */
async function vSistemas(filtro) {
    const w = await carregarWiki();
    const todos = w.posts.filter(p => p.tipo === 'sistema').sort((a, b) => a.titulo.localeCompare(b.titulo, 'pt-BR'));
    const lista = STATUS_SIS[filtro] ? todos.filter(p => situacaoSis(p) === filtro) : todos;
    const chips = `<a class="filtro ${!STATUS_SIS[filtro] ? 'on' : ''}" href="#/sistemas">Tudo · ${todos.length}</a>` +
        Object.entries(STATUS_SIS).map(([id, nome]) => `<a class="filtro ${filtro === id ? 'on' : ''}" href="#/sistemas/${id}">${nome} · ${todos.filter(p => situacaoSis(p) === id).length}</a>`).join('');
    const html = `<div class="cab-vista"><div><h1>Sistemas</h1><p>Regras, mecânicas e criações da mesa. O selo Oficial é do Mestre.</p></div>
        <a class="btn btn-primario" href="#/novo/sistema">Novo sistema</a></div>
        <div class="filtros">${chips}</div>
        ${lista.length ? `<div class="wiki-grade">${lista.map(cartaoWiki).join('')}</div>` : vazio('Nenhum sistema aqui', 'Publique uma regra, classe ou item criado pela mesa.', '<a class="btn btn-primario" href="#/novo/sistema">Publicar sistema</a>')}`;
    return { html, ativo: 'sistemas' };
}

/* ---------- Campos extras no editor de posts ---------- */
function hojeIso() { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
function metaPadraoBase(p, novo) {
    const m = p.meta = p.meta || {};
    if (p.tipo === 'verbete') { if (!CATEGORIAS[m.categoria]) m.categoria = 'npc'; m.campos = m.campos || {}; m.resumo = m.resumo || ''; }
    else if (p.tipo === 'relato') {
        if (novo && !m.sessao) { const ns = S.wiki ? S.wiki.posts.filter(x => x.tipo === 'relato').map(x => +meta(x).sessao || 0) : []; m.sessao = Math.max(0, ...ns) + 1; }
        if (novo && !m.data) m.data = hojeIso();
        if (!m.participantes) m.participantes = novo ? [S.me.id] : [];
        if (!m.pendencias) m.pendencias = [];
    } else if (p.tipo === 'mapa') { m.pinos = m.pinos || []; }
    else if (p.tipo === 'sistema') { if (novo && !m.versao) m.versao = '1.0'; if (!STATUS_SIS[m.situacao]) m.situacao = 'proposta'; }
}
function metaFinalBase(p) {
    const m = p.meta || {};
    if (p.tipo === 'missao') return { status: m.status || 'aberta' };
    if (p.tipo === 'verbete') {
        const campos = {};
        Object.entries(m.campos || {}).forEach(([k, v]) => { if (String(v || '').trim()) campos[k] = String(v).trim().slice(0, 120); });
        return { categoria: CATEGORIAS[m.categoria] ? m.categoria : 'npc', resumo: String(m.resumo || '').trim().slice(0, 200), campos };
    }
    if (p.tipo === 'relato') return { sessao: m.sessao || '', data: m.data || '', participantes: m.participantes || [], pendencias: (m.pendencias || []).map(s => s.trim()).filter(Boolean).slice(0, 20) };
    if (p.tipo === 'mapa') return { pinos: (m.pinos || []).filter(x => x && x.nome).slice(0, 60).map(x => ({ id: x.id, x: +x.x, y: +x.y, nome: String(x.nome).slice(0, 60), verbete: String(x.verbete || '').slice(0, 80) })) };
    if (p.tipo === 'sistema') {
        let s = STATUS_SIS[m.situacao] ? m.situacao : 'proposta';
        if (s === 'oficial' && !ehMestre()) s = 'homebrew';
        return { versao: String(m.versao || '').trim().slice(0, 20), situacao: s };
    }
    return {};
}
function metaEditorBase(p) {
    const m = p.meta || {};
    if (p.tipo === 'verbete') {
        const c = CATEGORIAS[m.categoria] || CATEGORIAS.npc;
        return `<div class="meta-ed"><div class="grade">
            <div class="campo"><label for="ed-cat">Categoria</label><select id="ed-cat" data-ed="m-categoria">${Object.entries(CATEGORIAS).map(([id, x]) => `<option value="${id}" ${m.categoria === id ? 'selected' : ''}>${esc(x.nome)}</option>`).join('')}</select></div>
            <div class="campo"><label for="ed-res">Resumo em uma frase</label><input type="text" id="ed-res" data-ed="m-resumo" maxlength="200" value="${esc(m.resumo || '')}" placeholder="Aparece na lista e no topo do verbete"></div></div>
            <div class="campo"><label>Ficha do verbete (preencha o que souber)</label><div class="grade">${c.campos.map((k, i) => `<div class="campo"><label for="ed-c${i}">${esc(k)}</label><input type="text" id="ed-c${i}" data-ed="m-campo" data-campo="${esc(k)}" maxlength="120" value="${esc((m.campos || {})[k] || '')}"></div>`).join('')}</div></div>
            <p class="dica">Para ligar a outro verbete, escreva <code>[[Nome do verbete]]</code> no texto. Se ele ainda não existir, o link aparece em vermelho e leva à criação.</p></div>`;
    }
    if (p.tipo === 'relato') {
        const todos = [S.me].concat(ED.membros);
        return `<div class="meta-ed"><div class="grade">
            <div class="campo"><label for="ed-ses">Número da sessão</label><input type="number" min="0" id="ed-ses" data-ed="m-sessao" value="${esc(m.sessao || '')}"></div>
            <div class="campo"><label for="ed-dat">Data</label><input type="date" id="ed-dat" data-ed="m-data" value="${esc(m.data || '')}"></div></div>
            <div class="campo"><label>Quem jogou</label><div class="lista-marcar">${todos.map(x => `<label><input type="checkbox" data-mpart="${esc(x.id)}" ${(m.participantes || []).includes(x.id) ? 'checked' : ''}>${esc(x.nome)}</label>`).join('')}</div></div>
            <div class="campo"><label for="ed-pen">Pendências (uma por linha)</label><textarea id="ed-pen" data-ed="m-pend" rows="3" placeholder="O que ficou em aberto para a próxima sessão">${esc((m.pendencias || []).join('\n'))}</textarea></div></div>`;
    }
    if (p.tipo === 'mapa') {
        const pins = m.pinos || [];
        return `<div class="meta-ed"><label>Pontos do mapa</label>${urlSegura(p.capa) ? `<p class="dica">Clique no mapa para marcar um ponto.</p>
            <div class="mapa-wrap mapa-ed" data-acao="mapa-ponto">${'<img src="' + esc(p.capa) + '" alt="Mapa">'}${pins.map((x, i) => `<span class="pino" style="left:${+x.x}%;top:${+x.y}%">${i + 1}</span>`).join('')}</div>`
            : '<p class="dica">Primeiro envie a imagem do mapa como <b>capa</b> (acima).</p>'}
            ${pins.map((x, i) => `<div class="pino-linha"><span class="pino-n">${i + 1}</span><input type="text" data-ed="m-pino-nome" data-k="${i}" maxlength="60" value="${esc(x.nome)}" placeholder="Nome do lugar" aria-label="Nome do ponto ${i + 1}">
                <input type="text" data-ed="m-pino-verbete" data-k="${i}" maxlength="80" value="${esc(x.verbete || '')}" placeholder="Verbete ligado (opcional)" aria-label="Verbete do ponto ${i + 1}" list="dl-verbetes">
                <button type="button" class="btn btn-peq" data-acao="mapa-ponto-rm" data-k="${i}">Remover</button></div>`).join('')}
            <datalist id="dl-verbetes">${S.wiki ? Array.from(S.wiki.idx.values()).map(v => `<option value="${esc(v.titulo)}">`).join('') : ''}</datalist></div>`;
    }
    if (p.tipo === 'sistema') {
        return `<div class="meta-ed"><div class="grade">
            <div class="campo"><label for="ed-ver">Versão</label><input type="text" id="ed-ver" data-ed="m-versao" maxlength="20" value="${esc(m.versao || '')}" placeholder="1.0"></div>
            <div class="campo"><label for="ed-sit">Situação</label><select id="ed-sit" data-ed="m-situacao">${Object.entries(STATUS_SIS).filter(([id]) => id !== 'oficial' || ehMestre() || m.situacao === 'oficial').map(([id, nome]) => `<option value="${id}" ${m.situacao === id ? 'selected' : ''} ${id === 'oficial' && !ehMestre() ? 'disabled' : ''}>${nome}</option>`).join('')}</select></div></div></div>`;
    }
    return '';
}
function metaInputBase(t) {
    const m = ED.post.meta, k = t.dataset.ed;
    if (k === 'm-categoria') m.categoria = t.value;
    else if (k === 'm-resumo') m.resumo = t.value;
    else if (k === 'm-campo') { m.campos = m.campos || {}; m.campos[t.dataset.campo] = t.value; }
    else if (k === 'm-sessao') m.sessao = t.value ? +t.value : '';
    else if (k === 'm-data') m.data = t.value;
    else if (k === 'm-pend') m.pendencias = t.value.split('\n');
    else if (k === 'm-versao') m.versao = t.value;
    else if (k === 'm-situacao') m.situacao = t.value;
    else if (k === 'm-pino-nome') m.pinos[+t.dataset.k].nome = t.value;
    else if (k === 'm-pino-verbete') m.pinos[+t.dataset.k].verbete = t.value;
}

/* ---------- Mapa de Verden ---------- */
/* Mapa oficial de Verden (imagem do RPG). Posições em % da imagem 1024x768; ajuste aqui se algum ponto sair do lugar. */
const MAPA_OFICIAL = { id: 'oficial', autor_id: null, tipo: 'mapa', titulo: 'Mapa de Verden', capa: 'mapa-verden.jpg', oficial: true, blocos: [], criado: '2000-01-01',
  meta: { pinos: [
    { id: 'o0', x: 64.5, y: 9.4, nome: 'Koold', verbete: 'Koold', capital: true },
    { id: 'o1', x: 63.0, y: 5.5, nome: 'Cambehy', verbete: 'Cambehy' },
    { id: 'o2', x: 69.8, y: 14.6, nome: 'Lago Ois', verbete: 'Lago Ois' },
    { id: 'o3', x: 75.0, y: 22.9, nome: 'Oerr', verbete: 'Oerr' },
    { id: 'o4', x: 30.5, y: 15.4, nome: 'Montainézz', verbete: 'Montainézz' },
    { id: 'o5', x: 48.8, y: 14.3, nome: 'Torre de Merlim', verbete: 'Torre de Merlim' },
    { id: 'o6', x: 42.0, y: 26.0, nome: 'Veroogh', verbete: 'Veroogh', capital: true },
    { id: 'o7', x: 36.9, y: 26.7, nome: 'Geerd', verbete: 'Geerd' },
    { id: 'o8', x: 55.7, y: 31.2, nome: 'Suttbarth', verbete: 'Suttbarth' },
    { id: 'o9', x: 24.4, y: 34.1, nome: 'Husnottir', verbete: 'Husnottir' },
    { id: 'o10', x: 20.5, y: 42.7, nome: 'Nasdaar', verbete: 'Nasdaar', capital: true },
    { id: 'o11', x: 28.3, y: 54.0, nome: 'Dejury', verbete: 'Dejury' },
    { id: 'o12', x: 25.6, y: 71.0, nome: 'Orse', verbete: 'Orse' },
    { id: 'o13', x: 32.7, y: 69.7, nome: 'Lago Ged', verbete: 'Lago Ged' },
    { id: 'o14', x: 42.0, y: 66.1, nome: 'Jord', verbete: 'Jord', capital: true },
    { id: 'o15', x: 56.2, y: 60.9, nome: 'Rodi', verbete: 'Rodi' },
    { id: 'o16', x: 57.1, y: 69.7, nome: 'Hjam', verbete: 'Hjam' },
    { id: 'o17', x: 58.1, y: 48.8, nome: 'Verfaez', verbete: 'Verfaez' },
    { id: 'o18', x: 67.4, y: 37.1, nome: 'Juttor', verbete: 'Juttor' },
    { id: 'o19', x: 68.4, y: 47.5, nome: 'Vilaes Praianas', verbete: 'Vilaes Praianas' },
    { id: 'o20', x: 67.4, y: 57.3, nome: 'Flerim', verbete: 'Flerim', capital: true },
    { id: 'o21', x: 68.4, y: 66.7, nome: 'Yettus', verbete: 'Yettus' },
    { id: 'o22', x: 87.4, y: 45.6, nome: 'Maariz', verbete: 'Maariz', capital: true },
    { id: 'o23', x: 43.9, y: 95.7, nome: 'Karamarraw', verbete: 'Karamarraw' },
    { id: 'o24', x: 5.4, y: 13.7, nome: 'Lolity', verbete: 'Lolity' },
    { id: 'o25', x: 18.6, y: 15.6, nome: 'Aslogy', verbete: 'Aslogy' },
    { id: 'o26', x: 10.7, y: 24.7, nome: 'Vesten Hayvmand', verbete: 'Vesten Hayvmand' },
    { id: 'o27', x: 6.3, y: 38.5, nome: 'Xasof', verbete: 'Xasof' },
    { id: 'o28', x: 4.4, y: 50.1, nome: 'Barvyl', verbete: 'Barvyl' },
    { id: 'o29', x: 9.3, y: 57.3, nome: 'Templo Casthiel', verbete: 'Templo Casthiel' },
    { id: 'o30', x: 7.3, y: 88.5, nome: 'Motry Life', verbete: 'Motry Life' },
    { id: 'o31', x: 81.1, y: 5.9, nome: 'Enseadas', verbete: 'Enseadas' },
    { id: 'o32', x: 85.9, y: 12.0, nome: 'Ost Sirener', verbete: 'Ost Sirener' },
    { id: 'o33', x: 95.2, y: 21.1, nome: 'Landy Greu', verbete: 'Landy Greu' },
    { id: 'o34', x: 83.0, y: 28.4, nome: 'Cornoy', verbete: 'Cornoy' },
    { id: 'o35', x: 96.2, y: 57.6, nome: 'Runes', verbete: 'Runes' },
    { id: 'o36', x: 93.3, y: 74.0, nome: 'Bellus', verbete: 'Bellus' }
  ] } };
function mapaHtml(post) {
    S.mapaAtual = post;
    const pins = meta(post).pinos || [];
    if (!urlSegura(post.capa)) return '<p class="dica">Este mapa ainda não tem imagem. Edite o post e envie o mapa como capa.</p>';
    return `<div class="mapa-wrap" id="mapa-wrap"><img src="${esc(post.capa)}" alt="${esc(post.titulo)}">
        ${pins.map((x, i) => `<button type="button" class="pino ${post.oficial ? 'pino-ponto' : ''} ${x.capital ? 'pino-cap' : ''}" title="${esc(x.nome)}" style="left:${+x.x}%;top:${+x.y}%" data-acao="mapa-pino" data-k="${i}" aria-label="${esc(x.nome)}">${post.oficial ? '' : i + 1}</button>`).join('')}
        <div class="pino-card" id="pino-card" hidden></div></div>
        ${pins.length ? `<ol class="mapa-lista">${pins.map((x, i) => `<li><button type="button" class="link-btn" data-acao="mapa-pino" data-k="${i}">${esc(x.nome)}</button></li>`).join('')}</ol>` : '<p class="dica">Nenhum ponto marcado ainda.</p>'}`;
}
function ligarMapa() { }
ACOES_EDITOR['mapa-pino'] = function (el) {
    const post = S.mapaAtual, card = $('#pino-card'); if (!post || !card) return;
    const x = (meta(post).pinos || [])[+el.dataset.k]; if (!x) return;
    const v = x.verbete && S.wiki && S.wiki.idx.get(normWiki(x.verbete));
    card.innerHTML = `<b>${esc(x.nome)}</b>${v ? `<a href="#/post/${esc(v.id)}">Abrir verbete</a>` : (x.verbete ? `<a class="wiki-falta" href="#/novo/verbete/${encodeURIComponent(x.verbete)}">Criar verbete “${esc(x.verbete)}”</a>` : '<small>Sem verbete ligado</small>')}`;
    card.style.left = Math.min(Math.max(+x.x, 14), 86) + '%'; card.style.top = (+x.y) + '%';
    card.hidden = false;
};
document.addEventListener('click', ev => {
    const c = $('#pino-card'); if (c && !c.hidden && !ev.target.closest('#pino-card, [data-acao="mapa-pino"]')) c.hidden = true;
});
async function vMapa(id) {
    const w = await carregarWiki();
    const mapas = [MAPA_OFICIAL, ...w.posts.filter(p => p.tipo === 'mapa').sort((a, b) => b.criado.localeCompare(a.criado))];
    const atual = mapas.find(p => p.id === id) || mapas[0];
    const chips = mapas.length > 1 ? `<div class="filtros">${mapas.map(p => `<a class="filtro ${p.id === atual.id ? 'on' : ''}" href="#/mapa/${esc(p.id)}">${esc(p.titulo)}</a>`).join('')}</div>` : '';
    const html = `<div class="cab-vista"><div><h1>${atual ? esc(atual.titulo) : 'Mapa de Verden'}</h1><p>Toque num ponto para ver o lugar. Pontos ligados a verbetes abrem a Enciclopédia.</p></div>
        <div style="display:flex;gap:8px;flex-wrap:wrap">${atual && !atual.oficial && podeMexer(atual.autor_id) ? `<a class="btn" href="#/editar/${esc(atual.id)}">Editar pontos</a>` : ''}<a class="btn btn-primario" href="#/novo/mapa">Novo mapa</a></div></div>
        ${chips}${atual ? mapaHtml(atual) + (atual.blocos || []).filter(b => b.tipo === 'texto' && (b.texto || '').trim()).map(b => `<div class="post-corpo" style="margin-top:18px">${md(b.texto)}</div>`).join('')
        : vazio('Nenhum mapa ainda', 'Publique a imagem do mapa de Verden como capa e marque os lugares com pontos clicáveis.', '<a class="btn btn-primario" href="#/novo/mapa">Criar mapa</a>')}`;
    return { html, ativo: 'mapa' };
}

/* ---------- Galeria ---------- */
async function vGaleria() {
    const w = await carregarWiki();
    const imgs = [];
    w.posts.filter(p => p.tipo === 'arte').sort((a, b) => b.criado.localeCompare(a.criado)).forEach(p => {
        const us = [];
        if (urlSegura(p.capa)) us.push({ u: p.capa, l: '' });
        (p.blocos || []).forEach(b => {
            if (b.tipo === 'imagem' && urlSegura(b.url)) us.push({ u: b.url, l: b.legenda || '' });
            if (b.tipo === 'galeria') (b.urls || []).filter(urlSegura).forEach(u => us.push({ u, l: '' }));
        });
        us.forEach(x => imgs.push({ ...x, p }));
    });
    const html = `<div class="cab-vista"><div><h1>Galeria</h1><p>Retratos, fanarts e imagens da mesa.</p></div><a class="btn btn-primario" href="#/novo/arte">Publicar arte</a></div>
        ${imgs.length ? `<div class="galeria-grade">${imgs.map(x => `<figure class="g-item"><img src="${esc(x.u)}" alt="${esc(x.l || x.p.titulo)}" data-acao="ampliar" loading="lazy">
            <figcaption><a href="#/post/${esc(x.p.id)}">${esc(x.l || x.p.titulo)}</a><small>${esc(perfil(x.p.autor_id).nome)}</small></figcaption></figure>`).join('')}</div>`
        : vazio('A galeria está vazia', 'Publique um retrato do seu personagem, uma fanart ou uma cena. Use o tipo Arte ao criar o post.', '<a class="btn btn-primario" href="#/novo/arte">Publicar a primeira</a>')}`;
    return { html, ativo: 'galeria' };
}
