/* =====================================================
   GUILDAS  (#/guilda  e  #/guilda/<nome>)
   Criar, convites, gerenciar e acompanhar os membros pelo site.
   As regras valem no bot: Líder faz tudo; Oficial convida, expulsa Membros e saca até 500; Membro deposita e sai; Mestre age em qualquer guilda.
   ===================================================== */
const GL_IC = { 'Líder': '👑', 'Oficial': '🛡️', 'Membro': '🔹' };
let GL_NOME = null;

async function glPedido(tipo, dados, ok) {
    toast('Falando com o bot…');
    const r = await API.pedidoGuilda(tipo, dados); toast(r.resultado || ok || 'Feito'); return r;
}
function glMeuCargo(g) { const m = (g.membros || []).find(x => x.tipo === 'jogador' && String(x.id) === String(meuDid())); return m ? m.cargo : null; }

async function vGuilda(nome) {
    if (!nome) {
        const [todas, convites, todos] = await Promise.all([API.guildasTodas().catch(() => []), API.meusConvites().catch(() => []), API.botTodos().catch(() => [])]);
        const minha = (todos.find(x => String(x.discord_id) === String(meuDid())) || { dados: {} }).dados.guilda;
        if (minha) { location.replace('#/guilda/' + encodeURIComponent(minha.nome)); return { ativo: 'guilda', html: carregando() }; }
        const conv = convites.length ? `<section class="jog-sec"><h2>Convites para você <small>${convites.length}</small></h2>${convites.map(c => `<div class="gl-convite papel"><span>Guilda <b>${esc(c.guilda)}</b> convidou você.</span>
            <button class="btn btn-primario btn-peq" data-acao="gl-aceitar" data-id="${esc(c.id)}">Aceitar</button><button class="btn btn-peq" data-acao="gl-recusar" data-id="${esc(c.id)}">Recusar</button></div>`).join('')}</section>` : '';
        const lista = todas.length ? `<div class="gl-lista">${todas.map(g => `<a class="res-item" href="#/guilda/${encodeURIComponent(g.nome)}"><b>${esc(g.nome)}</b> ${g.tag ? `<span class="etq">${esc(g.tag)}</span>` : ''}<small>${g.n} membros</small></a>`).join('')}</div>` : '<p class="dica">Nenhuma guilda ainda. Crie a primeira.</p>';
        return { ativo: 'guilda', estreita: true, html: `<div class="cab-vista"><div><h1>Guildas</h1><p>As guildas de Verden.</p></div><button class="btn btn-primario" data-acao="gl-criar">+ Criar guilda</button></div>${conv}<section class="jog-sec"><h2>Guildas existentes</h2>${lista}</section>
            <p class="dica">Você ainda não está em uma guilda. Crie uma ou aceite um convite. Tudo aqui vale no Discord também.</p>` };
    }
    GL_NOME = nome;
    const g = await API.guilda(nome);
    const voltar = '<a class="btn" href="#/ranking/guildas">Ranking de guildas</a>';
    if (!g) return { ativo: 'guilda', estreita: true, html: `<div class="cab-vista"><div><h1>${esc(nome)}</h1></div>${voltar}</div>${vazio('Dados da guilda ainda não chegaram', 'O bot envia a guilda a cada minuto. Se você acabou de criar ou editar, espere um instante e atualize.')}` };
    const mestre = ehMestre(), cargo = glMeuCargo(g), membro = !!cargo, lider = cargo === 'Líder', gerente = lider || cargo === 'Oficial';
    const priv = (membro || mestre) ? await API.guildaPriv(nome).catch(() => null) : null;
    const pv = new Map(((priv && priv.membros) || []).map(x => [String(x.id), x]));
    const pessoaPorDid = new Map(Array.from(S.perfis.values()).filter(p => p.discord_id).map(p => [String(p.discord_id), p]));
    const jog = (g.membros || []).filter(m => m.tipo === 'jogador'), pers = (g.membros || []).filter(m => m.tipo !== 'jogador');
    const nivPct = g.xp_prox ? Math.min(100, g.xp / g.xp_prox * 100) : 100;
    const podeGerir = (m) => m.cargo !== 'Líder' && (lider || mestre || (cargo === 'Oficial' && m.cargo === 'Membro'));
    const linhaM = m => {
        const p = pessoaPorDid.get(String(m.id)) || (API.modo !== 'real' ? S.perfis.get(String(m.id)) : null), x = pv.get(String(m.id));
        const nm = esc(m.nome || (p && p.nome) || 'Jogador');
        const stats = x ? `<div class="gl-stats"><span title="Pontos de vida">❤️ ${x.hp != null ? numPt(x.hp) + (x.hp_max != null ? ' / ' + numPt(x.hp_max) : '') : '—'}</span>${x.hp != null && x.hp_max ? barraJ(Math.max(0, Math.min(100, x.hp / x.hp_max * 100)), 'hp') : ''}
            <span title="Mønters">💰 ${x.monters != null ? numPt(x.monters) : '—'}</span><span title="Nível">⭐ nv ${x.nivel != null ? esc(x.nivel) : '—'}</span>${x.profissao ? `<span>${esc(typeof x.profissao === 'object' ? x.profissao.nome : x.profissao)}</span>` : ''}${x.status ? `<span>${x.status === 'ONLINE' ? '🟢' : '🔴'}</span>` : ''}${x.reputacao ? `<span title="Reputação">🎖️ ${esc(x.reputacao)}</span>` : ''}${x.honra ? `<span title="Honra">⚔️ ${esc(x.honra)}</span>` : ''}</div>` : '';
        const ac = (membro || mestre) && podeGerir(m) && String(m.id) !== String(meuDid()) ? `<span class="gl-ac">${lider || mestre ? `<button class="btn btn-peq" data-acao="gl-cargo" data-id="${esc(m.id)}" data-cargo="${m.cargo === 'Oficial' ? 'Membro' : 'Oficial'}">${m.cargo === 'Oficial' ? 'Rebaixar' : 'Promover'}</button><button class="btn btn-peq" data-acao="gl-lider" data-id="${esc(m.id)}">Passar liderança</button>` : ''}<button class="btn btn-peq btn-perigo" data-acao="gl-expulsar" data-id="${esc(m.id)}" data-nome="${nm}">Expulsar</button></span>` : '';
        return `<li class="gl-membro gl-membro-rico">${p ? avatarHtml(p, 'av-pp') : '<span class="av-pp av-vazio"></span>'}<div class="gl-m-corpo"><div class="gl-m-topo">${p ? `<a href="#/jogador/${esc(p.id)}">${nm}</a>` : nm}<span class="etq">${GL_IC[m.cargo] || ''} ${esc(m.cargo || 'Membro')}</span></div>${stats}</div>${ac}</li>`;
    };
    const mis = ((g.missoes && g.missoes.itens) || g.missoes || []);
    const cor = /^#[0-9a-fA-F]{6}$/.test(g.cor || '') ? g.cor : '';
    const botoes = [];
    if (gerente || mestre) botoes.push('<button class="btn btn-peq" data-acao="gl-convidar">✉️ Convidar jogador</button>');
    if (lider || mestre) botoes.push('<button class="btn btn-peq" data-acao="gl-editar">✏️ Editar guilda</button>', '<button class="btn btn-peq btn-perigo" data-acao="gl-dissolver">Dissolver</button>');
    if (membro && !lider) botoes.push('<button class="btn btn-peq btn-perigo" data-acao="gl-sair">Sair da guilda</button>');
    const cofreAc = (membro || mestre) ? `<div class="barra-acoes"><button class="btn btn-peq" data-acao="gl-depositar">Depositar</button>${gerente || mestre ? '<button class="btn btn-peq" data-acao="gl-sacar">Sacar</button>' : ''}</div>` : '';
    const icU = urlSegura(g.icone_url), bnU = urlSegura(g.banner_url);
    const html = `<div class="cab-vista ${bnU ? 'gl-com-banner' : ''}" style="${cor ? `border-bottom:3px solid ${cor};` : ''}${bnU ? `background-image:linear-gradient(rgba(0,0,0,.35),rgba(0,0,0,.6)),url('${esc(bnU)}');background-size:cover;background-position:center;` : ''}">${icU ? `<img class="gl-icone" src="${esc(icU)}" alt="" width="72" height="72">` : ''}<div><h1>${esc(g.nome)}${g.tag ? ` <span class="etq">${esc(g.tag)}</span>` : ''} ${estrelaHtml('guilda', g.nome, g.nome, '#/guilda/' + encodeURIComponent(g.nome))}</h1><p>${esc(g.lema || '')}</p></div>${voltar}</div>
        ${botoes.length ? `<div class="barra-acoes gl-gestao">${botoes.join('')}</div>` : ''}
        <section class="jog-tiles">
            <div class="jog-tile"><small>Nível da guilda</small><b>${g.nivel || 1}</b>${barraJ(nivPct, 'xp')}<small>${g.xp_prox ? `${numPt(g.xp)} / ${numPt(g.xp_prox)} XP` : 'nível máximo'}</small></div>
            <div class="jog-tile"><small>Cofre</small><b>💰 ${numPt(g.cofre)}</b><small>Mønters</small>${cofreAc}</div>
            <div class="jog-tile"><small>Membros</small><b>${(g.membros || []).length} / ${g.limite || '—'}</b>${barraJ(g.limite ? (g.membros || []).length / g.limite * 100 : 0, 'xp')}<small>vagas da guilda</small></div></section>
        ${g.descricao ? `<section class="jog-sec"><h2>Sobre</h2><p>${esc(g.descricao)}</p></section>` : ''}
        <section class="jog-sec"><h2>Missões da semana</h2>${mis.length ? mis.map(m => `<div class="gl-missao ${m.concluida ? 'feita' : ''}"><div><b>${m.concluida ? '✅ ' : ''}${esc(m.texto)}</b><small>${numPt(m.atual)} / ${numPt(m.meta)}${m.xp ? ` · +${m.xp} XP` : ''}${m.cofre ? ` · +${numPt(m.cofre)} no cofre` : ''}</small></div>${barraJ(m.meta ? Math.min(100, m.atual / m.meta * 100) : 0, 'xp')}</div>`).join('') : '<p class="dica">Sem missões agora.</p>'}</section>
        <section class="jog-sec"><h2>Jogadores <small>${jog.length}</small></h2>
            ${(membro || mestre) ? '<p class="dica">Só quem é da guilda (e o Mestre) vê vida, dinheiro e nível de cada um.</p>' : ''}
            <ul class="gl-membros">${jog.map(linhaM).join('') || '<li class="dica">Ninguém.</li>'}</ul>
            ${pers.length ? `<h2>Personagens <small>${pers.length}</small></h2><ul class="gl-membros">${pers.map(m => `<li class="gl-membro"><span class="av-pp av-vazio"></span>${esc(m.nome || 'Personagem')}<span class="etq">${esc(m.cargo || 'Membro')}</span></li>`).join('')}</ul>` : ''}</section>
        ${(g.historico || []).length ? `<section class="jog-sec"><h2>Movimentos do cofre</h2><ul class="rol-hist">${g.historico.slice().reverse().slice(0, 8).map(h => `<li>${esc(h.quem_nome || h.quem || 'Alguém')} · ${esc(h.tipo)}${h.valor != null ? ' · ' + numPt(h.valor) + ' Mønters' : ''}${h.ts ? ' · ' + quando(h.ts) : ''}</li>`).join('')}</ul></section>` : ''}
        ${g.atualizado ? `<p class="dica">Atualizado ${quando(g.atualizado)}</p>` : ''}`;
    return { ativo: 'guilda', estreita: true, html };
}

