/* Virtudes e Ranks — Livro do Jogador. Os números das regras ficam todos aqui em cima.
   O bot (rank_sistema.py) tem as mesmas regras e é quem guarda os dados. */
const RANK_ATRIBUTOS = [
    { k: 'energia', nome: 'Controle Energético', ic: '🌀', desc: 'Moldar, canalizar e economizar energia interna.' },
    { k: 'forca', nome: 'Força Bruta', ic: '💪', desc: 'Potência física, carga e impacto dos golpes.' },
    { k: 'tecnica', nome: 'Técnica de Combate', ic: '⚔️', desc: 'Maestria marcial, com armas e precisão.' },
    { k: 'estamina', nome: 'Estamina Física', ic: '🫀', desc: 'Fôlego, durabilidade e resistência à dor.' },
    { k: 'destreza', nome: 'Destreza', ic: '🏃', desc: 'Velocidade, reflexos e agilidade (não é a habilidade-chave Destreza).' },
    { k: 'elemento', nome: 'Manipulação de Elemento', ic: '🔥', desc: 'Domínio sobre Vento, Magma, Gelo e outras forças.' },
    { k: 'mental', nome: 'Resistência Mental', ic: '🧠', desc: 'Fortitude contra medo, ilusões e o Distortion.' }
];
const RANK_VIS = {
    energia: { cor: '#3b82c4', curto: 'Energia', d: 'M12 3a9 9 0 1 0 9 9M12 7a5 5 0 1 0 5 5M12 11a1 1 0 1 0 1 1' },
    forca: { cor: '#c97a1e', curto: 'Força', d: 'M4 9v6M7 7v10M17 7v10M20 9v6M7 12h10' },
    tecnica: { cor: '#8a8f9c', curto: 'Técnica', d: 'M5 19L17 7M14 5h5v5M19 19L7 7M10 5H5v5' },
    estamina: { cor: '#c0392b', curto: 'Estamina', d: 'M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.6-7 10-7 10z' },
    destreza: { cor: '#3a9a6a', curto: 'Destreza', d: 'M13 3L5 14h6l-1 7 8-11h-6z' },
    elemento: { cor: '#d9531e', curto: 'Elemento', d: 'M12 3c1 4 5 5.5 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3-1-5 1-9z' },
    mental: { cor: '#8d6bc4', curto: 'Mente', d: 'M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6z' }
};
const rankIcone = (k, tam = 22) => `<svg class="rk-ic" width="${tam}" height="${tam}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${RANK_VIS[k].d}"/></svg>`;
const RANK_PONTOS_INICIAIS = 7, RANK_MAX_INICIAL = 4, RANK_MAX_JOGADOR = 9, RANK_MAX_MESTRE = 10, RANK_SOMA_MAX = 70;
/* do mais alto ao mais baixo: [rank, soma mínima, mínimo em todas, mínimo alto, quantas no mínimo alto, texto das exigências] */
const RANK_TABELA = [
    ['SS', 64, 9, 9, 7, '9 em todas'], ['S', 56, 5, 8, 4, '5 em todas e 8 em quatro'], ['A', 46, 5, 7, 3, '5 em todas e 7 em três'],
    ['B', 35, 5, 0, 0, '5 em todas'], ['C', 23, 0, 0, 0, ''], ['D', 17, 0, 0, 0, ''], ['E', 12, 0, 0, 0, ''], ['F', 0, 0, 0, 0, '']
];
const RANK_ORDEM = ['F', 'E', 'D', 'C', 'B', 'A', 'S', 'SS'];
const rankPadrao = () => ({ atributos: Object.fromEntries(RANK_ATRIBUTOS.map(a => [a.k, 0])), iniciais: RANK_PONTOS_INICIAIS, livres: 0, total: 0, rank: 'F' });
const rankSoma = at => RANK_ATRIBUTOS.reduce((s, a) => s + (+at[a.k] || 0), 0);
function rankCalc(at) {
    const vals = RANK_ATRIBUTOS.map(a => +at[a.k] || 0), total = vals.reduce((s, v) => s + v, 0);
    for (const [rank, soma, base, alto, qtd] of RANK_TABELA) {
        if (total < soma) continue;
        if (base && Math.min(...vals) < base) continue;
        if (alto && vals.filter(v => v >= alto).length < qtd) continue;
        return { rank, total };
    }
    return { rank: 'F', total };
}
function rankProx(at) {
    const { rank, total } = rankCalc(at), i = RANK_ORDEM.indexOf(rank);
    if (i === RANK_ORDEM.length - 1) return null;
    const nome = RANK_ORDEM[i + 1], [, soma, base, alto, qtd, req] = RANK_TABELA.find(r => r[0] === nome);
    const vals = RANK_ATRIBUTOS.map(a => +at[a.k] || 0).sort((a, b) => b - a);
    const falta = Math.max(Math.max(0, soma - total), vals.reduce((s, v, n) => s + Math.max(0, (n < qtd ? Math.max(alto, base) : base) - v), 0));
    return { rank: nome, falta, texto: `${falta} ponto(s)${req ? ` (mínimos: ${req})` : ''}` };
}
/* v = { atributos, iniciais, livres } vindo de API.virtudesDe (virtudes do PERSONAGEM + pontos livres do JOGADOR) */
const rankDe = v => {
    const at = Object.assign(rankPadrao().atributos, (v && v.atributos) || {});
    return { atributos: at, iniciais: v && v.iniciais != null ? +v.iniciais || 0 : RANK_PONTOS_INICIAIS, livres: +(v && v.livres) || 0, total: rankSoma(at), rank: rankCalc(at).rank };
};
/* Diferença de Rank: o lado MAIS FRACO sofre estas regras (livro) */
function rankDiferenca(a, b) {
    const d = Math.abs(RANK_ORDEM.indexOf(a) - RANK_ORDEM.indexOf(b));
    if (d === 0) return { d, t: 'Ranks iguais: combate normal.' };
    if (d === 1) return { d, t: 'Ataques do lado mais fraco: role 2d20 e fique com o pior. O dano é normal.' };
    if (d === 2) return { d, t: 'O lado mais fraco só acerta com 18 ou mais no d20 (antes dos modificadores). O dano é pela metade, arredondado para cima.' };
    if (d === 3) return { d, t: 'O lado mais fraco só acerta com 20 natural, e não causa dano: é só uma distração.' };
    return { d, t: 'Ataques diretos do lado mais fraco falham automaticamente. Só afeta por vulnerabilidades da trama, apoio ou distração.' };
}

