/* =====================================================
   PROFISSÕES — guia completo + trocar/sair pelo site
   O trabalho em si (minigames) só acontece no Discord, no canal certo.
   ===================================================== */
const PROF_INFO = {
    ferreiro: { n: '⚒️ Ferreiro', cmd: '/forjar', onde: 'qualquer canal liberado para criação', ferr: null, rec: true,
        o: 'Forja picaretas, armas e materiais.', j: 'Minigame de forja: cada rodada mostra o estado do metal e você escolhe o botão certo. Desempenho melhor = mais chance, qualidade melhor e mais XP. Desempenho perfeito pode render uma unidade grátis.',
        d: 'Os materiais saem do inventário ao começar. Vale para um lote de 1 a 5 itens. O /criar faz a criação rápida, sem minigame e sem bônus.' },
    minerador: { n: '⛏️ Minerador', cmd: '/minerar', onde: 'canais de mineração', ferr: 'Picareta',
        o: 'Extrai minérios e gemas.', j: '3 rodadas de “dica + escolha”. Quanto mais acertos, mais e melhor minério. A nota decide o resultado.',
        d: 'Usa sempre a melhor picareta do inventário. A picareta só pode quebrar quando você erra. Picaretas melhores (feitas pelo Ferreiro) rendem mais.' },
    lenhador: { n: '🪓 Lenhador', cmd: '/cortar', onde: 'canais de Floresta', ferr: 'Machado de Lenhador', rec: true,
        o: 'Derruba árvores e fornece madeira.', j: 'Você gerencia o FÔLEGO: cada rodada traz uma dica sobre a madeira; escolha o golpe (Leve, Médio ou Forte) ou descanse. Derrubar rápido rende madeira extra.',
        d: 'Árvores raras exigem nível.' },
    cacador: { n: '🏹 Caçador', cmd: '/cacar', onde: 'canais de Floresta', ferr: 'Arco de Caça (ou Besta)', rec: true,
        o: 'Rastreia e caça animais para couro e carne.', j: '3 rodadas de rastreamento (dica + escolha). Mais acertos = caça maior (coelho, cervo/javali, lobo/urso) e drops melhores.', d: '' },
    pescador: { n: '🎣 Pescador', cmd: '/pescar', onde: 'canais de pesca', ferr: 'Vara de Pescar',
        o: 'Pesca peixes, de comuns a raros.', j: 'Minigame de sequência: memorize as cores e repita na ordem. A nota (0 a 100%) define se o peixe é fisgado e quão raro ele pode ser.',
        d: 'A dificuldade cresce com o nível. Perfeito (sem erros) pode render peixe em dobro.' },
    herborista: { n: '🌿 Herborista', cmd: '/colher', onde: 'canais de Floresta', ferr: 'Cesto de Colheita',
        o: 'Colhe ervas, cogumelos e flores raras.', j: '3 rodadas de identificação de plantas.', d: 'Depois prepare chás e unguentos com /misturar.' },
    alquimista: { n: '⚗️ Alquimista', cmd: '/preparar', onde: 'qualquer canal liberado para criação', ferr: null,
        o: 'Prepara poções e componentes.', j: 'Minigame de caldeirão, como o do Ferreiro: o estado da mistura muda a cada rodada e você escolhe o botão certo.', d: '/criar faz a criação rápida, sem bônus.' },
    cozinheiro: { n: '🍲 Cozinheiro', cmd: '/cozinhar', onde: 'qualquer canal liberado para criação', ferr: null,
        o: 'Prepara pratos que curam HP.', j: 'Minigame de cozinha com bônus de chance e qualidade.', d: 'Usa carne, peixes, ervas e farinha.' },
    joalheiro: { n: '💍 Joalheiro', cmd: '/lapidar', onde: 'qualquer canal liberado para criação', ferr: null,
        o: 'Transforma metais e gemas em joias valiosas.', j: 'Minigame de lapidação. Qualidade melhor vale mais.', d: '' },
    escriba: { n: '✒️ Escriba', cmd: '/escrever', onde: 'qualquer canal liberado para criação', ferr: null,
        o: 'Escreve papéis, tintas, mapas e pergaminhos de cura.', j: 'Minigame na escrivaninha com bônus de chance e qualidade.', d: '' },
};

function profTemFerramenta(chave, inv) {
    const nomes = inv.map(i => String(i.nome));
    const t = { pescador: n => n === 'Vara de Pescar', minerador: n => n.includes('Picareta'), lenhador: n => n.startsWith('Machado de Lenhador'),
        cacador: n => n.startsWith('Arco de Caça') || n.startsWith('Besta'), herborista: n => n.startsWith('Cesto de Colheita') }[chave];
    if (!t) return null;
    return nomes.find(t) || false;
}