function glFormHtml(g) {
    g = g || {};
    return `<label>Nome<input id="gl-nome" maxlength="30" value="${esc(g.nome || '')}" placeholder="3 a 30 caracteres"></label>
        <label>Tag<input id="gl-tag" maxlength="5" value="${esc(g.tag || '')}" placeholder="2 a 5 letras ou números"></label>
        <label>Lema<input id="gl-lema" maxlength="80" value="${esc(g.lema || '')}"></label>
        <label>Descrição<textarea id="gl-desc" maxlength="300" rows="3">${esc(g.descricao || '')}</textarea></label>
        ${g.nome ? `<label>Link do ícone (https)<input id="gl-ic" value="${esc(g.icone_url || '')}" placeholder="https://… (imagem quadrada)"></label><label>Link do banner (https)<input id="gl-bn" value="${esc(g.banner_url || '')}" placeholder="https://… (imagem larga)"></label>` : ''}
        ${g.nome ? `<label>Cor da guilda<input type="color" id="gl-cor" value="${/^#[0-9a-fA-F]{6}$/.test(g.cor || '') ? g.cor : '#8E44AD'}"></label>` : ''}`;
}
function glLer() { return { nome: $('#gl-nome').value.trim(), tag: $('#gl-tag').value.trim(), lema: $('#gl-lema').value.trim(), descricao: $('#gl-desc').value.trim(), cor: $('#gl-cor') ? $('#gl-cor').value : undefined, icone_url: $('#gl-ic') ? $('#gl-ic').value.trim() : undefined, banner_url: $('#gl-bn') ? $('#gl-bn').value.trim() : undefined }; }
const glAlvo = () => (ehMestre() && GL_NOME ? { guilda: GL_NOME } : {});

