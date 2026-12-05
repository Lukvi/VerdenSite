/* ==========================================================
   VERDEN AF — Forja do Mestre
   Cria armas, armaduras, escudos, curas, itens e magias.
   O site manda um pedido; o bot confere que é o Mestre e grava no jogo.
   ========================================================== */
'use strict';

const FORJA_TIPOS = {
    arma: { nome: '⚔️ Arma', cat: 'Itens', dica: 'Espadas, arcos, cajados… com dado de dano.' },
    escudo: { nome: '🛡️ Escudo', cat: 'Itens', dica: 'Se o bloqueio falhar, reduz parte do dano (um dado).' },
    armadura: { nome: '🥋 Armadura / veste', cat: 'Vestes', dica: 'Dá vida extra: quem tiver a peça no inventário ganha esse HP máximo sozinho (o bot ajusta em até 30 segundos).' },
    cura: { nome: '🧪 Cura', cat: 'Cura', dica: 'Poções e ervas que recuperam HP. Dá para usar no site e no Discord.' },
    item: { nome: '🎒 Item comum', cat: 'Itens', dica: 'Qualquer outro objeto do mundo.' },
    magia: { nome: '🔮 Magia (grimório)', cat: 'Iniciais', dica: 'Habilidade que os jogadores aprendem com Mønters.' }
};
const FORJA_DADOS = [4, 6, 8, 10, 12, 14, 16, 20, 100];
const danoTxt = f => `${Math.max(1, Math.min(20, +f.dado_qtd || 1))}d${+f.dado_faces || 6}${+f.dado_bonus ? (f.dado_bonus > 0 ? '+' : '') + Math.trunc(f.dado_bonus) : ''}`;