/* ---------- índices: onde conseguir cada material e onde ele é usado ---------- */
let _profIdx = null;
function profIdx() {
    if (_profIdx) return _profIdx;
    const R = typeof PROF_RECEITAS !== 'undefined' ? PROF_RECEITAS : [], F = typeof PROF_FONTES !== 'undefined' ? PROF_FONTES : {};
    const nomeProf = k => (PROF_INFO[k] ? PROF_INFO[k].n : k);
    const origem = {}, usado = {}, add = (item, txt) => { (origem[item] = origem[item] || []); if (!origem[item].includes(txt)) origem[item].push(txt); };
    (F.lenhador || []).forEach(a => [...a.fixos, ...a.chance].forEach(d => add(d[0], nomeProf('lenhador'))));
    (F.cacador || []).forEach(a => [...a.fixos, ...a.chance].forEach(d => add(d[0], nomeProf('cacador'))));
    (F.herborista || []).forEach(a => [...a.fixos, ...a.chance].forEach(d => add(d[0], nomeProf('herborista'))));
    ((F.minerador || {}).minerios || []).forEach(m => add(m.nome, nomeProf('minerador')));
    ((F.pescador || {}).peixes || []).forEach(m => add(m.nome, nomeProf('pescador')));
    R.forEach(r => { add(r.nome, nomeProf(r.profissao) + ' (criando)'); Object.keys(r.materiais).forEach(m => { (usado[m] = usado[m] || []).push(r); }); });
    (F.loja || []).forEach(n => add(n, '🛒 Loja'));
    (F.minerador ? Object.keys(F.minerador.picaretas || {}) : []).forEach(n => add(n, '🛒 Loja / ⚒️ Ferreiro'));
    return _profIdx = { origem, usado, R };
}
const profOrigemTxt = m => (profIdx().origem[m] || ['não encontrado']).join(' · ');

function profMax(r, tem) { return Math.min(...Object.entries(r.materiais).map(([m, q]) => Math.floor(tem(m) / q))); }

/* contexto da tela (preenchido em profissoesHtml): perfil privado, preços, quem está vendo */
let PROF_CTX = { pv: null, precos: {}, id: null };
const MESTRIA_TIT = [[10, 'Praticante'], [25, 'Hábil'], [50, 'Mestre'], [100, 'Grão-Mestre']];
const mestriaBonus = n => [Math.min(10, Math.floor(n / 5)), Math.min(10, Math.floor(n / 10))];
const mestriaTitulo = n => MESTRIA_TIT.filter(([l]) => n >= l).map(([, t]) => t).pop() || null;
const mestriaProx = n => MESTRIA_TIT.find(([l]) => n < l) || null;
const precoDe = n => (PROF_CTX.precos[n] || {}).preco || 0;
const nomeBase = n => String(n).replace(/\s\((Boa|Superior|Perfeita)\)$/, '');
function profSecretasDesc(chave) { return (PROF_CTX.pv && PROF_CTX.pv.receitas_secretas || []).filter(r => r.profissao === chave).map(r => Object.assign({}, r, { secreta: true })); }

