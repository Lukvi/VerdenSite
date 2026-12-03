/* =========================================================
   Ferramentas do Mestre: Concessões, Bestiário e Condições do combate
   ========================================================= */

/* ---------- Condições (no quadro de combate) ---------- */
const CONDICOES = [['Envenenado', '☠️'], ['Sangrando', '🩸'], ['Em chamas', '🔥'], ['Atordoado', '💫'], ['Lento', '🐌'], ['Caído', '⬇️'],
    ['Protegido', '🛡️'], ['Abençoado', '✨'], ['Amaldiçoado', '🕯️'], ['Invisível', '👻'], ['Inspirado', '🎵']];
const condEmoji = n => (CONDICOES.find(c => c[0] === n) || [])[1] || '•';

function condChips(c, mestre) {
    const l = c.cond || []; if (!l.length) return '';
    return `<div class="cond-lista">${l.map((k, i) => `<span class="cond-chip" title="${k.t ? 'Dura mais ' + k.t + ' turno(s)' : 'Até o Mestre remover'}">${condEmoji(k.n)} ${esc(k.n)}${k.t ? ` <small>${k.t}</small>` : ''}${mestre ? `<button type="button" class="cond-x" data-acao="cb-cond-x" data-id="${esc(c.id)}" data-i="${i}" aria-label="Remover ${esc(k.n)}">✕</button>` : ''}</span>`).join('')}</div>`;
}

async function blocoCondicoes(perfilId) {
    try {
        const e = await API.combate(), c = (e.lista || []).find(x => x.ref === 'pc:' + perfilId);
        if (!c || !(c.cond || []).length) return '';
        return `<section class="jog-sec cond-aviso"><h2>Condições ativas</h2>${condChips(c, false)}<p class="dica">${e.ativo ? 'Você está em combate.' : 'Marcadas pelo Mestre no quadro de combate.'}</p></section>`;
    } catch (_) { return ''; }
}

Object.assign(ACOES_EDITOR, {
    async 'cb-cond'(el) {
        abrirModal(`<h2>Condição</h2><label>Qual<select id="cd-n">${CONDICOES.map(c => `<option>${esc(c[0])}</option>`).join('')}<option value="__outra">Outra…</option></select></label>
            <label id="cd-outra-l" hidden>Nome<input id="cd-outra" maxlength="30" placeholder="Congelado"></label>
            <label>Duração em turnos <small>(0 = até o Mestre remover)</small><input type="number" id="cd-t" min="0" max="99" value="3"></label>
            <div class="modal-acoes"><button class="btn" data-acao="fechar-modal">Cancelar</button><button class="btn btn-primario" data-acao="cb-cond-ok" data-id="${esc(el.dataset.id)}">Aplicar</button></div>`);
        $('#cd-n').addEventListener('change', ev => { $('#cd-outra-l').hidden = ev.target.value !== '__outra'; });
    },
    async 'cb-cond-ok'(el) {
        let n = $('#cd-n').value; if (n === '__outra') n = $('#cd-outra').value.trim().slice(0, 30); if (!n) return toast('Dê um nome à condição.', true);
        const t = Math.max(0, Math.min(99, Math.floor(+$('#cd-t').value || 0))); fecharModal();
        await mexerCombate(e => { const c = e.lista.find(x => x.id === el.dataset.id); if (!c) return; c.cond = (c.cond || []).filter(k => k.n !== n).concat([{ n, t }]); });
        toast(n + ' aplicada.');
    },
    async 'cb-cond-x'(el) { await mexerCombate(e => { const c = e.lista.find(x => x.id === el.dataset.id); if (c && c.cond) c.cond.splice(+el.dataset.i, 1); }); }
});

/* ---------- Lista de jogadores com dados no bot ---------- */
async function jogadoresDoBot() {
    const com = new Set((await API.botTodos()).map(x => x.perfil_id));
    return Array.from(S.perfis.values()).filter(x => x.aprovado && com.has(x.id));
}
const soMestre = (ativo, nome) => ({ ativo, html: vazio('Só o Mestre', nome + ' é uma ferramenta do Mestre.', '<a class="btn" href="#/">Voltar</a>') });

