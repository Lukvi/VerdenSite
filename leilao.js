/* =====================================================
   LEILÃO (#/leilao) — itens com lance e prazo. O bot guarda o item e os lances, cobra a taxa e entrega no fim.
   ===================================================== */
const LEILAO_TAXA = 5;
const LEI = { lista: [] };
function leiTempo(fim) {
    const ms = new Date(fim) - Date.now(); if (ms <= 0) return 'encerrando…';
    const m = Math.floor(ms / 6e4), h = Math.floor(m / 60), d = Math.floor(h / 24);
    return d ? `${d}d ${h % 24}h` : h ? `${h}h ${m % 60}min` : `${m}min`;
}
function leiMin(a) { return a.lance_atual ? a.lance_atual + Math.max(1, Math.floor(a.lance_atual / 20)) : a.preco_inicial; }
const LEI_ESTADO = { aberto: 'Aberto', vendido: 'Vendido', sem_lance: 'Sem lances', cancelado: 'Cancelado', encerrado: 'Encerrando' };

async function vLeilao(aba) {
    aba = ['abertos', 'meus', 'encerrados'].includes(aba) ? aba : 'abertos';
    const eu = meuDid();
    try { LEI.lista = await API.leiloes(); } catch (e) { LEI.lista = []; }
    let jog = null; try { jog = await API.botJogador(S.me); } catch (e) { }
    const pv = jog && (jog.privado || jog), saldo = pv && pv.monters;
    const abertos = LEI.lista.filter(a => a.estado === 'aberto' && new Date(a.termina) > Date.now());
    const meus = LEI.lista.filter(a => String(a.vendedor_did) === String(eu) || String(a.lance_did) === String(eu));
    const enc = LEI.lista.filter(a => !abertos.includes(a));
    const lista = aba === 'abertos' ? abertos.slice().sort((x, y) => new Date(x.termina) - new Date(y.termina)) : aba === 'meus' ? meus : enc;
    const card = a => {
        const meu = String(a.vendedor_did) === String(eu), lider = String(a.lance_did) === String(eu), vivo = abertos.includes(a);
        return `<article class="lei-card papel ${vivo ? '' : 'fim'}"><header><h3>${esc(a.qtd > 1 ? a.qtd + '× ' : '')}${esc(a.item)}</h3><span class="etq">${vivo ? '' : esc(LEI_ESTADO[a.estado] || a.estado)}${vivo && lider ? 'Você lidera' : ''}${vivo && meu ? 'Seu leilão' : ''}</span></header>
            <p class="lei-preco">${a.lance_atual ? `💰 ${numPt(a.lance_atual)} <small>${esc(a.lance_nome || '')}</small>` : `A partir de 💰 ${numPt(a.preco_inicial)}`}</p>
            <small>Vendedor: ${esc(a.vendedor_nome || '—')} · ${vivo ? `termina em <b class="lei-tempo" data-fim="${esc(a.termina)}">${leiTempo(a.termina)}</b>` : quando(a.termina)}</small>
            ${vivo ? `<div class="barra-acoes">${!meu && !lider ? `<button class="btn btn-primario btn-peq" data-acao="lei-lance" data-id="${esc(a.id)}">Dar lance (mín. ${numPt(leiMin(a))})</button>` : ''}${(meu && !a.lance_atual) ? `<button class="btn btn-peq btn-perigo" data-acao="lei-cancelar" data-id="${esc(a.id)}">Cancelar</button>` : ''}${ehMestre() && !meu && a.lance_atual ? `<button class="btn btn-peq btn-perigo" data-acao="lei-cancelar" data-id="${esc(a.id)}">Cancelar (Mestre)</button>` : ''}</div>` : ''}</article>`;
    };
    const tabs = [['abertos', `Abertos (${abertos.length})`], ['meus', `Meus (${meus.length})`], ['encerrados', 'Encerrados']].map(([k, n]) => `<a class="aba ${aba === k ? 'on' : ''}" href="#/leilao/${k}">${n}</a>`).join('');
    return { ativo: 'leilao', html: `<div class="cab-vista"><div><h1>Leilão</h1><p>Itens com lance e prazo. ${saldo != null ? `Seu saldo: 💰 ${numPt(saldo)}.` : ''}</p></div><button class="btn btn-primario" data-acao="lei-novo">+ Pôr item à venda</button></div>
        <nav class="abas">${tabs}</nav>
        <p class="dica">Lance sobe pelo menos 5% a cada vez e o dinheiro fica retido até alguém cobrir. Lance nos últimos 5 minutos estica o prazo. O vendedor paga ${LEILAO_TAXA}% de taxa. Item e Mønters voltam sozinhos se ninguém levar.</p>
        ${lista.length ? `<div class="lei-grade">${lista.map(card).join('')}</div>` : vazio(aba === 'abertos' ? 'Nenhum leilão aberto' : 'Nada por aqui', aba === 'abertos' ? 'Seja o primeiro a pôr um item à venda.' : '')}`, depois() {
            const t = $('#vista'); clearInterval(LEI.timer); LEI.timer = setInterval(() => { if (!document.body.contains(t) || !/#\/leilao/.test(location.hash)) return clearInterval(LEI.timer); document.querySelectorAll('.lei-tempo').forEach(e => e.textContent = leiTempo(e.dataset.fim)); }, 30000); } };
}
async function leiPedido(tipo, dados) { toast('Falando com o bot…'); const r = await API.pedidoLeilao(tipo, dados); toast(r.resultado || 'Feito'); return r; }
Object.assign(ACOES_EDITOR, {
    async 'lei-novo'() {
        let jog = null; try { jog = await API.botJogador(S.me); } catch (e) { }
        const itens = (((jog && (jog.privado || jog).itens) || []).filter(i => i.qtd > 0));
        if (!itens.length) return toast('Seu inventário está vazio.', true);
        abrirModal(`<h2>Pôr item à venda</h2><label>Item<select id="lei-item">${itens.map(i => `<option value="${esc(i.nome)}" data-q="${i.qtd}">${esc(i.nome)} (você tem ${i.qtd})</option>`).join('')}</select></label>
            <label>Quantidade<input type="number" id="lei-qtd" min="1" value="1"></label><label>Lance inicial (Mønters)<input type="number" id="lei-preco" min="1" value="10"></label>
            <label>Duração<select id="lei-h"><option value="1">1 hora</option><option value="6">6 horas</option><option value="12">12 horas</option><option value="24" selected>24 horas</option><option value="48">48 horas</option></select></label>
            <p class="dica">O item sai do seu inventário até o fim do leilão. Taxa de ${LEILAO_TAXA}% sobre o valor vendido.</p>
            <div class="modal-acoes"><button class="btn" data-acao="fechar-modal">Cancelar</button><button class="btn btn-primario" data-acao="lei-novo-ok">Abrir leilão</button></div>`);
    },
    async 'lei-novo-ok'(el) {
        const o = $('#lei-item'), q = Math.floor(+$('#lei-qtd').value), p = Math.floor(+$('#lei-preco').value), max = +o.selectedOptions[0].dataset.q;
        if (!(q >= 1) || q > max) return toast(`Escolha de 1 a ${max}.`, true); if (!(p >= 1)) return toast('Digite um lance inicial.', true);
        el.disabled = true; try { await leiPedido('leilao_criar', { item: o.value, qtd: q, preco: p, horas: +$('#lei-h').value }); fecharModal(); await rotear(true); } catch (e) { el.disabled = false; throw e; }
    },
    'lei-lance'(el) {
        const a = LEI.lista.find(x => x.id === el.dataset.id); if (!a) return;
        abrirModal(`<h2>Dar lance</h2><p><b>${esc(a.qtd > 1 ? a.qtd + '× ' : '')}${esc(a.item)}</b><br>${a.lance_atual ? `Maior lance: ${numPt(a.lance_atual)}` : `Lance inicial: ${numPt(a.preco_inicial)}`}</p>
            <label>Seu lance<input type="number" id="lei-valor" min="${leiMin(a)}" value="${leiMin(a)}"></label><p class="dica">O valor sai do seu saldo agora e volta se alguém cobrir.</p>
            <div class="modal-acoes"><button class="btn" data-acao="fechar-modal">Cancelar</button><button class="btn btn-primario" data-acao="lei-lance-ok" data-id="${esc(a.id)}">Confirmar lance</button></div>`);
    },
    async 'lei-lance-ok'(el) { const v = Math.floor(+$('#lei-valor').value); if (!(v >= 1)) return toast('Digite o valor.', true); el.disabled = true; try { await leiPedido('leilao_lance', { id: el.dataset.id, valor: v }); fecharModal(); await rotear(true); } catch (e) { el.disabled = false; throw e; } },
    async 'lei-cancelar'(el) { if (!await confirmar('Cancelar o leilão?', 'O item volta para o inventário (e o lance volta para quem deu).', 'Cancelar leilão', true)) return; await leiPedido('leilao_cancelar', { id: el.dataset.id }); await rotear(true); },
});