function profReceitaCard(r, ctx) {
    const { eu, nivel, tem, mest, usado } = ctx;
    const trav = eu && nivel != null && nivel < r.nivel_min, max = eu ? profMax(r, tem) : 0, can = eu && !trav && max >= 1;
    const n = mest[r.nome] || 0, [bc, bq] = mestriaBonus(n), tit = mestriaTitulo(n), prox = mestriaProx(n);
    const base = eu && nivel != null ? r.chance_base + Math.max(0, nivel - r.nivel_min) * 2 : r.chance_base, chance = Math.min(95, base + (eu ? bc : 0));
    const custo = Object.entries(r.materiais).reduce((a, [m, q]) => a + q * precoDe(m), 0), vale = precoDe(r.nome);
    const mats = Object.entries(r.materiais).map(([m, q]) => { const t = tem(m), p = precoDe(m);
        return `<li class="${eu ? (t >= q ? 'ok' : 'falta') : ''}"><span>${esc(m)} ×${q}${eu ? ` <small class="inl">(você tem ${t})</small>` : ''}${p ? ` <small class="inl preco">≈ ${p} 💰 cada</small>` : ''}</span><small class="onde">${esc(profOrigemTxt(m))}</small></li>`; }).join('');
    const em = (usado[r.nome] || []).map(x => x.nome);
    return `<div class="prof-rec-item ${trav ? 'trava' : ''} ${can ? 'pode' : ''} ${r.secreta ? 'secreta' : ''}" data-pode="${can ? 1 : 0}" data-lib="${trav ? 0 : 1}">
        <div class="prof-rec-topo"><b>${r.secreta ? '🗝️ ' : ''}${esc(r.nome)}</b>${can ? `<span class="etq pronto">pode criar ×${Math.min(max, 20)}</span>` : ''}</div>
        <small>${trav ? '🔒 ' : ''}nível ${r.nivel_min} · chance ${chance}%${CATEGORIAS_QUAL.has(r.categoria) ? ' · tem qualidade' : ''}</small>
        ${eu && (n || bc) ? `<small class="mestria">★ ${tit ? esc(tit) + ' · ' : ''}${n} criada${n === 1 ? '' : 's'} · +${bc}% de chance, +${bq} de qualidade${prox ? ` · faltam ${prox[0] - n} para “${prox[1]}”` : ''}</small>` : (eu ? '<small class="mestria">★ Crie esta receita várias vezes para ganhar mestria (mais chance e qualidade).</small>' : '')}
        ${typeof PROF_EFEITOS !== 'undefined' && PROF_EFEITOS[r.nome] ? `<small class="efeito-poc">🧪 ${esc(PROF_EFEITOS[r.nome])}</small>` : ''}
        <ul>${mats}</ul>
        ${custo ? `<small class="custo">Materiais ≈ ${custo} 💰${vale ? ` · o item vale ≈ ${vale} 💰 ${vale > custo ? '(dá lucro vendendo)' : ''}` : ''}</small>` : ''}
        ${em.length ? `<small class="usado">Serve para: ${esc(em.slice(0, 6).join(', '))}${em.length > 6 ? '…' : ''}</small>` : ''}
        ${can ? `<div class="barra-acoes"><button class="btn btn-peq btn-primario" data-acao="prof-criar" data-receita="${esc(r.nome)}" data-max="${Math.min(max, 20)}">Criar pelo site</button></div>` : ''}</div>`;
}

function profReceitasHtml(chave, inv, nivel, eu) {
    const secretas = profSecretasDesc(chave), conhecidas = new Set(secretas.map(r => r.nome));
    const lista = profIdx().R.filter(r => r.profissao === chave).concat(secretas).sort((a, b) => a.nivel_min - b.nivel_min);
    const trancadas = (typeof PROF_SECRETAS !== 'undefined' ? PROF_SECRETAS : []).filter(r => r.profissao === chave && !conhecidas.has(r.nome));
    if (!lista.length && !trancadas.length) return '';
    const tem = n => inv.filter(i => i.nome === n).reduce((a, i) => a + (i.qtd || 0), 0), usado = profIdx().usado;
    const mest = ((((PROF_CTX.pv || {}).profissoes) || []).find(p => p.chave === chave) || {}).mestria || {};
    const ctx = { eu, nivel, tem, mest, usado };
    const cats = [...new Set(lista.map(r => r.categoria))];
    const nPode = lista.filter(r => eu && !(nivel != null && nivel < r.nivel_min) && profMax(r, tem) >= 1).length;
    const mestre = typeof ehMestre === 'function' && ehMestre() && !eu;
    return `<details class="prof-rec" data-prof="${chave}"><summary><b>Receitas</b> <small>${lista.length}${eu && nPode ? ` · ${nPode} que você já pode criar` : ''}</small></summary>
        ${eu ? `<div class="prof-filtros"><button class="chip on" data-acao="prof-filtro" data-f="">Todas</button><button class="chip" data-acao="prof-filtro" data-f="pode">Posso criar agora</button><button class="chip" data-acao="prof-filtro" data-f="liberada">Já liberadas pelo meu nível</button></div>` : ''}
        ${cats.map(c => `<h4>${esc(c)}</h4><div class="prof-rec-grade">${lista.filter(r => r.categoria === c).map(r => profReceitaCard(r, ctx)).join('')}</div>`).join('')}
        ${trancadas.length ? `<h4>🗝️ Receitas secretas</h4><div class="prof-rec-grade">${trancadas.map(r => `<div class="prof-rec-item trancada"><div class="prof-rec-topo"><b>🔒 ???</b><small>nível ${r.nivel_min}</small></div><small class="dica-sec">“${esc(r.dica)}”</small>${mestre ? `<div class="barra-acoes"><button class="btn btn-peq" data-acao="prof-conceder" data-receita="${esc(r.nome)}">Conceder (${esc(r.nome)})</button></div>` : ''}</div>`).join('')}</div>` : ''}
        <p class="dica">Chance = base da receita + 2% por nível acima do mínimo + bônus de mestria (máx. 95%). Só Armas, Consumíveis e Joias ganham qualidade. Criar pelo site é a criação rápida, sem minigame. Os preços são estimativas do bot e mudam.</p></details>`;
}
const CATEGORIAS_QUAL = new Set(['Armas', 'Consumíveis', 'Joias']);