/* ---------- Concessões ---------- */
let _ccQuem = null;
async function vConcessoes() {
    if (!ehMestre()) return soMestre('concessoes', 'Concessões');
    const ps = await jogadoresDoBot(), cat = await API.catalogoBot().catch(() => []);
    if (!ps.length) return { ativo: 'concessoes', html: `<div class="cab-vista"><div><h1>Concessões</h1><p>Dê Mønters, XP, itens e vida aos jogadores sem usar comandos.</p></div></div>` + vazio('Nenhum jogador com dados do bot ainda', 'Peça para os jogadores usarem qualquer comando no Discord.') };
    if (!ps.some(x => x.id === _ccQuem)) _ccQuem = ps[0].id;
    const p = S.perfis.get(_ccQuem), reg = await API.botJogador(p).catch(() => null), d = (reg && reg.publico) || {}, pv = reg && reg.privado;
    const hpPct = d.hp_total ? d.hp_atual / d.hp_total * 100 : 0;
    const html = `<div class="cab-vista"><div><h1>Concessões</h1><p>Dê Mønters, XP, itens e vida aos jogadores. Tudo passa pelo bot e fica no extrato da pessoa.</p></div></div>
    <section class="jog-sec"><div class="campo"><label for="cc-quem">Jogador</label><select id="cc-quem">${ps.map(x => `<option value="${esc(x.id)}" ${x.id === _ccQuem ? 'selected' : ''}>${esc(x.nome)}</option>`).join('')}</select></div>
        <div class="jog-tiles cc-tiles"><div class="jog-tile"><small>Vida</small><b>${numPt(d.hp_atual || 0)} / ${numPt(d.hp_total || 0)}</b>${barraJ(hpPct, 'hp ' + (hpPct <= 25 ? 'perigo' : hpPct <= 50 ? 'aviso' : ''))}</div>
            <div class="jog-tile"><small>Nível ${d.nivel || 1}</small><b>${numPt(d.xp || 0)} XP</b></div>
            <div class="jog-tile"><small>Mønters</small><b>💰 ${pv ? numPt(pv.monters) : '—'}</b></div>
            <div class="jog-tile"><small>Reputação</small><b>🎖️ ${d.reputacao ? numPt(d.reputacao.total) : '—'}</b><small>${esc((d.reputacao || {}).titulo || '')}</small></div>
            <div class="jog-tile"><small>Honra</small><b>⚔️ ${d.honra ? numPt(d.honra.total) : '—'}</b><small>${esc((d.honra || {}).titulo || '')}</small></div></div></section>
    <div class="cc-grade">
        <section class="papel cc-card"><h2>💰 Mønters</h2><div class="campo"><label for="cc-mon">Quantia</label><input type="number" id="cc-mon" min="1" max="1000000" value="50"></div>
            <div class="barra-acoes"><button class="btn btn-primario" data-acao="cc-mon" data-s="1">Dar</button><button class="btn btn-perigo" data-acao="cc-mon" data-s="-1">Tirar</button></div></section>
        <section class="papel cc-card"><h2>⭐ XP</h2><div class="campo"><label for="cc-xp">Quantidade</label><input type="number" id="cc-xp" min="1" max="1000000" value="50"></div>
            <div class="barra-acoes"><button class="btn btn-primario" data-acao="cc-xp">Dar XP</button></div></section>
        <section class="papel cc-card"><h2>🎒 Item</h2><div class="campo"><label for="cc-item">Item</label><input id="cc-item" list="cc-itens" placeholder="Comece a digitar…" autocomplete="off"><datalist id="cc-itens">${cat.map(x => `<option value="${esc(x.nome)}">`).join('')}</datalist></div>
            <div class="campo"><label for="cc-qtd">Quantidade</label><input type="number" id="cc-qtd" min="1" max="99" value="1"></div>
            <div class="barra-acoes"><button class="btn btn-primario" data-acao="cc-item">Entregar</button></div></section>
        <section class="papel cc-card"><h2>🎖️ Reputação</h2><div class="campo"><label for="cc-rep">Pontos</label><input type="number" id="cc-rep" min="1" max="1000" value="10"></div>
            <div class="campo"><label for="cc-rep-m">Motivo <small>(opcional)</small></label><input id="cc-rep-m" maxlength="150"></div>
            <div class="barra-acoes"><button class="btn btn-primario" data-acao="cc-rep" data-s="1">Dar</button><button class="btn btn-perigo" data-acao="cc-rep" data-s="-1">Tirar</button></div></section>
        <section class="papel cc-card"><h2>⚔️ Honra</h2><div class="campo"><label for="cc-hon">Pontos <small>(máx. 500)</small></label><input type="number" id="cc-hon" min="1" max="500" value="10"></div>
            <div class="campo"><label for="cc-hon-m">Motivo <small>(opcional)</small></label><input id="cc-hon-m" maxlength="150"></div>
            <div class="barra-acoes"><button class="btn btn-primario" data-acao="cc-hon" data-s="1">Conceder</button><button class="btn btn-perigo" data-acao="cc-hon" data-s="-1">Remover</button></div></section>
        <section class="papel cc-card"><h2>❤️ Vida</h2><div class="campo"><label for="cc-hp">Pontos</label><input type="number" id="cc-hp" min="1" max="999" value="10"></div>
            <div class="barra-acoes"><button class="btn btn-primario" data-acao="cc-hp" data-s="1">Curar</button><button class="btn btn-perigo" data-acao="cc-hp" data-s="-1">Dano</button><button class="btn" data-acao="cc-hp" data-s="1" data-tudo="1">Curar tudo</button></div></section>
    </div>`;
    return { ativo: 'concessoes', html };
}
document.addEventListener('change', ev => { if (ev.target && ev.target.id === 'cc-quem') { _ccQuem = ev.target.value; rotear(true); } });
async function _conceder(el, fn) {
    el.disabled = true; toast('Falando com o bot…');
    try { const r = await fn(); toast((r && r.resultado) || 'Feito'); await rotear(true); } finally { el.disabled = false; }
}
Object.assign(ACOES_EDITOR, {
    async 'cc-mon'(el) { const v = Math.floor(+$('#cc-mon').value || 0) * (+el.dataset.s); if (!v) return toast('Digite uma quantia.', true); await _conceder(el, () => API.darMonters(_ccQuem, v)); },
    async 'cc-xp'(el) { const v = Math.floor(+$('#cc-xp').value || 0); if (v < 1) return toast('Digite uma quantidade.', true); await _conceder(el, () => API.darXp(_ccQuem, v)); },
    async 'cc-item'(el) { const n = $('#cc-item').value.trim(), q = Math.max(1, Math.min(99, Math.floor(+$('#cc-qtd').value || 1))); if (!n) return toast('Escolha um item.', true); await _conceder(el, () => API.darItem(_ccQuem, n, q)); },
    async 'cc-rep'(el) { const v = Math.floor(+$('#cc-rep').value || 0) * (+el.dataset.s); if (!v) return toast('Digite os pontos.', true); await _conceder(el, () => API.darReputacao(_ccQuem, v, $('#cc-rep-m').value.trim())); },
    async 'cc-hon'(el) { const v = Math.floor(+$('#cc-hon').value || 0) * (+el.dataset.s); if (!v) return toast('Digite os pontos.', true); await _conceder(el, () => API.darHonra(_ccQuem, v, $('#cc-hon-m').value.trim())); },
    async 'cc-hp'(el) { const v = el.dataset.tudo ? 999 : Math.max(1, Math.min(999, Math.floor(+$('#cc-hp').value || 0))); await _conceder(el, () => API.ajustarHp(_ccQuem, v * (+el.dataset.s))); }
});

