/* ===== Extras 10: lista de desejos + carrinho da loja ===== */
const CAR_MAX = 20;
const _carK = () => 'verden_carrinho_' + (S.me && S.me.id);
function carLer() { try { const o = JSON.parse(localStorage.getItem(_carK()) || '{}'); return o && typeof o === 'object' ? o : {}; } catch (e) { return {}; } }
function carGravar(o) { try { localStorage.setItem(_carK(), JSON.stringify(o)); } catch (e) { } }
const carCont = () => Object.values(carLer()).reduce((a, b) => a + (+b || 0), 0);

/* ---- desejos (Real: tabela desejos; Demo: localStorage) ---- */
const _desK = () => 'verden_desejos_demo_' + (S.me && S.me.id);
API.desejosListar = async function () {
    if (API.modo === 'real') { const r = await API.sb.from('desejos').select('item,preco_visto,criado').eq('user_id', S.me.id).order('criado', { ascending: false }); return r.error ? [] : r.data; }
    try { return JSON.parse(localStorage.getItem(_desK()) || '[]'); } catch (e) { return []; }
};
API.desejoAdd = async function (item, preco) {
    item = String(item || '').trim().slice(0, 80); if (!item) throw new Error('Digite o nome do item.');
    const atual = await API.desejosListar(); if (atual.some(x => normWiki(x.item) === normWiki(item))) throw new Error('Já está na sua lista.');
    if (atual.length >= 60) throw new Error('A lista aguenta até 60 itens.');
    if (API.modo === 'real') { const r = await API.sb.from('desejos').insert({ user_id: S.me.id, item, preco_visto: preco == null ? null : preco }); if (r.error) throw new Error(r.error.message); return; }
    atual.unshift({ item, preco_visto: preco == null ? null : preco, criado: new Date().toISOString() }); localStorage.setItem(_desK(), JSON.stringify(atual));
};
API.desejoRem = async function (item) {
    if (API.modo === 'real') { const r = await API.sb.from('desejos').delete().eq('user_id', S.me.id).eq('item', item); if (r.error) throw new Error(r.error.message); return; }
    const atual = (await API.desejosListar()).filter(x => x.item !== item); localStorage.setItem(_desK(), JSON.stringify(atual));
};

/* ---- pagar carrinho: o bot faz tudo ou nada ---- */
function carDemoPagar(dados) {
    const d = _demoLer(), me = S.me, reg = (d.bot || {})[me.id], E = m => { throw new Error(m); };
    if (!reg) E('O bot ainda não tem dados seus. Use um comando no Discord primeiro.');
    const linhas = (dados.itens || []).slice(0, CAR_MAX); if (!linhas.length) E('O carrinho está vazio.');
    let total = 0; const dar = [];
    for (const l of linhas) {
        const it = d.loja.find(x => x.id === l.item_id), q = Math.max(1, Math.min(99, Math.floor(+l.qtd || 1)));
        if (!it || !it.ativo) E('Um item do carrinho não está mais à venda.');
        if (it.estoque != null && it.estoque < q) E(it.estoque <= 0 ? `${it.nome} esgotou.` : `Só restam ${it.estoque} de ${it.nome}.`);
        total += it.preco * q; dar.push([it, q]);
    }
    const pv = reg.privado, tem = new Set((pv.itens || []).map(x => x.nome)), novos = new Set(dar.map(([it]) => it.nome).filter(n => !tem.has(n)));
    if (pv.mochila && tem.size + novos.size > pv.mochila.max) E(`Falta espaço na mochila: ${tem.size + novos.size}/${pv.mochila.max} slots.`);
    if ((pv.monters || 0) < total) E(`Mønters insuficientes: você tem ${pv.monters || 0} e o carrinho custa ${total}.`);
    pv.monters -= total;
    dar.forEach(([it, q]) => { const ex = pv.itens.find(x => x.nome === it.nome); if (ex) ex.qtd += q; else pv.itens.push({ nome: it.nome, qtd: q, descricao: it.descricao, preco: it.preco }); if (it.estoque != null) it.estoque -= q; });
    if (pv.mochila) pv.mochila.usados = new Set(pv.itens.map(x => x.nome)).size;
    const id = (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()));
    d.pedidos.push({ id, tipo: 'comprar_carrinho', solicitante: me.id, discord_id: me.id, dados, status: 'ok', resultado: `Comprou ${dar.length} item(ns) por ${total} Mønters.`, criado: new Date().toISOString(), processado: new Date().toISOString() });
    d.livro.push({ chave: 'carrinho:' + id, discord_id: me.id, tipo: 'compra', monters: -total, xp: 0, descricao: 'Loja (carrinho): ' + dar.map(([it, q]) => q + '× ' + it.nome).join(', '), criado: new Date().toISOString() });
    _demoGravar(d); return { resultado: `Comprou ${dar.length} item(ns) por ${total} Mønters.` };
}
API.pagarCarrinho = async function (dados) {
    return API.modo === 'real' ? API.pedidoGuilda('comprar_carrinho', dados) : carDemoPagar(dados);
};