/* ---------- Encomendas ---------- */
function profEncomendasHtml(pv) {
    const en = pv && pv.encomendas; if (!en) return '';
    const tem = n => ((pv.itens || []).filter(i => nomeBase(i.nome) === n).reduce((a, i) => a + (i.qtd || 0), 0));
    const nomeProf = (PROF_INFO[en.prof] || {}).n || en.prof;
    const cartao = (p, i, semanal) => { const t = tem(p.item), pode = !p.entregue && t >= p.qtd;
        return `<div class="enc-item ${p.entregue ? 'feita' : ''}"><div class="enc-npc">${esc(p.npc)} pede</div><b>${p.qtd}× ${esc(p.item)}</b>
            <small>💰 ${p.recompensa} · ✨ ${p.xp} XP · você tem ${t}/${p.qtd}</small>
            ${p.entregue ? '<span class="etq pronto">entregue</span>' : `<button class="btn btn-peq ${pode ? 'btn-primario' : ''}" data-acao="prof-entregar" data-semanal="${semanal ? 1 : 0}" data-idx="${i}" ${pode ? '' : 'disabled'}>Entregar</button>`}</div>`; };
    const feitas = en.dia.pedidos.filter(p => p.entregue).length;
    return `<section class="jog-sec"><h2>Encomendas · ${esc(nomeProf)}</h2>
        <p class="dica">Clientes pedem itens da sua profissão. Qualidade melhor paga mais (Boa +10%, Superior +25%, Perfeita +50%). Hoje: ${feitas}/${en.dia.pedidos.length}${en.dia.bonus ? ' · bônus do dia recebido 🎉' : ' · fazendo as 3 você ganha um bônus'}${en.dia.renova ? ` · renova ${esc(en.dia.renova)}` : ''}.</p>
        <div class="enc-grade">${en.dia.pedidos.map((p, i) => cartao(p, i, false)).join('')}</div>
        <h3 style="margin:14px 0 6px">Encomenda da semana</h3><div class="enc-grade">${en.semana.pedidos.map((p, i) => cartao(p, i, true)).join('')}</div></section>`;
}

/* ---------- O que as profissões de coleta rendem ---------- */
function profFontesHtml(chave) {
    const F = typeof PROF_FONTES !== 'undefined' ? PROF_FONTES : {}, d = F[chave]; if (!d) return '';
    const pct = (p, tot) => Math.round(p / tot * 100) + '%', it = l => l.map(x => `${esc(x[0])} ×${x[1]}`).join(', '), ch = l => l.map(x => `${esc(x[0])} (${Math.round(x[1] * 100)}%)`).join(', ');
    let corpo = '';
    if (chave === 'minerador') {
        const tot = d.minerios.reduce((a, m) => a + m.peso, 0), usos = m => (profIdx().usado[m] || []).length;
        corpo = `<table class="prof-tab"><thead><tr><th>Minério</th><th>Chance base</th><th>Serve em</th></tr></thead><tbody>${d.minerios.slice().sort((a, b) => b.peso - a.peso).map(m => `<tr><td>${esc(m.nome)}</td><td>${pct(m.peso, tot)}</td><td>${usos(m.nome)} receita(s)</td></tr>`).join('')}</tbody></table>
        <h4>Picaretas</h4><table class="prof-tab"><thead><tr><th>Picareta</th><th>Bônus</th><th>Chance de quebrar</th></tr></thead><tbody>${Object.entries(d.picaretas).map(([n, s]) => `<tr><td>${esc(n)}</td><td>+${Math.round((s.mult - 1) * 100)}%</td><td>${s.quebra}%</td></tr>`).join('')}</tbody></table><small class="dica">Sem picareta própria vale o padrão (sem bônus, 10% de quebra). O bônus aumenta a chance de achar minério raro. As picaretas são feitas pelo Ferreiro.</small>`;
    } else if (chave === 'pescador') {
        const tot = d.peixes.reduce((a, m) => a + m.peso, 0);
        corpo = `<table class="prof-tab"><thead><tr><th>Peixe</th><th>Chance base</th><th>XP</th></tr></thead><tbody>${d.peixes.map(p => `<tr><td>${esc(p.nome)}${p.raro ? ' <span class="etq">raro</span>' : ''}</td><td>${pct(p.peso, tot)}</td><td>${p.xp || '—'}</td></tr>`).join('')}</tbody></table><small class="dica">Peixes raros só aparecem com nota alta no minigame. Os peixes comuns entram nas receitas do Cozinheiro.</small>`;
    } else if (chave === 'lenhador') {
        corpo = `<table class="prof-tab"><thead><tr><th>Árvore</th><th>Nível</th><th>Sempre dá</th><th>Pode dar</th></tr></thead><tbody>${d.map(a => `<tr><td>${a.emoji} ${esc(a.nome)}</td><td>${a.nivel}</td><td>${it(a.fixos)}</td><td>${ch(a.chance)}</td></tr>`).join('')}</tbody></table>`;
    } else if (chave === 'cacador') {
        corpo = `<table class="prof-tab"><thead><tr><th>Caça</th><th>Acertos</th><th>Sempre dá</th><th>Pode dar</th></tr></thead><tbody>${d.map(a => `<tr><td>${a.emoji} ${esc(a.nome)}</td><td>${a.tier} de 3</td><td>${it(a.fixos)}</td><td>${ch(a.chance.filter(x => x[1] > 0))}</td></tr>`).join('')}</tbody></table><small class="dica">Mais acertos no rastreamento = caça maior.</small>`;
    } else if (chave === 'herborista') {
        corpo = `<table class="prof-tab"><thead><tr><th>Acertos</th><th>Sempre dá</th><th>Pode dar</th></tr></thead><tbody>${d.map(a => `<tr><td>${a.acertos} de 3</td><td>${it(a.fixos)}</td><td>${a.chance.length ? ch(a.chance) : '—'}</td></tr>`).join('')}</tbody></table>`;
    }
    return corpo ? `<details class="prof-rec"><summary><b>O que rende</b></summary>${corpo}</details>` : '';
}

