/* ==========================================================
   VERDEN AF — rodada social
   posts como personagem · menções · carteirinha · conquistas ·
   contratos e desafios · loja e classificados · ranking · caderno
   ========================================================== */
'use strict';

const did = p => (p && (p.discord_id || p.id)) || '';
const SELO_MONTERS = 5, SELO_LIMITE_DIA = 100;   // iguais aos do bot (ponte_economia.py)
const TIPOS_CADERNO = { nota: ['✎', 'Nota'], npc: ['☺', 'Pessoa'], local: ['⌖', 'Lugar'], item: ['❖', 'Item'], xp: ['★', 'Conquista'] };
const falhaSocial = (cab, e, ativo) => ({ ativo, html: cab + vazio('Algo impediu de abrir esta página', e.message || String(e), '<a class="btn" href="#/">Voltar</a>') });
const cabVista = (t, d, extra) => `<div class="cab-vista"><div><h1>${t}</h1><p>${d}</p></div><div class="cab-acoes">${extra || ''}</div></div>`;
const monters = n => `💰 ${numPt(n)}`;

/* ---------- Postar como personagem ---------- */
async function carregarComo() {
    const lista = [];
    try {
        const r = await API.botPersonagens();
        (r.lista || []).filter(c => c.discord_id === did(S.me)).forEach(c => lista.push({ ref: 'bot:' + c.id, nome: c.nome, avatar: c.avatar || null }));
    } catch (e) { }
    try { (await API.personagens()).filter(c => c.dono_id === S.me.id).forEach(c => lista.push({ ref: 'site:' + c.id, nome: c.nome, avatar: c.avatar || null })); } catch (e) { }
    S.comoOpcoes = lista;
}
function comoEditorHtml(p) {
    const ops = (S.comoOpcoes || []).slice(), atual = (p.meta || {}).como;
    if (atual && !ops.some(o => o.ref === atual.ref)) ops.push(atual);
    if (!ops.length) return '';
    return `<div class="meta-ed"><div class="campo"><label for="ed-como">Postar como</label>
        <select id="ed-como" data-ed="m-como"><option value="">${esc(S.me.nome)} (eu mesmo)</option>
        ${ops.map((o, i) => `<option value="${i}" ${atual && atual.ref === o.ref ? 'selected' : ''}>${esc(o.nome)}</option>`).join('')}</select>
        <p class="dica">Com um personagem escolhido, o post aparece com o nome e o retrato dele. Você continua sendo o autor.</p></div></div>`;
}
function autorChip(post, a, link) {
    const c = post.meta && post.meta.como;
    if (c && c.nome) {
        return `${avatarHtml({ nome: c.nome, avatar: c.avatar }, 'av-pp')}<span class="assina como-nome">${esc(c.nome)}</span>
            <span class="por">por ${link ? `<a href="#/perfil/${esc(a.id)}">${esc(a.nome)}</a>` : esc(a.nome)}</span>`;
    }
    return link ? `${avatarHtml(a, 'av-pp')}<a class="assina" href="#/perfil/${esc(a.id)}" style="text-decoration:none">${esc(a.nome)}</a>`
        : `${avatarHtml(a, 'av-pp')}<span class="assina">${esc(a.nome)}</span>`;
}

/* ---------- Campos extras do editor (contrato + personagem) ---------- */
const CT_PADRAO = () => ({ ativo: false, tipo: 'contrato', monters: 100, xp: 50, vagas: 1, prazo: '', entrega: false });
function contratoPadrao(p, desafio) {
    const m = p.meta = p.meta || {};
    m.contrato = Object.assign(CT_PADRAO(), m.contrato || {}, { ativo: true });
    if (desafio) Object.assign(m.contrato, { tipo: 'desafio', vagas: 0, entrega: true, monters: 80, xp: 40 });
}
function contratoEditorHtml(p) {
    if (p.tipo !== 'missao') return '';
    const c = (p.meta || {}).contrato || CT_PADRAO();
    return `<div class="meta-ed contrato-ed"><label class="chk"><input type="checkbox" data-ed="m-ct-ativo" ${c.ativo ? 'checked' : ''}> Esta missão é um <b>contrato</b> com recompensa paga pelo bot</label>
        <div class="grade">
          <div class="campo"><label for="ct-tipo">Tipo</label><select id="ct-tipo" data-ed="m-ct-tipo"><option value="contrato" ${c.tipo === 'contrato' ? 'selected' : ''}>Contrato (quem aceita faz a missão)</option><option value="desafio" ${c.tipo === 'desafio' ? 'selected' : ''}>Desafio (entrega um post)</option></select></div>
          <div class="campo"><label for="ct-mon">Mønters</label><input type="number" min="0" max="100000" id="ct-mon" data-ed="m-ct-monters" value="${+c.monters || 0}"></div>
          <div class="campo"><label for="ct-xp">XP</label><input type="number" min="0" max="100000" id="ct-xp" data-ed="m-ct-xp" value="${+c.xp || 0}"></div>
          <div class="campo"><label for="ct-vag">Vagas (0 = sem limite)</label><input type="number" min="0" max="50" id="ct-vag" data-ed="m-ct-vagas" value="${+c.vagas || 0}"></div>
          <div class="campo"><label for="ct-pra">Prazo (opcional)</label><input type="date" id="ct-pra" data-ed="m-ct-prazo" value="${esc(c.prazo || '')}"></div>
        </div>
        <label class="chk"><input type="checkbox" data-ed="m-ct-entrega" ${c.entrega ? 'checked' : ''}> Quem aceitar precisa <b>entregar um post</b> como prova</label>
        <p class="dica">Você confere as entregas na página do post e clica em <b>Pagar</b>: o bot deposita os Mønters e o XP na conta do jogador, uma única vez por pessoa.</p></div>`;
}

