/* =====================================================
   EXTRAS 9 — Catálogo de descobertas, clima nas profissões,
   oficina própria e mochila com slots.
   Depende de: descobertas-dados.js, profissoes-dados.js, profissoes.js
   ===================================================== */

/* ---------- Clima nas profissões (espelho do bot: clima_profissoes.py) ---------- */
const CLIMA_NOMES = { chuva: ['Chuva', '🌧️'], tempestade: ['Tempestade', '⛈️'], primavera: ['Primavera', '🌸'], verao: ['Verão', '☀️'], outono: ['Outono', '🍂'], inverno: ['Inverno', '❄️'], guerra: ['Guerra', '⚔️'], festival: ['Festival', '🎪'], nenhum: ['Sem clima especial', '🌤️'] };
const CLIMA_EFEITOS = {
    chuva: { pescador: [15, 'agita os peixes'], herborista: [15, 'faz as plantas brotarem'], cacador: [-5, 'lava os rastros'] },
    tempestade: { pescador: [10, 'revolve o fundo do rio'], herborista: [10, 'deixa as ervas viçosas'], cacador: [-10, 'esconde os animais'] },
    primavera: { herborista: [15, 'plantas no auge'], lenhador: [5, 'a seiva corre'], pescador: [5, 'peixes ativos'] },
    verao: { cacador: [10, 'animais ativos'], lenhador: [5, 'boa luz na floresta'], herborista: [5, 'ervas abundantes'], pescador: [-5, 'água quente, peixes preguiçosos'] },
    outono: { lenhador: [15, 'madeira no ponto'], cacador: [10, 'animais engordando'], herborista: [5, 'cogumelos e frutos'] },
    inverno: { cacador: [-15, 'caça escassa'], pescador: [-10, 'rio frio'], herborista: [-10, 'quase nada brota'], lenhador: [-5, 'madeira dura'] },
    guerra: { cacador: [-10, 'caminhos cheios de soldados'] },
};
function climaProfHtml(clima) {
    const n = CLIMA_NOMES[clima] || CLIMA_NOMES.nenhum, ef = CLIMA_EFEITOS[clima] || {};
    const nomeP = k => (PROF_INFO[k] ? PROF_INFO[k].n : k);
    const itens = Object.entries(ef);
    const bom = itens.filter(([, v]) => v[0] > 0), ruim = itens.filter(([, v]) => v[0] < 0);
    const chip = ([k, v]) => `<span class="clima-chip ${v[0] > 0 ? 'bom' : 'ruim'}" title="${esc(v[1])}">${v[0] > 0 ? '▲' : '▼'} ${esc(nomeP(k))} <small>${v[0] > 0 ? '+' : ''}${v[0]}%</small></span>`;
    return `<section class="jog-sec clima-prof"><h2>${n[1]} Hoje em Verden: ${esc(n[0])}</h2>
        ${itens.length ? `<p>${bom.length ? '<b>Bom para:</b> ' + bom.map(chip).join(' ') : ''}${bom.length && ruim.length ? '<br>' : ''}${ruim.length ? '<b>Ruim para:</b> ' + ruim.map(chip).join(' ') : ''}</p>
        <p class="dica">Os números mudam a chance de itens extras nos drops (e a pescaria dupla). O Mestre muda o clima no Painel.</p>`
            : '<p class="dica">O clima de hoje não mexe nas profissões.</p>'}
        ${clima === 'tempestade' ? '<p class="dica">⚡ Na tempestade, cada atividade tem 5% de chance de quebrar a ferramenta usada.</p>' : ''}</section>`;
}