/* ---------- Onde conseguir cada material ---------- */
function profMateriaisHtml() {
    const nomes = Object.keys(profIdx().origem).sort((a, b) => a.localeCompare(b, 'pt-BR'));
    return `<section class="jog-sec"><h2>Onde conseguir cada item</h2><p class="dica">Digite o nome de um material ou item para ver quem o produz e em quais receitas ele entra.</p>
        <input id="pm-q" type="search" placeholder="Ex.: Resina, Esmeralda, Couro…" autocomplete="off"><div id="pm-lista">${profMateriaisLinhas('')}</div></section>`;
}
function profMateriaisLinhas(q) {
    const x = profIdx(), t = q.trim().toLowerCase(); if (!t) return '<p class="dica">Comece a digitar para buscar.</p>';
    const nomes = Object.keys(x.origem).filter(n => n.toLowerCase().includes(t)).sort((a, b) => a.localeCompare(b, 'pt-BR')).slice(0, 25);
    if (!nomes.length) return '<p class="dica">Nenhum item com esse nome.</p>';
    return nomes.map(n => { const rec = x.R.find(r => r.nome === n), em = (x.usado[n] || []).map(r => r.nome);
        return `<div class="pm-item"><b>${esc(n)}</b><div>📍 ${esc(x.origem[n].join(' · '))}</div>${rec ? `<div>🔧 Receita: ${Object.entries(rec.materiais).map(([m, q]) => esc(m) + ' ×' + q).join(', ')} (nível ${rec.nivel_min})</div>` : ''}${em.length ? `<div>➡️ Entra em: ${esc(em.join(', '))}</div>` : ''}</div>`; }).join('');
}
document.addEventListener('input', ev => { if (ev.target && ev.target.id === 'pm-q') { const l = $('#pm-lista'); if (l) l.innerHTML = profMateriaisLinhas(ev.target.value); } });

