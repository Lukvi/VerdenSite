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

function profReceitasHtml(chave, inv, nivel, eu) {
    const lista = (typeof PROF_RECEITAS !== 'undefined' ? PROF_RECEITAS : []).filter(r => r.profissao === chave);
    if (!lista.length) return '';
    const tem = n => (inv.find(i => i.nome === n) || {}).qtd || 0;
    const cats = [...new Set(lista.map(r => r.categoria))];
    return `<details class="prof-rec"><summary><b>Receitas</b> <small>${lista.length}</small></summary>${cats.map(c => `<h4>${esc(c)}</h4><div class="prof-rec-grade">${lista.filter(r => r.categoria === c).map(r => {
        const trav = eu && nivel != null && nivel < r.nivel_min;
        const mats = Object.entries(r.materiais).map(([m, q]) => { const t = tem(m); return `<li class="${eu ? (t >= q ? 'ok' : 'falta') : ''}">${esc(m)} ×${q}${eu ? ` <small>(você tem ${t})</small>` : ''}</li>`; }).join('');
        const bonus = eu && nivel != null ? Math.min(95, r.chance_base + Math.max(0, nivel - r.nivel_min) * 2) : r.chance_base;
        return `<div class="prof-rec-item ${trav ? 'trava' : ''}"><b>${esc(r.nome)}</b><small>${trav ? '🔒 ' : ''}nível ${r.nivel_min} · chance ${bonus}%</small><ul>${mats}</ul></div>`; }).join('')}</div>`).join('')}
        <p class="dica">Chance = base da receita + 2% por nível acima do mínimo (máximo 95%). Só Armas, Consumíveis e Joias ganham qualidade (Boa, Superior, Perfeita).</p></details>`;
}

async function profissoesHtml(pv, eu, id) {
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
            ${profReceitasHtml(k, inv, m ? m.nivel : null, eu)}${acao ? `<div class="barra-acoes">${acao}</div>` : ''}</article>`;
    };
    const ordem = Object.keys(PROF_INFO).sort((a, b) => (meu(b) && meu(b).ativa ? 2 : meu(b) ? 1 : 0) - (meu(a) && meu(a).ativa ? 2 : meu(a) ? 1 : 0));
    return `<section class="jog-sec"><h2>Profissões</h2>
        ${ativa ? `<p>Profissão ativa: <b>${esc(ativa.nome)}</b>, nível ${ativa.nivel}.</p>` : `<p class="dica">${eu ? 'Você ainda não tem profissão ativa. Escolha uma abaixo.' : 'Sem profissão ativa.'}</p>`}
        <p class="dica">Os níveis de cada profissão ficam guardados quando você troca. Bônus por nível: +2% de sucesso (até 80%), +2 de qualidade e 1 item extra a cada 5 níveis. Nível máximo: 15.</p></section>
        <section class="jog-sec"><h2>Como funciona</h2><ol class="prof-passos"><li>Tenha a profissão ativa (botão abaixo ou <code>/profissao</code>).</li><li>Tenha a ferramenta ou os materiais exigidos.</li><li>Vá ao canal certo no Discord e use o comando. O minigame abre ali, com cooldown e cena em andamento.</li><li>O resultado volta sozinho: itens no inventário, XP e nível aqui no perfil.</li></ol></section>
        <div class="prof-grade">${ordem.map(k => card(k, PROF_INFO[k])).join('')}</div>`;
}

Object.assign(ACOES_EDITOR, {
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