/* ---------- Bestiário ---------- */
const dropsParaTexto = l => (l || []).map(x => `${x.nome}; ${x.chance}; ${x.qtd}`).join('\n');
function dropsDeTexto(t) {
    return String(t || '').split('\n').map(l => l.trim()).filter(Boolean).map(l => {
        const [nome, ch, q] = l.split(';').map(x => x.trim());
        return { nome: (nome || '').slice(0, 80), chance: Math.max(1, Math.min(100, Math.floor(+ch || 100))), qtd: Math.max(1, Math.min(99, Math.floor(+q || 1))) };
    }).filter(x => x.nome);
}
const dadoCriatura = c => `${Math.max(1, +c.dado_qtd || 1)}d${+c.dado_faces || 6}${+c.dado_bonus ? (c.dado_bonus > 0 ? '+' : '') + Math.trunc(c.dado_bonus) : ''}`;

async function vBestiario(id) {
    if (!ehMestre()) return soMestre('bestiario', 'O Bestiário');
    const lista = await API.bestiario().catch(() => []);
    const ed = id ? lista.find(x => x.id === id) : null, c = Object.assign({ emoji: '', hp: 20, dado_qtd: 1, dado_faces: 6, dado_bonus: 0, ataque: '', descricao: '', imagem: '', xp: 0, mon: 0, drops: [] }, ed ? ed.dados : {});
    const cartoes = lista.length ? `<div class="grade-cards">${lista.map(r => { const d = r.dados || {};
        return `<div class="papel fj-card">${urlSegura(d.imagem) ? `<div class="il-img" ${bg(d.imagem)}></div>` : ''}<div><b>${esc(d.emoji ? d.emoji + ' ' : '')}${esc(r.nome)}</b><small>❤️ ${numPt(d.hp)} · ⚔️ ${esc(dadoCriatura(d))}${d.xp ? ' · ' + numPt(d.xp) + ' XP' : ''}${d.mon ? ' · ' + numPt(d.mon) + ' Mønters' : ''}</small></div>
        ${d.ataque ? `<p class="dica">${esc(d.ataque)}</p>` : ''}${(d.drops || []).length ? `<p class="dica">Drops: ${(d.drops || []).map(x => `${esc(x.nome)} ${x.chance}%`).join(', ')}</p>` : ''}
        <div class="barra-acoes"><input type="number" class="cb-qtd" id="bsq-${esc(r.id)}" min="1" max="12" value="1" aria-label="Quantos enviar"><button class="btn btn-peq btn-primario" data-acao="bs-enviar" data-id="${esc(r.id)}">⚔️ Enviar ao combate</button>
        <a class="btn btn-peq" href="#/bestiario/${esc(r.id)}">Editar</a><button class="btn btn-peq btn-perigo" data-acao="bs-apagar" data-id="${esc(r.id)}" data-nome="${esc(r.nome)}">Apagar</button></div></div>`; }).join('')}</div>`
        : '<p class="dica">Nenhuma criatura ainda. Preencha o formulário e clique em Salvar.</p>';
    const html = `<div class="cab-vista"><div><h1>Bestiário</h1><p>Monstros e NPCs prontos. Envie ao combate com um clique e sorteie os drops quando caírem.</p></div>${ed ? '<a class="btn" href="#/bestiario">Nova criatura</a>' : ''}</div>
    <div class="fj-layout"><form class="fj-form papel" id="bestiario-form" data-acao="bs-salvar" autocomplete="off">
        <h2>${ed ? 'Editar ' + esc(ed.nome) : 'Nova criatura'}</h2><input type="hidden" id="bs-id" value="${esc(ed ? ed.id : '')}">
        <div class="fj-linha"><div class="campo fj-grande"><label for="bs-nome">Nome</label><input id="bs-nome" required maxlength="60" value="${esc(ed ? ed.nome : '')}" placeholder="Lobo Sombrio"></div>
            <div class="campo"><label for="bs-emoji">Emoji</label><input id="bs-emoji" maxlength="4" value="${esc(c.emoji)}" placeholder="🐺"></div>
            <div class="campo"><label for="bs-hp">Vida</label><input type="number" id="bs-hp" min="1" max="99999" required value="${+c.hp || 1}"></div></div>
        <fieldset class="fj-dano"><legend>Ataque</legend><div class="fj-linha"><div class="campo"><label for="bs-dq">Dados</label><input type="number" id="bs-dq" min="1" max="20" value="${+c.dado_qtd || 1}"></div>
            <div class="campo"><label for="bs-df">Faces</label><input type="number" id="bs-df" min="2" max="100" value="${+c.dado_faces || 6}"></div>
            <div class="campo"><label for="bs-db">Bônus</label><input type="number" id="bs-db" min="-20" max="99" value="${+c.dado_bonus || 0}"></div></div>
            <div class="campo"><label for="bs-atq">Como ataca <small>(opcional)</small></label><input id="bs-atq" maxlength="200" value="${esc(c.ataque)}" placeholder="Mordida; derruba o alvo se acertar 2 vezes"></div></fieldset>
        <div class="campo"><label for="bs-desc">Descrição <small>(só você vê)</small></label><textarea id="bs-desc" rows="3" maxlength="600">${esc(c.descricao)}</textarea></div>
        <div class="campo"><label for="bs-arq">Imagem (opcional)</label><input type="file" id="bs-arq" accept="image/*"><input type="hidden" id="bs-img" value="${esc(c.imagem || '')}"><p class="dica" id="bs-img-st">${c.imagem ? 'Imagem salva.' : ''}</p></div>
        <fieldset class="fj-dano"><legend>Recompensas ao derrotar</legend><div class="fj-linha"><div class="campo"><label for="bs-xp">XP</label><input type="number" id="bs-xp" min="0" max="100000" value="${+c.xp || 0}"></div>
            <div class="campo"><label for="bs-mon">Mønters</label><input type="number" id="bs-mon" min="0" max="100000" value="${+c.mon || 0}"></div></div>
            <div class="campo"><label for="bs-drops">Drops <small>(uma linha por item: nome; chance %; quantidade)</small></label><textarea id="bs-drops" rows="4" placeholder="Couro de Lobo; 60; 1&#10;Presa Afiada; 25; 2">${esc(dropsParaTexto(c.drops))}</textarea></div></fieldset>
        <button class="btn btn-primario">${ed ? 'Salvar alterações' : 'Salvar criatura'}</button></form>
        <div><h2 class="sec-titulo">Suas criaturas</h2>${cartoes}</div></div>`;
    return { ativo: 'bestiario', html };
}
document.addEventListener('change', async ev => {
    const t = ev.target; if (!t || t.id !== 'bs-arq' || !t.files[0]) return;
    const st = $('#bs-img-st'); if (st) st.textContent = 'Enviando imagem…';
    try { $('#bs-img').value = await API.enviarImagem(t.files[0], 800); if (st) st.textContent = 'Imagem enviada.'; } catch (e) { if (st) st.textContent = ''; toast(e.message, true); }
});