async function profissoesHtml(pv, eu, id) {
    if (API.modo !== 'real' && eu && pv) profDemoGarantir(pv);
    PROF_CTX = { pv, id, precos: await API.precosMateriais().catch(() => ({})) };
    const profs = (pv && pv.profissoes) || [], inv = (pv && pv.itens) || [], ativa = profs.find(x => x.ativa);
    const meu = k => profs.find(x => x.chave === k);
    const card = (k, i) => {
        const m = meu(k), ferr = eu ? profTemFerramenta(k, inv) : null, precisa = i.ferr;
        const ferrHtml = precisa ? `<p class="prof-ferr ${eu ? (ferr ? 'ok' : 'falta') : ''}">🧰 Precisa de: <b>${esc(precisa)}</b>${eu ? (ferr ? ` — você tem (${esc(ferr)})` : ' — você ainda não tem. Compre na loja ou peça a um Ferreiro.') : ''}</p>` : '<p class="prof-ferr">🧰 Não precisa de ferramenta, só de materiais.</p>';
        const acao = !eu ? '' : (m && m.ativa ? '<button class="btn btn-peq" data-acao="prof-sair">Sair da profissão</button>' : `<button class="btn btn-primario btn-peq" data-acao="prof-trocar" data-chave="${k}">${m ? 'Voltar a esta profissão' : 'Tornar-me ' + esc(i.n.replace(/^\S+\s/, ''))}</button>`);
        return `<article class="prof-card papel ${m && m.ativa ? 'ativa' : ''}"><header><h3>${esc(i.n)}${m && m.ativa ? ' <span class="etq">ativa</span>' : ''}</h3>${m ? `<span class="prof-nv">nível ${m.nivel}${m.max ? ' de ' + m.max : ''}</span>` : ''}</header>
            ${m && m.xp_prox ? barraJ(m.xp / m.xp_prox * 100, 'xp') + `<small class="prof-xp">${numPt(m.xp)} / ${numPt(m.xp_prox)} XP</small>` : ''}
            <p>${esc(i.o)}</p>${ferrHtml}
            <dl class="prof-como"><dt>Como exercer</dt><dd>No Discord, use <code>${esc(i.cmd)}</code> em ${esc(i.onde)}. Só funciona no canal certo, com a cena liberada e respeitando o cooldown.</dd>
            <dt>Minigame</dt><dd>${esc(i.j)}</dd>${i.d ? `<dt>Bom saber</dt><dd>${esc(i.d)}</dd>` : ''}</dl>
            ${profFontesHtml(k)}${profReceitasHtml(k, inv, m ? m.nivel : null, eu)}${acao ? `<div class="barra-acoes">${acao}</div>` : ''}</article>`;
    };
    const ordem = Object.keys(PROF_INFO).sort((a, b) => (meu(b) && meu(b).ativa ? 2 : meu(b) ? 1 : 0) - (meu(a) && meu(a).ativa ? 2 : meu(a) ? 1 : 0));
    return `<section class="jog-sec"><h2>Profissões</h2>
        ${ativa ? `<p>Profissão ativa: <b>${esc(ativa.nome)}</b>, nível ${ativa.nivel}.</p>` : `<p class="dica">${eu ? 'Você ainda não tem profissão ativa. Escolha uma abaixo.' : 'Sem profissão ativa.'}</p>`}
        <p class="dica">Os níveis de cada profissão ficam guardados quando você troca. Bônus por nível: +2% de sucesso (até 80%), +2 de qualidade e 1 item extra a cada 5 níveis. Nível máximo: 15.</p></section>
        <section class="jog-sec"><h2>Como funciona</h2><ol class="prof-passos"><li>Tenha a profissão ativa (botão abaixo ou <code>/profissao</code>).</li><li>Tenha a ferramenta ou os materiais exigidos.</li><li>Vá ao canal certo no Discord e use o comando. O minigame abre ali, com cooldown e cena em andamento.</li><li>O resultado volta sozinho: itens no inventário, XP e nível aqui no perfil.</li></ol></section>
        ${eu ? profEncomendasHtml(pv) : ''}<div class="prof-grade">${ordem.map(k => card(k, PROF_INFO[k])).join('')}</div>${profMateriaisHtml()}`;
}

Object.assign(ACOES_EDITOR, {
    'prof-filtro'(el) {
        const raiz = el.closest('.prof-rec'), f = el.dataset.f;
        raiz.querySelectorAll('.prof-filtros .chip').forEach(c => c.classList.toggle('on', c === el));
        raiz.querySelectorAll('.prof-rec-item').forEach(i => { i.hidden = f === 'pode' ? i.dataset.pode !== '1' : f === 'liberada' ? i.dataset.lib !== '1' : false; });
    },
    async 'prof-trocar'(el) {
        const k = el.dataset.chave, i = PROF_INFO[k]; if (!i) return;
        if (!await confirmar('Trocar de profissão?', `Você passa a ser ${i.n.replace(/^\S+\s/, '')}. Os níveis das outras profissões ficam guardados.`, 'Trocar')) return;
        toast('Falando com o bot…');
        const r = await API.pedidoGuilda('profissao_trocar', { profissao: k }); toast(r.resultado || 'Feito'); await rotear(true);
    },
    async 'prof-sair'() {
        if (!await confirmar('Sair da profissão?', 'Você fica sem profissão ativa. Os níveis ficam guardados e dá para voltar depois.', 'Sair', true)) return;
        toast('Falando com o bot…');
        const r = await API.pedidoGuilda('profissao_sair', {}); toast(r.resultado || 'Feito'); await rotear(true);
    },
});

