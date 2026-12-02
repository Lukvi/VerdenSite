/* ==========================================================
   VERDEN AF — ferramentas de jogatina
   Ficha de batalha · Combate do Mestre · Agenda · Guilda · Histórico
   Avisos do jogo · Favoritos · Busca rápida
   ========================================================== */
'use strict';

const d20 = n => 1 + Math.floor(Math.random() * n);
const dataHora = iso => iso ? new Date(iso).toLocaleString('pt-BR', { weekday: 'short', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '';
const paraInputData = iso => { const x = iso ? new Date(iso) : new Date(Date.now() + 864e5); x.setMinutes(x.getMinutes() - x.getTimezoneOffset()); return x.toISOString().slice(0, 16); };
const meuDid = () => did(S.me);

/* ---------- Favoritos (estrela) ---------- */
function estrelaHtml(tipo, ref, titulo, link) {
    const on = (S.favs || new Set()).has(tipo + '|' + ref);
    return `<button class="estrela ${on ? 'on' : ''}" data-acao="fav" data-tipo="${esc(tipo)}" data-ref="${esc(ref)}" data-titulo="${esc(titulo)}" data-link="${esc(link)}" aria-pressed="${on}" title="${on ? 'Tirar dos favoritos' : 'Guardar nos favoritos'}">${on ? '★' : '☆'}</button>`;
}
async function carregarFavs() {
    try { S.favsLista = await API.favoritos(); } catch (e) { S.favsLista = []; }
    S.favs = new Set(S.favsLista.map(f => f.tipo + '|' + f.ref));
}
async function vFavoritos() {
    await carregarFavs();
    const nomes = { magia: '📖 Habilidades', item: '🎒 Itens', loja: '🛍️ Loja', post: '✎ Posts', verbete: '❖ Verbetes', guilda: '⛨ Guildas' };
    const grupos = {}; S.favsLista.forEach(f => (grupos[f.tipo] = grupos[f.tipo] || []).push(f));
    const html = `<div class="cab-vista"><div><h1>Favoritos</h1><p>O que você marcou com ☆ para achar rápido, no meio da sessão.</p></div></div>
        ${S.favsLista.length ? Object.keys(grupos).map(t => `<div class="res-grupo"><h2>${nomes[t] || esc(t)} · ${grupos[t].length}</h2>${grupos[t].map(f =>
            `<div class="fav-linha"><a class="res-item" href="${esc(f.link)}"><span>${esc(f.titulo)}</span></a>${estrelaHtml(f.tipo, f.ref, f.titulo, f.link)}</div>`).join('')}</div>`).join('')
        : vazio('Nenhum favorito ainda', 'Toque na ☆ de uma habilidade, item, post ou verbete para guardar aqui.')}`;
    return { ativo: 'favoritos', estreita: true, html };
}

/* ---------- Avisos do jogo (somados ao sino) ---------- */
const LS_VISTO = 'verden_avisos_visto';
const lerVisto = () => { try { return localStorage.getItem(LS_VISTO) || '1970-01-01'; } catch (e) { return '1970-01-01'; } };
async function avisosJogo() {
    const out = [];
    try {
        const livro = await API.livro(meuDid());
        livro.filter(x => ['contrato', 'pagamento', 'selo', 'dar_item'].includes(x.tipo) && (x.monters > 0 || x.xp > 0 || x.tipo === 'dar_item')).slice(0, 15).forEach(x =>
            out.push({ icone: x.tipo === 'contrato' ? '⚔️' : x.tipo === 'selo' ? '🏷️' : x.tipo === 'dar_item' ? '🎁' : '💸', texto: `${x.descricao}${x.monters ? ` · +${numPt(x.monters)} Mønters` : ''}${x.xp ? ` · +${numPt(x.xp)} XP` : ''}`, criado: x.criado, href: '#/jogador/' + S.me.id + '/economia' }));
    } catch (e) { }
    try {
        const [ss, rs] = await Promise.all([API.sessoes(), API.rsvps()]);
        const agora = Date.now();
        ss.filter(s => new Date(s.quando).getTime() > agora).forEach(s => {
            if (!rs.some(r => r.sessao_id === s.id && r.user_id === S.me.id)) out.push({ icone: '📅', texto: `Confirme presença: ${s.titulo} (${dataHora(s.quando)})`, criado: s.criado, href: '#/agenda', fixo: true });
        });
    } catch (e) { }
    return out.sort((a, b) => String(b.criado).localeCompare(String(a.criado)));
}
async function contarAvisosJogo() {
    const v = lerVisto();
    return (await avisosJogo()).filter(x => x.fixo || String(x.criado) > v).length;
}
async function blocoAvisosJogo() {
    const l = await avisosJogo(); if (!l.length) return '';
    const v = lerVisto();
    return `<h2 class="sec-titulo">Do jogo</h2><div class="avisos">${l.map(x => `<a class="aviso ${x.fixo || String(x.criado) > v ? 'nova' : ''}" href="${esc(x.href)}"><span class="aviso-ic" aria-hidden="true">${x.icone}</span><span class="aviso-txt">${esc(x.texto)}<small>${quando(x.criado)}</small></span></a>`).join('')}</div>`;
}

/* =====================================================
   FICHA DE BATALHA  (#/batalha)
   ===================================================== */
let _rolagens = [];
const RE_DADO = /(\d{0,2})d(\d{1,3})\s*([+-]\s*\d{1,3})?/i;
function botaoDano(nome, desc) {
    const m = RE_DADO.exec(danoDe(desc)); if (!m) return '';
    return `<button class="btn btn-peq btn-primario" data-acao="rol-dano" data-nome="${esc(nome)}" data-q="${+m[1] || 1}" data-n="${+m[2]}" data-b="${m[3] ? parseInt(m[3].replace(/\s/g, ''), 10) : 0}">🎲 Rolar dano ${esc(m[0].replace(/\s/g, ''))}</button>`;
}
function rolarPericia(nome, chave, vantagem, sem) {
    if (sem) { const a = d20(20), b = d20(20), m = Math.min(a, b); return { titulo: 'Sem perícia aplicável', detalhe: `2d20 [${a}, ${b}] pega o menor: ${m}`, total: m, nota: 'nenhuma perícia se aplica' }; }
    if (vantagem) { const a = d20(20), b = d20(20), m = Math.max(a, b); return { titulo: nome, detalhe: `2d20 [${a}, ${b}] pega ${m} + 2`, total: m + 2, nota: 'bônus de habilidade-chave' }; }
    const a = d20(20); return { titulo: nome, detalhe: `1d20 [${a}]`, total: a, nota: '' };
}
function animarDado(el, final) {
    if (!el) return;
    if (document.documentElement.dataset.mov === 'reduzido') return;
    el.classList.remove('rolando'); void el.offsetWidth; el.classList.add('rolando');
    const n = +final; if (!isFinite(n) || String(final).trim() === '') return;
    const max = Math.max(20, Math.abs(n)); let i = 0;
    const t = setInterval(() => { i++; if (i > 9) { clearInterval(t); el.textContent = final; return; } el.textContent = 1 + Math.floor(Math.random() * max); }, 55);
}
function mostrarRolagem(r) {
    _rolagens.unshift(Object.assign({ hora: new Date() }, r)); _rolagens = _rolagens.slice(0, 8);
    const box = $('#rol-res'); if (!box) return;
    box.innerHTML = `<b class="rol-total ${r.sucesso === true ? 'ok' : r.sucesso === false ? 'falha' : ''}">${esc(r.total)}</b><span><b>${esc(r.titulo)}</b><small>${esc(r.detalhe)}${r.nota ? ' · ' + esc(r.nota) : ''}${r.sucesso === true ? ' · passou' : r.sucesso === false ? ' · falhou' : ''}</small></span>`;
    animarDado(box.querySelector('.rol-total'), r.total);
    const h = $('#rol-hist'); if (h) h.innerHTML = _rolagens.map(x => `<li><b>${esc(x.total)}</b> ${esc(x.titulo)} <small>${esc(x.detalhe)}</small></li>`).join('');
}
async function vBatalha(alvoId) {
    const id = alvoId && ehMestre() ? alvoId : S.me.id, p = S.perfis.get(id) || S.me, eu = id === S.me.id;
    const reg = await API.botJogador(p);
    const cab = `<div class="cab-vista"><div><h1>Ficha de batalha</h1><p>${eu ? 'Tudo o que você precisa numa luta, numa tela só.' : 'Ficha de batalha de ' + esc(p.nome) + '.'}</p></div><a class="btn" href="#/jogador/${esc(id)}">Painel completo</a></div>`;
    if (!reg || reg.semTabelas || reg.semDiscord) return { ativo: 'batalha', estreita: true, html: cab + vazio('Seus dados ainda não chegaram do bot', 'Use qualquer comando do bot no Discord (por exemplo /saldo) e depois /sincronizar.') };
    const d = reg.publico || {}, pv = reg.privado, hpPct = d.hp_total ? d.hp_atual / d.hp_total * 100 : 0;
    const hpCls = hpPct <= 25 ? 'perigo' : hpPct <= 50 ? 'aviso' : '';
    const itens = (pv && pv.itens) || [];
    const armas = itens.filter(i => danoDe(i.descricao) || defesaDe(i.descricao));
    const curas = itens.filter(i => i.usavel);
    let grim = []; try { grim = await API.grimorio(); } catch (e) { }
    const mapaG = new Map(grim.map(h => [normWiki(h.nome), h]));
    const magias = (d.magias || []).map(m => mapaG.get(normWiki(m)) || { nome: m, descricao: '' });
    const per = d.pericias || {};
    const online = d.status === 'ONLINE';
    const html = `${cab}
    <section class="batalha-hp papel"><div class="bh-topo"><div><small>Vida</small><b>${d.hp_total != null ? `${numPt(d.hp_atual)} / ${numPt(d.hp_total)}` : '—'}</b></div>
        <div><small>Nível</small><b>${d.nivel || 1}</b></div><div><small>Estado</small><b>${online ? '🟢 Online' : '🔴 Offline'}</b></div>${pv ? `<div><small>Mønters</small><b>💰 ${numPt(pv.monters)}</b></div>` : ''}</div>
        ${d.hp_total ? barraJ(hpPct, 'hp ' + hpCls) : ''}
        ${hpPct <= 25 && d.hp_total ? '<p class="alerta-hp">⚠️ Vida baixa. Use uma cura abaixo ou peça ajuda.</p>' : ''}</section>

    <section class="jog-sec"><h2>Rolar</h2>
        <div class="dados-box">
            <button class="btn btn-primario" data-acao="rol-d20">d20</button>
            <button class="btn" data-acao="rol-teste">Teste de sorte (1d100)</button>
            <label class="dica" style="display:inline-flex;gap:6px;align-items:center">Limite do narrador <input type="number" id="rol-lim" min="1" max="100" placeholder="até" style="width:70px"></label>
            ${[2, 4, 6, 8, 10, 12, 14, 16, 100].map(n => `<button class="btn btn-peq" data-acao="rol-n" data-n="${n}">d${n}</button>`).join('')}
        </div>
        <div class="rol-res" id="rol-res" aria-live="polite"><span class="dica">Escolha um dado ou uma perícia.</span></div>
        <details class="mg-faltam"><summary>Últimas rolagens</summary><ul class="rol-hist" id="rol-hist">${_rolagens.map(x => `<li><b>${esc(x.total)}</b> ${esc(x.titulo)} <small>${esc(x.detalhe)}</small></li>`).join('')}</ul></details>
        <p class="dica">A rolagem é só sua, aqui na tela. Para valer na cena, role no Discord (/rolar). O teste de sorte é 1d100: passa se o resultado ficar até o limite que o narrador definir.</p></section>

    <section class="jog-sec"><h2>Perícias</h2>${per.lista && per.lista.length ? `<div class="linha-chips">${per.lista.map(x => {
        const k = (per.chaves || {})[x] || '', v = !!(per.vantagem || []).includes(k);
        return `<button class="chip chip-rolar" data-acao="rol-pericia" data-nome="${esc(x)}" data-chave="${esc(k)}" data-v="${v ? 1 : 0}" title="Habilidade-chave: ${esc(k)}">🎲 ${esc(x)}${v ? ' <small>2d20+2</small>' : ''}</button>`;
    }).join('')}</div><p class="dica">Perícias com a mesma habilidade-chave dão o bônus de habilidade-chave: 2d20, use o maior e some 2.</p>
    <button class="btn btn-peq" data-acao="rol-sem-pericia">🎲 Sem perícia aplicável (2d20, o menor)</button>` : '<p class="dica">Nenhuma perícia registrada pelos cargos do Discord.</p>'}</section>

    <section class="jog-sec"><h2>Ataque e defesa</h2>
        ${armas.length || magias.some(m => danoDe(m.descricao) || defesaDe(m.descricao)) ? `<div class="grade-cards magias">
            ${armas.map(i => `<div class="magia-card papel"><div class="mg-topo"><span class="mg-em">⚔️</span><div><h3>${esc(i.nome)} <small>×${numPt(i.qtd)}</small></h3><div class="chips-l">${danoDe(i.descricao) ? `<span class="etq etq-dano">💥 Dano ${esc(danoDe(i.descricao))}</span>` : ''}${defesaDe(i.descricao) ? `<span class="etq etq-def">🛡️ ${esc(defesaDe(i.descricao))}</span>` : ''}</div></div></div><p>${esc(i.descricao || '')}</p>${botaoDano(i.nome, i.descricao)}</div>`).join('')}
            ${magias.filter(m => danoDe(m.descricao) || defesaDe(m.descricao)).map(m => `<div class="magia-card papel"><div class="mg-topo"><span class="mg-em">${esc(m.emoji || '✦')}</span><div><h3>${esc(m.nome)}</h3><div class="chips-l">${chipsMagia(m)}</div></div></div><p>${esc(m.descricao)}</p>${botaoDano(m.nome, m.descricao)}</div>`).join('')}</div>`
        : '<p class="dica">Nenhuma arma, escudo ou habilidade de combate encontrada no seu inventário e grimório.</p>'}</section>

    <section class="jog-sec"><h2>Outras habilidades</h2>${magias.filter(m => !(danoDe(m.descricao) || defesaDe(m.descricao))).length
        ? `<div class="grade-cards magias">${magias.filter(m => !(danoDe(m.descricao) || defesaDe(m.descricao))).map(m => `<div class="magia-card papel"><div class="mg-topo"><span class="mg-em">${esc(m.emoji || '✦')}</span><div><h3>${esc(m.nome)}</h3><div class="chips-l">${chipsMagia(m)}</div></div></div><p>${esc(m.descricao || '')}</p></div>`).join('')}</div>`
        : '<p class="dica">Sem outras habilidades.</p>'}</section>

    ${eu ? `<section class="jog-sec"><h2>Curar agora</h2>${curas.length ? `<div class="inv-grade">${curas.map(i => `<div class="item-inv papel"><span class="qtd">×${numPt(i.qtd)}</span><b>${esc(i.nome)}</b>${i.descricao ? `<p>${esc(i.descricao)}</p>` : ''}<button class="btn btn-peq btn-primario" data-acao="inv-usar" data-nome="${esc(i.nome)}">Usar</button></div>`).join('')}</div>`
        : '<p class="dica">Você não tem itens de cura. <a href="#/loja">Ver a loja</a></p>'}</section>` : ''}`;
    return { ativo: 'batalha', estreita: true, html };
}
Object.assign(ACOES_EDITOR, {
    'rol-d20'() { const a = d20(20); mostrarRolagem({ titulo: 'd20', detalhe: `1d20 [${a}]`, total: a }); },
    'rol-n'(el) { const n = +el.dataset.n, a = d20(n); mostrarRolagem({ titulo: 'd' + n, detalhe: `1d${n} [${a}]`, total: a }); },
    'rol-teste'() {
        const a = d20(100), el = document.getElementById('rol-lim'), lim = el && el.value !== '' ? Math.max(1, Math.min(100, Math.floor(+el.value))) : null;
        mostrarRolagem(lim ? { titulo: 'Teste de sorte', detalhe: `1d100 [${a}] · limite ${lim}`, total: a, sucesso: a <= lim } : { titulo: 'Teste de sorte', detalhe: `1d100 [${a}] · passa se ficar até o limite do narrador`, total: a });
    },
    'rol-dano'(el) {
        const q = Math.min(20, +el.dataset.q || 1), n = +el.dataset.n || 6, b = +el.dataset.b || 0, r = Array.from({ length: q }, () => d20(n)), t = r.reduce((x, y) => x + y, 0) + b;
        mostrarRolagem({ titulo: 'Dano de ' + el.dataset.nome, detalhe: `${q}d${n} [${r.join(', ')}]${b ? (b > 0 ? ' + ' : ' − ') + Math.abs(b) : ''}`, total: Math.max(0, t) });
    },
    'rol-sem-pericia'() { mostrarRolagem(rolarPericia('', '', false, true)); },
    'rol-pericia'(el) { mostrarRolagem(rolarPericia(el.dataset.nome, el.dataset.chave, el.dataset.v === '1')); }
});

/* =====================================================
   COMBATE  (#/mesa)  — o Mestre controla, a mesa acompanha
   ===================================================== */
const novoId = () => (API.uid ? API.uid() : String(Date.now() + Math.random()));
async function mexerCombate(fn) {
    const e = await API.combate(); if (e.semTabela) throw new Error('Falta rodar o supabase-jogatina.sql no Supabase.');
    e.lista = e.lista || []; e.turno = e.turno || 0; e.rodada = e.rodada || 1;
    fn(e); await API.salvarCombate({ ativo: !!e.ativo, turno: e.turno, rodada: e.rodada, lista: e.lista });
    await rotear(true);
}
function hpBarraCombate(c, mestre) {
    const pct = c.max ? Math.max(0, Math.min(100, c.hp / c.max * 100)) : 0, cls = pct <= 25 ? 'perigo' : pct <= 50 ? 'aviso' : '';
    const txt = c.tipo === 'pc' || mestre ? `${numPt(c.hp)} / ${numPt(c.max)}` : (pct <= 0 ? 'derrotado' : pct <= 25 ? 'muito ferido' : pct <= 50 ? 'ferido' : pct < 100 ? 'arranhado' : 'ileso');
    return `<div class="cb-hp">${barraJ(pct, 'hp ' + cls)}<small>${esc(txt)}</small></div>`;
}
async function vMesa() {
    const e = await API.combate(), mestre = ehMestre(), lista = (e.lista || []).slice();
    const cab = `<div class="cab-vista"><div><h1>Combate</h1><p>${mestre ? 'Controle a iniciativa e a vida de todos. A mesa vê o quadro ao vivo.' : 'A ordem da luta e a vida de cada um, ao vivo.'}</p></div>${mestre ? '<a class="btn" href="#/agenda">📅 Agenda</a>' : ''}</div>`;
    if (e.semTabela) return { ativo: 'mesa-combate', estreita: true, html: cab + vazio('Falta uma configuração', mestre ? 'Rode o arquivo supabase-jogatina.sql no SQL Editor do Supabase.' : 'Peça ao Mestre para rodar o supabase-jogatina.sql.') };
    const linhas = lista.map((c, i) => {
        const vez = e.ativo && i === (e.turno || 0), morto = c.hp <= 0;
        return `<li class="cb-linha ${vez ? 'vez' : ''} ${morto ? 'morto' : ''} ${c.tipo}">
            <span class="cb-init" title="Iniciativa">${esc(c.init)}</span>
            <div class="cb-corpo"><b>${vez ? '▶ ' : ''}${esc(c.nome)}${c.tipo === 'npc' ? ' <span class="etq">NPC</span>' : ''}${morto ? ' 💀' : ''}</b>${hpBarraCombate(c, mestre)}${condChips(c, mestre)}</div>
            ${mestre ? `<div class="cb-ctl"><input type="number" min="1" value="5" class="cb-qtd" id="cbq-${esc(c.id)}" aria-label="Quantidade para ${esc(c.nome)}">
                <button class="btn btn-peq btn-perigo" data-acao="cb-hp" data-id="${esc(c.id)}" data-s="-1">− dano</button>
                <button class="btn btn-peq" data-acao="cb-hp" data-id="${esc(c.id)}" data-s="1">+ cura</button>
                <button class="btn btn-peq" data-acao="cb-cond" data-id="${esc(c.id)}" title="Adicionar condição">✨</button>
                ${morto && (c.loot || c.xp || c.mon) && !c.looted ? `<button class="btn btn-peq btn-primario" data-acao="cb-loot" data-id="${esc(c.id)}" title="Sortear recompensa">🎁</button>` : ''}
                <button class="btn btn-peq" data-acao="cb-init" data-id="${esc(c.id)}" title="Mudar iniciativa">⇅</button>
                <button class="btn btn-peq" data-acao="cb-del" data-id="${esc(c.id)}" aria-label="Remover ${esc(c.nome)}">✕</button></div>` : ''}</li>`;
    }).join('');
    const painel = mestre ? `<section class="jog-sec"><h2>Painel do Mestre</h2>
        <div class="barra-acoes">
            ${e.ativo ? `<button class="btn btn-primario" data-acao="cb-prox">Próximo turno ▶</button><button class="btn btn-perigo" data-acao="cb-fim">Encerrar combate</button>`
            : `<button class="btn btn-primario" data-acao="cb-iniciar" ${lista.length ? '' : 'disabled'}>Iniciar combate</button>`}
            <button class="btn" data-acao="cb-add-pcs">👥 Puxar jogadores online</button>
            <button class="btn" data-acao="cb-sync-hp">🔄 Atualizar vida dos jogadores</button>
            <button class="btn" data-acao="cb-rolar-init">🎲 Rolar iniciativa de todos</button></div>
        <form class="cb-form" data-acao="cb-add"><div class="campo"><label for="cb-nome">Nome</label><input id="cb-nome" required maxlength="40" placeholder="Lobo Sombrio"></div>
            <div class="campo"><label for="cb-hp">Vida</label><input id="cb-hp" type="number" min="1" max="99999" value="30" required></div>
            <div class="campo"><label for="cb-ini">Iniciativa</label><input id="cb-ini" type="number" min="0" max="99" placeholder="auto"></div>
            <div class="campo"><label for="cb-qtd">Quantos</label><input id="cb-qtd" type="number" min="1" max="12" value="1"></div>
            <button class="btn btn-primario">Adicionar NPC</button></form>
        <p class="dica">Dano e cura em jogadores mudam o HP de verdade no Discord (o bot confirma). NPCs são só deste quadro e não aparecem nos comandos /npc_* do Discord.</p></section>` : '';
    const html = `${cab}
    <section class="jog-sec"><h2>${e.ativo ? `Rodada ${e.rodada || 1}` : 'Sem combate em andamento'}${lista.length ? ` <small>${lista.length} combatente${lista.length > 1 ? 's' : ''}</small>` : ''}</h2>
        ${lista.length ? `<ol class="cb-lista">${linhas}</ol>` : '<p class="dica">Ninguém no quadro ainda.</p>'}</section>${painel}`;
    return { ativo: 'mesa-combate', estreita: true, html };
}
const _ordenar = e => { const atual = e.lista[e.turno || 0]; e.lista.sort((a, b) => b.init - a.init || a.nome.localeCompare(b.nome)); if (e.ativo && atual) e.turno = Math.max(0, e.lista.findIndex(x => x.id === atual.id)); };
Object.assign(ACOES_EDITOR, {
    'cb-add'(f, ev) {
        ev.preventDefault();
        const nome = $('#cb-nome').value.trim(), hp = Math.max(1, +$('#cb-hp').value || 1), qtd = Math.max(1, Math.min(12, +$('#cb-qtd').value || 1)), ini = $('#cb-ini').value;
        if (!nome) return;
        mexerCombate(e => { for (let i = 0; i < qtd; i++) e.lista.push({ id: novoId(), nome: qtd > 1 ? `${nome} ${i + 1}` : nome, tipo: 'npc', hp, max: hp, init: ini === '' ? d20(20) : +ini }); _ordenar(e); })
            .then(() => toast('Adicionado ao combate')).catch(x => toast(x.message, true));
    },
    async 'cb-add-pcs'() {
        const todos = await API.botTodos(), ps = todos.filter(x => x.dados.status === 'ONLINE' && x.dados.hp_total);
        if (!ps.length) return toast('Nenhum jogador online com vida registrada no bot.', true);
        await mexerCombate(e => { ps.forEach(x => { const ref = 'pc:' + x.perfil_id; if (e.lista.some(c => c.ref === ref)) return; e.lista.push({ id: novoId(), ref, nome: perfil(x.perfil_id).nome, tipo: 'pc', hp: x.dados.hp_atual, max: x.dados.hp_total, init: d20(20) }); }); _ordenar(e); });
        toast('Jogadores online adicionados');
    },
    async 'cb-sync-hp'() {
        const todos = await API.botTodos(), m = new Map(todos.map(x => ['pc:' + x.perfil_id, x.dados]));
        await mexerCombate(e => e.lista.forEach(c => { const d = m.get(c.ref); if (d && d.hp_total) { c.hp = d.hp_atual; c.max = d.hp_total; } }));
        toast('Vida dos jogadores atualizada');
    },
    async 'cb-rolar-init'() { await mexerCombate(e => { e.lista.forEach(c => { c.init = d20(20); }); _ordenar(e); }); toast('Iniciativa rolada'); },
    async 'cb-hp'(el) {
        const q = Math.max(1, +($('#cbq-' + CSS.escape(el.dataset.id)) || {}).value || 1), s = +el.dataset.s;
        const alvo = (await API.combate()).lista.find(x => x.id === el.dataset.id); if (!alvo) return;
        if (alvo.tipo === 'pc' && alvo.ref) {          // jogador de verdade: o bot muda o HP no Discord
            el.disabled = true; toast('Falando com o bot…');
            try {
                const r = await API.ajustarHp(alvo.ref.slice(3), s * q), m = /(\d+) → (\d+)\/(\d+)/.exec((r && r.resultado) || '');
                await mexerCombate(e => { const c = e.lista.find(x => x.id === alvo.id); if (c && m) { c.hp = +m[2]; c.max = +m[3]; } });
                toast((r && r.resultado) || 'HP atualizado no Discord');
            } finally { el.disabled = false; }
            return;
        }
        await mexerCombate(e => { const c = e.lista.find(x => x.id === alvo.id); if (c) c.hp = Math.max(0, Math.min(c.max, c.hp + s * q)); });
    },
    async 'cb-init'(el) {
        const e = await API.combate(), c = (e.lista || []).find(x => x.id === el.dataset.id); if (!c) return;
        abrirModal(`<h2>Iniciativa de ${esc(c.nome)}</h2><label>Valor<input type="number" id="ci-v" min="0" max="99" value="${+c.init || 0}"></label>
            <div class="modal-acoes"><button class="btn" data-acao="fechar-modal">Cancelar</button><button class="btn btn-primario" data-acao="cb-init-ok" data-id="${esc(c.id)}">Salvar</button></div>`);
    },
    async 'cb-init-ok'(el) { const v = Math.max(0, Math.min(99, +$('#ci-v').value || 0)); fecharModal(); await mexerCombate(e => { const c = e.lista.find(x => x.id === el.dataset.id); if (c) c.init = v; _ordenar(e); }); },
    async 'cb-del'(el) { await mexerCombate(e => { const i = e.lista.findIndex(x => x.id === el.dataset.id); if (i >= 0) { e.lista.splice(i, 1); if (e.turno >= e.lista.length) e.turno = 0; } }); },
    async 'cb-iniciar'() { await mexerCombate(e => { _ordenar(e); e.ativo = true; e.turno = 0; e.rodada = 1; }); toast('Combate iniciado'); },
    async 'cb-prox'() { await mexerCombate(e => { if (!e.lista.length) return; const fim = e.lista[e.turno]; if (fim && fim.cond) fim.cond = fim.cond.map(k => k.t ? Object.assign({}, k, { t: k.t - 1 }) : k).filter(k => k.t !== 0); let n = e.lista.length; do { e.turno = (e.turno + 1) % e.lista.length; if (e.turno === 0) e.rodada++; n--; } while (e.lista[e.turno].hp <= 0 && n > 0); }); },
    async 'cb-fim'() {
        if (!(await confirmar('Encerrar o combate?', 'O quadro é esvaziado para todos.', 'Encerrar', true))) return;
        await mexerCombate(e => { e.ativo = false; e.lista = []; e.turno = 0; e.rodada = 1; });
    }
});

/* =====================================================
   AGENDA  (#/agenda)
   ===================================================== */
const RESP = { vou: ['✅', 'Vou'], talvez: ['🤔', 'Talvez'], nao: ['❌', 'Não vou'] };
async function vAgenda() {
    const [ss, rs] = await Promise.all([API.sessoes(), API.rsvps()]);
    const mestre = ehMestre(), agora = Date.now();
    const prox = ss.filter(s => new Date(s.quando).getTime() >= agora - 3 * 36e5), passadas = ss.filter(s => !prox.includes(s)).reverse();
    const mesa = Array.from(S.perfis.values()).filter(x => x.aprovado);
    const cartao = s => {
        const r = rs.filter(x => x.sessao_id === s.id), minha = (r.find(x => x.user_id === S.me.id) || {}).resposta;
        const por = k => r.filter(x => x.resposta === k).map(x => perfil(x.user_id).nome);
        const sem = mesa.filter(m => !r.some(x => x.user_id === m.id)).map(m => m.nome);
        return `<article class="sessao papel"><header><div><h3>${esc(s.titulo)}</h3><p class="sessao-quando">📅 ${esc(dataHora(s.quando))} · 📍 ${esc(s.local)}</p></div>
            ${mestre ? `<div class="barra-acoes"><button class="btn btn-peq" data-acao="ag-anunciar" data-id="${esc(s.id)}">📣 Anunciar</button><button class="btn btn-peq" data-acao="ag-editar" data-id="${esc(s.id)}">Editar</button><button class="btn btn-peq btn-perigo" data-acao="ag-apagar" data-id="${esc(s.id)}">Apagar</button></div>` : ''}</header>
            ${s.descricao ? `<p>${esc(s.descricao)}</p>` : ''}
            <div class="rsvp-botoes" role="group" aria-label="Sua resposta">${Object.entries(RESP).map(([k, [ic, t]]) => `<button class="btn btn-peq ${minha === k ? 'btn-primario' : ''}" data-acao="ag-resp" data-id="${esc(s.id)}" data-r="${k}" aria-pressed="${minha === k}">${ic} ${t}</button>`).join('')}</div>
            <p class="rsvp-quem"><b>${por('vou').length}</b> vão${por('vou').length ? ': ' + esc(por('vou').join(', ')) : ''}${por('talvez').length ? `<br>🤔 Talvez: ${esc(por('talvez').join(', '))}` : ''}${por('nao').length ? `<br>❌ Não vão: ${esc(por('nao').join(', '))}` : ''}${sem.length ? `<br><small>Sem resposta: ${esc(sem.join(', '))}</small>` : ''}</p></article>`;
    };
    let avisosMestre = '';
    if (mestre) {
        let posts = []; try { posts = await API.posts(); } catch (e) { }
        const rec = posts.filter(p => !p.rascunho && p.visibilidade === 'todos' && ['missao', 'cronica', 'lore', 'relato'].includes(p.tipo)).slice(0, 6);
        avisosMestre = `<section class="jog-sec"><h2>Avisos para o Discord</h2><p class="dica">O bot publica no canal de avisos que você configurou no .env (CANAL_AVISOS_SITE). Nada é enviado sozinho: só quando você clica.</p>
            ${rec.length ? `<div class="fila-posts">${rec.map(p => `<div class="fav-linha"><a class="res-item" href="#/post/${esc(p.id)}"><span>${esc(p.titulo)}</span><small>${esc((TIPOS[p.tipo] || {}).nome || p.tipo)}</small></a><button class="btn btn-peq" data-acao="ag-anunciar-post" data-id="${esc(p.id)}">📣 Anunciar</button></div>`).join('')}</div>` : ''}
            <button class="btn" data-acao="ag-anunciar-livre">📣 Escrever um aviso</button></section>`;
    }
    const html = `<div class="cab-vista"><div><h1>Agenda</h1><p>As próximas sessões e quem vai.</p></div>${mestre ? '<button class="btn btn-primario" data-acao="ag-nova">＋ Marcar sessão</button>' : ''}</div>
        ${prox.length ? prox.map(cartao).join('') : vazio('Nenhuma sessão marcada', mestre ? 'Use “Marcar sessão” para combinar a próxima.' : 'Quando o Mestre marcar a próxima sessão, ela aparece aqui.')}
        ${avisosMestre}
        ${passadas.length ? `<details class="mg-faltam"><summary><h2>Sessões passadas <small>${passadas.length}</small></h2></summary>${passadas.slice(0, 10).map(s => `<p class="dica">${esc(dataHora(s.quando))} · ${esc(s.titulo)}</p>`).join('')}</details>` : ''}`;
    return { ativo: 'agenda', estreita: true, html };
}
function formSessao(s) {
    abrirModal(`<h2>${s ? 'Editar sessão' : 'Marcar sessão'}</h2>
        <label>Título<input id="sx-t" maxlength="100" value="${esc(s ? s.titulo : 'Sessão de RPG')}"></label>
        <label>Quando<input type="datetime-local" id="sx-q" value="${paraInputData(s && s.quando)}"></label>
        <label>Onde<input id="sx-l" maxlength="80" value="${esc(s ? s.local : 'Discord')}"></label>
        <label>Detalhes (opcional)<textarea id="sx-d" rows="3" maxlength="400">${esc(s ? s.descricao : '')}</textarea></label>
        <div class="modal-acoes"><button class="btn" data-acao="fechar-modal">Cancelar</button><button class="btn btn-primario" data-acao="ag-salvar" data-id="${esc(s ? s.id : '')}">Salvar</button></div>`);
}
function textoAviso(titulo, texto, link) {
    abrirModal(`<h2>Anunciar no Discord</h2><label>Título<input id="av-t" maxlength="120" value="${esc(titulo || '')}"></label>
        <label>Mensagem<textarea id="av-x" rows="4" maxlength="600">${esc(texto || '')}</textarea></label>
        <input type="hidden" id="av-l" value="${esc(link || '')}">
        <div class="modal-acoes"><button class="btn" data-acao="fechar-modal">Cancelar</button><button class="btn btn-primario" data-acao="ag-anunciar-ok">Enviar para o Discord</button></div>`);
}
const urlSite = h => (location.origin + location.pathname).replace(/index\.html$/, '') + h;
Object.assign(ACOES_EDITOR, {
    'ag-nova'() { formSessao(null); },
    async 'ag-editar'(el) { const s = (await API.sessoes()).find(x => x.id === el.dataset.id); if (s) formSessao(s); },
    async 'ag-salvar'(el) {
        const t = $('#sx-t').value.trim(), q = $('#sx-q').value; if (!t || !q) return toast('Preencha o título e a data.', true);
        await API.salvarSessao({ id: el.dataset.id || null, titulo: t, quando: new Date(q).toISOString(), local: $('#sx-l').value.trim(), descricao: $('#sx-d').value.trim() });
        fecharModal(); toast('Sessão salva'); await rotear(true);
    },
    async 'ag-apagar'(el) { if (await confirmar('Apagar esta sessão?', 'As respostas dos jogadores também somem.', 'Apagar', true)) { await API.apagarSessao(el.dataset.id); toast('Sessão apagada'); await rotear(true); } },
    async 'ag-resp'(el) { await API.responderSessao(el.dataset.id, el.dataset.r); toast('Resposta registrada'); await rotear(true); },
    async 'ag-anunciar'(el) {
        const s = (await API.sessoes()).find(x => x.id === el.dataset.id); if (!s) return;
        textoAviso('Próxima sessão: ' + s.titulo, `📅 ${dataHora(s.quando)}\n📍 ${s.local}${s.descricao ? '\n' + s.descricao : ''}\nConfirme presença no site.`, urlSite('#/agenda'));
    },
    async 'ag-anunciar-post'(el) { const p = await API.post(el.dataset.id); if (p) textoAviso(`${(TIPOS[p.tipo] || {}).nome || 'Novo'}: ${p.titulo}`, 'Saiu no site. Vale a leitura.', urlSite('#/post/' + p.id)); },
    'ag-anunciar-livre'() { textoAviso('', '', urlSite('#/')); },
    async 'ag-anunciar-ok'() {
        const t = $('#av-t').value.trim(); if (!t) return toast('Escreva um título.', true);
        await API.anunciar({ tipo: 'aviso', titulo: t, texto: $('#av-x').value.trim(), link: $('#av-l').value || null });
        fecharModal(); toast(API.modo === 'real' ? 'Aviso enviado à fila do bot' : 'Aviso guardado (demonstração: o bot só publica no site real)');
    },
    fav: async el => {
        const f = { tipo: el.dataset.tipo, ref: el.dataset.ref, titulo: el.dataset.titulo, link: el.dataset.link };
        const on = await API.alternarFavorito(f); S.favs = S.favs || new Set();
        S.favs[on ? 'add' : 'delete'](f.tipo + '|' + f.ref);
        $$('[data-acao="fav"]').filter(b => b.dataset.tipo === f.tipo && b.dataset.ref === f.ref).forEach(b => { b.classList.toggle('on', on); b.textContent = on ? '★' : '☆'; b.setAttribute('aria-pressed', on); b.title = on ? 'Tirar dos favoritos' : 'Guardar nos favoritos'; });
        toast(on ? 'Guardado nos favoritos' : 'Tirado dos favoritos');
    }
});
async function proximaSessaoHtml() {
    try {
        const [ss, rs] = await Promise.all([API.sessoes(), API.rsvps()]);
        const s = ss.find(x => new Date(x.quando).getTime() >= Date.now() - 3 * 36e5); if (!s) return '';
        const minha = (rs.find(x => x.sessao_id === s.id && x.user_id === S.me.id) || {}).resposta;
        return `<a class="proxima-sessao papel" href="#/agenda"><span aria-hidden="true">📅</span><div><b>Próxima sessão: ${esc(s.titulo)}</b><small>${esc(dataHora(s.quando))} · ${minha ? 'você respondeu: ' + RESP[minha][1] : 'confirme sua presença'}</small></div></a>`;
    } catch (e) { return ''; }
}

/* =====================================================
   GUILDA  (#/guilda/<nome>)
   ===================================================== */
async function vGuilda(nome) {
    if (!nome) {
        const todos = await API.botTodos(), m = new Map();
        todos.forEach(x => { const g = x.dados.guilda; if (g) { const o = m.get(g.nome) || { nome: g.nome, tag: g.tag, n: 0 }; o.n++; m.set(g.nome, o); } });
        const minha = (todos.find(x => x.discord_id === meuDid()) || { dados: {} }).dados.guilda;
        if (minha) { location.replace('#/guilda/' + encodeURIComponent(minha.nome)); return { ativo: 'guilda', html: carregando() }; }
        return { ativo: 'guilda', estreita: true, html: `<div class="cab-vista"><div><h1>Guildas</h1><p>As guildas de Verden.</p></div></div>${m.size ? Array.from(m.values()).map(g => `<a class="res-item" href="#/guilda/${encodeURIComponent(g.nome)}"><span>${esc(g.nome)}${g.tag ? ` [${esc(g.tag)}]` : ''}</span><small>${g.n} jogador${g.n > 1 ? 'es' : ''} no site</small></a>`).join('') : vazio('Nenhuma guilda ainda', 'Crie uma no Discord com /guilda.')}` };
    }
    const g = await API.guilda(nome);
    const voltar = '<a class="btn" href="#/ranking/guildas">Ranking de guildas</a>';
    if (!g) return { ativo: 'guilda', estreita: true, html: `<div class="cab-vista"><div><h1>${esc(nome)}</h1></div>${voltar}</div>${vazio('Dados da guilda ainda não chegaram', 'O bot envia a guilda a cada minuto. Se continuar vazio, confira se o bot foi reiniciado com os arquivos novos.')}` };
    const pessoaPorDid = new Map(Array.from(S.perfis.values()).filter(p => p.discord_id).map(p => [String(p.discord_id), p]));
    const jog = (g.membros || []).filter(m => m.tipo === 'jogador'), pers = (g.membros || []).filter(m => m.tipo !== 'jogador');
    const ic = { 'Líder': '👑', 'Oficial': '🛡️', 'Membro': '🔹' };
    const nivPct = g.xp_prox ? Math.min(100, g.xp / g.xp_prox * 100) : 100;
    const linhaM = m => { const p = pessoaPorDid.get(String(m.id)) || (API.modo !== 'real' ? S.perfis.get(String(m.id)) : null);
        const nm = esc(m.nome || (p && p.nome) || 'Jogador'); return `<li class="gl-membro">${p ? avatarHtml(p, 'av-pp') : '<span class="av-pp av-vazio"></span>'}${p ? `<a href="#/jogador/${esc(p.id)}">${nm}</a>` : nm}<span class="etq">${ic[m.cargo] || ''} ${esc(m.cargo || 'Membro')}</span></li>`; };
    const mis = ((g.missoes && g.missoes.itens) || g.missoes || []);
    const html = `<div class="cab-vista"><div><h1>${esc(g.nome)}${g.tag ? ` <span class="etq">${esc(g.tag)}</span>` : ''} ${estrelaHtml('guilda', g.nome, g.nome, '#/guilda/' + encodeURIComponent(g.nome))}</h1><p>${esc(g.lema || '')}</p></div>${voltar}</div>
        <section class="jog-tiles">
            <div class="jog-tile"><small>Nível da guilda</small><b>${g.nivel || 1}</b>${barraJ(nivPct, 'xp')}<small>${g.xp_prox ? `${numPt(g.xp)} / ${numPt(g.xp_prox)} XP` : 'nível máximo'}</small></div>
            <div class="jog-tile"><small>Cofre</small><b>💰 ${numPt(g.cofre)}</b><small>Mønters</small></div>
            <div class="jog-tile"><small>Membros</small><b>${(g.membros || []).length} / ${g.limite || '—'}</b>${barraJ(g.limite ? (g.membros || []).length / g.limite * 100 : 0, 'xp')}<small>vagas da guilda</small></div></section>
        ${g.descricao ? `<section class="jog-sec"><h2>Sobre</h2><p>${esc(g.descricao)}</p></section>` : ''}
        <section class="jog-sec"><h2>Missões da semana</h2>${mis.length ? mis.map(m => `<div class="gl-missao ${m.concluida ? 'feita' : ''}"><div><b>${m.concluida ? '✅ ' : ''}${esc(m.texto)}</b><small>${numPt(m.atual)} / ${numPt(m.meta)} · ✨ ${numPt(m.xp)} XP${m.cofre ? ` · 💰 ${numPt(m.cofre)} no cofre` : ''}</small></div>${barraJ(m.meta ? m.atual / m.meta * 100 : 0, 'xp')}</div>`).join('') : '<p class="dica">Sem missões no momento.</p>'}</section>
        <section class="jog-sec"><h2>Jogadores <small>${jog.length}</small></h2><ul class="gl-membros">${jog.map(linhaM).join('') || '<li class="dica">Ninguém.</li>'}</ul>
            ${pers.length ? `<h2>Personagens <small>${pers.length}</small></h2><ul class="gl-membros">${pers.map(m => `<li class="gl-membro"><span class="av-pp av-vazio"></span>${esc(m.nome || 'Personagem')}<span class="etq">${esc(m.cargo || 'Membro')}</span></li>`).join('')}</ul>` : ''}</section>
        ${(g.historico || []).length ? `<section class="jog-sec"><h2>Movimentos do cofre</h2><ul class="rol-hist">${g.historico.slice().reverse().slice(0, 8).map(h => `<li>${esc(h.quem_nome || h.quem || 'Alguém')} · ${esc(h.tipo)}${h.valor ? ` · 💰 ${numPt(h.valor)}` : ''} <small>${quando(h.ts)}</small></li>`).join('')}</ul></section>` : ''}
        ${g.atualizado ? `<p class="dica">Atualizado ${quando(g.atualizado)}</p>` : ''}`;
    return { ativo: 'guilda', estreita: true, html };
}

/* =====================================================
   HISTÓRICO  (aba do painel do jogador)
   ===================================================== */
async function historicoHtml(p, eu) {
    let ev = []; try { ev = await API.historico(did(p)); } catch (e) { }
    const ic = { nivel: '⬆️', reputacao: '🌟', honra: '🎖️', magia: '📖', guilda: '⛨', compra: '🛍️', venda: '💱', pagamento: '💸', contrato: '⚔️', selo: '🏷️', profissao: '⚒️' };
    const dia = iso => new Date(iso).toLocaleDateString('pt-BR', { day: '2-digit', month: 'long' });
    const grupos = new Map(); ev.forEach(x => { const k = dia(x.criado); (grupos.get(k) || grupos.set(k, []).get(k)).push(x); });
    return `<section class="jog-sec"><h2>Histórico <small>${ev.length} registro${ev.length === 1 ? '' : 's'}</small></h2>
        ${ev.length ? Array.from(grupos).map(([k, l]) => `<div class="hist-dia"><h3>${esc(k)}</h3><ul class="hist-lista">${l.map(x => `<li><span aria-hidden="true">${ic[x.tipo] || '•'}</span><span>${esc(x.texto)}<small>${quando(x.criado)}</small></span></li>`).join('')}</ul></div>`).join('')
        : `<p class="dica">Ainda não há registros. A partir de agora, subidas de nível, títulos, habilidades novas e mudanças de guilda aparecem aqui${eu ? '' : ' para este jogador'}.</p>`}
        <p class="dica">Compras, vendas e pagamentos detalhados ficam no extrato da aba Economia.</p></section>`;
}

/* =====================================================
   BUSCA RÁPIDA  (tecla / ou Ctrl+K)
   ===================================================== */
let _indiceBusca = null, _indiceT = 0;
async function montarIndice() {
    if (_indiceBusca && Date.now() - _indiceT < 60000) return _indiceBusca;
    const L = [], add = (grupo, titulo, sub, href) => L.push({ grupo, titulo, sub: sub || '', href, k: normWiki(titulo + ' ' + (sub || '')) });
    const [posts, loja, grim, ss] = await Promise.all([API.posts().catch(() => []), API.loja().catch(() => []), API.grimorio().catch(() => []), API.sessoes().catch(() => [])]);
    posts.filter(p => !p.rascunho).forEach(p => add(p.tipo === 'missao' ? 'Contratos e missões' : 'Posts', p.titulo, (TIPOS[p.tipo] || {}).nome, '#/post/' + p.id));
    loja.filter(i => i.ativo).forEach(i => add('Loja', i.nome, `${numPt(i.preco)} Mønters · ${i.categoria || ''}`, '#/loja'));
    grim.forEach(h => add('Grimório', h.nome, `${h.categoria || ''} · ${(h.descricao || '').slice(0, 70)}`, '#/loja/grimorio'));
    ss.forEach(s => add('Agenda', s.titulo, dataHora(s.quando), '#/agenda'));
    Array.from(S.perfis.values()).filter(p => p.aprovado).forEach(p => add('Jogadores', p.nome, 'Painel do jogador', '#/jogador/' + p.id));
    try { Object.keys(RACAS).forEach(r => add('Tomo', r, 'Raça', '#/tomo/raca/' + encodeURIComponent(r))); Object.keys(CLASSES).forEach(c => add('Tomo', c, 'Classe', '#/tomo/classe/' + encodeURIComponent(c))); } catch (e) { }
    [['Batalha', 'Ficha de batalha', '#/batalha'], ['Combate', 'Combate e iniciativa', '#/mesa'], ['Agenda', 'Agenda de sessões', '#/agenda'], ['Guilda', 'Minha guilda', '#/guilda'], ['Favoritos', 'Meus favoritos', '#/favoritos'], ['Loja', 'Loja', '#/loja'], ['Ranking', 'Ranking', '#/ranking']]
        .forEach(([g, t, h]) => add('Ir para', t, g, h));
    _indiceBusca = L; _indiceT = Date.now(); return L;
}
function resultadosBusca(L, q) {
    const n = normWiki(q); if (!n) return [];
    const pontos = x => (normWiki(x.titulo).startsWith(n) ? 0 : normWiki(x.titulo).includes(n) ? 1 : 2);
    return L.filter(x => x.k.includes(n)).sort((a, b) => pontos(a) - pontos(b)).slice(0, 14);
}
async function abrirBuscaRapida() {
    if (!S.me || !S.me.aprovado) return;
    abrirModal(`<div class="busca-rapida"><input type="search" id="br-q" placeholder="Buscar item, habilidade, jogador, post, sessão…" autocomplete="off" aria-label="Busca rápida"><div id="br-res" class="br-res" role="listbox"><p class="dica">Digite para buscar. Esc fecha.</p></div></div>`);
    const L = await montarIndice(), inp = $('#br-q');
    const desenhar = () => {
        const r = resultadosBusca(L, inp.value), box = $('#br-res'); if (!box) return;
        box.innerHTML = !inp.value.trim() ? '<p class="dica">Digite para buscar. Esc fecha.</p>' : r.length ? r.map((x, i) => `<a class="res-item ${i === 0 ? 'sel' : ''}" role="option" href="${esc(x.href)}" data-br="1"><span>${esc(x.titulo)}</span><small>${esc(x.grupo)}${x.sub ? ' · ' + esc(x.sub) : ''}</small></a>`).join('') : '<p class="dica">Nada encontrado.</p>';
    };
    inp.addEventListener('input', desenhar);
    inp.addEventListener('keydown', ev => {
        if (ev.key === 'Enter') { const a = $('#br-res a.sel') || $('#br-res a'); if (a) { location.hash = a.getAttribute('href'); fecharModal(); } else if (inp.value.trim()) { location.hash = '#/busca/' + encodeURIComponent(inp.value.trim()); fecharModal(); } }
        if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp') {
            ev.preventDefault(); const as = $$('#br-res a'); if (!as.length) return; let i = as.findIndex(a => a.classList.contains('sel')); as.forEach(a => a.classList.remove('sel'));
            i = (i + (ev.key === 'ArrowDown' ? 1 : -1) + as.length) % as.length; as[i].classList.add('sel'); as[i].scrollIntoView({ block: 'nearest' });
        }
    });
    $('#br-res').addEventListener('click', ev => { if (ev.target.closest('a[data-br]')) fecharModal(); });
}
ACOES_EDITOR['busca-rapida'] = () => abrirBuscaRapida();
document.addEventListener('keydown', ev => {
    const alvo = ev.target, digitando = alvo && /INPUT|TEXTAREA|SELECT/.test(alvo.tagName) || (alvo && alvo.isContentEditable);
    if ((ev.key === '/' && !digitando && !ev.ctrlKey && !ev.metaKey) || ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 'k')) { ev.preventDefault(); abrirBuscaRapida(); }
});