/* ---------- Oficina própria (espelho do bot: ponte_oficina.py) ---------- */
const OFI_PARTES = {
    bancada: { nome: 'Bancada', emoji: '🔨', efeito: '+2% de chance de sucesso ao criar, por nível', niveis: [[300, { Madeira: 10, Ferro: 5 }], [700, { 'Madeira Nobre': 3, Aço: 5 }], [1500, { Aço: 10, Cobre: 8 }], [3000, { Prata: 6, 'Madeira Nobre': 6 }], [6000, { Ouro: 5, Diamante: 1 }]] },
    deposito: { nome: 'Depósito', emoji: '📦', efeito: '+5 slots de mochila por nível', niveis: [[200, { Madeira: 8, Corda: 4 }], [500, { Madeira: 15, Corda: 8, Couro: 4 }], [1100, { 'Madeira Nobre': 4, Corda: 10, Couro: 8 }], [2200, { Aço: 8, 'Madeira Nobre': 6, Couro: 10 }], [4500, { Aço: 15, 'Madeira Nobre': 10, Ouro: 3 }]] },
    estante: { nome: 'Estante', emoji: '🕯️', efeito: 'mostra 2 itens por nível no seu perfil', niveis: [[250, { Madeira: 8, 'Frasco de Vidro': 3 }], [800, { 'Madeira Nobre': 3, 'Frasco de Vidro': 6 }], [2000, { 'Madeira Nobre': 6, Prata: 4, 'Frasco de Vidro': 10 }]] },
};
/* demo: monta o que o bot mandaria (no modo real isso vem pronto do bot) */
function ofiRecalcular(pv) {
    pv.oficina = pv.oficina || { partes: {}, estante_itens: [], estante_slots: 0 };
    const tem = n => ((pv.itens || []).find(i => i.nome === n) || { qtd: 0 }).qtd;
    Object.entries(OFI_PARTES).forEach(([k, p]) => {
        const nivel = (pv.oficina.partes[k] || {}).nivel || 0, nx = p.niveis[nivel];
        pv.oficina.partes[k] = { nome: p.nome, emoji: p.emoji, efeito: p.efeito, nivel, max: p.niveis.length, proximo: nx ? { custo: nx[0], materiais: Object.entries(nx[1]).map(([n, q]) => ({ nome: n, qtd: q, tem: tem(n) })) } : null };
    });
    pv.oficina.estante_slots = 2 * pv.oficina.partes.estante.nivel;
    pv.mochila = { usados: (pv.itens || []).length, max: 15 + 5 * pv.oficina.partes.deposito.nivel, excedente: (pv.mochila && pv.mochila.excedente) || {} };
    pv.colecao = pv.colecao || { nomes: [], premios: [] };
    const conhecidos = new Set(DESC_ITENS.map(i => i.nome)); (pv.itens || []).forEach(i => { if (conhecidos.has(i.nome) && !pv.colecao.nomes.includes(i.nome)) pv.colecao.nomes.push(i.nome); });
}
async function ofiDemoPedido(tipo, x) {
    const d = _demoLer(), reg = d.bot[S.me.id], pv = reg && reg.privado; if (!pv) throw new Error('Sem dados do bot para este jogador.');
    ofiRecalcular(pv);
    let msg;
    if (tipo === 'oficina_melhorar') {
        const k = String(x.parte || '').toLowerCase().replace('ó', 'o'), p = pv.oficina.partes[k]; if (!p) throw new Error('Parte da oficina desconhecida.');
        if (!p.proximo) throw new Error(`${p.nome} já está no nível máximo.`);
        const falta = p.proximo.materiais.filter(m => m.tem < m.qtd).map(m => `${m.qtd - m.tem}× ${m.nome}`); if (falta.length) throw new Error('Faltam materiais: ' + falta.join(', ') + '.');
        if ((pv.monters || 0) < p.proximo.custo) throw new Error(`Mønters insuficientes: a melhoria custa ${p.proximo.custo}.`);
        pv.monters -= p.proximo.custo;
        p.proximo.materiais.forEach(m => { const it = pv.itens.find(i => i.nome === m.nome); it.qtd -= m.qtd; pv.itens = pv.itens.filter(i => i.qtd > 0); });
        p.nivel += 1; ofiRecalcular(pv);
        msg = `${p.emoji} ${p.nome} subiu para o nível ${p.nivel}!` + (k === 'deposito' ? ` Sua mochila agora tem ${pv.mochila.max} slots.` : '');
    } else if (tipo === 'oficina_estante') {
        if (pv.oficina.estante_slots <= 0) throw new Error('Você ainda não construiu a Estante.');
        const itens = (x.itens || []).slice(0, pv.oficina.estante_slots), fora = itens.filter(n => !pv.itens.some(i => i.nome === n)); if (fora.length) throw new Error('Você não tem: ' + fora.join(', ') + '.');
        pv.oficina.estante_itens = itens; reg.publico.estante = itens.slice(); msg = itens.length ? 'Estante atualizada.' : 'Estante esvaziada.';
    } else throw new Error('Pedido desconhecido.');
    _demoGravar(d); return { resultado: msg };
}
const _ofiPedidoAnt = API.pedidoProf;
API.pedidoProf = async function (tipo, dados) {
    if (String(tipo).startsWith('oficina_')) return API.modo === 'real' ? API.pedidoGuilda(tipo, dados) : ofiDemoPedido(tipo, dados);
    return _ofiPedidoAnt.call(API, tipo, dados);
};