/* =====================================================
   Preços, pedidos ao bot e modo demonstração das profissões
   ===================================================== */
API.precosMateriais = async function () {
    if (API.modo === 'real') {
        const r = await API.sb.from('material_precos').select('nome,preco,base'); const m = {};
        (r.data || []).forEach(x => m[x.nome] = x); return m;
    }
    const m = {}, nomes = new Set();
    profIdx().R.forEach(r => { nomes.add(r.nome); Object.keys(r.materiais).forEach(x => nomes.add(x)); });
    nomes.forEach(n => { let h = 0; for (const c of n) h = (h * 31 + c.charCodeAt(0)) % 97; m[n] = { preco: 2 + h % 58, base: 2 + h % 58 }; });
    return m;
};
API.pedidoProf = async function (tipo, dados) {
    if (API.modo === 'real') return API.pedidoGuilda(tipo, dados);
    return profDemoPedido(tipo, dados);
};

const _DEMO_KEY = 'verden_rede_demo_v7';
const _demoLer = () => JSON.parse(localStorage.getItem(_DEMO_KEY));
const _demoGravar = d => localStorage.setItem(_DEMO_KEY, JSON.stringify(d));
const _DEMO_SECRETA = { nome: 'Tocha Eterna', categoria: 'Componentes', profissao: 'lenhador', nivel_min: 6, materiais: { Tocha: 2, 'Seiva Dourada': 1 }, chance_base: 55 };

function profDemoGarantir(pv) {
    const ativa = (pv.profissoes || []).find(p => p.ativa); if (!ativa || pv.encomendas) return;
    const R = PROF_RECEITAS.filter(r => r.profissao === ativa.chave); if (!R.length) return;
    const ped = (r, k) => ({ npc: ['Mestra Orla, a estalajadeira', 'Capitão Brenn, da guarda', 'Dona Veliah, a mercadora'][k % 3], item: r.nome, qtd: 2 + k, recompensa: 20 + 10 * k, xp: 12 + 4 * k, entregue: false });
    pv.encomendas = { prof: ativa.chave, dia: { pedidos: R.slice(0, 3).map(ped), bonus: false, renova: 'à meia-noite' }, semana: { pedidos: [ped(R[R.length - 1], 4)], renova: 'na segunda' } };
    const d = _demoLer(), reg = d.bot[S.me.id]; if (reg && reg.privado) { reg.privado.encomendas = pv.encomendas; _demoGravar(d); }
}
async function profDemoPedido(tipo, x) {
    const d = _demoLer(), alvoId = tipo === 'prof_conceder' ? x.user_id : S.me.id, reg = d.bot[alvoId], pv = reg && reg.privado;
    if (!pv) throw new Error('Sem dados do bot para este jogador.');
    const ativa = (pv.profissoes || []).find(p => p.ativa), gastar = (nome, q) => { const it = (pv.itens || []).find(i => i.nome === nome); if (!it || it.qtd < q) return false; it.qtd -= q; pv.itens = pv.itens.filter(i => i.qtd > 0); return true; };
    const dar = (nome, q) => { const it = (pv.itens || []).find(i => i.nome === nome); if (it) it.qtd += q; else (pv.itens = pv.itens || []).push({ nome, qtd: q, descricao: '', preco: 0 }); };
    let msg;
    if (tipo === 'prof_criar') {
        const rec = PROF_RECEITAS.concat((pv.receitas_secretas || [])).find(r => r.nome === x.receita); if (!rec) throw new Error('Receita não encontrada (ou ainda não descoberta).');
        if (!ativa || ativa.chave !== rec.profissao) throw new Error('Sua profissão ativa não é a desta receita.');
        if (ativa.nivel < rec.nivel_min) throw new Error('Nível insuficiente.');
        const qtd = Math.max(1, Math.min(20, +x.qtd || 1));
        for (const [m, q] of Object.entries(rec.materiais)) if (((pv.itens || []).find(i => i.nome === m) || { qtd: 0 }).qtd < q * qtd) throw new Error('Materiais insuficientes.');
        Object.entries(rec.materiais).forEach(([m, q]) => gastar(m, q * qtd)); dar(rec.nome, qtd);
        ativa.mestria = ativa.mestria || {}; ativa.mestria[rec.nome] = (ativa.mestria[rec.nome] || 0) + qtd; ativa.xp += 6 * qtd;
        msg = `Criado: ${qtd}× ${rec.nome}. +${6 * qtd} XP de profissão.`;
        if (rec.nome === 'Tocha' && ativa.mestria.Tocha >= 10 && !(pv.receitas_secretas || []).some(r => r.nome === _DEMO_SECRETA.nome)) { (pv.receitas_secretas = pv.receitas_secretas || []).push(_DEMO_SECRETA); msg += ' ✨ Receita secreta descoberta: Tocha Eterna!'; }
    } else if (tipo === 'prof_encomenda') {
        const en = pv.encomendas, p = en && (x.semanal ? en.semana : en.dia).pedidos[x.idx]; if (!p) throw new Error('Pedido não encontrado.'); if (p.entregue) throw new Error('Você já entregou esse pedido.');
        const it = (pv.itens || []).find(i => i.nome === p.item); if (!it || it.qtd < p.qtd) throw new Error(`Faltam itens: você tem ${it ? it.qtd : 0}/${p.qtd} de ${p.item}.`);
        gastar(p.item, p.qtd); p.entregue = true; pv.monters = (pv.monters || 0) + p.recompensa; if (ativa) ativa.xp += p.xp; msg = `Entregue ${p.qtd}× ${p.item}! 💰 +${p.recompensa} Mønters · ✨ +${p.xp} XP de profissão`;
        if (!x.semanal && en.dia.pedidos.every(q => q.entregue) && !en.dia.bonus) { en.dia.bonus = true; pv.monters += 40; msg += ' 🎉 Dia completo! Bônus: +40 Mønters'; }
    } else if (tipo === 'prof_conceder') {
        if (x.receita !== _DEMO_SECRETA.nome) throw new Error('No modo demonstração só dá para conceder a Tocha Eterna.');
        if ((pv.receitas_secretas || []).some(r => r.nome === x.receita)) throw new Error('Esse jogador já conhece a receita.');
        (pv.receitas_secretas = pv.receitas_secretas || []).push(_DEMO_SECRETA); msg = `Receita ${x.receita} concedida.`;
    } else throw new Error('Pedido desconhecido.');
    _demoGravar(d); return { status: 'feito', resultado: msg };
}