/* ---- página da loja: botões extras ---- */
const _vLojaAnt = vLoja;
vLoja = async function (aba) {
    const r = await _vLojaAnt(aba);
    if (!r || typeof r.html !== 'string' || (aba && aba !== 'itens') || r.html.indexOf('data-acao="loja-comprar"') < 0 && r.html.indexOf('item-loja') < 0 && r.html.indexOf('A loja está vazia') < 0) return r;
    const [lista, des] = await Promise.all([API.loja().catch(() => []), API.desejosListar().catch(() => [])]);
    const nomePorId = new Map(lista.map(i => [String(i.id), i.nome])), quer = new Set(des.map(x => normWiki(x.item)));
    r.html = r.html.replace(/(<button class="btn btn-primario" data-acao="loja-comprar" data-id="([^"]*)"[^>]*>Comprar<\/button>)/g, (m, btn, id) => {
        const nm = nomePorId.get(id) || '', on = quer.has(normWiki(nm)), dis = /disabled/.test(m);
        return `${btn}<button class="btn btn-peq" data-acao="car-add" data-id="${id}" ${dis ? 'disabled' : ''}>+ Carrinho</button><button class="btn btn-peq btn-desejo ${on ? 'on' : ''}" data-acao="des-toggle" data-id="${id}" aria-pressed="${on}" title="${on ? 'Tirar da lista de desejos' : 'Pôr na lista de desejos'}">${on ? '♥' : '♡'}</button>`;
    });
    const barra = `<div class="car-barra"><button class="btn" data-acao="des-abrir">♥ Lista de desejos (${des.length})</button><button class="btn btn-primario" data-acao="car-abrir">🛒 Carrinho (${carCont()})</button></div>`;
    r.html = /class="abas-inicio">[\s\S]*?<\/div>/.test(r.html) ? r.html.replace(/(class="abas-inicio">[\s\S]*?<\/div>)/, '$1' + barra) : barra + r.html;
    return r;
};

/* ---- modais ---- */
async function carModal() {
    const [lista, saldo, bot] = await Promise.all([API.loja(), meuSaldo(), API.botJogador(S.me).catch(() => null)]);
    const car = carLer(), porId = new Map(lista.map(i => [String(i.id), i]));
    let mudou = false; Object.keys(car).forEach(id => { const it = porId.get(id); if (!it || !it.ativo || (it.estoque != null && it.estoque <= 0)) { delete car[id]; mudou = true; } else if (it.estoque != null && car[id] > it.estoque) { car[id] = it.estoque; mudou = true; } });
    if (mudou) carGravar(car);
    const ids = Object.keys(car), pv = bot && bot.privado, total = ids.reduce((s, id) => s + porId.get(id).preco * car[id], 0);
    const tem = new Set(((pv && pv.itens) || []).map(x => x.nome)), novos = new Set(ids.map(id => porId.get(id).nome).filter(n => !tem.has(n)));
    const mx = pv && pv.mochila ? pv.mochila.max : null, semEspaco = mx != null && tem.size + novos.size > mx, semSaldo = saldo != null && saldo < total;
    abrirModal(`<h2>Seu carrinho</h2>${ids.length ? `<div class="car-lista">${ids.map(id => { const it = porId.get(id), max = Math.min(99, it.estoque != null ? it.estoque : 99); return `<div class="car-linha"><span class="car-nome">${esc(it.nome)}<small>${monters(it.preco)} cada</small></span>
        <span class="car-qtd"><button class="btn btn-peq" data-acao="car-menos" data-id="${esc(id)}" aria-label="Menos">−</button><b>${car[id]}</b><button class="btn btn-peq" data-acao="car-mais" data-id="${esc(id)}" aria-label="Mais" ${car[id] >= max ? 'disabled' : ''}>+</button></span>
        <b class="car-sub">${monters(it.preco * car[id])}</b><button class="btn btn-peq btn-perigo" data-acao="car-rem" data-id="${esc(id)}" aria-label="Tirar do carrinho">✕</button></div>`; }).join('')}</div>
        <p class="qtd-total">Total: <b>${monters(total)}</b>${saldo != null ? ` · saldo depois: <b>${monters(saldo - total)}</b>` : ''}</p>
        ${mx != null ? `<p class="dica">Mochila: ${tem.size} → ${tem.size + novos.size}/${mx} slots.</p>` : ''}
        ${semEspaco ? '<p class="dica aviso-v">Não cabe tudo na mochila. Tire itens do carrinho ou libere espaço.</p>' : ''}${semSaldo ? '<p class="dica aviso-v">Mønters insuficientes para este carrinho.</p>' : ''}`
        : '<p class="dica">O carrinho está vazio. Use “+ Carrinho” nos itens da loja.</p>'}
        <div class="modal-acoes"><button class="btn" data-acao="fechar-modal">Fechar</button>${ids.length ? `<button class="btn" data-acao="car-limpar">Esvaziar</button><button class="btn btn-primario" id="car-pagar" data-acao="car-pagar" ${semEspaco || semSaldo ? 'disabled' : ''}>Pagar tudo</button>` : ''}</div>`);
}
async function desModal() {
    const [lista, des] = await Promise.all([API.loja(), API.desejosListar()]), porNome = new Map(lista.filter(i => i.ativo).map(i => [normWiki(i.nome), i]));
    const cat = await API.catalogoBot().catch(() => []);
    abrirModal(`<h2>Lista de desejos</h2><p class="dica">O bot avisa você quando um item da lista chega à loja, baixa de preço, vai a leilão ou aparece nos classificados.</p>
        ${des.length ? `<div class="car-lista">${des.map(x => { const it = porNome.get(normWiki(x.item)); return `<div class="car-linha"><span class="car-nome">${esc(x.item)}<small>${it ? `na loja por ${monters(it.preco)}${x.preco_visto != null && it.preco < x.preco_visto ? ' (baixou!)' : ''}` : 'ainda não está à venda'}</small></span>
            ${it ? `<button class="btn btn-peq" data-acao="car-add" data-id="${esc(it.id)}" data-vol="des">+ Carrinho</button>` : '<span></span>'}<button class="btn btn-peq btn-perigo" data-acao="des-rem" data-item="${esc(x.item)}" aria-label="Tirar da lista">✕</button></div>`; }).join('')}</div>` : '<p class="dica">Sua lista está vazia.</p>'}
        <div class="des-add"><input id="des-nome" list="des-sug" maxlength="80" placeholder="Adicionar item pelo nome" autocomplete="off"><datalist id="des-sug">${cat.slice(0, 400).map(c => `<option value="${esc(c.nome)}"></option>`).join('')}</datalist><button class="btn btn-primario" data-acao="des-add">Adicionar</button></div>
        <div class="modal-acoes"><button class="btn" data-acao="fechar-modal">Fechar</button></div>`);
}