/* ---------- Catálogo: quem descobriu primeiro ---------- */
API.descobertasInfo = async function () {
    if (API.modo === 'real') { const r = await API.sb.from('descobertas').select('nome,por_nome,por_user,em,antigo'); const m = {}; (r.data || []).forEach(x => m[x.nome] = x); return m; }
    const d = _demoLer(); if (!d.descobertas) {
        const nomes = Object.values(S.perfis || {}).filter(p => p && p.nome).map(p => p.nome), agora = Date.now(); d.descobertas = {};
        DESC_ITENS.forEach((it, i) => { if (i % 3 !== 2) d.descobertas[it.nome] = i % 7 === 0 ? { nome: it.nome, por_nome: null, em: null, antigo: true } : { nome: it.nome, por_nome: nomes[i % Math.max(1, nomes.length)] || 'Um aventureiro', em: new Date(agora - (i + 2) * 86400000 * 3).toISOString(), antigo: false }; });
        _demoGravar(d);
    }
    return d.descobertas;
};
function descDica(it) { const m = /\(([^)]+)\)/.exec((it.onde || [])[0] || ''); return m ? 'Pode ser obtido por quem exerce a profissão de ' + m[1].split(',')[0].replace(/^colheita.*/, 'herborista') + '.' : 'Continue explorando Verden.'; }

function descTile(it, sabe) {
    return `<button class="desc-tile ${sabe ? 'sabe' : 'sombra'} ${it.raro && sabe ? 'raro' : ''}" data-acao="desc-ver" data-n="${esc(it.nome)}" aria-label="${sabe ? esc(it.nome) : 'Item ainda não descoberto'}">
        <span class="desc-ic">${esc(it.emoji)}</span><span class="desc-nm">${sabe ? esc(it.nome) : '? ? ?'}</span></button>`;
}
let _descCtx = null;
async function vDescobertas() {
    const me = await API.botJogador(perfil(S.me.id)).catch(() => null), pv = me && me.privado;
    if (API.modo !== 'real' && pv) ofiRecalcular(pv);
    const col = (pv && pv.colecao) || { nomes: [], premios: [] }, sabe = new Set(col.nomes);
    const info = await API.descobertasInfo().catch(() => ({}));
    _descCtx = { pv, info, sabe, premios: col.premios };
    const total = DESC_ITENS.length, tem = DESC_ITENS.filter(i => sabe.has(i.nome)).length;
    const cats = DESC_CATS.map(c => {
        const L = DESC_ITENS.filter(i => i.cat === c.nome), n = L.filter(i => sabe.has(i.nome)).length, ganho = (col.premios || []).includes(c.nome);
        return `<section class="papel desc-cat ${n === L.length ? 'completa' : ''}"><header><h2>${c.emoji} ${esc(c.nome)}</h2><span class="etq ${ganho ? 'etq-def' : ''}">${n}/${L.length}${ganho ? ' · prêmio recebido' : ''}</span></header>
            ${barraJ(n / L.length * 100, 'xp')}<small class="dica">${ganho ? `✔ Você já ganhou os ${numPt(c.premio)} Mønters desta coleção.` : `Complete esta coleção e ganhe ${numPt(c.premio)} Mønters.`}</small>
            <div class="desc-grade">${L.map(i => descTile(i, sabe.has(i.nome))).join('')}</div></section>`;
    }).join('');
    const final = (col.premios || []).includes('Grande Colecionador');
    return { ativo: 'descobertas', html: `<div class="cab-vista"><div><h1>Catálogo de descobertas</h1><p>Cada peixe, minério, planta e troféu de caça vira uma página aqui na primeira vez que chega às suas mãos. Até lá, é só uma silhueta.</p></div></div>
        <div class="papel desc-resumo"><b>${tem} de ${total}</b> descobertos ${barraJ(tem / total * 100, 'xp')}<small class="dica">${final ? '🏆 Grande Colecionador: você completou tudo!' : `Complete todas as coleções para o título de Grande Colecionador e mais ${numPt(DESC_PREMIO_TOTAL)} Mønters.`}</small></div>
        ${pv ? '' : '<p class="dica">🔒 O catálogo mostra o que você mesmo já obteve. Ligue seu Discord ao site para registrar suas descobertas.</p>'}${cats}` };
}
function descVerbete(nome) {
    const c = _descCtx, it = DESC_ITENS.find(x => x.nome === nome); if (!it || !c) return;
    const sabe = c.sabe.has(nome), inf = c.info[nome], pv = c.pv;
    if (!sabe) { abrirModal(`<h2>? ? ?</h2><div class="chips-l"><span class="etq">${esc(it.emoji)} ${esc(it.cat)}</span></div><p>Você ainda não obteve este item. ${esc(descDica(it))}</p>${inf ? '<p class="dica">Alguém em Verden já o descobriu.</p>' : '<p class="dica">Ninguém em Verden o descobriu ainda. Você pode ser o primeiro!</p>'}<div class="modal-acoes"><button class="btn" data-acao="fechar-modal">Fechar</button></div>`); return; }
    const usos = (profIdx().usado[nome] || []).slice(0, 8), qtd = ((pv && pv.itens) || []).find(i => i.nome === nome);
    const quem = inf ? (inf.antigo ? 'Descoberto antes do registro do catálogo.' : `Primeiro a descobrir: <b>${esc(inf.por_nome || 'um aventureiro')}</b>${inf.em ? ' · ' + esc(quando(inf.em)) : ''}`) : 'Você é o primeiro a registrar esta descoberta.';
    abrirModal(`<h2>${esc(it.emoji)} ${esc(it.nome)}</h2><div class="chips-l"><span class="etq">${esc(it.cat)}</span>${it.raro ? '<span class="etq etq-def">raro</span>' : ''}</div>
        ${it.desc ? `<p>${esc(it.desc)}</p>` : ''}<dl class="prof-como"><dt>Onde se encontra</dt><dd>${(it.onde || []).map(esc).join('<br>') || '—'}</dd>
        ${usos.length ? `<dt>Usado em</dt><dd>${usos.map(r => esc(r.nome)).join(', ')}</dd>` : ''}${qtd ? `<dt>Na sua mochila</dt><dd>${qtd.qtd}×</dd>` : ''}<dt>Descoberta</dt><dd>${quem}</dd></dl>
        <div class="modal-acoes"><button class="btn" data-acao="fechar-modal">Fechar</button></div>`);
}

