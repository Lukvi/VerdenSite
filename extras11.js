/* ===== Extras 11: "Hoje em Verden" no Início + busca rápida ampliada ===== */
INICIO_BLOCOS.push(['hoje', 'Hoje em Verden (faixa)']);

const _paletaAnt = paletaFontes;
paletaFontes = async function () {
    const itens = await _paletaAnt();
    try { (await API.loja()).filter(i => i.ativo).forEach(i => itens.push({ t: i.nome, s: 'Item na loja', href: '#/loja', k: 'loja' })); } catch (e) { }
    try { DESC_ITENS.forEach(d => itens.push({ t: d.nome, s: 'Catálogo de descobertas · ' + d.cat, href: '#/descobertas', k: 'descoberta' })); } catch (e) { }
    try { PROF_RECEITAS.forEach(r => itens.push({ t: r.nome, s: 'Receita · ' + (r.profissao || ''), href: '#/jogador/' + S.me.id + '/atividades', k: 'receita' })); } catch (e) { }
    return itens;
};

async function hojeFaixa() {
    const [clima, bot, des, mapa] = await Promise.all([API.clima().catch(() => 'nenhum'), API.botJogador(S.me).catch(() => null), API.desejosListar().catch(() => []), (API.mapaCarregar ? API.mapaCarregar(false) : Promise.resolve(null)).catch(() => null)]);
    const pv = bot && bot.privado, n = CLIMA_NOMES[clima] || CLIMA_NOMES.nenhum, chips = [];
    if (clima && clima !== 'nenhum') chips.push(`<a class="hj-chip" href="#/jogador/${esc(S.me.id)}/atividades"><span>${n[1]}</span><b>${esc(n[0])}</b><small>clima de hoje</small></a>`);
    if (pv) {
        chips.push(`<a class="hj-chip" href="#/jogador/${esc(S.me.id)}"><b>${monters(pv.monters || 0)}</b><small>seu saldo</small></a>`);
        if (pv.mochila) chips.push(`<a class="hj-chip ${pv.mochila.usados >= pv.mochila.max ? 'cheio' : ''}" href="#/jogador/${esc(S.me.id)}"><span>🎒</span><b>${pv.mochila.usados}/${pv.mochila.max}</b><small>slots da mochila${(pv.mochila.excedente || []).length ? ' · sacola cheia' : ''}</small></a>`);
        const en = pv.encomendas, abertas = en ? [...((en.dia || {}).pedidos || []), ...((en.semana || {}).pedidos || [])].filter(p => !p.entregue).length : 0;
        if (abertas) chips.push(`<a class="hj-chip" href="#/jogador/${esc(S.me.id)}/atividades"><span>📜</span><b>${abertas}</b><small>encomenda${abertas > 1 ? 's' : ''} aberta${abertas > 1 ? 's' : ''}</small></a>`);
        const ef = (pv.efeitos || []).filter(e => new Date(e.ate).getTime() > Date.now()).length;
        if (ef) chips.push(`<a class="hj-chip" href="#/jogador/${esc(S.me.id)}/atividades"><span>🧪</span><b>${ef}</b><small>poç${ef > 1 ? 'ões' : 'ão'} ativa${ef > 1 ? 's' : ''}</small></a>`);
    }
    const slugM = t => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    ((mapa && mapa.dados && mapa.dados.markers) || []).filter(m => m.viaj && !m.segredo).slice(0, 3).forEach(m => {
        const v = m.viaj, dur = Math.max(1, v.horas * v.ratio * 60000), u = Math.min(1, Math.max(0, (Date.now() - v.inicio) / dur));
        if (u >= 1 && Date.now() - v.inicio - dur > 6 * 3600000) return;
        chips.push(`<a class="hj-chip" href="#/atlas/${slugM(v.b)}"><span>🧭</span><b>${esc(m.nome)}</b><small>${u >= 1 ? 'chegou a ' + esc(v.b) : Math.round(u * 100) + '% até ' + esc(v.b)}</small></a>`);
    });
    const car = typeof carCont === 'function' ? carCont() : 0;
    if (car) chips.push(`<a class="hj-chip" href="#/loja"><span>🛒</span><b>${car}</b><small>no carrinho</small></a>`);
    if (des.length) chips.push(`<a class="hj-chip" href="#/loja"><span>♥</span><b>${des.length}</b><small>nos desejos</small></a>`);
    const nl = (S.naoLidas || 0) + (S.avisosJogoN || 0);
    if (nl) chips.push(`<a class="hj-chip" href="#/avisos"><span>🔔</span><b>${nl}</b><small>aviso${nl > 1 ? 's' : ''} novo${nl > 1 ? 's' : ''}</small></a>`);
    return `<section class="hj-faixa" aria-label="Hoje em Verden">${chips.join('')}</section>`;
}
const _vMuralAnt = vMural;
vMural = async function () {
    const r = await _vMuralAnt();
    if (!r || typeof r.html !== 'string' || !inicioOn('hoje')) return r;
    try { const f = await hojeFaixa(); r.html = r.html.replace(/(<div class="cab-vista">[\s\S]*?<\/a><\/div>)/, '$1' + f); } catch (e) { }
    return r;
};
