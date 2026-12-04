/* =====================================================
   EXTRAS — app instalável, busca rápida (Ctrl+K), modo apresentação, painel do Mestre
   ===================================================== */

/* ---------- App no celular ---------- */
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
    window.addEventListener('load', () => { navigator.serviceWorker.register('sw.js').catch(() => { }); });
}
let _instalar = null;
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); _instalar = e; document.body.classList.add('pode-instalar'); });
window.addEventListener('appinstalled', () => { _instalar = null; document.body.classList.remove('pode-instalar'); });
(function () {
    const _v = vConfig;
    vConfig = function () { const r = _v.apply(this, arguments);
        const ios = /iphone|ipad/i.test(navigator.userAgent), emApp = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
        r.html += `<section class="cfg-sec"><h2>Instalar como app</h2>${emApp ? '<p class="dica">Você já está usando o Verden como app.</p>'
            : `<p class="dica">${ios ? 'No iPhone: toque em Compartilhar e depois em “Adicionar à Tela de Início”.' : 'Ícone na tela inicial, sem a barra do navegador. Se o botão não aparecer, use o menu do navegador e escolha “Instalar app”.'}</p>
            ${_instalar ? '<div class="barra-acoes"><button class="btn btn-primario" data-acao="instalar-app">Instalar o Verden</button></div>' : ''}`}</section>`; return r; };
})();

/* ---------- Busca rápida (Ctrl+K) ---------- */
async function paletaFontes() {
    const itens = [];
    GRUPOS.forEach(g => { if (g.mestre && !ehMestre()) return; g.itens.forEach(([id, nome, href]) => itens.push({ t: nome, s: 'Ir para · ' + g.nome, href, k: 'pagina' })); });
    Array.from(S.perfis.values()).filter(p => p.aprovado).forEach(p => itens.push({ t: p.nome, s: 'Jogador', href: '#/perfil/' + p.id, k: 'jogador' }));
    try { (await API.personagens()).forEach(c => itens.push({ t: c.nome, s: 'Registro de personagem', href: '#/registro/' + c.id, k: 'personagem' })); } catch (e) { }
    try { (await API.botPersonagens()).lista.forEach(c => itens.push({ t: c.nome, s: 'Personagem do Discord', href: '#/pj/' + encodeURIComponent(c.id), k: 'personagem' })); } catch (e) { }
    try { (await API.guildasTodas()).forEach(g => itens.push({ t: g.nome, s: 'Guilda', href: '#/guilda/' + encodeURIComponent(g.nome), k: 'guilda' })); } catch (e) { }
    try { (await API.posts()).filter(p => !p.rascunho).slice(0, 200).forEach(p => itens.push({ t: p.titulo, s: 'Post', href: '#/post/' + p.id, k: 'post' })); } catch (e) { }
    return itens;
}
let _paleta = null;
async function abrirPaleta() {
    if (!S.me || !$('#modal').hidden) return;
    abrirModal(`<div class="paleta"><input id="pal-q" type="search" placeholder="Ir para… jogador, personagem, guilda, post, página" autocomplete="off" aria-label="Busca rápida"><ul id="pal-lista" role="listbox"></ul>
        <p class="dica">Enter abre o primeiro. Esc fecha. <a href="#/busca" data-acao="fechar-modal">Busca completa</a></p></div>`);
    const q = $('#pal-q'), ul = $('#pal-lista'); q.focus();
    _paleta = await paletaFontes();
    const norm = s => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
    const desenhar = () => {
        const t = norm(q.value.trim()), base = t ? _paleta.filter(i => norm(i.t).includes(t)) : _paleta.filter(i => i.k === 'pagina');
        base.sort((a, b) => (norm(a.t).startsWith(t) ? 0 : 1) - (norm(b.t).startsWith(t) ? 0 : 1));
        ul.innerHTML = base.slice(0, 9).map((i, n) => `<li role="option"><a href="${esc(i.href)}" class="${n === 0 ? 'on' : ''}" data-acao="fechar-modal"><b>${esc(i.t)}</b><small>${esc(i.s)}</small></a></li>`).join('') || `<li class="dica">Nada encontrado. <a href="#/busca/${encodeURIComponent(q.value)}" data-acao="fechar-modal">Buscar em tudo</a></li>`;
    };
    q.addEventListener('input', desenhar); desenhar();
    q.addEventListener('keydown', ev => {
        const as = [...ul.querySelectorAll('a')]; let i = as.findIndex(a => a.classList.contains('on'));
        if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp') { ev.preventDefault(); as[i] && as[i].classList.remove('on'); i = (i + (ev.key === 'ArrowDown' ? 1 : -1) + as.length) % as.length; as[i] && as[i].classList.add('on'); as[i] && as[i].scrollIntoView({ block: 'nearest' }); }
        else if (ev.key === 'Enter') { ev.preventDefault(); const a = as[i] || as[0]; if (a) { fecharModal(); location.hash = a.getAttribute('href'); } else if (q.value.trim()) { fecharModal(); location.hash = '#/busca/' + encodeURIComponent(q.value.trim()); } }
    });
}