/* Mesma descrição que o bot grava. O bot recompõe sozinho, isto é só a pré-visualização. */
function forjaDescricao(f) {
    const t = f.tipo, extra = String(f.descricao || '').trim(), n = Math.max(0, Math.floor(+f.valor || 0));
    let cab = '';
    if (t === 'arma') cab = `💥 Dano: ${danoTxt(f)}`;
    else if (t === 'escudo') cab = `🛡️ Se o bloqueio falhar, reduz ${danoTxt(f)} do dano`;
    else if (t === 'armadura') cab = `❤️ Vida extra: +${n} pontos (parte de conjunto)`;
    else if (t === 'cura') cab = `❤️ Recupera ${Math.max(1, n)} de HP imediatamente`;
    else if (t === 'magia') {
        const p = [extra]; if (f.dano_ativo) p.push(`Dano: ${danoTxt(f)}.`); if (+f.defesa > 0) p.push(`Resiste a ${Math.floor(+f.defesa)} golpes.`);
        return p.filter(Boolean).join(' ').slice(0, 400);
    }
    return (cab + (extra ? (cab ? '. ' : '') + extra : '')).slice(0, 400);
}
function lerForja() {
    const v = id => { const e = document.getElementById(id); return e ? e.value : ''; };
    const chk = (id, padrao) => { const e = document.getElementById(id); return e ? !!e.checked : padrao; };
    const t = v('fj-tipo');
    const f = {
        tipo: t, nome: v('fj-nome').trim(), emoji: v('fj-emoji').trim().slice(0, 4), preco: Math.max(0, Math.floor(+v('fj-preco') || 0)), descricao: v('fj-desc').trim(),
        dano_modo: 'dado', dado_qtd: +v('fj-qtd') || 1, dado_faces: +v('fj-faces') || 6, dado_bonus: +v('fj-bonus') || 0, 
        dano_ativo: chk('fj-danoativo', false), defesa: +v('fj-defesa') || 0, valor: +v('fj-valor') || 0,
        categoria: t === 'magia' ? v('fj-cat') : (FORJA_TIPOS[t] || {}).cat, nota: v('fj-nota').trim(), imagem: v('fj-img') || null,
        raridade: v('fj-rar'), publicar: chk('fj-publicar', true), loja_discord: chk('fj-lojad', true), estoque: v('fj-estoque'),
        uso_ativo: chk('fj-uso', false), uso_titulo: v('fj-uso-t').trim(), uso_texto: v('fj-uso-x'), uso_imagem: v('fj-uso-img') || null,
        uso_consome: chk('fj-uso-consome', true), uso_publico: chk('fj-uso-pub', true),
        uso_modo: v('fj-uso-modo') || 'mensagem', uso_dado_qtd: +v('fj-uso-dq') || 1, uso_dado_faces: +v('fj-uso-df') || 6, uso_dado_bonus: +v('fj-uso-db') || 0
    };
    f.descricaoFinal = forjaDescricao(f);
    return f;
}
function forjaCampos(f) {
    const t = f.tipo, danoBloco = `<fieldset class="fj-dano"><legend>Dano</legend>
        <div class="fj-linha" id="fj-dado-box">
            <div class="campo"><label for="fj-qtd">Dados</label><input type="number" id="fj-qtd" data-fj min="1" max="20" value="${+f.dado_qtd || 1}"></div>
            <div class="campo"><label for="fj-faces">Faces</label><select id="fj-faces" data-fj>${FORJA_DADOS.map(n => `<option value="${n}" ${+f.dado_faces === n ? 'selected' : ''}>d${n}</option>`).join('')}</select></div>
            <div class="campo"><label for="fj-bonus">Bônus</label><input type="number" id="fj-bonus" data-fj min="-20" max="99" value="${+f.dado_bonus || 0}"></div></div></fieldset>`;
    let esp = '';
    if (t === 'arma') esp = danoBloco;
    else if (t === 'escudo') esp = `<fieldset class="fj-dano"><legend>Redução do dano (se o bloqueio falhar)</legend><div class="fj-linha" id="fj-dado-box">
            <div class="campo"><label for="fj-qtd">Dados</label><input type="number" id="fj-qtd" data-fj min="1" max="20" value="${+f.dado_qtd || 1}"></div>
            <div class="campo"><label for="fj-faces">Faces</label><select id="fj-faces" data-fj>${FORJA_DADOS.map(n => `<option value="${n}" ${+(f.dado_faces || 10) === n ? 'selected' : ''}>d${n}</option>`).join('')}</select></div>
            <div class="campo"><label for="fj-bonus">Bônus</label><input type="number" id="fj-bonus" data-fj min="-20" max="99" value="${+f.dado_bonus || 0}"></div></div></fieldset>`;
    else if (t === 'armadura') esp = `<div class="campo"><label for="fj-valor">Vida extra (+HP)</label><input type="number" id="fj-valor" data-fj min="0" max="500" value="${+f.valor || 2}"></div><p class="dica">O bot soma este valor ao HP de quem tiver a peça no inventário, como Túnica (+2) e Armadura Pesada (+5).</p>`;
    else if (t === 'cura') esp = `<div class="campo"><label for="fj-valor">Recupera quantos HP</label><input type="number" id="fj-valor" data-fj min="1" max="999" value="${+f.valor || 10}"></div>`;
    else if (t === 'magia') esp = `<div class="campo"><label for="fj-cat">Categoria do grimório</label><select id="fj-cat" data-fj>${['Iniciais', 'Médios', 'Avançados', 'Outras'].map(c => `<option ${f.categoria === c ? 'selected' : ''}>${c}</option>`).join('')}</select></div>
        <label class="chk"><input type="checkbox" id="fj-danoativo" data-fj ${f.dano_ativo ? 'checked' : ''}> Esta magia causa dano</label>${f.dano_ativo ? danoBloco : ''}
        <div class="campo"><label for="fj-defesa">Resiste a quantos golpes (magias de defesa; 0 se não for)</label><input type="number" id="fj-defesa" data-fj min="0" max="99" value="${+f.defesa || 0}"></div>
        <div class="campo"><label for="fj-nota">Observação (opcional)</label><input id="fj-nota" data-fj maxlength="140" value="${esc(f.nota || '')}" placeholder="Ex.: Requer missão especial"></div>
        <p class="dica">Preço 0 significa que só o Mestre concede a habilidade.</p>`;
    return esp;
}
function usoPrevia(f) {
    if (!f.uso_ativo) return '';
    const txt = String(f.uso_texto || '').replace(/\{jogador\}/g, '@Jogador').replace(/\{item\}/g, f.nome || 'Item').replace(/\{alvo\}/g, '@Alvo');
    const dado = (f.uso_modo === 'cura' || f.uso_modo === 'dano') ? `<p><b>🎲 Role ${+f.uso_dado_qtd || 1}d${+f.uso_dado_faces || 6}${+f.uso_dado_bonus ? (f.uso_dado_bonus > 0 ? '+' : '') + Math.trunc(f.uso_dado_bonus) : ''} de ${f.uso_modo === 'cura' ? 'cura' : 'dano'}.</b> O Mestre aplica o resultado.</p>` : '';
    return `<div class="uso-previa"><small>Assim aparece no Discord ${f.uso_publico ? 'para todos' : 'só para quem usou'}:</small><div class="disc-embed"><b>${esc(f.uso_titulo || f.nome || 'Item')}</b><p>${esc(txt) || (dado ? '' : '<span class="dica">Escreva a mensagem.</span>')}</p>${dado}${urlSegura(f.uso_imagem) ? `<img src="${esc(f.uso_imagem)}" alt="">` : ''}<small>Jogador usou ${esc(f.nome || 'o item')}${f.uso_consome ? ' · o item foi consumido' : ''}</small></div></div>`;
}
function forjaPrevia(f) {
    const desc = f.descricaoFinal || forjaDescricao(f);
    if (f.tipo === 'magia') return cartaoMagia({ nome: f.nome || 'Nome da magia', emoji: f.emoji || '✦', categoria: f.categoria, descricao: desc, preco: f.preco, nota: f.nota }, false, null, false);
    return `<div class="item-loja papel rar-${raridadeDe(f)}"><span class="rar-tag">${RARIDADE_NOME[raridadeDe(f)]}</span>${urlSegura(f.imagem) ? `<div class="il-img" ${bg(f.imagem)}></div>` : ''}<h3>${esc(f.emoji ? f.emoji + ' ' : '')}${esc(f.nome || 'Nome do item')}</h3><p>${esc(desc) || '<span class="dica">A descrição aparece aqui.</span>'}</p>
        <div class="il-pe"><b>${numPt(f.preco)} Mønters</b><small>${esc((FORJA_TIPOS[f.tipo] || {}).nome || '')}</small></div></div>${usoPrevia(f)}`;
}
const forjaPadrao = () => ({ tipo: 'arma', nome: '', emoji: '', preco: 50, descricao: '', dano_modo: 'dado', dado_qtd: 1, dado_faces: 8, dado_bonus: 0, defesa: 0, valor: 0, nota: '', imagem: null, publicar: true, loja_discord: true, estoque: '', uso_ativo: false, uso_titulo: '', uso_texto: '', uso_imagem: null, uso_consome: true, uso_publico: true, dano_ativo: false });
function forjaDeRegistro(r) {
    const d = r.dados || {}; return Object.assign(forjaPadrao(), d, { tipo: r.tipo || d.tipo || 'item', nome: r.nome });
}
let _forjaForm = null, _catItens = [];
function itensJogoHtml(cat, q) {
    const k = String(q || '').trim().toLowerCase(), l = cat.filter(x => !k || (x.nome + ' ' + (x.categoria || '')).toLowerCase().includes(k));
    if (!l.length) return '<p class="dica">Nenhum item encontrado. O catálogo vem do bot; se estiver vazio, espere o bot ligar.</p>';
    return l.slice(0, 60).map(x => `<div class="papel fj-card"><div><b>${esc(x.nome)}</b><small>${esc(x.categoria || '')}</small></div><p class="dica">${esc(x.descricao || '')}</p>
        <div class="barra-acoes"><b>${numPt(x.preco || 0)} Mønters</b>${(x.forja || (_catItens.length && false)) ? `<a class="btn btn-peq" href="#/forja/${encodeURIComponent(x.nome)}">Editar na Forja</a>` : `<button class="btn btn-peq" data-acao="it-editar" data-nome="${esc(x.nome)}">Editar</button>`}</div></div>`).join('')
        + (l.length > 60 ? `<p class="dica">Mostrando 60 de ${l.length}. Use a busca.</p>` : '');
}
document.addEventListener('input', ev => { if (ev.target && ev.target.id === 'it-busca') { const b = $('#it-lista'); if (b) b.innerHTML = itensJogoHtml(_catItens, ev.target.value); } });