Object.assign(ACOES_EDITOR, {
    'gl-criar'() { abrirModal(`<h2>Criar guilda</h2>${glFormHtml()}<p class="dica">Você vira o Líder. Convide jogadores depois de criar.</p><div class="modal-acoes"><button class="btn" data-acao="fechar-modal">Cancelar</button><button class="btn btn-primario" data-acao="gl-criar-ok">Criar</button></div>`); },
    async 'gl-criar-ok'(el) { const d = glLer(); if (d.nome.length < 3) return toast('O nome precisa de 3 a 30 caracteres.', true); if (!/^[A-Za-z0-9]{2,5}$/.test(d.tag)) return toast('A tag precisa de 2 a 5 letras ou números.', true);
        el.disabled = true; try { await glPedido('guilda_criar', d); fecharModal(); location.hash = '#/guilda/' + encodeURIComponent(d.nome); await rotear(true); } catch (e) { el.disabled = false; throw e; } },
    async 'gl-aceitar'(el) { await glPedido('guilda_aceitar', { convite_id: el.dataset.id }); await rotear(true); },
    async 'gl-recusar'(el) { await glPedido('guilda_recusar', { convite_id: el.dataset.id }); await rotear(true); },
    async 'gl-editar'() { const g = await API.guilda(GL_NOME); abrirModal(`<h2>Editar guilda</h2>${glFormHtml(g)}<div class="modal-acoes"><button class="btn" data-acao="fechar-modal">Cancelar</button><button class="btn btn-primario" data-acao="gl-editar-ok">Salvar</button></div>`); },
    async 'gl-editar-ok'(el) { const d = Object.assign(glLer(), glAlvo()); if (d.nome.length < 3) return toast('O nome precisa de 3 a 30 caracteres.', true);
        el.disabled = true; try { await glPedido('guilda_editar', d); fecharModal(); if (d.nome !== GL_NOME) location.hash = '#/guilda/' + encodeURIComponent(d.nome); await rotear(true); } catch (e) { el.disabled = false; throw e; } },
    async 'gl-dissolver'() {
        if (!await confirmar('Dissolver a guilda?', `A guilda ${GL_NOME} acaba e todos os membros ficam sem guilda. Isso não dá para desfazer.`, 'Dissolver', true)) return;
        await glPedido('guilda_dissolver', glAlvo()); location.hash = '#/guilda'; await rotear(true); },
    async 'gl-sair'() { if (!await confirmar('Sair da guilda?', 'Você perde o acesso ao cofre e aos dados dos membros.', 'Sair', true)) return; await glPedido('guilda_sair', glAlvo()); location.hash = '#/guilda'; await rotear(true); },
    async 'gl-convidar'() {
        const todos = await API.botTodos().catch(() => []), livres = new Set(todos.filter(x => !x.dados.guilda).map(x => String(x.discord_id)));
        const op = Array.from(S.perfis.values()).filter(x => x.aprovado && (x.discord_id || API.modo !== 'real') && String(x.discord_id || x.id) !== String(meuDid()) && livres.has(String(x.discord_id || x.id)));
        abrirModal(`<h2>Convidar jogador</h2>${op.length ? `<label>Quem<select id="gl-quem">${op.map(x => `<option value="${esc(x.discord_id || x.id)}">${esc(x.nome)}</option>`).join('')}</select></label><p class="dica">A pessoa recebe um aviso e aceita aqui ou no Discord. O convite vale por 24 horas.</p>` : '<p class="dica">Todo mundo que está no site já tem guilda, ou ainda não ligou o Discord.</p>'}
            <div class="modal-acoes"><button class="btn" data-acao="fechar-modal">Fechar</button>${op.length ? '<button class="btn btn-primario" data-acao="gl-convidar-ok">Convidar</button>' : ''}</div>`); },
    async 'gl-convidar-ok'(el) { el.disabled = true; try { await glPedido('guilda_convidar', Object.assign({ alvo: $('#gl-quem').value }, glAlvo())); fecharModal(); } catch (e) { el.disabled = false; throw e; } },
    async 'gl-expulsar'(el) { if (!await confirmar('Expulsar ' + el.dataset.nome + '?', 'A pessoa sai da guilda e recebe um aviso.', 'Expulsar', true)) return; await glPedido('guilda_expulsar', Object.assign({ alvo: el.dataset.id }, glAlvo())); await rotear(true); },
    async 'gl-cargo'(el) { await glPedido('guilda_cargo', Object.assign({ alvo: el.dataset.id, cargo: el.dataset.cargo }, glAlvo())); await rotear(true); },
    async 'gl-lider'(el) { if (!await confirmar('Passar a liderança?', 'Você vira Oficial e a pessoa vira Líder. Só o novo Líder pode desfazer.', 'Passar')) return; await glPedido('guilda_lider', Object.assign({ alvo: el.dataset.id }, glAlvo())); await rotear(true); },
    'gl-depositar'() { glValor('Depositar no cofre', 'gl-dep-ok', 'Depositar', 'O valor sai do seu saldo.'); },
    'gl-sacar'() { glValor('Sacar do cofre', 'gl-sac-ok', 'Sacar', 'Oficiais sacam até 500 por vez. O Líder não tem limite.'); },
    async 'gl-dep-ok'(el) { await glMov(el, 'guilda_depositar'); },
    async 'gl-sac-ok'(el) { await glMov(el, 'guilda_sacar'); },
});
function glValor(t, ok, rot, dica) { abrirModal(`<h2>${t}</h2><label>Mønters<input type="number" id="gl-valor" min="1" step="1" value="50"></label><p class="dica">${dica}</p><div class="modal-acoes"><button class="btn" data-acao="fechar-modal">Cancelar</button><button class="btn btn-primario" data-acao="${ok}">${rot}</button></div>`); }
async function glMov(el, tipo) { const v = Math.floor(+$('#gl-valor').value); if (!(v >= 1)) return toast('Digite um valor maior que zero.', true);
    el.disabled = true; try { await glPedido(tipo, Object.assign({ valor: v }, glAlvo())); fecharModal(); await rotear(true); } catch (e) { el.disabled = false; throw e; } }