/* ---------- Seções de Oficina e Mochila (aba Profissões, só para o dono) ---------- */
function oficinaHtml(pv) {
    if (!pv || !pv.oficina) return '';
    const o = pv.oficina, m = pv.mochila || { usados: 0, max: 15, excedente: {} }, ex = Object.entries(m.excedente || {});
    const parte = ([k, p]) => {
        const nx = p.proximo, pode = nx && (pv.monters || 0) >= nx.custo && nx.materiais.every(x => x.tem >= x.qtd);
        const pips = Array.from({ length: p.max }, (_, i) => `<i class="${i < p.nivel ? 'on' : ''}"></i>`).join('');
        return `<article class="ofi-parte papel"><header><h3>${p.emoji} ${esc(p.nome)}</h3><span class="ofi-pips" aria-label="nível ${p.nivel} de ${p.max}">${pips}</span></header><p class="dica">${esc(p.efeito)}</p>
            ${nx ? `<p class="ofi-prox">Próximo nível: <b>${numPt(nx.custo)} Mønters</b>${(pv.monters || 0) < nx.custo ? ' <span class="falta">(faltam ' + numPt(nx.custo - (pv.monters || 0)) + ')</span>' : ''}<br>${nx.materiais.map(x => `<span class="ofi-mat ${x.tem >= x.qtd ? 'ok' : 'falta'}">${x.qtd}× ${esc(x.nome)} <small>(tem ${x.tem})</small></span>`).join(' ')}</p>
            <div class="barra-acoes"><button class="btn btn-primario btn-peq" data-acao="ofi-melhorar" data-parte="${k}" ${pode ? '' : 'disabled'}>Melhorar</button></div>` : '<p class="ofi-prox"><b>Nível máximo.</b></p>'}
            ${k === 'estante' && o.estante_slots ? `<p class="ofi-est">${(o.estante_itens || []).length ? (o.estante_itens || []).map(n => `<span class="etq">${esc(n)}</span>`).join(' ') : '<small class="dica">Nada na estante.</small>'}</p><div class="barra-acoes"><button class="btn btn-peq" data-acao="ofi-estante">Arrumar a estante (${o.estante_slots})</button></div>` : ''}</article>`;
    };
    return `<section class="jog-sec"><h2>🛠️ Sua oficina e mochila</h2>
        <div class="ofi-mochila ${m.usados >= m.max ? 'cheia' : ''}"><b>🎒 ${m.usados}/${m.max} slots</b> ${barraJ(m.usados / m.max * 100, m.usados >= m.max ? 'hp baixo' : 'xp')}<small class="dica">Cada tipo de item ocupa 1 slot; itens iguais empilham. O que não cabe fica numa sacola de excedentes e entra sozinho quando você abre espaço.</small>
        ${ex.length ? `<p class="ofi-ex">⚠️ Sacola de excedentes: ${ex.map(([n, q]) => `${q}× ${esc(n)}`).join(', ')}</p>` : ''}</div>
        <div class="ofi-grade">${Object.entries(o.partes).map(parte).join('')}</div></section>`;
}
const _profHtmlAnt = profissoesHtml;
profissoesHtml = async function (pv, eu, id) {
    const html = await _profHtmlAnt.apply(this, arguments);
    if (API.modo !== 'real' && eu && pv) ofiRecalcular(pv);
    const clima = await API.clima().catch(() => 'nenhum');
    return climaProfHtml(clima) + (eu ? oficinaHtml(pv) : '') + html;
};