Object.assign(ACOES_EDITOR, {
    'prof-criar'(el) {
        const nome = el.dataset.receita, max = +el.dataset.max || 1, r = profIdx().R.concat(profSecretasDesc(el.closest('.prof-rec').dataset.prof)).find(x => x.nome === nome); if (!r) return;
        const custo = q => Object.entries(r.materiais).reduce((a, [m, n]) => a + n * q * precoDe(m), 0);
        abrirModal(`<h2>Criar ${esc(nome)}</h2><p class="dica">Criação rápida pelo site: sem minigame e sem bônus de minigame. Gasta os materiais na hora; cada unidade pode falhar.</p>
            <ul>${Object.entries(r.materiais).map(([m, q]) => `<li>${esc(m)} ×${q} por unidade</li>`).join('')}</ul>
            <div class="campo"><label for="pc-qtd">Quantidade (1 a ${max})</label><input id="pc-qtd" type="number" min="1" max="${max}" value="1"></div>
            ${custo(1) ? `<p class="dica" id="pc-custo">Materiais ≈ ${custo(1)} 💰</p>` : ''}
            <div class="modal-acoes"><button class="btn" data-acao="fechar-modal">Cancelar</button><button class="btn btn-primario" data-acao="prof-criar-ok" data-receita="${esc(nome)}" data-max="${max}">Criar</button></div>`);
    },
    async 'prof-criar-ok'(el) {
        const qtd = Math.max(1, Math.min(+el.dataset.max || 1, +($('#pc-qtd') || {}).value || 1)); fecharModal(); toast('Falando com o bot…');
        try { const r = await API.pedidoProf('prof_criar', { receita: el.dataset.receita, qtd }); toast(r.resultado || 'Feito'); } catch (e) { toast(e.message, true); }
        await rotear(true);
    },
    async 'prof-entregar'(el) {
        toast('Falando com o bot…');
        try { const r = await API.pedidoProf('prof_encomenda', { semanal: el.dataset.semanal === '1', idx: +el.dataset.idx }); toast(r.resultado || 'Entregue'); } catch (e) { toast(e.message, true); }
        await rotear(true);
    },
    async 'prof-conceder'(el) {
        if (!await confirmar('Conceder receita secreta?', `O jogador passa a conhecer ${el.dataset.receita} e recebe um aviso.`, 'Conceder')) return;
        try { const r = await API.pedidoProf('prof_conceder', { user_id: PROF_CTX.id, receita: el.dataset.receita }); toast(r.resultado || 'Concedida'); } catch (e) { toast(e.message, true); }
        await rotear(true);
    },
});