/* ---------- Menções ---------- */
function perfilPorMencao(tok) {
    const n = normWiki(tok), todos = Array.from(S.perfis.values()).filter(p => p.aprovado);
    const cheio = todos.filter(p => normWiki(p.nome).replace(/\s+/g, '') === n);
    if (cheio.length === 1) return cheio[0];
    const prim = todos.filter(p => normWiki(p.nome).split(/\s+/)[0] === n);
    return prim.length === 1 ? prim[0] : null;
}
function linkMencoes(html) {
    return html.replace(/(^|[\s>(])@([\p{L}\p{N}_]{2,30})/gu, (m, pre, tok) => {
        const p = perfilPorMencao(tok);
        return p ? `${pre}<a class="mencao" href="#/perfil/${esc(p.id)}">@${esc(tok)}</a>` : m;
    });
}
async function notificarMencoes(post, id) {
    const textos = [post.titulo].concat((post.blocos || []).filter(b => ['texto', 'citacao'].includes(b.tipo)).map(b => b.texto || ''));
    const achados = new Set();
    for (const t of textos) for (const m of String(t).matchAll(/@([\p{L}\p{N}_]{2,30})/gu)) { const p = perfilPorMencao(m[1]); if (p && p.id !== S.me.id) achados.add(p.id); }
    for (const uid of achados) {
        if (post.visibilidade === 'mestre' && perfil(uid).papel !== 'mestre') continue;
        if (post.visibilidade === 'escolhidos' && !(post.para || []).includes(uid)) continue;
        await API.notificar({ user_id: uid, tipo: 'mencao', post_id: id, texto: `mencionou você em “${String(post.titulo).slice(0, 60)}”` });
    }
}

/* ---------- Conquistas ---------- */
const CONQUISTAS = [
    { id: 'hist', gl: '✎', nome: 'Primeira história', desc: 'Publicar o primeiro post', f: c => [c.st.publicos.length, 1] },
    { id: 'cron', gl: '📜', nome: 'Cronista', desc: 'Escrever uma crônica de sessão', f: c => [c.tipo('relato'), 1] },
    { id: 'arq', gl: '❖', nome: 'Arquivista', desc: 'Criar 3 verbetes na Enciclopédia', f: c => [c.tipo('verbete'), 3] },
    { id: 'art', gl: '✦', nome: 'Artista', desc: 'Publicar 2 artes na Galeria', f: c => [c.tipo('arte'), 2] },
    { id: 'voz', gl: '💬', nome: 'Voz ativa', desc: 'Fazer 10 comentários', f: c => [c.st.nCom, 10] },
    { id: 'amado', gl: '⚜', nome: 'Amado pelo povo', desc: 'Receber 10 selos nos posts', f: c => [c.st.reacRec, 10] },
    { id: 'queri', gl: '♥', nome: 'Querido da comunidade', desc: '3 seguidores', f: c => [c.st.seguidores, 3] },
    { id: 'const', gl: '☀', nome: 'Constante', desc: 'Marcar presença em 7 dias', f: c => [c.st.dias, 7] },
    { id: 'aven', gl: '♜', nome: 'Aventureiro', desc: 'Ter um personagem registrado', f: c => [c.st.personagens + c.pjs, 1] },
    { id: 'n5', gl: '⚔', nome: 'Veterano de Verden', desc: 'Chegar ao nível 5 no bot', f: c => [c.bot.nivel || 0, 5] },
    { id: 'n10', gl: '🛡', nome: 'Herói de Verden', desc: 'Chegar ao nível 10 no bot', f: c => [c.bot.nivel || 0, 10] },
    { id: 'n20', gl: '👑', nome: 'Lenda viva', desc: 'Chegar ao nível 20 no bot', f: c => [c.bot.nivel || 0, 20] },
    { id: 'of5', gl: '⚒', nome: 'Artesão', desc: 'Profissão no nível 5', f: c => [(c.bot.profissao || {}).nivel || 0, 5] },
    { id: 'of10', gl: '⚗', nome: 'Mestre de ofício', desc: 'Profissão no nível 10', f: c => [(c.bot.profissao || {}).nivel || 0, 10] },
    { id: 'gui', gl: '⛨', nome: 'Companheiro de guilda', desc: 'Entrar numa guilda', f: c => [c.bot.guilda ? 1 : 0, 1] },
    { id: 'arc', gl: '☄', nome: 'Arcanista', desc: 'Dominar 3 habilidades do Grimório', f: c => [(c.bot.magias || []).length, 3] },
    { id: 'hon', gl: '🏅', nome: 'Honrado', desc: 'Chegar a 10 pontos de honra', f: c => [(c.bot.honra || {}).total || 0, 10] },
    { id: 'rep', gl: '🗣', nome: 'Voz respeitada', desc: 'Chegar a 100 pontos de reputação', f: c => [(c.bot.reputacao || {}).total || 0, 100] },
    { id: 'ct1', gl: '⚖', nome: 'Mercenário', desc: 'Ter um contrato pago', f: c => [c.contratos, 1] },
    { id: 'ct5', gl: '⚜', nome: 'Veterano de contratos', desc: 'Ter 5 contratos pagos', f: c => [c.contratos, 5] },
    { id: 'des', gl: '☾', nome: 'Desafiante', desc: 'Vencer um desafio da semana', f: c => [c.desafios, 1] }
];
function conquistasDe(id, st, bot, aceites, posts, pjs) {
    const pagos = (aceites || []).filter(a => a.user_id === id && a.estado === 'pago');
    const tipoDe = pid => { const p = posts.find(x => x.id === pid); return p && p.meta && p.meta.contrato ? p.meta.contrato.tipo : 'contrato'; };
    const c = {
        st, bot: bot || {}, pjs: pjs || 0, contratos: pagos.length, desafios: pagos.filter(a => tipoDe(a.post_id) === 'desafio').length,
        tipo: t => st.publicos.filter(x => x.tipo === t).length
    };
    return CONQUISTAS.map(q => { const [a, b] = q.f(c); return Object.assign({}, q, { atual: Math.min(a, b), alvo: b, ok: a >= b }); });
}
async function dadosConquistas(p, st) {
    let bot = {}, aceites = [], pjs = 0, posts = [];
    try { const r = await API.botJogador(p); bot = (r && r.publico) || {}; } catch (e) { }
    try { aceites = await API.aceites(); } catch (e) { }
    try { posts = await API.posts(); } catch (e) { }
    try { pjs = ((await API.botPersonagens()).lista || []).filter(c => c.discord_id === did(p)).length; } catch (e) { }
    return { bot, lista: conquistasDe(p.id, st, bot, aceites, posts, pjs), aceites, posts };
}
async function blocoAventureiro(p, st) {
    const dc = await dadosConquistas(p, st), d = dc.bot, ok = dc.lista.filter(x => x.ok);
    const itens = [
        d.nivel ? ['Nível', d.nivel] : null,
        d.guilda ? ['Guilda', esc(d.guilda.nome) + (d.guilda.tag ? ` [${esc(d.guilda.tag)}]` : '')] : null,
        d.profissao ? ['Profissão', `${esc(d.profissao.nome)} ${esc(d.profissao.nivel)}`] : null,
        d.reputacao ? ['Reputação', `${esc(d.reputacao.emoji)} ${esc(d.reputacao.titulo)}`] : null,
        d.honra ? ['Honra', `${esc(d.honra.emoji)} ${esc(d.honra.titulo)}`] : null
    ].filter(Boolean);
    return `<section class="carteirinha" aria-label="Carteirinha da Clave">
        <div class="cart-topo"><b>Carteirinha da Clave</b>${d.id_jogador ? `<span>${esc(d.id_jogador)}</span>` : ''}</div>
        ${itens.length ? `<dl class="cart-dados">${itens.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>` : '<p class="dica">Os dados de jogo aparecem aqui quando o bot sincronizar este jogador.</p>'}
        <div class="cart-conq"><a class="link-suave" href="#/conquistas/${esc(p.id)}">${ok.length} de ${dc.lista.length} conquistas</a>
            ${ok.slice(-8).map(q => `<span class="conq-mini" title="${esc(q.nome)}: ${esc(q.desc)}">${q.gl}</span>`).join('')}</div></section>`;
}

async function vConquistas(id) {
    id = id || S.me.id;
    const p = S.perfis.get(id); if (!p) return { html: vazio('Jogador não encontrado', '', ''), ativo: 'conquistas' };
    const cab = cabVista('Conquistas', id === S.me.id ? 'O que você já conquistou em Verden.' : `Conquistas de ${esc(p.nome)}.`, `<a class="btn" href="#/perfil/${esc(id)}">Ver perfil</a>`);
    try {
        const dados = await dadosSociais(), st = calcStats(id, dados), dc = await dadosConquistas(p, st);
        const ok = dc.lista.filter(x => x.ok).length;
        return { ativo: 'conquistas', html: cab + `<p class="resumo-conq"><b>${ok}</b> de ${dc.lista.length} conquistas</p>
            <div class="conq-grade">${dc.lista.map(q => `<div class="conq papel ${q.ok ? 'ok' : 'trancada'}"><span class="gl" aria-hidden="true">${q.gl}</span>
                <b>${esc(q.nome)}</b><small>${esc(q.desc)}</small>${q.ok ? '<em>Conquistada</em>' : barraJ(q.atual / q.alvo * 100, 'xp') + `<span class="prog">${numPt(q.atual)} / ${numPt(q.alvo)}</span>`}</div>`).join('')}</div>` };
    } catch (e) { return falhaSocial(cab, e, 'conquistas'); }
}

/* ---------- Destaque da semana (no Início) ---------- */
function destaqueSemana(publicados, reac, coms) {
    const lim = Date.now() - 14 * 86400e3;
    const pont = p => reac.filter(r => r.post_id === p.id).length * 2 + coms.filter(c => c.post_id === p.id).length;
    const lista = publicados.filter(p => p.visibilidade === 'todos' && !['missao'].includes(p.tipo) && new Date(p.criado).getTime() >= lim)
        .map(p => [p, pont(p)]).filter(x => x[1] >= 2).sort((a, b) => b[1] - a[1]);
    if (!lista.length) return '';
    const [p] = lista[0], a = perfil(p.autor_id);
    return `<a class="destaque-semana papel" href="#/post/${esc(p.id)}"><span class="ds-rotulo">Destaque da semana</span>
        <b>${esc(p.titulo)}</b><span class="meta">${autorChip(p, a, false)}<span>${quando(p.criado)}</span></span></a>`;
}

/* ---------- Contratos e desafios ---------- */
const ctDe = p => (p && p.meta && p.meta.contrato && p.meta.contrato.ativo) ? p.meta.contrato : null;
const ROTULO_ACEITE = { aceito: 'Aceito', entregue: 'Entregue', pago: 'Pago', recusado: 'Recusado' };
function prazoTxt(c) {
    if (!c.prazo) return '';
    const dias = Math.ceil((new Date(c.prazo + 'T23:59:59') - Date.now()) / 86400e3);
    return dias < 0 ? 'prazo encerrado' : dias === 0 ? 'termina hoje' : `termina em ${dias} dia${dias > 1 ? 's' : ''}`;
}
const encerrado = (post, c) => (post.meta && post.meta.status === 'concluida') || (c.prazo && new Date(c.prazo + 'T23:59:59') < Date.now());

async function vContratos(aba) {
    const cab = cabVista('Contratos e desafios', 'Trabalhos da Clave: aceite, cumpra e receba Mønters e XP direto no bot.',
        ehMestre() ? '<a class="btn" href="#/novo/missao/desafio">Novo desafio</a><a class="btn btn-primario" href="#/novo/missao">Novo contrato</a>' : '');
    try {
        const [posts, aceites] = await Promise.all([API.posts(), API.aceites()]);
        const todos = posts.filter(p => p.tipo === 'missao' && !p.rascunho && ctDe(p));
        aba = ['abertos', 'meus', 'encerrados'].includes(aba) ? aba : 'abertos';
        const meus = new Set(aceites.filter(a => a.user_id === S.me.id).map(a => a.post_id));
        const lista = todos.filter(p => aba === 'meus' ? meus.has(p.id) : aba === 'encerrados' ? encerrado(p, ctDe(p)) : !encerrado(p, ctDe(p)))
            .sort((a, b) => (ctDe(b).tipo === 'desafio') - (ctDe(a).tipo === 'desafio') || b.criado.localeCompare(a.criado));
        const tab = (k, n) => `<a class="aba-i ${aba === k ? 'on' : ''}" href="#/contratos/${k}">${n}</a>`;
        const cartao = p => {
            const c = ctDe(p), mine = aceites.find(a => a.post_id === p.id && a.user_id === S.me.id);
            const usadas = aceites.filter(a => a.post_id === p.id && a.estado !== 'recusado').length;
            return `<a class="contrato papel ${c.tipo === 'desafio' ? 'desafio' : ''}" href="#/post/${esc(p.id)}">
                <span class="ct-tipo">${c.tipo === 'desafio' ? '☾ Desafio' : '⚔ Contrato'}</span><h3>${esc(p.titulo)}</h3>
                <div class="ct-premio"><span>${monters(c.monters)}</span><span>★ ${numPt(c.xp)} XP</span></div>
                <div class="meta"><span>${c.vagas ? `${usadas}/${c.vagas} vagas` : `${usadas} participante${usadas === 1 ? '' : 's'}`}</span>${c.prazo ? `<span>${prazoTxt(c)}</span>` : ''}
                ${mine ? `<span class="etq ct-${esc(mine.estado)}">${ROTULO_ACEITE[mine.estado]}</span>` : ''}</div></a>`;
        };
        return { ativo: 'contratos', html: cab + `<div class="abas-inicio">${tab('abertos', 'Abertos')}${tab('meus', 'Meus')}${tab('encerrados', 'Encerrados')}</div>
            ${lista.length ? `<div class="grade-cards">${lista.map(cartao).join('')}</div>` : vazio(aba === 'meus' ? 'Você ainda não aceitou nada' : 'Nenhum contrato aqui', aba === 'meus' ? 'Aceite um contrato aberto para ele aparecer aqui.' : (ehMestre() ? 'Crie um contrato ou desafio para os jogadores.' : 'Quando o Mestre publicar um contrato, ele aparece aqui.'), '')}` };
    } catch (e) { return falhaSocial(cab, e, 'contratos'); }
}

async function contratoPainel(post) {
    const c = ctDe(post); if (!c) return '';
    let aceites; try { aceites = (await API.aceites()).filter(a => a.post_id === post.id); } catch (e) { return ''; }
    const eu = aceites.find(a => a.user_id === S.me.id), usadas = aceites.filter(a => a.estado !== 'recusado').length;
    const fim = encerrado(post, c), cheio = c.vagas && usadas >= c.vagas;
    const link = a => a.entrega_post_id ? `<a href="#/post/${esc(a.entrega_post_id)}">ver entrega</a>` : '';
    let acao = '';
    if (!eu) acao = fim ? '<p class="dica">Este contrato está encerrado.</p>' : cheio ? '<p class="dica">As vagas acabaram.</p>'
        : `<button class="btn btn-primario" data-acao="ct-aceitar" data-id="${esc(post.id)}">Aceitar ${c.tipo === 'desafio' ? 'o desafio' : 'o contrato'}</button>`;
    else if (eu.estado === 'pago') acao = `<p class="ct-ok">✓ Pago: ${monters(c.monters)} e ★ ${numPt(c.xp)} XP já estão na sua conta do bot.</p>`;
    else if (eu.estado === 'recusado') acao = '<p class="dica">O Mestre recusou esta entrega.</p>';
    else acao = `<p>${eu.estado === 'entregue' ? 'Entrega enviada. Aguarde o Mestre conferir.' : (c.entrega ? 'Você aceitou. Publique seu post e entregue-o aqui.' : 'Você aceitou. Cumpra a missão e avise o Mestre.')} ${link(eu)}</p>
        <div class="barra-acoes">${c.entrega || eu.estado === 'entregue' ? `<button class="btn btn-primario" data-acao="ct-entregar" data-id="${esc(post.id)}">${eu.estado === 'entregue' ? 'Trocar entrega' : 'Entregar'}</button>` : ''}
        <button class="btn" data-acao="ct-sair" data-id="${esc(post.id)}">Desistir</button></div>`;
    const mestre = ehMestre() ? `<div class="ct-mestre"><h3>Participantes</h3>${aceites.length ? aceites.map(a => {
        const q = perfil(a.user_id);
        return `<div class="ct-linha">${avatarHtml(q, 'av-pp')}<span><b>${esc(q.nome)}</b> <span class="etq ct-${esc(a.estado)}">${ROTULO_ACEITE[a.estado]}</span> ${link(a)}${a.nota ? `<small>“${esc(a.nota)}”</small>` : ''}</span>
            <span class="ct-bt">${a.estado !== 'pago' ? `<button class="btn btn-peq btn-primario" data-acao="ct-pagar" data-id="${esc(post.id)}" data-u="${esc(a.user_id)}">Pagar</button>` : ''}
            ${a.estado !== 'pago' && a.estado !== 'recusado' ? `<button class="btn btn-peq" data-acao="ct-recusar" data-id="${esc(post.id)}" data-u="${esc(a.user_id)}">Recusar</button>` : ''}</span></div>`;
    }).join('') : '<p class="dica">Ninguém aceitou ainda.</p>'}</div>` : '';
    return `<section class="ct-painel papel"><div class="ct-cab"><b>${c.tipo === 'desafio' ? '☾ Desafio' : '⚔ Contrato'}</b>
        <span>${monters(c.monters)}</span><span>★ ${numPt(c.xp)} XP</span><span>${c.vagas ? `${usadas}/${c.vagas} vagas` : 'vagas livres'}</span>${c.prazo ? `<span>${prazoTxt(c)}</span>` : ''}</div>
        ${acao}${mestre}</section>`;
}
async function depoisContrato() { await rotear(true); }
Object.assign(ACOES_EDITOR, {
    async 'ct-aceitar'(el) { await API.aceitarContrato(el.dataset.id); toast('Contrato aceito'); await depoisContrato(); },
    async 'ct-sair'(el) { if (!await confirmar('Desistir?', 'Você sai deste contrato.', 'Desistir', true)) return; await API.sairContrato(el.dataset.id); toast('Você saiu do contrato'); await depoisContrato(); },
    async 'ct-recusar'(el) { await API.recusarAceite(el.dataset.id, el.dataset.u); toast('Entrega recusada'); await depoisContrato(); },
    async 'ct-pagar'(el) {
        const q = perfil(el.dataset.u);
        if (!await confirmar('Pagar recompensa?', `O bot vai depositar a recompensa na conta de ${q.nome}. Isso só acontece uma vez por pessoa e fica registrado.`, 'Pagar')) return;
        el.disabled = true; toast('Enviando ao bot…');
        try { await API.pagarContrato(el.dataset.id, el.dataset.u); toast('Pago e registrado'); } catch (e) { el.disabled = false; throw e; }
        await depoisContrato();
    },
    async 'ct-entregar'(el) {
        const meus = (await API.posts()).filter(p => p.autor_id === S.me.id && !p.rascunho && p.tipo !== 'missao');
        const m = abrirModal(`<h2>Entregar</h2><div class="campo"><label for="ct-post">Seu post de entrega</label>
            <select id="ct-post"><option value="">Escolha um post publicado</option>${meus.map(p => `<option value="${esc(p.id)}">${esc(p.titulo)}</option>`).join('')}</select>
            ${meus.length ? '' : '<p class="dica">Você ainda não tem posts publicados. <a href="#/novo">Crie um</a> e volte aqui.</p>'}</div>
            <div class="campo"><label for="ct-nota">Recado ao Mestre (opcional)</label><textarea id="ct-nota" maxlength="400" rows="3"></textarea></div>
            <div class="modal-acoes"><button class="btn" data-acao="fechar-modal">Cancelar</button><button class="btn btn-primario" data-acao="ct-entregar-ok" data-id="${esc(el.dataset.id)}">Entregar</button></div>`);
        return m;
    },
    async 'ct-entregar-ok'(el) {
        const post = $('#ct-post').value, nota = $('#ct-nota').value;
        if (!post) return toast('Escolha o post que você publicou para esta entrega.', true);
        await API.entregarContrato(el.dataset.id, post, nota); fecharModal(); toast('Entrega enviada'); await depoisContrato();
    },
    'fechar-modal'() { fecharModal(); }
});

/* ---------- Loja, classificados, pedidos ---------- */
async function meuSaldo() {
    try { const r = await API.botJogador(S.me); return r && r.privado ? r.privado.monters : null; } catch (e) { return null; }
}
async function vLoja(aba) {
    aba = ['itens', 'grimorio', 'classificados', 'pedidos'].includes(aba) ? aba : 'itens';
    const cab = cabVista('Loja de Verden', 'Compre itens com seus Mønters. O bot desconta o valor e põe o item no seu inventário.',
        ehMestre() && aba === 'itens' ? '<button class="btn" data-acao="loja-importar">Importar do bot</button><button class="btn btn-primario" data-acao="loja-form">Novo item</button>' : (aba === 'classificados' ? '<button class="btn btn-primario" data-acao="classif-form">Novo anúncio</button>' : ''));
    const tab = (k, n) => `<a class="aba-i ${aba === k ? 'on' : ''}" href="#/loja/${k}">${n}</a>`;
    const abas = `<div class="abas-inicio">${tab('itens', 'Loja')}${tab('grimorio', 'Grimório')}${tab('classificados', 'Classificados')}${tab('pedidos', 'Pedidos')}</div>`;
    try {
        let corpo = '';
        if (aba === 'itens') {
            const [lista, saldo] = await Promise.all([API.loja(), meuSaldo()]);
            const vis = lista.filter(i => i.ativo || ehMestre());
            corpo = `${saldo != null ? `<p class="saldo">Seu saldo: <b>${monters(saldo)}</b></p>` : '<p class="dica">Seu saldo aparece aqui depois que o bot sincronizar você.</p>'}
                ${vis.length ? porCategoria(vis).map(([cat, itens]) => `${cat || porCategoria(vis).length > 1 ? `<h2 class="loja-cat">${esc(cat || 'Outros')}</h2>` : ''}<div class="grade-cards">${itens.map(i => {
                    const esg = i.estoque != null && i.estoque <= 0;
                    const rar = raridadeDe(i); return `<div class="item-loja papel rar-${rar} ${i.ativo ? '' : 'oculto'}"><span class="rar-tag">${RARIDADE_NOME[rar]}</span>${urlSegura(i.imagem) ? `<div class="il-img" ${bg(i.imagem)}></div>` : ''}
                    <h3>${esc(i.nome)} ${estrelaHtml('loja', i.id, i.nome, '#/loja')}</h3><p>${esc(i.descricao)}</p>
                    <div class="il-pe"><b>${monters(i.preco)}</b>${typeof tendHtml === 'function' ? tendHtml(i) : ''}${i.estoque != null ? `<small>${esg ? 'esgotado' : i.estoque + ' em estoque'}</small>` : ''}</div>
                    <div class="barra-acoes"><button class="btn btn-primario" data-acao="loja-comprar" data-id="${esc(i.id)}" ${esg || !i.ativo ? 'disabled' : ''}>Comprar</button>
                    ${ehMestre() ? `${typeof precoBtn === 'function' ? precoBtn(i) : ''}<button class="btn btn-peq" data-acao="loja-form" data-id="${esc(i.id)}">Editar</button><button class="btn btn-peq btn-perigo" data-acao="loja-apagar" data-id="${esc(i.id)}">Apagar</button>` : ''}</div>
                    ${i.ativo ? '' : '<small class="dica">Oculto dos jogadores</small>'}</div>`;
                }).join('')}</div>`).join('') : vazio('A loja está vazia', ehMestre() ? 'Cadastre o primeiro item. Use o nome exatamente como ele existe no bot.' : 'O Mestre ainda não colocou itens à venda.', '')}`;
        } else if (aba === 'grimorio') {
            const [lista, saldo, bot] = await Promise.all([API.grimorio(), meuSaldo(), API.botJogador(S.me).catch(() => null)]);
            const tem = new Set(((bot && bot.publico && bot.publico.magias) || []).map(normWiki));
            const grupos = new Map(); lista.forEach(h => { const c = h.categoria || 'Outras'; if (!grupos.has(c)) grupos.set(c, []); grupos.get(c).push(h); });
            corpo = `${saldo != null ? `<p class="saldo">Seu saldo: <b>${monters(saldo)}</b></p>` : '<p class="dica">Seu saldo aparece aqui depois que o bot sincronizar você.</p>'}
                <p class="dica">Aprender uma habilidade custa Mønters e vai direto para o seu grimório no bot. Nenhum poder pode ser trocado por outro.</p>
                ${lista.length ? [...grupos].map(([cat, hs]) => `<h2 class="loja-cat">${esc(cat)}</h2><div class="grade-cards magias">${hs.map(h => cartaoMagia(h, tem.has(normWiki(h.nome)), saldo, true)).join('')}</div>`).join('') : vazio('O grimório ainda não chegou ao site', 'O bot envia as habilidades quando liga (e a cada 10 minutos). Confira se o supabase-grimorio.sql foi rodado e use /diagnostico_site no Discord.', '')}`;
        } else if (aba === 'classificados') {
            const lista = await API.classificados();
            corpo = `<p class="dica">Aqui os jogadores anunciam trocas e vendas entre si. A negociação é combinada entre vocês (no Discord, por exemplo): o site não transfere itens.</p>
                ${lista.length ? `<div class="grade-cards">${lista.map(c => {
                    const a = perfil(c.autor_id), meu = podeMexer(c.autor_id);
                    return `<div class="classif papel ${c.status === 'fechado' ? 'fechado' : ''}"><h3>${esc(c.titulo)}</h3><p>${esc(c.descricao)}</p>
                    <div class="meta">${avatarHtml(a, 'av-pp')}<a href="#/perfil/${esc(a.id)}">${esc(a.nome)}</a><span>${quando(c.criado)}</span>${c.preco ? `<span class="etq">${esc(c.preco)}</span>` : ''}${c.status === 'fechado' ? '<span class="etq">fechado</span>' : ''}</div>
                    ${meu ? `<div class="barra-acoes"><button class="btn btn-peq" data-acao="classif-estado" data-id="${esc(c.id)}" data-s="${c.status === 'aberto' ? 'fechado' : 'aberto'}">${c.status === 'aberto' ? 'Marcar como fechado' : 'Reabrir'}</button>
                    <button class="btn btn-peq btn-perigo" data-acao="classif-apagar" data-id="${esc(c.id)}">Apagar</button></div>` : ''}</div>`;
                }).join('')}</div>` : vazio('Nenhum anúncio', 'Anuncie um item que você quer trocar ou vender.', '<button class="btn btn-primario" data-acao="classif-form">Novo anúncio</button>')}`;
        } else {
            const ped = await API.pedidos();
            const nome = p => p.tipo === 'comprar' ? `Compra: ${p.dados.nome || 'item'}` : p.tipo === 'comprar_magia' ? `Grimório: ${p.dados.nome || 'habilidade'}` : p.tipo === 'vender' ? `Venda: ${p.dados.nome || 'item'}` : p.tipo === 'usar' ? `Uso: ${p.dados.nome || 'item'}` : p.tipo === 'presenca' ? 'Presença' : p.tipo === 'pagar_jogador' ? 'Pagamento a jogador' : 'Pagamento de contrato';
            corpo = ped.length ? `<div class="avisos">${ped.map(p => `<div class="aviso"><span class="aviso-txt"><b>${esc(nome(p))}</b>${ehMestre() ? ` · ${esc(perfil(p.solicitante).nome)}` : ''}
                <span class="etq ped-${esc(p.status)}">${p.status === 'ok' ? 'concluído' : p.status === 'erro' ? 'recusado' : 'na fila'}</span>
                ${p.resultado ? `<small>${esc(p.resultado)}</small>` : ''}<small>${quando(p.criado)}</small></span></div>`).join('')}</div>` : vazio('Nenhum pedido ainda', 'Suas compras aparecem aqui, com o que o bot respondeu.', '');
        }
        return { ativo: 'loja', html: cab + abas + corpo };
    } catch (e) { return falhaSocial(cab + abas, e, 'loja'); }
}
Object.assign(ACOES_EDITOR, {
    async 'inv-usar'(el) {
        el.disabled = true; toast('Falando com o bot…');
        try { const r = await API.usar(el.dataset.nome); toast(r.resultado || 'Item usado'); }
        catch (e) { el.disabled = false; throw e; }
        await rotear(true);
    },
    async 'presenca'(el) {
        el.disabled = true; toast('Falando com o bot…');
        try { const r = await API.presenca(el.dataset.estado); toast(r.resultado || 'Pronto'); }
        catch (e) { el.disabled = false; throw e; }
        await rotear(true);
    }
});
Object.assign(ACOES_EDITOR, {
    'inv-vender'(el) {
        const nome = el.dataset.nome, max = +el.dataset.max || 1, preco = +el.dataset.preco || 0;
        abrirModal(`<h2>Vender ${esc(nome)}</h2><p class="dica">A loja paga o valor cheio do item: ${monters(preco)} cada.</p>
            <div class="qtd-box" data-preco="${preco}" data-max="${Math.min(99, max)}" data-saldo="" data-vender="1">
              <button class="btn" data-acao="qtd-menos" aria-label="Menos">−</button><b id="q-n" aria-live="polite">1</b><button class="btn" data-acao="qtd-mais" aria-label="Mais">+</button></div>
            <p class="qtd-total">Você recebe: <b id="q-total">${monters(preco)}</b></p>
            <div class="modal-acoes"><button class="btn" data-acao="fechar-modal">Cancelar</button><button class="btn btn-primario" id="q-ok" data-acao="inv-vender-ok" data-nome="${esc(nome)}">Vender</button></div>`);
    },
    'inv-descartar'(el) {
        const nome = el.dataset.nome, max = Math.min(999, +el.dataset.max || 1);
        abrirModal(`<h2>Descartar ${esc(nome)}</h2><p class="dica">O item sai do seu inventário e <b>não volta</b>. Você não recebe Mønters. Para ganhar Mønters, use Vender.</p>
            <label>Quantidade (você tem ${numPt(max)})<input type="number" id="desc-qtd" min="1" max="${max}" value="1"></label>
            <div class="modal-acoes"><button class="btn" data-acao="fechar-modal">Cancelar</button><button class="btn btn-perigo" data-acao="inv-descartar-ok" data-nome="${esc(nome)}" data-max="${max}">Descartar</button></div>`);
    },
    async 'inv-descartar-ok'(el) {
        const max = +el.dataset.max || 1, n = Math.max(1, Math.min(max, Math.floor(+$('#desc-qtd').value || 1))); el.disabled = true; toast('Falando com o bot…');
        try { const r = await API.descartar(el.dataset.nome, n); fecharModal(); toast(r.resultado || 'Item descartado'); }
        catch (e) { el.disabled = false; throw e; }
        await rotear(true);
    },
    async 'inv-vender-ok'(el) {
        const n = +$('#q-n').textContent || 1; el.disabled = true; toast('Falando com o bot…');
        try { const r = await API.vender(el.dataset.nome, n); fecharModal(); toast(r.resultado || 'Venda concluída'); }
        catch (e) { el.disabled = false; throw e; }
        await rotear(true);
    },
    async 'pagar-jogador'() {
        const outros = Array.from(S.perfis.values()).filter(x => x.aprovado && x.id !== S.me.id && (API.modo !== 'real' || (x.discord_id && x.discord_id !== S.me.discord_id)));
        abrirModal(`<h2>Pagar jogador</h2><label>Para quem<select id="pg-quem">${outros.map(x => `<option value="${esc(x.id)}">${esc(x.nome)}</option>`).join('')}</select></label>
            <label>Quantos Mønters<input type="number" id="pg-valor" min="1" step="1" value="10"></label>
            <p class="dica">O valor sai do seu saldo e vai direto para a pessoa, como o /pagamento do Discord.</p>
            <div class="modal-acoes"><button class="btn" data-acao="fechar-modal">Cancelar</button><button class="btn btn-primario" data-acao="pagar-jogador-ok">Pagar</button></div>`);
    },
    async 'pagar-jogador-ok'(el) {
        const quem = $('#pg-quem').value, valor = +$('#pg-valor').value;
        if (!quem || !(valor >= 1)) return toast('Escolha a pessoa e um valor maior que zero.', true);
        el.disabled = true; toast('Falando com o bot…');
        try { const r = await API.pagarJogador(quem, valor); fecharModal(); toast(r.resultado || 'Pagamento feito'); }
        catch (e) { el.disabled = false; throw e; }
        await rotear(true);
    },
    'rolar-dado'(el) { const n = +el.dataset.n, v = 1 + Math.floor(Math.random() * n); $('#dado-res').textContent = `d${n}: ${v}`; },
    'rolar-formula'() {
        const f = ($('#dado-formula').value || '').replace(/\s+/g, '').toLowerCase(), m = f.match(/^(\d{0,2})d(\d{1,3})([+-]\d{1,4})?$/);
        if (!m) return toast('Use o formato 2d20+3', true);
        const q = +(m[1] || 1), n = +m[2], b = +(m[3] || 0); if (q < 1 || q > 50 || n < 2) return toast('Quantidade ou dado inválido', true);
        const r = Array.from({ length: q }, () => 1 + Math.floor(Math.random() * n)), tot = r.reduce((x, y) => x + y, 0) + b;
        $('#dado-res').textContent = `${f}: [${r.join(', ')}]${b ? (b > 0 ? ' + ' : ' − ') + Math.abs(b) : ''} = ${tot}`;
    }
});
Object.assign(ACOES_EDITOR, {
    async 'magia-ver'(el) {
        const [lista, reg] = await Promise.all([API.grimorio(), API.botJogador(S.me).catch(() => null)]);
        const h = lista.find(x => x.nome === el.dataset.nome); if (!h) return;
        const tem = new Set(((reg && reg.publico && reg.publico.magias) || []).map(normWiki)).has(normWiki(h.nome)), saldo = reg && reg.privado ? reg.privado.monters : null, esp = !h.preco;
        const dn = danoDe(h.descricao), df = defesaDe(h.descricao);
        abrirModal(`<h2>${esc(h.emoji || '✦')} ${esc(h.nome)}</h2><div class="chips-l">${chipsMagia(h)}</div>
            <p>${esc(h.descricao || 'Sem descrição registrada no bot.')}</p>${h.nota ? `<p class="mg-nota">${esc(h.nota)}</p>` : ''}
            <dl class="ficha-dl"><dt>Preço</dt><dd>${esp ? 'Requer missão (só o Mestre concede)' : monters(h.preco)}</dd>
            ${dn ? `<dt>Dano</dt><dd>${esc(dn)}</dd>` : ''}${df ? `<dt>Defesa</dt><dd>${esc(df)}</dd>` : ''}
            <dt>Situação</dt><dd>${tem ? '✅ Você já aprendeu' : esp ? '🔒 Indisponível para compra' : saldo == null ? 'Seu saldo aparece quando o bot sincronizar você' : saldo >= h.preco ? `🟢 Você pode comprar (sobram ${monters(saldo - h.preco)})` : `💸 Faltam ${monters(h.preco - saldo)}`}</dd></dl>
            <p class="dica">Nenhum poder pode ser trocado por outro, mesmo de valor igual.</p>
            <div class="modal-acoes"><button class="btn" data-acao="fechar-modal">Fechar</button>${!tem && !esp ? `<button class="btn btn-primario" data-acao="magia-comprar" data-nome="${esc(h.nome)}">Aprender</button>` : ''}</div>`);
    },
    async 'item-ver'(el) {
        const nome = el.dataset.nome;
        const [reg, cat, loja] = await Promise.all([API.botJogador(S.me).catch(() => null), API.catalogoBot().catch(() => []), API.loja().catch(() => [])]);
        const it = reg && reg.privado ? (reg.privado.itens || []).find(x => x.nome === nome) : null;
        const c = cat.find(x => normWiki(x.nome) === normWiki(nome)), l = loja.find(x => x.ativo && normWiki(x.nome) === normWiki(nome));
        const desc = (it && it.descricao) || (c && c.descricao) || '', preco = it && it.preco != null ? it.preco : c ? c.preco : null;
        abrirModal(`<h2>${esc(nome)}</h2><div class="chips-l">${c && c.categoria ? `<span class="etq">${esc(c.categoria)}</span>` : ''}${it && it.usavel ? '<span class="etq etq-def">🧪 usável</span>' : ''}</div>
            <p>${esc(desc || 'Sem descrição registrada no bot.')}</p>
            <dl class="ficha-dl">${it ? `<dt>Você tem</dt><dd>${numPt(it.qtd)}</dd>` : ''}${preco != null ? `<dt>Vale (venda)</dt><dd>${monters(preco)}${it && it.qtd > 1 ? ` cada · ${monters(preco * it.qtd)} no total` : ''}</dd>` : ''}
            <dt>Na loja do site</dt><dd>${l ? `${monters(l.preco)}${l.estoque != null ? ` · ${l.estoque} em estoque` : ''}` : 'não está à venda'}</dd></dl>
            <div class="modal-acoes"><button class="btn" data-acao="fechar-modal">Fechar</button>
            ${it && it.usavel ? `<button class="btn btn-primario" data-acao="inv-usar" data-nome="${esc(nome)}">Usar</button>` : ''}
            ${it && preco ? `<button class="btn" data-acao="inv-vender" data-nome="${esc(nome)}" data-max="${+it.qtd || 1}" data-preco="${+preco}">Vender</button>` : ''}
            ${l ? `<button class="btn" data-acao="loja-comprar" data-id="${esc(l.id)}">Comprar mais</button>` : ''}</div>`);
    }
});
Object.assign(ACOES_EDITOR, {
    async 'magia-comprar'(el) {
        const nome = el.dataset.nome, lista = await API.grimorio(), h = lista.find(x => x.nome === nome); if (!h) return;
        const saldo = await meuSaldo();
        abrirModal(`<h2>Aprender ${esc(h.nome)}</h2><p class="dica">${esc(h.descricao)}</p>
            <p class="qtd-total">Preço: <b>${monters(h.preco)}</b>${saldo != null ? ` · saldo depois: <b>${monters(saldo - h.preco)}</b>` : ''}</p>
            ${saldo != null && saldo < h.preco ? '<p class="dica">Mønters insuficientes.</p>' : ''}
            <div class="modal-acoes"><button class="btn" data-acao="fechar-modal">Cancelar</button><button class="btn btn-primario" data-acao="magia-comprar-ok" data-nome="${esc(h.nome)}" ${saldo != null && saldo < h.preco ? 'disabled' : ''}>Aprender</button></div>`);
    },
    async 'magia-comprar-ok'(el) {
        el.disabled = true; toast('Falando com o bot…');
        try { const r = await API.comprarMagia(el.dataset.nome); fecharModal(); toast(r.resultado || 'Habilidade aprendida'); selar(); }
        catch (e) { el.disabled = false; throw e; }
        await rotear(true);
    },
    async 'loja-comprar'(el) {
        const [lista, saldo] = await Promise.all([API.loja(), meuSaldo()]), it = lista.find(x => x.id === el.dataset.id); if (!it) return;
        const max = Math.max(1, Math.min(99, it.estoque != null ? it.estoque : 99));
        abrirModal(`<h2>Comprar ${esc(it.nome)}</h2><p class="dica">${esc(it.descricao)}</p>
            <div class="qtd-box" data-preco="${it.preco}" data-max="${max}" data-saldo="${saldo == null ? '' : saldo}">
              <button class="btn" data-acao="qtd-menos" aria-label="Menos">−</button><b id="q-n" aria-live="polite">1</b><button class="btn" data-acao="qtd-mais" aria-label="Mais">+</button></div>
            <p class="qtd-total">Total: <b id="q-total">${monters(it.preco)}</b>${saldo != null ? ` · saldo depois: <b id="q-depois">${monters(saldo - it.preco)}</b>` : ''}</p>
            <p class="dica" id="q-aviso" hidden>Mønters insuficientes para esta quantidade.</p>
            <div class="modal-acoes"><button class="btn" data-acao="fechar-modal">Cancelar</button><button class="btn btn-primario" id="q-ok" data-acao="loja-comprar-ok" data-id="${esc(it.id)}">Comprar</button></div>`);
        atualizaQtd(0);
    },
    'qtd-mais'() { atualizaQtd(1); },
    'qtd-menos'() { atualizaQtd(-1); },
    async 'loja-comprar-ok'(el) {
        const n = +$('#q-n').textContent || 1;
        el.disabled = true; toast('Falando com o bot…');
        try { const r = await API.comprar(el.dataset.id, n); fecharModal(); toast(r.resultado || 'Compra concluída'); selar(); }
        catch (e) { el.disabled = false; throw e; }
        await rotear(true);
    },
    async 'loja-importar'() {
        const [cat, lista] = await Promise.all([API.catalogoBot(), API.loja()]);
        const tem = new Set(lista.map(x => normWiki(x.nome))), livres = cat.filter(c => !tem.has(normWiki(c.nome)));
        if (!cat.length) return abrirModal(`<h2>Importar do bot</h2><p class="dica">O catálogo do bot ainda não chegou ao site. Ele é enviado quando o bot liga (e a cada 10 minutos). Confira com /diagnostico_site no Discord.</p><div class="modal-acoes"><button class="btn" data-acao="fechar-modal">Fechar</button></div>`);
        abrirModal(`<h2>Importar do bot</h2><p class="dica">Marque o que vai à venda. O preço inicial é o do bot; você ajusta depois.</p>
            <input type="search" id="imp-q" placeholder="Filtrar por nome…" aria-label="Filtrar">
            <div class="imp-lista" id="imp-lista">${livres.length ? livres.map(c => `<label class="imp-item" data-busca="${esc(normWiki(c.nome + ' ' + c.categoria))}"><input type="checkbox" value="${esc(c.nome)}">
                <span><b>${esc(c.nome)}</b><small>${esc(c.categoria)} · ${monters(c.preco)}${c.descricao ? ' · ' + esc(c.descricao) : ''}</small></span></label>`).join('') : '<p class="dica">Todos os itens do bot já estão na loja.</p>'}</div>
            <div class="modal-acoes"><button class="btn" data-acao="fechar-modal">Cancelar</button><button class="btn btn-primario" data-acao="loja-importar-ok">Pôr à venda</button></div>`);
        $('#imp-q').oninput = ev => { const q = normWiki(ev.target.value); $$('#imp-lista .imp-item').forEach(l => { l.hidden = !!q && !l.dataset.busca.includes(q); }); };
    },
    async 'loja-importar-ok'() {
        const marcados = $$('#imp-lista input:checked').map(i => i.value); if (!marcados.length) return toast('Marque pelo menos um item.', true);
        const cat = await API.catalogoBot(); let n = 0;
        for (const nome of marcados) { const c = cat.find(x => x.nome === nome); if (c) { await API.salvarItemLoja({ nome: c.nome, categoria: c.categoria, descricao: c.descricao, preco: c.preco, estoque: null, ativo: true }); n++; } }
        fecharModal(); toast(n + ' item(ns) na loja'); await rotear(true);
    },
    async 'loja-form'(el) {
        const it = el.dataset.id ? (await API.loja()).find(x => x.id === el.dataset.id) : null;
        abrirModal(`<h2>${it ? 'Editar item' : 'Novo item'}</h2>
            <div class="campo"><label for="lj-nome">Nome (igual ao do bot)</label><input id="lj-nome" maxlength="80" value="${esc(it ? it.nome : '')}"></div>
            <div class="campo"><label for="lj-desc">Descrição</label><textarea id="lj-desc" rows="2" maxlength="300">${esc(it ? it.descricao : '')}</textarea></div>
            <div class="grade"><div class="campo"><label for="lj-preco">Preço em Mønters</label><input type="number" min="0" id="lj-preco" value="${it ? it.preco : 10}"></div>
            <div class="campo"><label for="lj-est">Estoque (vazio = ilimitado)</label><input type="number" min="0" id="lj-est" value="${it && it.estoque != null ? it.estoque : ''}"></div></div>
            <div class="campo"><label for="lj-cat">Categoria (opcional)</label><input id="lj-cat" maxlength="40" value="${esc(it ? it.categoria || '' : '')}" placeholder="Cura, Vestes, Itens…"></div>
            <div class="campo"><label for="lj-img">Imagem (link, opcional)</label><input id="lj-img" value="${esc(it ? it.imagem || '' : '')}" placeholder="https://…"></div>
            <label class="chk"><input type="checkbox" id="lj-ativo" ${!it || it.ativo ? 'checked' : ''}> À venda</label>
            <div class="modal-acoes"><button class="btn" data-acao="fechar-modal">Cancelar</button><button class="btn btn-primario" data-acao="loja-salvar" data-id="${esc(it ? it.id : '')}">Salvar</button></div>`);
    },
    async 'loja-salvar'(el) {
        const nome = $('#lj-nome').value.trim(); if (!nome) return toast('Dê um nome ao item.', true);
        await API.salvarItemLoja({ id: el.dataset.id || null, categoria: $('#lj-cat').value, nome, descricao: $('#lj-desc').value, preco: $('#lj-preco').value, estoque: $('#lj-est').value, imagem: urlSegura($('#lj-img').value) || null, ativo: $('#lj-ativo').checked });
        fecharModal(); toast('Item salvo'); await rotear(true);
    },
    async 'loja-apagar'(el) { if (!await confirmar('Apagar item?', 'Ele sai da loja.', 'Apagar', true)) return; await API.apagarItemLoja(el.dataset.id); toast('Item apagado'); await rotear(true); },
    'classif-form'() {
        abrirModal(`<h2>Novo anúncio</h2><div class="campo"><label for="cl-tit">O que você oferece ou procura</label><input id="cl-tit" maxlength="100"></div>
            <div class="campo"><label for="cl-desc">Detalhes</label><textarea id="cl-desc" rows="3" maxlength="500"></textarea></div>
            <div class="campo"><label for="cl-preco">Preço ou troca (opcional)</label><input id="cl-preco" maxlength="60" placeholder="ex.: 50 Mønters, ou troca"></div>
            <div class="modal-acoes"><button class="btn" data-acao="fechar-modal">Cancelar</button><button class="btn btn-primario" data-acao="classif-salvar">Publicar</button></div>`);
    },
    async 'classif-salvar'() {
        const t = $('#cl-tit').value.trim(); if (!t) return toast('Escreva um título.', true);
        await API.salvarClassificado({ titulo: t, descricao: $('#cl-desc').value, preco: $('#cl-preco').value }); fecharModal(); toast('Anúncio publicado'); await rotear(true);
    },
    async 'classif-estado'(el) { await API.mudarClassificado(el.dataset.id, el.dataset.s); await rotear(true); },
    async 'classif-apagar'(el) { if (!await confirmar('Apagar anúncio?', '', 'Apagar', true)) return; await API.apagarClassificado(el.dataset.id); await rotear(true); }
});

/* ---------- Ranking ---------- */
async function vRanking(aba) {
    const cab = cabVista('Ranking de Verden', 'Quem mais se destaca na campanha, pelos dados do bot e do site.');
    try {
        const [todos, dados] = await Promise.all([API.botTodos(), dadosSociais()]);
        const abas = [['nivel', 'Nível'], ['reputacao', 'Reputação'], ['honra', 'Honra'], ['profissao', 'Profissão'], ['pontos', 'Pontos do site'], ['guildas', 'Guildas']];
        aba = abas.some(a => a[0] === aba) ? aba : 'nivel';
        const pessoa = id => perfil(id);
        let linhas = [];
        if (aba === 'guildas') {
            const g = new Map();
            todos.forEach(x => { const gi = x.dados.guilda; if (!gi) return; const o = g.get(gi.nome) || { nome: gi.nome, tag: gi.tag, n: 0, soma: 0 }; o.n++; o.soma += x.dados.nivel || 1; g.set(gi.nome, o); });
            linhas = Array.from(g.values()).sort((a, b) => b.soma - a.soma).map(o => ({ nome: `<a href="#/guilda/${encodeURIComponent(o.nome)}">${esc(o.nome)}</a>` + (o.tag ? ` <span class="etq">${esc(o.tag)}</span>` : ''), valor: `${o.n} membro${o.n > 1 ? 's' : ''} · níveis somados: ${o.soma}` }));
        } else {
            const valor = {
                nivel: x => (x.dados.nivel || 1) * 1e6 + (x.dados.xp || 0), reputacao: x => (x.dados.reputacao || {}).total,
                honra: x => (x.dados.honra || {}).total, profissao: x => (x.dados.profissao || {}).nivel, pontos: x => calcStats(x.perfil_id, dados).pontos
            }[aba];
            const txt = {
                nivel: x => `Nível ${x.dados.nivel || 1} · ${numPt(x.dados.xp)} XP`, reputacao: x => `${(x.dados.reputacao || {}).emoji || ''} ${(x.dados.reputacao || {}).titulo || ''} · ${numPt((x.dados.reputacao || {}).total)}`,
                honra: x => `${(x.dados.honra || {}).emoji || ''} ${(x.dados.honra || {}).titulo || ''} · ${numPt((x.dados.honra || {}).total)}`,
                profissao: x => `${(x.dados.profissao || {}).nome || ''} · nível ${(x.dados.profissao || {}).nivel}`, pontos: x => `${numPt(calcStats(x.perfil_id, dados).pontos)} pontos`
            }[aba];
            const base = aba === 'pontos' ? Array.from(S.perfis.values()).filter(p => p.aprovado).map(p => ({ perfil_id: p.id, dados: {} })) : todos;
            linhas = base.filter(x => valor(x) != null && !(aba !== 'pontos' && valor(x) === undefined) && perfil(x.perfil_id).aprovado !== false)
                .sort((a, b) => valor(b) - valor(a)).map(x => ({ id: x.perfil_id, nome: esc(pessoa(x.perfil_id).nome), valor: esc(txt(x)) }));
        }
        const medalha = i => ['🥇', '🥈', '🥉'][i] || (i + 1);
        return { ativo: 'ranking', html: cab + `<div class="abas-inicio">${abas.map(([k, n]) => `<a class="aba-i ${aba === k ? 'on' : ''}" href="#/ranking/${k}">${n}</a>`).join('')}</div>
            ${linhas.length ? `<ol class="rank">${linhas.map((l, i) => `<li class="papel"><span class="pos">${medalha(i)}</span>
                ${l.id ? `<a class="rk-nome" href="#/perfil/${esc(l.id)}">${avatarHtml(pessoa(l.id), 'av-pp')}${l.nome}</a>` : `<span class="rk-nome">${l.nome}</span>`}<span class="rk-val">${l.valor}</span></li>`).join('')}</ol>`
                : vazio('Ainda sem dados', 'O ranking aparece quando o bot sincronizar os jogadores.', '')}` };
    } catch (e) { return falhaSocial(cab, e, 'ranking'); }
}

/* ---------- Caderno de aventura ---------- */
async function vCaderno(userId) {
    const eu = !userId || userId === S.me.id; userId = eu ? S.me.id : userId;
    if (!eu && !ehMestre()) return { ativo: 'caderno', html: vazio('Caderno privado', 'Só o dono e o Mestre leem este caderno.', '') };
    const cab = cabVista(eu ? 'Meu caderno de aventura' : `Caderno de ${esc(perfil(userId).nome)}`, 'Anotações privadas: pessoas, lugares, itens e conquistas. Só você e o Mestre leem.');
    try {
        const [lista, pjs] = await Promise.all([API.caderno(userId), API.botPersonagens().catch(() => ({ lista: [] }))]);
        const meusPJ = (pjs.lista || []).filter(c => c.discord_id === did(perfil(userId))).map(c => c.nome);
        const filtro = S.cadFiltro || 'todos';
        const vis = lista.filter(e => filtro === 'todos' || e.tipo === filtro);
        const mestreSeletor = ehMestre() ? `<div class="jog-mesa">${Array.from(S.perfis.values()).filter(x => x.aprovado).map(x => `<a class="jog-mini ${x.id === userId ? 'on' : ''}" href="#/caderno/${esc(x.id)}">${avatarHtml(x, 'av-pp')}<span>${esc(x.nome)}</span></a>`).join('')}</div>` : '';
        const form = eu ? `<form class="cad-form papel" data-acao="cad-salvar" onsubmit="return false"><div class="grade">
            <div class="campo"><label for="cd-tipo">Tipo</label><select id="cd-tipo">${Object.entries(TIPOS_CADERNO).map(([k, v]) => `<option value="${k}">${v[0]} ${v[1]}</option>`).join('')}</select></div>
            <div class="campo"><label for="cd-pj">Personagem</label><input id="cd-pj" list="dl-pj" maxlength="60" placeholder="quem escreveu"><datalist id="dl-pj">${meusPJ.map(n => `<option value="${esc(n)}">`).join('')}</datalist></div>
            <div class="campo"><label for="cd-tit">Título</label><input id="cd-tit" maxlength="100" placeholder="Madre Ilvane, a ponte velha…"></div></div>
            <div class="campo"><label for="cd-txt">Anotação</label><textarea id="cd-txt" rows="3" maxlength="2000"></textarea></div>
            <button type="button" class="btn btn-primario" data-acao="cad-salvar">Guardar no caderno</button></form>` : '';
        const filtros = `<div class="filtros"><button class="filtro ${filtro === 'todos' ? 'on' : ''}" data-acao="cad-filtro" data-f="todos">Tudo</button>${Object.entries(TIPOS_CADERNO).map(([k, v]) => `<button class="filtro ${filtro === k ? 'on' : ''}" data-acao="cad-filtro" data-f="${k}">${v[0]} ${v[1]}</button>`).join('')}</div>`;
        return { ativo: 'caderno', html: cab + mestreSeletor + form + filtros + (vis.length ? `<div class="cad-lista">${vis.map(e => `<article class="cad-item papel"><div class="cad-topo"><span class="etq">${TIPOS_CADERNO[e.tipo] ? TIPOS_CADERNO[e.tipo][0] + ' ' + TIPOS_CADERNO[e.tipo][1] : esc(e.tipo)}</span>
            ${e.personagem ? `<span class="etq">${esc(e.personagem)}</span>` : ''}<small>${quando(e.criado)}</small>${eu ? `<button class="link-suave" data-acao="cad-apagar" data-id="${esc(e.id)}">Apagar</button>` : ''}</div>
            ${e.titulo ? `<h3>${esc(linkTexto(e.titulo))}</h3>` : ''}<div class="md-simples">${md(e.texto)}</div></article>`).join('')}</div>` : vazio('Caderno vazio', eu ? 'Anote o que descobriu: nomes, lugares, pistas. Você pode ligar verbetes com [[Nome]].' : 'Nada anotado ainda.', '')) };
    } catch (e) { return falhaSocial(cab, e, 'caderno'); }
}
const linkTexto = s => String(s || '');
Object.assign(ACOES_EDITOR, {
    async 'cad-salvar'() {
        const t = $('#cd-tit').value.trim(), x = $('#cd-txt').value.trim();
        if (!t && !x) return toast('Escreva um título ou uma anotação.', true);
        await API.salvarCaderno({ tipo: $('#cd-tipo').value, personagem: $('#cd-pj').value.trim(), titulo: t, texto: x }); toast('Guardado'); await rotear(true);
    },
    async 'cad-apagar'(el) { if (!await confirmar('Apagar anotação?', '', 'Apagar', true)) return; await API.apagarCaderno(el.dataset.id); await rotear(true); },
    async 'cad-filtro'(el) { S.cadFiltro = el.dataset.f; await rotear(true); }
});

/* ---------- Extrato (na aba do jogador) ---------- */
async function extratoHtml(p) {
    let l = []; try { l = await API.livro(did(p)); } catch (e) { }
    if (!l.length) return '';
    const nomeTipo = { contrato: 'Contrato', compra: 'Loja', selo: 'Selos recebidos' };
    return `<section class="jog-sec"><h2>Extrato do site <small>o que o site fez o bot dar ou tirar</small></h2><div class="extrato">${l.slice(0, 15).map(x => `<div class="ext-linha">
        <span>${esc(nomeTipo[x.tipo] || x.tipo)}: ${esc(x.descricao)}</span><span class="ext-v">${x.monters ? `<b class="${x.monters > 0 ? 'mais' : 'menos'}">${x.monters > 0 ? '+' : ''}${numPt(x.monters)} 💰</b>` : ''}${x.xp ? `<b class="mais">+${numPt(x.xp)} XP</b>` : ''}</span><small>${quando(x.criado)}</small></div>`).join('')}</div></section>`;
}

/* ---------- Encaixe nos campos do editor (envolve as funções do wiki.js) ---------- */
function metaPadrao(p, novo) {
    metaPadraoBase(p, novo);
    if (p.tipo === 'missao') { p.meta.contrato = Object.assign(CT_PADRAO(), p.meta.contrato || {}); }
}
function metaFinal(p) {
    const m = p.meta || {}, base = metaFinalBase(p);
    if (m.como && m.como.nome) base.como = { ref: String(m.como.ref || '').slice(0, 80), nome: String(m.como.nome).slice(0, 60), avatar: urlSegura(m.como.avatar) || null };
    if (p.tipo === 'missao' && m.contrato) {
        const c = m.contrato, n = (v, max) => Math.max(0, Math.min(max, Math.floor(+v || 0)));
        base.contrato = { ativo: !!c.ativo, tipo: c.tipo === 'desafio' ? 'desafio' : 'contrato', monters: n(c.monters, 100000), xp: n(c.xp, 100000), vagas: n(c.vagas, 50), prazo: /^\d{4}-\d{2}-\d{2}$/.test(c.prazo || '') ? c.prazo : '', entrega: !!c.entrega };
    }
    return base;
}
function metaEditorHtml(p) { return comoEditorHtml(p) + contratoEditorHtml(p) + metaEditorBase(p); }
function metaInput(t) {
    const m = ED.post.meta, k = t.dataset.ed;
    if (k === 'm-como') {
        const ops = (S.comoOpcoes || []).slice(), atual = m.como;
        if (atual && !ops.some(o => o.ref === atual.ref)) ops.push(atual);
        if (t.value === '') delete m.como; else m.como = ops[+t.value] ? { ref: ops[+t.value].ref, nome: ops[+t.value].nome, avatar: ops[+t.value].avatar || null } : m.como;
    } else if (k.startsWith('m-ct-')) {
        m.contrato = m.contrato || CT_PADRAO();
        const campo = k.slice(5);
        if (campo === 'ativo' || campo === 'entrega') m.contrato[campo] = t.checked; else m.contrato[campo] = t.value;
    } else metaInputBase(t);
}

/* ---------- Loja: apoio ---------- */
function porCategoria(lista) {
    const m = new Map();
    lista.forEach(i => { const c = i.categoria || ''; if (!m.has(c)) m.set(c, []); m.get(c).push(i); });
    const ORD = ['Armas', 'Munição', 'Focos Mágicos', 'Escudos', 'Vestes', 'Instrumentos', 'Ferramentas', 'Picaretas', 'Cura', 'Comida', 'Bebidas', 'Ingredientes', 'Utilitários'];
    const pos = c => { const i = ORD.indexOf(c); return c === '' ? 999 : i < 0 ? 500 : i; };
    return Array.from(m.entries()).sort((a, b) => pos(a[0]) - pos(b[0]) || a[0].localeCompare(b[0]));
}
function atualizaQtd(delta) {
    const box = $('.qtd-box'); if (!box) return;
    const max = +box.dataset.max, preco = +box.dataset.preco, saldo = box.dataset.saldo === '' ? null : +box.dataset.saldo;
    const n = Math.max(1, Math.min(max, (+$('#q-n').textContent || 1) + delta));
    $('#q-n').textContent = n; $('#q-total').textContent = monters(preco * n);
    if ($('#q-depois')) $('#q-depois').textContent = monters(saldo - preco * n);
    const curto = saldo != null && saldo < preco * n; if ($('#q-aviso')) $('#q-aviso').hidden = !curto; $('#q-ok').disabled = curto;
}
/* botão "Comprar" dentro de um verbete de item da Enciclopédia */
async function compraVerbete(post) {
    if (post.tipo !== 'verbete' || !post.meta || post.meta.categoria !== 'item') return '';
    const it = (await API.loja()).find(x => x.ativo && normWiki(x.nome) === normWiki(post.titulo)); if (!it) return '';
    const esg = it.estoque != null && it.estoque <= 0;
    return `<section class="compra-verbete papel"><span><b>À venda na Loja de Verden</b><small>${monters(it.preco)}${it.estoque != null ? ` · ${esg ? 'esgotado' : it.estoque + ' em estoque'}` : ''}</small></span>
        <button class="btn btn-primario" data-acao="loja-comprar" data-id="${esc(it.id)}" ${esg ? 'disabled' : ''}>Comprar</button></section>`;
}