Object.assign(ACOES_EDITOR, {
    'desc-ver'(el) { descVerbete(el.dataset.n); },
    async 'ofi-melhorar'(el) {
        const k = el.dataset.parte, p = OFI_PARTES[k]; el.disabled = true; toast('Falando com o bot…');
        try { const r = await API.pedidoProf('oficina_melhorar', { parte: k }); toast(r.resultado || 'Feito'); } catch (e) { toast(e.message, true); }
        await rotear(true);
    },
    async 'ofi-estante'() {
        const me = await API.botJogador(perfil(S.me.id)), pv = me && me.privado; if (!pv) return;
        const slots = pv.oficina.estante_slots, atual = new Set(pv.oficina.estante_itens || []);
        abrirModal(`<h2>🕯️ Arrumar a estante</h2><p class="dica">Escolha até ${slots} itens para mostrar no seu perfil.</p>
            <div class="imp-lista" id="est-lista">${(pv.itens || []).map(i => `<label class="imp-item"><input type="checkbox" value="${esc(i.nome)}" ${atual.has(i.nome) ? 'checked' : ''}><span><b>${esc(i.nome)}</b><small>${i.qtd}×</small></span></label>`).join('') || '<p class="dica">Sua mochila está vazia.</p>'}</div>
            <div class="modal-acoes"><button class="btn" data-acao="fechar-modal">Cancelar</button><button class="btn btn-primario" id="est-ok">Guardar</button></div>`);
        const lista = $('#est-lista');
        lista.addEventListener('change', ev => { if ($$('input:checked', lista).length > slots) { ev.target.checked = false; toast(`A estante só comporta ${slots} item(ns).`, true); } });
        $('#est-ok').onclick = async () => {
            const itens = $$('input:checked', lista).map(x => x.value); fecharModal();
            try { const r = await API.pedidoProf('oficina_estante', { itens }); toast(r.resultado || 'Feito'); } catch (e) { toast(e.message, true); }
            await rotear(true);
        };
    },
});

/* ---------- Efeitos ativos (poções do Alquimista) ---------- */
function efRestante(iso) {
    const s = Math.max(0, Math.round((new Date(iso).getTime() - Date.now()) / 1000));
    return s >= 3600 ? Math.floor(s / 3600) + ' h ' + Math.floor(s % 3600 / 60) + ' min' : s >= 60 ? Math.ceil(s / 60) + ' min' : s + ' s';
}
function efeitosChips(lista) {
    return (lista || []).filter(e => new Date(e.ate).getTime() > Date.now()).map(e => `<span class="etq ef-chip" title="${esc(e.texto || '')}">${esc(e.nome)}${e.qualidade ? ' (' + esc(e.qualidade) + ')' : ''} · ${efRestante(e.ate)}</span>`).join(' ') || '<small class="dica">nenhum</small>';
}