Object.assign(ACOES_EDITOR, {
    async 'bs-salvar'(f, ev) {
        ev.preventDefault();
        const nome = $('#bs-nome').value.trim(); if (!nome) return;
        const dados = { emoji: $('#bs-emoji').value.trim(), hp: Math.max(1, Math.floor(+$('#bs-hp').value || 1)), dado_qtd: Math.max(1, Math.min(20, +$('#bs-dq').value || 1)),
            dado_faces: Math.max(2, Math.min(100, +$('#bs-df').value || 6)), dado_bonus: Math.trunc(+$('#bs-db').value || 0), ataque: $('#bs-atq').value.trim(), descricao: $('#bs-desc').value.trim(),
            imagem: $('#bs-img').value || '', xp: Math.max(0, Math.floor(+$('#bs-xp').value || 0)), mon: Math.max(0, Math.floor(+$('#bs-mon').value || 0)), drops: dropsDeTexto($('#bs-drops').value) };
        await API.salvarCriatura({ id: $('#bs-id').value || null, nome, dados });
        toast(nome + ' salvo no bestiário.'); location.hash = '#/bestiario'; await rotear(true);
    },
    async 'bs-apagar'(el) { if (!confirm('Apagar ' + el.dataset.nome + ' do bestiário?')) return; await API.apagarCriatura(el.dataset.id); toast('Removido.'); await rotear(true); },
    async 'bs-enviar'(el) {
        const r = (await API.bestiario()).find(x => x.id === el.dataset.id); if (!r) return;
        const d = r.dados || {}, q = Math.max(1, Math.min(12, Math.floor(+($('#bsq-' + CSS.escape(r.id)) || {}).value || 1)));
        await mexerCombate(e => {
            for (let i = 0; i < q; i++) e.lista.push({ id: novoId(), nome: q > 1 ? `${r.nome} ${i + 1}` : r.nome, tipo: 'npc', hp: d.hp, max: d.hp, init: d20(20), crit: r.id, atq: dadoCriatura(d),
                loot: d.drops || [], xp: d.xp || 0, mon: d.mon || 0 });
            _ordenar(e);
        });
        toast(`${q} × ${r.nome} no combate.`);
    }
});