/* Roda de 7 pontas (radar). Anel pontilhado = limite humano (9). */
function rankRoda(at, tam = 320) {
    const c = tam / 2, R = tam / 2 - 62, n = RANK_ATRIBUTOS.length;
    const pt = (i, v) => { const a = -Math.PI / 2 + i * 2 * Math.PI / n, r = R * v / 10; return [c + r * Math.cos(a), c + r * Math.sin(a)]; };
    const poli = v => RANK_ATRIBUTOS.map((_, i) => pt(i, v).map(x => x.toFixed(1)).join(',')).join(' ');
    const dados = RANK_ATRIBUTOS.map((a, i) => pt(i, +at[a.k] || 0).map(x => x.toFixed(1)).join(',')).join(' ');
    const eixos = RANK_ATRIBUTOS.map((a, i) => { const [x, y] = pt(i, 10), [lx, ly] = pt(i, 12.4); const cos = Math.cos(-Math.PI / 2 + i * 2 * Math.PI / n); const anc = Math.abs(cos) < 0.25 ? 'middle' : cos > 0 ? 'start' : 'end';
        return `<line x1="${c}" y1="${c}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" class="rk-eixo"/><text x="${lx.toFixed(1)}" y="${(ly + 4).toFixed(1)}" text-anchor="${anc}" class="rk-rotulo" style="fill:${RANK_VIS[a.k].cor}">${RANK_VIS[a.k].curto}</text>`; }).join('');
    return `<svg class="rk-roda" viewBox="0 ${tam * 0.06} ${tam} ${tam * 0.88}" role="img" aria-label="Roda das 7 virtudes">
        <polygon points="${poli(10)}" class="rk-anel"/><polygon points="${poli(5)}" class="rk-anel"/><polygon points="${poli(9)}" class="rk-anel rk-lim"/>
        ${eixos}<polygon points="${dados}" class="rk-area"/>${RANK_ATRIBUTOS.map((a, i) => { const [x, y] = pt(i, +at[a.k] || 0); return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3.4" class="rk-pt"/>`; }).join('')}</svg>`;
}

const RK = { pend: {}, cache: {}, dono: {}, novo: {}, eu: {} };   /* pontos escolhidos mas ainda não confirmados, por jogador */
/* Qual pool está valendo: enquanto sobrar ponto inicial, só ele (máx. 4 por virtude); depois os livres (máx. 9) */
const rankPool = r => r.iniciais > 0 ? { nome: 'iniciais', saldo: r.iniciais, lim: RANK_MAX_INICIAL } : { nome: 'livres', saldo: r.livres, lim: RANK_MAX_JOGADOR };
function rankLinhas(id, r, eu) {
    const pend = RK.pend[id] || {}, gastos = Object.values(pend).reduce((s, v) => s + v, 0), pool = rankPool(r), sobra = pool.saldo - gastos;
    const soma = rankSoma(r.atributos) + gastos;
    return RANK_ATRIBUTOS.map(a => {
        const base = +r.atributos[a.k] || 0, p = pend[a.k] || 0, v = base + p;
        const pips = Array.from({ length: 10 }, (_, i) => `<i class="${i < base ? 'on' : i < v ? 'novo' : ''} ${i === 8 ? 'lim' : ''}"></i>`).join('');
        const mais = eu && sobra > 0 && v < pool.lim && soma < RANK_SOMA_MAX;
        const vant = v >= 5 && !p ? `<button class="btn btn-peq rk-vant" data-acao="rk-vant" data-k="${a.k}" title="Vantagem de virtude: 2d20, o maior. Só se o narrador confirmar. Não vale em ataques, esquivas e bloqueios comuns.">🎲 Vantagem</button>` : '';
        return `<div class="rk-linha" style="--vc:${RANK_VIS[a.k].cor}"><div class="rk-topo"><span class="rk-icone">${rankIcone(a.k)}</span><b class="rk-nm">${esc(a.nome)}</b><b class="rk-val">${v}${base === 10 ? ' ✦' : ''}</b></div>
            <small class="rk-desc">${esc(a.desc)}</small>
            <div class="rk-pips" aria-label="${v} de 10">${pips}</div>
            ${eu || vant ? `<div class="rk-mm">${vant}${eu ? `<button class="btn btn-peq" data-acao="rk-menos" data-id="${esc(id)}" data-k="${a.k}" ${p > 0 ? '' : 'disabled'} aria-label="Tirar ponto de ${esc(a.nome)}">−</button><button class="btn btn-peq" data-acao="rk-mais" data-id="${esc(id)}" data-k="${a.k}" ${mais ? '' : 'disabled'} aria-label="Pôr ponto em ${esc(a.nome)}">+</button>` : ''}</div>` : ''}</div>`;
    }).join('');
}
function rankDifCard() {
    const op = sel => RANK_ORDEM.map(x => `<option ${x === sel ? 'selected' : ''}>${x}</option>`).join('');
    return `<details class="rk-dif"><summary>⚖️ Diferença de Rank (combate)</summary>
        <div class="rk-dif-corpo"><label>Rank A<select id="rk-da">${op('F')}</select></label><label>Rank B<select id="rk-db">${op('F')}</select></label>
        <p id="rk-dif-res" class="dica">${esc(rankDiferenca('F', 'F').t)}</p></div></details>`;
}
function rankBloco(id, r, eu, mestre, emb, donoId) {
    RK.cache[id] = r; RK.eu[id] = eu; if (donoId) RK.dono[id] = donoId; if (emb) mestre = false; const novo = !!(emb && RK.novo[id]);
    const pend = RK.pend[id] || {}, gastos = Object.values(pend).reduce((s, v) => s + v, 0), pool = rankPool(r);
    const prevAt = Object.assign({}, r.atributos); for (const k in pend) prevAt[k] = (+prevAt[k] || 0) + pend[k];
    const rk = rankCalc(prevAt), prox = rankProx(prevAt), sobra = pool.saldo - gastos;
    const mais = r.iniciais > 0 ? `${sobra} de ${RANK_PONTOS_INICIAIS} pontos iniciais` : `${sobra} ponto(s) livre(s)`;
    return `<section class="rk-bloco ${emb ? 'rk-emb' : 'papel'}" id="rk-bloco" data-id="${esc(id)}" aria-label="Virtudes e Rank">
        <div class="rk-cab"><div class="rk-selo" data-rank="${esc(rk.rank)}" title="Rank atual"><small>Rank</small><b>${esc(rk.rank)}</b></div>
            <div class="rk-resumo"><h2>Virtudes <small>ficha de rank</small></h2>
                <div class="rk-soma"><div class="rk-barra"><i style="width:${Math.min(100, rk.total / RANK_SOMA_MAX * 100)}%"></i></div><span>${rk.total} / ${RANK_SOMA_MAX} pontos</span></div>
                <p class="dica">${prox ? `Para o <b>Rank ${esc(prox.rank)}</b> faltam ${esc(prox.texto)}.` : 'Rank máximo.'}</p></div>
            <div class="rk-livres ${sobra > 0 ? 'tem' : ''}"><b>${sobra}</b><small>${r.iniciais > 0 ? 'inicial(is)' : 'livre(s)'}</small></div></div>
        ${r.iniciais > 0 && eu ? `<p class="dica rk-aviso">Distribua seus ${RANK_PONTOS_INICIAIS} pontos iniciais (no máximo ${RANK_MAX_INICIAL} em cada virtude). Sobram ${mais.split(' de ')[0]}. Depois de aplicados, não voltam; só o narrador remove.</p>` : ''}
        <div class="rk-corpo">${rankRoda(prevAt)}<div class="rk-lista">${rankLinhas(id, r, eu)}</div></div>
        <p class="dica rk-regra">Cada virtude vai de 0 a ${RANK_MAX_JOGADOR}; o 10 (transcendência) só o narrador libera. A soma não passa de ${RANK_SOMA_MAX}. Habilidades passivas não entram na soma. Você ganha +1 ponto por nível no Discord e outros pontos pela história. Com 5 ou mais em uma virtude exigida pela cena, o narrador pode dar vantagem (2d20, o maior); isso não vale em ataques, esquivas e bloqueios comuns.</p>
        <div class="barra-acoes">
            ${novo ? '<p class="dica">Os pontos escolhidos são aplicados quando você salvar o registro.</p>' : ''}
            ${eu && !novo ? `<button class="btn btn-primario" data-acao="rk-aplicar" data-id="${esc(id)}" ${gastos ? '' : 'disabled'}>Aplicar ${gastos || ''} ponto(s)</button><button class="btn" data-acao="rk-limpar" data-id="${esc(id)}" ${gastos ? '' : 'disabled'}>Desfazer escolha</button>` : ''}
            ${novo ? `<button class="btn" data-acao="rk-limpar" data-id="${esc(id)}" ${gastos ? '' : 'disabled'}>Desfazer escolha</button>` : ''}
            ${mestre ? `<button class="btn" data-acao="rk-dar" data-id="${esc(id)}">🎁 Dar pontos</button><button class="btn" data-acao="rk-editar" data-id="${esc(id)}">✏️ Editar virtudes</button><button class="btn" data-acao="rk-resetar" data-id="${esc(id)}">♻️ Resetar</button>` : ''}</div>
        ${emb ? '' : rankDifCard()}</section>`;
}
function rankRender(id) { const el = document.getElementById('rk-bloco'); if (!el || el.dataset.id !== id) return; const eu = !!RK.eu[id]; const emb = !!el.closest('#ff-raiz'); el.outerHTML = rankBloco(id, RK.cache[id], eu, ehMestre(), emb); }
/* Seção dentro do formulário de registro: o dono distribui os pontos deste personagem.
   Personagem novo: a escolha fica guardada e é aplicada quando o registro for salvo. */
async function rankFormSecao(donoId, pid, novo) {
    if (!S.me || donoId !== S.me.id) return '';
    let raw = { atributos: {}, iniciais: RANK_PONTOS_INICIAIS, livres: 0 };
    if (!novo) { try { raw = await API.virtudesDe(pid, S.me); } catch (e) { } }
    RK.novo[pid] = !!novo; RK.pend[pid] = {};
    return `<section class="sec-form" id="rk-secao"><h2><span>✦</span>Virtudes</h2>${rankBloco(pid, rankDe(raw), true, false, true, donoId)}
        <p class="dica">As virtudes são deste personagem. ${novo ? 'Escolha agora; os pontos entram quando você clicar em "Salvar registro".' : 'Os pontos são aplicados aqui mesmo, no botão "Aplicar".'}</p></section>`;
}

/* Bloco completo na ficha do personagem: o dono distribui os pontos; o Mestre dá, edita e reseta */
async function rankFicha(c, dono) {
    let raw = null; try { raw = await API.virtudesDe(c.id, dono); } catch (e) { return ''; }
    RK.novo[c.id] = false;
    return rankBloco(c.id, rankDe(raw), !!(S.me && S.me.id === dono.id), ehMestre(), false, dono.id);
}

/* Na página do jogador: resumo das virtudes de cada personagem dele */
async function rankResumoJogador(p, eu) {
    let chars = []; try { chars = (await API.personagens()).filter(c => c.dono_id === p.id); } catch (e) { return ''; }
    if (!chars.length) return `<section class="jog-sec"><h2>Virtudes</h2><p class="dica">${eu ? 'Crie um personagem para distribuir virtudes.' : 'Sem personagens registrados.'}</p>${eu ? '<a class="btn btn-primario" href="#/registro-novo">Novo registro</a>' : ''}</section>`;
    const lin = await Promise.all(chars.map(async c => { let raw = null; try { raw = await API.virtudesDe(c.id, p); } catch (e) { } return [c, rankDe(raw)]; }));
    const livres = lin.length ? lin[0][1].livres : 0;
    return `<section class="jog-sec rk-resumo-jog"><h2>Virtudes <small>${livres} ponto(s) livre(s) do jogador</small></h2>
        <div class="grade-cards">${lin.map(([c, r]) => `<a class="papel rk-pers" href="#/registro/${esc(c.id)}"><span class="rk-selo-mini" title="Rank ${esc(r.rank)}">${esc(r.rank)}</span><div style="flex:1;min-width:0"><h3>${esc(c.nome)}</h3><div class="sub">${r.total}/${RANK_SOMA_MAX} pontos${r.iniciais > 0 ? ` · <b>${r.iniciais} a distribuir</b>` : ''}</div><div class="rk-barra-mini"><i style="width:${Math.min(100, r.total / RANK_SOMA_MAX * 100)}%"></i></div></div></a>`).join('')}</div>
        <p class="dica">Abra a ficha do personagem para ver e distribuir as virtudes. Os pontos livres valem para qualquer personagem do jogador.</p></section>`;
}

Object.assign(ACOES_EDITOR, {
    'rk-mais'(el) { const id = el.dataset.id, k = el.dataset.k, r = RK.cache[id]; if (!r) return; const p = RK.pend[id] = RK.pend[id] || {}; p[k] = (p[k] || 0) + 1; rankRender(id); },
    'rk-menos'(el) { const id = el.dataset.id, k = el.dataset.k, p = RK.pend[id] || {}; if (p[k]) { p[k]--; if (!p[k]) delete p[k]; } rankRender(id); },
    'rk-vant'(el) {
        const a = RANK_ATRIBUTOS.find(x => x.k === el.dataset.k), x = d20(20), y = d20(20), m = Math.max(x, y);
        mostrarRolagem({ titulo: `Vantagem: ${a.nome}`, detalhe: `2d20 [${x}, ${y}] pega ${m}`, total: m, nota: 'só vale se o narrador confirmar' });
    },
    'rk-limpar'(el) { RK.pend[el.dataset.id] = {}; rankRender(el.dataset.id); },
    async 'rk-aplicar'(el) {
        const id = el.dataset.id, lote = RK.pend[id] || {}; if (!Object.keys(lote).length) return;
        el.disabled = true; toast('Falando com o bot…');
        const antes = RK.cache[id] ? rankDe(RK.cache[id]).rank : null;
        try { const r = await API.aplicarRank(id, lote); RK.pend[id] = {}; toast(r.resultado || 'Pontos aplicados. O narrador foi avisado.'); }
        catch (e) { el.disabled = false; throw e; }
        try { const dep = rankDe(await API.virtudesDe(id, S.me)); RK.cache[id] = await API.virtudesDe(id, S.me); if (antes && dep.rank !== antes && RANK_ORDEM.indexOf(dep.rank) > RANK_ORDEM.indexOf(antes)) celebrarRank(dep.rank); } catch (e) { }
        if (document.getElementById('ff-raiz')) {   /* dentro do formulário: não recarrega, para não perder o que foi digitado */
            RK.cache[id] = rankDe(await API.virtudesDe(id, S.me)); rankRender(id); return;
        }
        await rotear(true);
    },
    'rk-dar'(el) {
        abrirModal(`<h2>Dar pontos de virtude</h2><p class="dica">Os pontos vão para o jogador e ele os gasta em qualquer personagem.</p><label>Quantos pontos?<input type="number" id="rk-qtd" min="1" max="200" value="1"></label>
            <div class="modal-acoes"><button class="btn" data-acao="fechar-modal">Cancelar</button><button class="btn btn-primario" data-acao="rk-dar-ok" data-id="${esc(el.dataset.id)}">Dar pontos</button></div>`);
    },
    async 'rk-dar-ok'(el) {
        el.disabled = true; toast('Falando com o bot…');
        try { const r = await API.darPontosRank(RK.dono[el.dataset.id], +$('#rk-qtd').value); fecharModal(); toast(r.resultado || 'Pontos dados'); }
        catch (e) { el.disabled = false; throw e; }
        await rotear(true);
    },
    'rk-editar'(el) {
        const id = el.dataset.id, r = RK.cache[id] || rankPadrao();
        abrirModal(`<h2>Editar virtudes</h2><p class="dica">Você pode liberar o 10 (transcendência). A soma não passa de ${RANK_SOMA_MAX}.</p>
            <div class="rk-edit">${RANK_ATRIBUTOS.map(a => `<label>${esc(a.nome)}<input type="number" data-rk="${a.k}" min="0" max="10" value="${+r.atributos[a.k] || 0}"></label>`).join('')}
            <label>Pontos livres do jogador (de nível/história)<input type="number" id="rk-livres" min="0" max="200" value="${r.livres}"></label></div>
            <div class="modal-acoes"><button class="btn" data-acao="fechar-modal">Cancelar</button><button class="btn btn-primario" data-acao="rk-editar-ok" data-id="${esc(id)}">Salvar</button></div>`);
    },
    async 'rk-editar-ok'(el) {
        const at = {}; document.querySelectorAll('[data-rk]').forEach(i => { at[i.dataset.rk] = +i.value; });
        el.disabled = true; toast('Falando com o bot…');
        try { const r = await API.editarRank(el.dataset.id, RK.dono[el.dataset.id], at, $('#rk-livres').value); fecharModal(); toast(r.resultado || 'Rank atualizado'); }
        catch (e) { el.disabled = false; throw e; }
        await rotear(true);
    },
    'rk-resetar'(el) {
        abrirModal(`<h2>Resetar virtudes</h2><p>Zera as 7 virtudes deste personagem. Ele volta a ter ${RANK_PONTOS_INICIAIS} pontos iniciais para distribuir, e os pontos livres gastos nele voltam para o jogador.</p>
            <div class="modal-acoes"><button class="btn" data-acao="fechar-modal">Cancelar</button><button class="btn btn-primario" data-acao="rk-resetar-ok" data-id="${esc(el.dataset.id)}">Resetar</button></div>`);
    },
    async 'rk-resetar-ok'(el) {
        el.disabled = true; toast('Falando com o bot…');
        try { const r = await API.resetarRank(el.dataset.id, RK.dono[el.dataset.id]); fecharModal(); toast(r.resultado || 'Virtudes resetadas'); RK.pend[el.dataset.id] = {}; }
        catch (e) { el.disabled = false; throw e; }
        await rotear(true);
    }
});
document.addEventListener('change', e => {
    if (e.target.id !== 'rk-da' && e.target.id !== 'rk-db') return;
    const r = document.getElementById('rk-dif-res'); if (r) r.textContent = rankDiferenca($('#rk-da').value, $('#rk-db').value).t;
});


/* Animação de subida de Rank (respeita "Sem animações": aí só aparece o aviso, sem movimento) */
function celebrarRank(rank) {
    const o = document.createElement('div'); o.className = 'rank-up'; o.setAttribute('role', 'status');
    o.innerHTML = `<div class="ru-selo"><small>Novo Rank</small><b>${esc(rank)}</b></div><p>Seu personagem subiu de Rank!</p>`;
    document.body.appendChild(o); o.addEventListener('click', () => o.remove());
    setTimeout(() => o.remove(), 2600);
}