async function vForja(nome) {
    if (!ehMestre()) return { ativo: 'forja', html: vazio('Só o Mestre', 'A Forja é uma ferramenta do Mestre.', '<a class="btn" href="#/">Voltar</a>') };
    const lista = await API.forja().catch(() => []);
    const cat = await API.catalogoBot().catch(() => []); _catItens = cat;
    const editando = nome ? lista.find(x => x.nome === nome) : null;
    let f;
    if (_forjaForm && ((nome && _forjaForm.nome === nome && _forjaForm._edit) || (!nome && !_forjaForm._edit))) f = _forjaForm;
    else f = editando ? Object.assign(forjaDeRegistro(editando), { _edit: true }) : forjaPadrao();
    _forjaForm = f;
    const tipoSel = Object.entries(FORJA_TIPOS).map(([k, v]) => `<option value="${k}" ${f.tipo === k ? 'selected' : ''}>${v.nome}</option>`).join('');
    const ehItem = f.tipo !== 'magia';
    const cartoes = lista.length ? `<div class="grade-cards">${lista.map(r => `<div class="papel fj-card"><div><b>${esc(r.dados && r.dados.emoji ? r.dados.emoji + ' ' : '')}${esc(r.nome)}</b><small>${esc((FORJA_TIPOS[r.tipo] || {}).nome || r.tipo)} · ${numPt(r.dados && r.dados.preco)} Mønters</small></div>
        <p class="dica">${esc(forjaDescricao(forjaDeRegistro(r)))}</p>
        <div class="barra-acoes"><a class="btn btn-peq" href="#/forja/${encodeURIComponent(r.nome)}">Editar</a>${r.tipo !== 'magia' ? `<button class="btn btn-peq" data-acao="fj-dar" data-nome="${esc(r.nome)}">🎁 Dar a um jogador</button>` : ''}<button class="btn btn-peq btn-perigo" data-acao="fj-apagar" data-nome="${esc(r.nome)}">Apagar</button></div></div>`).join('')}</div>`
        : '<p class="dica">Nada forjado ainda. Preencha o formulário acima e clique em Forjar.</p>';
    const html = `<div class="cab-vista"><div><h1>Forja do Mestre</h1><p>Crie armas, armaduras, curas, itens e magias. O bot grava no jogo e, se quiser, coloca na loja do site.</p></div>${editando ? '<a class="btn" href="#/forja">Nova criação</a>' : ''}</div>
        <div class="fj-layout"><form class="fj-form papel" id="forja-form" data-acao="fj-salvar" autocomplete="off">
            <h2>${editando ? 'Editar ' + esc(editando.nome) : 'Nova criação'}</h2>
            <div class="campo"><label for="fj-tipo">O que forjar</label><select id="fj-tipo" data-fj data-fj-tipo ${editando ? 'disabled' : ''}>${tipoSel}</select><p class="dica">${esc((FORJA_TIPOS[f.tipo] || {}).dica || '')}</p></div>
            <div class="fj-linha"><div class="campo fj-grande"><label for="fj-nome">Nome</label><input id="fj-nome" data-fj required maxlength="80" value="${esc(f.nome)}" ${editando ? 'readonly' : ''} placeholder="${f.tipo === 'magia' ? 'Chama Etérea' : 'Espada de Brutus'}"></div>
                <div class="campo"><label for="fj-emoji">Emoji</label><input id="fj-emoji" data-fj maxlength="4" value="${esc(f.emoji || '')}" placeholder="🗡️"></div>
                <div class="campo"><label for="fj-preco">Preço (Mønters)</label><input type="number" id="fj-preco" data-fj min="0" max="1000000" value="${+f.preco || 0}"></div>${ehItem ? `<div class="campo"><label for="fj-rar">Raridade</label><select id="fj-rar" data-fj>${[['', 'Automática (pelo preço)'], ['comum', 'Comum'], ['raro', 'Raro'], ['epico', 'Épico'], ['lendario', 'Lendário']].map(([k, n]) => `<option value="${k}" ${(f.raridade || '') === k ? 'selected' : ''}>${n}</option>`).join('')}</select></div>` : ''}</div>
            ${forjaCampos(f)}
            <div class="campo"><label for="fj-desc">Descrição</label><textarea id="fj-desc" data-fj rows="3" maxlength="300" placeholder="Como é, de onde veio, como funciona na cena.">${esc(f.descricao || '')}</textarea></div>
            ${ehItem ? `<div class="campo"><label for="fj-arq">Imagem (opcional)</label><input type="file" id="fj-arq" accept="image/*"><input type="hidden" id="fj-img" data-fj value="${esc(f.imagem || '')}"><p class="dica" id="fj-img-st">${f.imagem ? 'Imagem enviada.' : 'A imagem aparece na loja do site.'}</p></div>
            ${f.tipo === 'cura' ? '<p class="dica">Curas já têm o efeito próprio do /usar: recuperam HP.</p>' : `<fieldset class="fj-dano"><legend>Utilidade no /usar</legend>
                <label class="chk"><input type="checkbox" id="fj-uso" data-fj ${f.uso_ativo ? 'checked' : ''}> Habilitar /usar neste item</label>
                ${f.uso_ativo ? `<div class="campo"><label for="fj-uso-modo">O que o /usar faz</label><select id="fj-uso-modo" data-fj>
                    <option value="mensagem" ${f.uso_modo !== 'cura' && f.uso_modo !== 'dano' ? 'selected' : ''}>Só mostra uma mensagem</option>
                    <option value="cura" ${f.uso_modo === 'cura' ? 'selected' : ''}>É uma cura (o jogador rola, o Mestre aplica a vida)</option>
                    <option value="dano" ${f.uso_modo === 'dano' ? 'selected' : ''}>É uma arma/ataque (o jogador rola, o Mestre tira a vida)</option></select></div>
                ${f.uso_modo === 'cura' || f.uso_modo === 'dano' ? `<div class="fj-linha"><div class="campo"><label for="fj-uso-dq">Dados</label><input type="number" id="fj-uso-dq" data-fj min="1" max="20" value="${+f.uso_dado_qtd || 1}"></div>
                    <div class="campo"><label for="fj-uso-df">Faces</label><input type="number" id="fj-uso-df" data-fj min="2" max="100" value="${+f.uso_dado_faces || 6}"></div>
                    <div class="campo"><label for="fj-uso-db">Bônus</label><input type="number" id="fj-uso-db" data-fj min="-20" max="99" value="${+f.uso_dado_bonus || 0}"></div></div>
                    <p class="dica">O bot avisa no chat que o item é ${f.uso_modo === 'cura' ? 'uma cura' : 'um ataque'} e pede a rolagem. Depois, use o painel de Combate do site (− dano / + cura) para aplicar o resultado.</p>` : ''}
                <div class="campo"><label for="fj-uso-t">Título da mensagem (opcional)</label><input id="fj-uso-t" data-fj maxlength="100" value="${esc(f.uso_titulo || '')}" placeholder="O amuleto pulsa"></div>
                <div class="campo"><label for="fj-uso-x">O que aparece no chat</label><textarea id="fj-uso-x" data-fj rows="4" maxlength="1500" placeholder="{jogador} aperta {item}. Uma luz azul toma a sala.">${esc(f.uso_texto || '')}</textarea><p class="dica">Pode usar {jogador}, {item} e {alvo} (quem foi marcado no /usar). Ninguém é marcado de verdade: não gera notificação.</p></div>
                <div class="campo"><label for="fj-uso-arq">Imagem da mensagem (opcional)</label><input type="file" id="fj-uso-arq" accept="image/*"><input type="hidden" id="fj-uso-img" data-fj value="${esc(f.uso_imagem || '')}"><p class="dica" id="fj-uso-st">${f.uso_imagem ? 'Imagem enviada.' : 'Opcional: pode ser só texto, só imagem ou os dois.'}</p></div>
                <label class="chk"><input type="checkbox" id="fj-uso-pub" data-fj ${f.uso_publico ? 'checked' : ''}> Todos no canal veem (desmarcado: só quem usou)</label>
                <label class="chk"><input type="checkbox" id="fj-uso-consome" data-fj ${f.uso_consome ? 'checked' : ''}> Gasta o item ao usar (desmarque para uso ilimitado)</label>
                <p class="dica">Pelo site, o botão Usar manda a mesma mensagem para o canal CANAL_USO_ITENS do bot.</p>` : ''}</fieldset>`}
            <fieldset class="fj-dano"><legend>Onde vender</legend>
                <label class="chk"><input type="checkbox" id="fj-publicar" data-fj ${f.publicar ? 'checked' : ''}> Loja do site</label>
                <label class="chk"><input type="checkbox" id="fj-lojad" data-fj ${f.loja_discord ? 'checked' : ''}> Loja do Discord (/loja)</label>
                <div class="campo"><label for="fj-estoque">Estoque na loja do site (vazio = ilimitado)</label><input type="number" id="fj-estoque" data-fj min="0" value="${esc(f.estoque == null ? '' : f.estoque)}"></div>
                <p class="dica">Desmarcando as duas, o item existe no banco do bot mas não é vendido: só você entrega, pelo botão “Dar a um jogador”.</p></fieldset>` : '<input type="hidden" id="fj-img" value="">'}
            <div class="barra-acoes"><button class="btn btn-primario">${editando ? 'Salvar alterações' : 'Forjar'}</button></div>
            <p class="dica">O bot confere que você é o Mestre antes de gravar. A magia vale também no /lojagrimorio do Discord; armas e itens ficam no banco de itens do bot.</p></form>
        <aside class="fj-previa"><h2>Pré-visualização</h2><div id="fj-previa">${forjaPrevia(Object.assign({}, f, { descricaoFinal: forjaDescricao(f) }))}</div></aside></div>
        <h2 class="sec-titulo">O que você já forjou</h2>${cartoes}
        <h2 class="sec-titulo">Itens do jogo (editar preço e descrição)</h2>
        <div class="campo"><label for="it-busca">Buscar item</label><input id="it-busca" type="search" placeholder="Espada, poção, picareta…" autocomplete="off"></div>
        <div id="it-lista" class="grade-cards">${itensJogoHtml(cat, '')}</div>`;
    return { ativo: 'forja', html };
}
function atualizarPreviaForja() {
    const f = lerForja(); Object.assign(_forjaForm || (_forjaForm = {}), f);
    const p = $('#fj-previa'); if (p) p.innerHTML = forjaPrevia(f);
}
document.addEventListener('input', ev => { if (ev.target.matches && ev.target.matches('[data-fj]')) atualizarPreviaForja(); });
document.addEventListener('change', async ev => {
    const t = ev.target; if (!t || !t.matches) return;
    if (t.matches('[data-fj-tipo]')) {      // trocar o tipo redesenha os campos específicos
        _forjaForm = Object.assign(lerForja(), { tipo: t.value, _edit: !!(_forjaForm && _forjaForm._edit) }); if (t.value === 'escudo' && +_forjaForm.dado_faces === 8) _forjaForm.dado_faces = 10; return rotear(true);
    }
    if (t.id === 'fj-uso-modo') { const antes = _forjaForm || {}; const novo = lerForja(); if (novo.uso_modo === 'dano' && novo.tipo === 'arma') Object.assign(novo, { uso_dado_qtd: novo.dado_qtd, uso_dado_faces: novo.dado_faces, uso_dado_bonus: novo.dado_bonus }); _forjaForm = Object.assign(novo, { _edit: !!antes._edit }); return rotear(true); }
    if (t.id === 'fj-uso') { _forjaForm = Object.assign(lerForja(), { _edit: !!(_forjaForm && _forjaForm._edit) }); return rotear(true); }
    if (t.id === 'fj-uso-arq' && t.files[0]) {
        const st = $('#fj-uso-st'); if (st) st.textContent = 'Enviando imagem…';
        try { $('#fj-uso-img').value = await API.enviarImagem(t.files[0], 1000); if (st) st.textContent = 'Imagem enviada.'; atualizarPreviaForja(); }
        catch (e) { if (st) st.textContent = 'Não consegui enviar: ' + e.message; }
        return;
    }
    if (t.id === 'fj-danoativo' || t.id === 'fj-modo') {
                _forjaForm = Object.assign(lerForja(), { _edit: !!(_forjaForm && _forjaForm._edit) }); return rotear(true);
    }
    if (t.id === 'fj-arq' && t.files[0]) {
        const st = $('#fj-img-st'); if (st) st.textContent = 'Enviando imagem…';
        try { $('#fj-img').value = await API.enviarImagem(t.files[0], 800); if (st) st.textContent = 'Imagem enviada.'; atualizarPreviaForja(); }
        catch (e) { if (st) st.textContent = 'Não consegui enviar: ' + e.message; }
    }
});
function validarForja(f) {
    if (!f.nome) return 'Dê um nome.';
    if (f.nome.length < 2) return 'O nome precisa de pelo menos 2 letras.';
    if ((f.tipo === 'arma' || f.tipo === 'escudo') && (f.dado_qtd < 1 || f.dado_qtd > 20)) return 'Use de 1 a 20 dados.';
    if (f.tipo === 'cura' && !(f.valor >= 1)) return 'Diga quantos HP a cura recupera.';
    if (f.uso_ativo && f.tipo !== 'cura' && f.tipo !== 'magia' && f.uso_modo !== 'cura' && f.uso_modo !== 'dano' && !f.uso_texto.trim() && !f.uso_imagem) return 'Para habilitar o /usar, escreva a mensagem ou ponha uma imagem.';
    return '';
}
Object.assign(ACOES_EDITOR, {
    async 'fj-salvar'(form, ev) {
        ev.preventDefault();
        const f = lerForja(); const sel = $('#fj-tipo'); if (sel && sel.disabled) f.tipo = sel.value;
        const erro = validarForja(f); if (erro) return toast(erro, true);
        const b = form.querySelector('button.btn-primario'); if (b) b.disabled = true;
        toast('Falando com o bot…');
        try { const r = await API.forjar(f); toast((r && r.resultado) || 'Forjado!'); selar(); _forjaForm = null; location.hash = '#/forja'; await rotear(true); }
        finally { if (b) b.disabled = false; }
    },
    async 'fj-apagar'(el) {
        if (!(await confirmar('Apagar ' + el.dataset.nome + '?', 'Sai da loja, do banco de itens e do grimório. Quem já tem o item ou a magia continua com ele.', 'Apagar', true))) return;
        toast('Falando com o bot…'); const r = await API.apagarForja(el.dataset.nome); toast((r && r.resultado) || 'Apagado'); await rotear(true);
    },
    async 'it-editar'(el) {
        const x = _catItens.find(y => y.nome === el.dataset.nome); if (!x) return;
        abrirModal(`<h2>Editar ${esc(x.nome)}</h2><label>Preço (Mønters)<input type="number" id="it-preco" min="0" max="1000000" value="${+x.preco || 0}"></label>
            <label>Descrição<textarea id="it-desc" rows="3" maxlength="300">${esc(x.descricao || '')}</textarea></label>
            <label>Imagem (link https; deixe vazio para não mexer)<input type="url" id="it-img" maxlength="600" placeholder="https://…"></label>
            <label class="chk"><input type="checkbox" id="it-img-x"> Remover a imagem atual</label>
            <label>Ao usar no /usar<select id="it-ilim"><option value="">Não mexer</option><option value="0">Gasta o item</option><option value="1">Uso ilimitado (não gasta)</option></select></label>
            <p class="dica">Vale para o /loja do Discord, o /vender e a loja do site. Fica salvo no banco do bot e sobrevive a reinícios.</p>
            <div class="modal-acoes"><button class="btn" data-acao="fechar-modal">Cancelar</button><button class="btn btn-primario" data-acao="it-editar-ok" data-nome="${esc(x.nome)}">Salvar</button></div>`);
    },
    async 'it-editar-ok'(el) {
        const x = _catItens.find(y => y.nome === el.dataset.nome) || {}; el.disabled = true; toast('Falando com o bot…');
        try { const r = await API.editarItem({ nome: el.dataset.nome, preco: Math.max(0, Math.floor(+$('#it-preco').value || 0)), descricao: $('#it-desc').value.trim(), categoria: x.categoria, imagem: $('#it-img-x').checked ? '' : ($('#it-img').value.trim() || undefined), uso_ilimitado: $('#it-ilim').value === '' ? undefined : $('#it-ilim').value === '1' }); fecharModal(); toast((r && r.resultado) || 'Salvo'); await rotear(true); }
        catch (e) { el.disabled = false; throw e; }
    },
    async 'fj-dar'(el) {
        const com = new Set((await API.botTodos()).map(x => x.perfil_id));
        const ps = Array.from(S.perfis.values()).filter(x => x.aprovado && com.has(x.id));
        if (!ps.length) return toast('Nenhum jogador com dados do bot ainda.', true);
        abrirModal(`<h2>Dar ${esc(el.dataset.nome)}</h2><label>Para quem<select id="dar-quem">${ps.map(x => `<option value="${esc(x.id)}">${esc(x.nome)}</option>`).join('')}</select></label>
            <label>Quantidade<input type="number" id="dar-qtd" min="1" max="99" value="1"></label>
            <p class="dica">O item entra no inventário da pessoa, no jogo. Fica registrado no extrato dela.</p>
            <div class="modal-acoes"><button class="btn" data-acao="fechar-modal">Cancelar</button><button class="btn btn-primario" data-acao="fj-dar-ok" data-nome="${esc(el.dataset.nome)}">Entregar</button></div>`);
    },
    async 'fj-dar-ok'(el) {
        const q = Math.max(1, Math.min(99, +$('#dar-qtd').value || 1)), quem = $('#dar-quem').value; el.disabled = true; toast('Falando com o bot…');
        try { const r = await API.darItem(quem, el.dataset.nome, q); fecharModal(); toast((r && r.resultado) || 'Entregue'); } catch (e) { el.disabled = false; throw e; }
    }
});