Object.assign(ACOES_EDITOR, {
    async 'car-abrir'() { await carModal(); },
    async 'car-add'(el) {
        const id = String(el.dataset.id), lista = await API.loja(), it = lista.find(x => String(x.id) === id); if (!it) return;
        const car = carLer(); if (!car[id] && Object.keys(car).length >= CAR_MAX) { toast(`O carrinho aceita até ${CAR_MAX} itens diferentes.`, true); return; }
        const max = Math.min(99, it.estoque != null ? it.estoque : 99); if ((car[id] || 0) >= max) { toast('Você já pôs tudo que há em estoque.', true); return; }
        car[id] = (car[id] || 0) + 1; carGravar(car); toast(`${it.nome} no carrinho (${car[id]}).`);
        if (el.dataset.vol !== 'des') await rotear(true);
    },
    async 'car-mais'(el) { const c = carLer(); c[el.dataset.id] = (c[el.dataset.id] || 0) + 1; carGravar(c); await carModal(); },
    async 'car-menos'(el) { const c = carLer(); c[el.dataset.id] = (c[el.dataset.id] || 1) - 1; if (c[el.dataset.id] <= 0) delete c[el.dataset.id]; carGravar(c); await carModal(); },
    async 'car-rem'(el) { const c = carLer(); delete c[el.dataset.id]; carGravar(c); await carModal(); },
    async 'car-limpar'() { carGravar({}); await carModal(); },
    async 'car-pagar'(el) {
        const c = carLer(), itens = Object.keys(c).map(id => ({ item_id: id, qtd: c[id] })); if (!itens.length) return;
        el.disabled = true; toast('Falando com o bot…');
        try { const r = await API.pagarCarrinho({ itens }); carGravar({}); fecharModal(); toast(r.resultado || 'Compra concluída'); if (typeof selar === 'function') selar(); }
        catch (e) { el.disabled = false; throw e; }
        await rotear(true);
    },
    async 'des-abrir'() { await desModal(); },
    async 'des-toggle'(el) {
        const lista = await API.loja(), it = lista.find(x => String(x.id) === String(el.dataset.id)); if (!it) return;
        const des = await API.desejosListar();
        if (des.some(x => normWiki(x.item) === normWiki(it.nome))) { await API.desejoRem(des.find(x => normWiki(x.item) === normWiki(it.nome)).item); toast('Tirado da lista de desejos.'); }
        else { await API.desejoAdd(it.nome, it.preco); toast('Na sua lista de desejos.'); }
        await rotear(true);
    },
    async 'des-add'() {
        const nome = ($('#des-nome').value || '').trim(); const lista = await API.loja();
        const it = lista.find(x => x.ativo && normWiki(x.nome) === normWiki(nome));
        await API.desejoAdd(it ? it.nome : nome, it ? it.preco : null); toast('Adicionado à lista.'); await desModal();
    },
    async 'des-rem'(el) { await API.desejoRem(el.dataset.item); await desModal(); },
});