/* ---------- Recompensa ao derrotar (sorteia drops e entrega) ---------- */
let _loot = null;
function sortearLoot(c) {
    const itens = []; (c.loot || []).forEach(x => { if (d20(100) <= x.chance) { const e = itens.find(i => i.nome === x.nome); if (e) e.qtd += x.qtd; else itens.push({ nome: x.nome, qtd: x.qtd }); } });
    return { id: c.id, nome: c.nome, itens, xp: c.xp || 0, mon: c.mon || 0, feito: new Set() };
}
function lootModal() {
    const l = _loot, ps = l.ps;
    abrirModal(`<h2>Recompensa: ${esc(l.nome)}</h2>
        <ul class="loot-lista">${l.itens.map(i => `<li>🎒 ${i.qtd}× ${esc(i.nome)}</li>`).join('')}${l.mon ? `<li>💰 ${numPt(l.mon)} Mønters</li>` : ''}${l.xp ? `<li>⭐ ${numPt(l.xp)} XP</li>` : ''}${!l.itens.length && !l.mon && !l.xp ? '<li class="dica">Nada caiu desta vez.</li>' : ''}</ul>
        <label>Entregar para<select id="loot-quem">${ps.map(x => `<option value="${esc(x.id)}">${esc(x.nome)}</option>`).join('')}</select></label>
        <div class="modal-acoes"><button class="btn" data-acao="cb-loot-de-novo">🎲 Sortear de novo</button><button class="btn" data-acao="cb-loot-ignorar">Ignorar</button><button class="btn btn-primario" data-acao="cb-loot-ok">Entregar</button></div>`);
}
Object.assign(ACOES_EDITOR, {
    async 'cb-loot'(el) {
        const c = ((await API.combate()).lista || []).find(x => x.id === el.dataset.id); if (!c) return;
        const ps = await jogadoresDoBot(); if (!ps.length) return toast('Nenhum jogador com dados do bot.', true);
        _loot = Object.assign(sortearLoot(c), { ps }); lootModal();
    },
    async 'cb-loot-de-novo'() { if (!_loot || _loot.feito.size) return toast('Já entregou parte; entregue o resto.', true); const c = ((await API.combate()).lista || []).find(x => x.id === _loot.id); if (c) { _loot = Object.assign(sortearLoot(c), { ps: _loot.ps }); lootModal(); } },
    async 'cb-loot-ignorar'() { const id = _loot && _loot.id; fecharModal(); if (id) await mexerCombate(e => { const c = e.lista.find(x => x.id === id); if (c) c.looted = true; }); },
    async 'cb-loot-ok'(el) {
        const l = _loot; if (!l) return; const quem = $('#loot-quem').value; el.disabled = true; toast('Falando com o bot…');
        const passos = l.itens.map(i => ['i:' + i.nome, () => API.darItem(quem, i.nome, i.qtd)]);
        if (l.mon) passos.push(['mon', () => API.darMonters(quem, l.mon)]); if (l.xp) passos.push(['xp', () => API.darXp(quem, l.xp)]);
        const falhas = [];
        for (const [k, fn] of passos) { if (l.feito.has(k)) continue; try { await fn(); l.feito.add(k); } catch (e) { falhas.push(e.message); } }
        el.disabled = false;
        if (falhas.length) return toast('Nem tudo foi entregue: ' + falhas[0] + ' (clique em Entregar para tentar o resto).', true);
        fecharModal(); toast('Recompensa entregue a ' + perfil(quem).nome + '.');
        await mexerCombate(e => { const c = e.lista.find(x => x.id === l.id); if (c) c.looted = true; });
    }
});