/* ---------- Modo apresentação (Mestre) ---------- */
function apresentar(on) {
    document.body.classList.toggle('apresentando', on);
    if (on && document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(() => { });
    if (!on && document.fullscreenElement) document.exitFullscreen().catch(() => { });
    const b = $('#btn-apresentar'); if (b) b.setAttribute('aria-pressed', on);
}
(function () {
    const b = document.createElement('button'); b.id = 'btn-apresentar'; b.className = 'btn-flutua'; b.type = 'button'; b.hidden = true;
    b.title = 'Modo apresentação: tela limpa para mostrar na call (Esc sai)'; b.innerHTML = '<span aria-hidden="true">▣</span> Apresentar'; document.body.appendChild(b);
    b.addEventListener('click', () => apresentar(!document.body.classList.contains('apresentando')));
    setInterval(() => { b.hidden = !(S.me && ehMestre() && S.me.aprovado); }, 1200);
    document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && document.body.classList.contains('apresentando')) apresentar(false); });
})();
document.addEventListener('keydown', ev => {
    if (ev.key === 'Escape' && document.body.classList.contains('apresentando') && $('#modal').hidden) apresentar(false);
    if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 'k') { ev.preventDefault(); abrirPaleta(); }
    if (ev.key === '/' && !/INPUT|TEXTAREA|SELECT/.test((ev.target.tagName || '').toUpperCase()) && !ev.target.isContentEditable && S.me) { ev.preventDefault(); abrirPaleta(); }
});
Object.assign(ACOES_EDITOR, {
    'instalar-app'() { if (_instalar) { _instalar.prompt(); _instalar.userChoice.finally(async () => { _instalar = null; const r = $('#vista'); if (r && /#\/config/.test(location.hash)) r.innerHTML = (await vConfig()).html; }); } },
    'abrir-paleta'() { abrirPaleta(); },
});

/* ---------- Painel do Mestre ---------- */
async function vPainelMestre() {
    if (!ehMestre()) return { ativo: 'painel-mestre', html: vazio('Só o Mestre vê esta página', '', '<a class="btn" href="#/">Voltar</a>') };
    const cab = `<div class="cab-vista"><div><h1>Painel do Mestre</h1><p>A mesa inteira numa tela só.</p></div><button class="btn" data-acao="abrir-paleta">Busca rápida · Ctrl+K</button></div>`;
    let todos = [], ss = [], pjs = [];
    try { todos = await API.botTodos(); } catch (e) { }
    try { ss = await API.sessoes(); } catch (e) { }
    const perfilPor = new Map(Array.from(S.perfis.values()).map(p => [String(p.discord_id || p.id), p]));
    const prox = ss.find(s => new Date(s.quando).getTime() >= Date.now() - 3 * 36e5);
    const on = todos.filter(x => x.dados.status === 'ONLINE'), baixos = todos.filter(x => x.dados.hp_total && x.dados.hp_atual / x.dados.hp_total <= .35);
    const linha = x => { const d = x.dados, p = perfilPor.get(String(x.discord_id)) || S.perfis.get(x.perfil_id), pct = d.hp_total ? Math.max(0, Math.min(100, d.hp_atual / d.hp_total * 100)) : 0;
        return `<a class="pm-linha" href="#/jogador/${esc(p ? p.id : x.perfil_id)}">${p ? avatarHtml(p, 'av-pp') : '<span class="av-pp av-vazio"></span>'}<span class="pm-nome"><b>${esc(p ? p.nome : 'Jogador')}</b><small>${d.status === 'ONLINE' ? '🟢 online' : '🔴 offline'} · nv ${esc(d.nivel || 1)}${d.guilda ? ' · ' + esc(d.guilda.nome) : ''}${d.profissao ? ' · ' + esc(d.profissao.nome) : ''}</small></span>
            <span class="pm-hp">${d.hp_total != null ? `❤️ ${numPt(d.hp_atual)}/${numPt(d.hp_total)}` : '—'}${barraJ(pct, 'hp ' + (pct <= 25 ? 'perigo' : pct <= 50 ? 'aviso' : ''))}</span></a>`; };
    const tile = (t, v, extra, href) => `<${href ? `a href="${href}"` : 'div'} class="jog-tile">${'<small>' + t + '</small>'}<b>${v}</b>${extra || ''}</${href ? 'a' : 'div'}>`;
    return { ativo: 'painel-mestre', html: cab + `<section class="jog-tiles">
        ${tile('Próxima sessão', prox ? esc(prox.titulo) : 'Nenhuma marcada', prox ? `<small>${esc(new Date(prox.quando).toLocaleString('pt-BR', { weekday: 'long', day: '2-digit', month: 'long', hour: '2-digit', minute: '2-digit' }))}</small>` : '<small>Marque na Agenda</small>', '#/agenda')}
        ${tile('Online agora', `${on.length} de ${todos.length}`, '<small>jogadores sincronizados com o bot</small>')}
        ${tile('Vida baixa', baixos.length ? `${baixos.length} jogador${baixos.length > 1 ? 'es' : ''}` : 'Ninguém', baixos.length ? `<small>${baixos.map(x => esc((perfilPor.get(String(x.discord_id)) || {}).nome || '?')).join(', ')}</small>` : '<small>todos acima de 35%</small>')}
        ${tile('Aprovações pendentes', S.pendentes || 0, '<small>pedidos de entrada no site</small>', '#/membros')}</section>
        <section class="jog-sec"><h2>Atalhos</h2><div class="barra-acoes pm-atalhos"><a class="btn" href="#/concessoes">🎁 Concessões</a><a class="btn" href="#/forja">⚒️ Forja</a><a class="btn" href="#/mesa">⚔️ Combate</a><a class="btn" href="#/agenda">📅 Agenda</a><a class="btn" href="#/bestiario">Bestiário</a><a class="btn" href="#/linha-do-tempo">Linha do tempo</a><a class="btn" href="#/relacoes">Relações</a></div></section>
        <section class="jog-sec"><h2>Mesa <small>${todos.length}</small></h2>${todos.length ? `<div class="pm-lista">${todos.slice().sort((a, b) => (b.dados.status === 'ONLINE') - (a.dados.status === 'ONLINE')).map(linha).join('')}</div>` : '<p class="dica">Ninguém sincronizado ainda.</p>'}</section>` };
}
