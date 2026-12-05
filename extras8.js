/* =====================================================
   EXTRAS 8 — História do personagem + Cronista (IA), segredos, gerador de NPC e de item,
   visões e sonhos, histórias do grupo (ganchos), quem está online, "enquanto você esteve fora",
   caixa de sugestões.
   ===================================================== */
'use strict';

/* ---------- Camada de dados (demo local / Supabase real) ---------- */
const X8 = (() => {
    const real = () => API.modo === 'real', sb = () => API.sb;
    const KD = 'verden_x8_demo';
    const dl = () => { try { return Object.assign({ seg: {}, vis: [], sug: [] }, JSON.parse(localStorage.getItem(KD) || '{}')); } catch (e) { return { seg: {}, vis: [], sug: [] }; } };
    const dg = d => { try { localStorage.setItem(KD, JSON.stringify(d)); } catch (e) { } };
    const rid = () => 'x' + Math.random().toString(36).slice(2, 10);
    const erro = r => { if (r && r.error) throw new Error(/does not exist|schema cache|relation/i.test(r.error.message) ? 'Falta rodar o arquivo supabase-cronista.sql no Supabase.' : (typeof traduzir === 'function' ? traduzir(r.error) : r.error.message)); return r; };

    /* IA: no site real vai pelo bot; no demo devolve textos de exemplo */
    async function ia(tipo, dados) {
        if (!real()) return demoIA(tipo, dados);
        const me = S.me;
        const ins = erro(await sb().from('bot_pedidos').insert({ tipo, discord_id: me.discord_id || '0', dados }).select().single());
        for (let i = 0; i < 34; i++) {
            await new Promise(ok => setTimeout(ok, 1500));
            const r = await sb().from('bot_pedidos').select('status,resultado').eq('id', ins.data.id).maybeSingle();
            if (r.data && r.data.status !== 'pendente') {
                if (r.data.status === 'erro') throw new Error(r.data.resultado || 'O Cronista não conseguiu responder.');
                try { return JSON.parse(r.data.resultado); } catch (e) { throw new Error('Resposta inesperada do Cronista.'); }
            }
        }
        throw new Error('O bot não respondeu a tempo. Confira se ele está ligado e tente de novo.');
    }
    async function demoIA(tipo, d) {
        await new Promise(ok => setTimeout(ok, 500));
        if (tipo === 'ia_historia') {
            const f = d.ficha || {}, n = f.nome || 'O personagem';
            if (d.modo === 1) { const r = d.respostas || {}; return { texto: `${n} nasceu ${r.origem ? 'em ' + r.origem : 'longe dos olhos da Clave'}, e cresceu aprendendo cedo que nada é de graça. Hoje busca ${r.quer || 'um lugar no mundo'}, mas carrega o medo de ${r.teme || 'perder o pouco que tem'}.\n\nHá algo no passado que ${n} evita lembrar, e que de vez em quando volta em sonhos curtos e sem rosto. (Texto de demonstração: no site real o Cronista escreve com a IA.)` }; }
            if (d.modo === 2) return { texto: String(d.texto || '').trim() + ' (versão melhorada de demonstração)' };
            if (d.modo === 3) return { texto: `${n}: ${f.classe || 'alguém'} que guarda mais do que mostra.` };
            const qs = ['O que sua família diria sobre você hoje?', 'Qual lugar você nunca quis revisitar, e por quê?', 'Quem foi a última pessoa em quem você confiou?']; return { texto: qs[(d.qa || []).length % qs.length] };
        }
        if (tipo === 'ia_npc') return { nome: 'Marta Voss', resumo: 'Estalajadeira de olhar atento, conhece todo viajante que passa por ali.', blocos: [{ titulo: 'Aparência e jeito', texto: 'Mulher robusta, avental manchado, fala baixo e escuta mais do que fala.', revelado: true }, { titulo: 'Motivação', texto: 'Quer manter a estalagem longe das dívidas da Clave.', revelado: false }, { titulo: 'Segredo', texto: 'Esconde um mensageiro ferido no porão.', revelado: false }] };
        if (tipo === 'ia_item') return { nome: 'Lâmina da Vigília', emoji: '🗡️', tipo: 'arma', descricao: 'Espada curta de aço escuro, usada pelos vigias da muralha.', raridade: 'raro', preco: 600, dado_qtd: 1, dado_faces: 8, dado_bonus: 1, valor: 0 };
        if (tipo === 'ia_ganchos') return { ganchos: [{ personagem: 'Exemplo', ideias: ['Um desconhecido aparece dizendo conhecer o passado do personagem.', 'Uma carta antiga chega sem remetente.'] }] };
        if (tipo === 'ia_visao') return { titulo: 'Corredor sem fim', texto: 'Você caminha por um corredor de pedra. Atrás de cada porta, uma voz conhecida chama seu nome. Qual delas você abriria primeiro? (Rascunho de demonstração.)', para_id: null };
        throw new Error('Pedido desconhecido.');
    }

    /* Segredos */
    async function segGet(pid) {
        if (!real()) return dl().seg[pid] || '';
        const r = await sb().from('personagem_segredos').select('texto').eq('personagem_id', pid).maybeSingle();
        if (r.error) return ''; return (r.data && r.data.texto) || '';
    }
    async function segSalvar(pid, texto) {
        texto = String(texto || '').slice(0, 2000);
        if (!real()) { const d = dl(); if (texto.trim()) d.seg[pid] = texto; else delete d.seg[pid]; dg(d); return; }
        const p = await API.personagem(pid); if (!p) return;
        if (!texto.trim()) { await sb().from('personagem_segredos').delete().eq('personagem_id', pid); return; }
        erro(await sb().from('personagem_segredos').upsert({ personagem_id: pid, dono_id: p.dono_id, texto, atualizado: new Date().toISOString() }));
    }
    async function segTodos() {
        if (!real()) return dl().seg;
        const r = await sb().from('personagem_segredos').select('personagem_id,texto'); const m = {};
        (r.data || []).forEach(x => m[x.personagem_id] = x.texto); return m;
    }

    /* Visões */
    async function visoes() {
        if (!real()) { const d = dl(); return ehMestre() ? d.vis : d.vis.filter(v => v.para_id === S.me.id && v.estado === 'enviada'); }
        const r = await sb().from('visoes').select('*').order('criado', { ascending: false }); if (r.error) return []; return r.data;
    }
    async function visaoSalvar(v) {
        const l = { para_id: v.para_id, personagem_id: v.personagem_id || null, titulo: String(v.titulo || 'Uma visão').slice(0, 100), texto: String(v.texto || '').slice(0, 3000), estado: v.estado === 'enviada' ? 'enviada' : 'rascunho' };
        if (!real()) {
            const d = dl(); let x = v.id && d.vis.find(y => y.id === v.id);
            const envia = l.estado === 'enviada' && (!x || x.estado !== 'enviada');
            if (x) Object.assign(x, l); else { x = Object.assign({ id: rid(), lida: false, criado: new Date().toISOString() }, l); d.vis.unshift(x); }
            if (envia) { x.enviada = new Date().toISOString(); x.lida = false; }
            dg(d); return x;
        }
        const r = v.id ? await sb().from('visoes').update(l).eq('id', v.id).select().single() : await sb().from('visoes').insert(l).select().single();
        return erro(r).data;
    }
    async function visaoApagar(id) {
        if (!real()) { const d = dl(); d.vis = d.vis.filter(v => v.id !== id); dg(d); return; }
        erro(await sb().from('visoes').delete().eq('id', id));
    }
    async function visaoLida(id) {
        if (!real()) { const d = dl(), v = d.vis.find(x => x.id === id); if (v) { v.lida = true; dg(d); } return; }
        await sb().rpc('visao_lida', { vid: id });
    }

    /* Presença */
    const DEMO_ON = ['Cícero', 'Valerius', 'Liah'];
    async function ping(oculto) { if (real()) await sb().rpc('presenca_ping', { esconder: !!oculto }); }
    async function online() {
        if (real()) { const r = await sb().rpc('quem_online'); return r.error ? [] : (r.data || []).map(x => (x && x.quem_online) || x); }
        const ids = []; const oculto = localStorage.getItem('verden_onl_oculto') === '1';
        if (!oculto) ids.push(S.me.id);
        const outros = [...S.perfis.values()].filter(p => p.id !== S.me.id); const m = Math.floor(Date.now() / 180000);
        outros.forEach((p, i) => { if ((m + i) % 2 === 0) ids.push(p.id); });
        return ids;
    }

    /* Sugestões */
    async function sugEnviar(texto) {
        texto = String(texto || '').trim().slice(0, 400); if (texto.length < 3) throw new Error('Escreva um pouco mais.');
        if (!real()) { const d = dl(); d.sug.unshift({ id: rid(), autor_id: S.me.id, texto, lida: false, criado: new Date().toISOString() }); dg(d); return; }
        erro(await sb().from('sugestoes').insert({ autor_id: S.me.id, texto }));
    }
    async function sugLista() {
        if (!real()) return dl().sug;
        const r = await sb().from('sugestoes').select('*').order('criado', { ascending: false }).limit(200); return r.error ? [] : r.data;
    }
    async function sugMarcar(id, lida) { if (!real()) { const d = dl(), s = d.sug.find(x => x.id === id); if (s) s.lida = lida; dg(d); return; } erro(await sb().from('sugestoes').update({ lida }).eq('id', id)); }
    async function sugApagar(id) { if (!real()) { const d = dl(); d.sug = d.sug.filter(x => x.id !== id); dg(d); return; } erro(await sb().from('sugestoes').delete().eq('id', id)); }
    return { ia, segGet, segSalvar, segTodos, visoes, visaoSalvar, visaoApagar, visaoLida, ping, online, sugEnviar, sugLista, sugMarcar, sugApagar };
})();

const comIA = async (el, fn) => {      // trava o botão enquanto a IA pensa
    const t = el && el.textContent; if (el) { el.disabled = true; el.textContent = 'O Cronista está escrevendo…'; }
    try { return await fn(); } catch (e) { toast(e.message, true); return null; } finally { if (el) { el.disabled = false; el.textContent = t; } }
};

/* =====================================================
   HISTÓRIA DO PERSONAGEM (ficha) + CRONISTA
   ===================================================== */
(function () {
    SCHEMA_FICHA.splice(2, 0, { id: 'historia', titulo: 'História do Personagem (opcional)', icone: '📜', campos: [
        { id: 'Historia', label: 'História', tipo: 'textarea', max: 2500, full: true, ph: 'De onde veio, o que viveu, o que o trouxe até aqui. Pode deixar em branco e voltar depois.' }] });
    const sup = SCHEMA_FICHA.find(s => s.id === 'suplementar'); if (sup) sup.campos.push({ id: 'Frase', label: 'Apresentação (uma frase)', ph: 'Uma frase para o perfil ou a carta', full: true });
    ['Historia', 'HistoriaIA', 'Frase'].forEach(k => CAMPOS_FICHA.add(k));
})();

function cronistaSecao() {
    return `<div class="cr-bloco">
        <div class="cr-barra"><button type="button" class="btn btn-peq btn-primario" data-acao="cronista-abrir">✨ Chamar o Cronista</button>
        <span class="dica">A IA escreve ou melhora o texto; nada é salvo sem você aprovar.</span></div>
        <div class="campo cheio"><label for="ff-Segredo">🔒 Só o Mestre vê (segredos)</label>
        <textarea id="ff-Segredo" maxlength="2000" placeholder="Algo que seu personagem esconde. Só você e o Mestre leem; o Mestre pode usar isso na aventura.">${esc(FF.segredo || '')}</textarea></div></div>`;
}

const CR = { modo: 1, qa: [], pergunta: '', saida: '' };
function crFicha() {
    const d = FF.dados || {}, rec = (o, k) => { try { return o && o[k]; } catch (e) { return null; } };
    let raca = '', classe = '';
    try { const r = RACAS[d.Raca]; if (r) raca = [r.racial, r.desvantagens].filter(Boolean).join(' · '); } catch (e) { }
    try { const c = CLASSES[d.Classe], s = c && c.subs && c.subs[d.Subclasse]; classe = [c && c.desc, s && s.desc].filter(Boolean).join(' · '); } catch (e) { }
    return { nome: `${d.Nome || ''} ${d.Sobrenome || ''}`.trim(), idade: d.Idade, raca: d.Raca, classe: d.Classe, subclasse: d.Subclasse, faccao: d.Faccao, signo: d.Signo,
        pericias: [d.Pericia1, d.Pericia2, d.Pericia3].filter(Boolean).join(', '), medos: d.Medos, ambicoes: d.Ambicoes, raca_desc: raca, classe_desc: classe };
}
const CR_MODOS = [[1, 'Escrever por respostas'], [2, 'Melhorar meu texto'], [3, 'Frase de apresentação'], [4, 'Perguntas de inspiração']];
function crCorpo() {
    const abas = `<div class="cr-abas" role="tablist">${CR_MODOS.map(([k, n]) => `<button type="button" role="tab" class="chip ${CR.modo === k ? 'on' : ''}" data-acao="cronista-modo" data-m="${k}">${n}</button>`).join('')}</div>`;
    const saida = `<div class="campo"><label for="cr-saida">Texto do Cronista (você pode editar)</label><textarea id="cr-saida" rows="7" maxlength="2500">${esc(CR.saida)}</textarea></div>`;
    const ajuda = `<label class="chk"><input type="checkbox" id="cr-rotulo" checked> Mostrar “escrito com ajuda do Cronista” na ficha</label>`;
    let corpo = '';
    if (CR.modo === 1) corpo = `<p class="dica">Responda em poucas palavras. O Cronista escreve 1 ou 2 parágrafos com a sua ficha como base.</p>
        <div class="campo"><label for="cr-o">De onde veio?</label><input id="cr-o" maxlength="200"></div>
        <div class="campo"><label for="cr-q">O que quer?</label><input id="cr-q" maxlength="200"></div>
        <div class="campo"><label for="cr-t">O que teme?</label><input id="cr-t" maxlength="200"></div>
        <div class="campo"><label for="cr-s">Um segredo</label><input id="cr-s" maxlength="200" placeholder="Não aparece na história: vai para “Só o Mestre vê”"></div>
        <button type="button" class="btn btn-primario" data-acao="cronista-gerar">Escrever</button>${CR.saida ? saida + ajuda + '<label class="chk"><input type="checkbox" id="cr-guardar" checked> Guardar o segredo em “Só o Mestre vê”</label>' : ''}`;
    else if (CR.modo === 2) corpo = `<p class="dica">O Cronista melhora o texto que você já escreveu na História, mantendo a sua voz e os seus fatos.</p>
        <button type="button" class="btn btn-primario" data-acao="cronista-gerar">Melhorar o que escrevi</button>${CR.saida ? saida + ajuda : ''}`;
    else if (CR.modo === 3) corpo = `<p class="dica">Uma frase curta para o perfil ou a carta, a partir da ficha e da história.</p>
        <button type="button" class="btn btn-primario" data-acao="cronista-gerar">Criar a frase</button>${CR.saida ? `<div class="campo"><label for="cr-saida">Frase</label><input id="cr-saida" maxlength="160" value="${esc(CR.saida)}"></div>` : ''}`;
    else corpo = `<p class="dica">Uma pergunta por vez. Responda no seu ritmo; as respostas podem entrar na história.</p>
        ${CR.pergunta ? `<div class="cr-pergunta">${esc(CR.pergunta)}</div><div class="campo"><label for="cr-resp">Sua resposta</label><textarea id="cr-resp" rows="3" maxlength="300"></textarea></div>
        <div class="barra-acoes"><button type="button" class="btn btn-primario" data-acao="cronista-resp">Responder e pedir outra</button><button type="button" class="btn" data-acao="cronista-gerar">Trocar a pergunta</button></div>` : '<button type="button" class="btn btn-primario" data-acao="cronista-gerar">Fazer a primeira pergunta</button>'}
        ${CR.qa.length ? `<p class="dica">${CR.qa.length} resposta(s) guardadas.</p><button type="button" class="btn btn-peq" data-acao="cronista-qa-uso">Colocar minhas respostas na História</button>` : ''}`;
    return abas + corpo + (CR.modo !== 4 && CR.saida ? `<div class="modal-acoes"><button type="button" class="btn btn-primario" data-acao="cronista-usar">Usar este texto</button></div>` : '') + `<div class="modal-acoes"><button type="button" class="btn" data-acao="fechar-modal">Fechar</button></div>`;
}
function crMostrar() { abrirModal(`<h2>✨ O Cronista</h2><div id="cr-raiz">${crCorpo()}</div>`); }
function crRender() { const r = $('#cr-raiz'); if (r) r.innerHTML = crCorpo(); }

Object.assign(ACOES_EDITOR, {
    'cronista-abrir'() { CR.saida = ''; CR.pergunta = ''; crMostrar(); },
    'cronista-modo'(el) { CR.modo = +el.dataset.m; CR.saida = ''; crRender(); },
    async 'cronista-gerar'(el) {
        const dados = { modo: CR.modo, ficha: crFicha() };
        if (CR.modo === 1) dados.respostas = { origem: ($('#cr-o') || {}).value, quer: ($('#cr-q') || {}).value, teme: ($('#cr-t') || {}).value, segredo: ($('#cr-s') || {}).value };
        if (CR.modo === 2 || CR.modo === 3) dados.texto = (FF.dados.Historia || '');
        if (CR.modo === 2 && (dados.texto || '').trim().length < 20) return toast('Escreva um pouco na História primeiro, depois peça para melhorar.', true);
        if (CR.modo === 4) dados.qa = CR.qa;
        const r = await comIA(el, () => X8.ia('ia_historia', dados)); if (!r) return;
        if (CR.modo === 4) CR.pergunta = r.texto; else CR.saida = r.texto;
        if (CR.modo === 1) CR.seg = ($('#cr-s') || {}).value || '';
        crRender();
    },
    async 'cronista-resp'(el) {
        const resp = ($('#cr-resp') || {}).value.trim(); if (!resp) return toast('Responda antes de pedir outra pergunta.', true);
        CR.qa.push({ p: CR.pergunta, r: resp });
        const r = await comIA(el, () => X8.ia('ia_historia', { modo: 4, ficha: crFicha(), qa: CR.qa })); if (!r) { CR.qa.pop(); return; }
        CR.pergunta = r.texto; crRender();
    },
    'cronista-qa-uso'() {
        const t = $('#ff-Historia'); if (!t) return; const add = CR.qa.map(x => x.r).join('\n');
        t.value = (t.value ? t.value + '\n\n' : '') + add; t.dispatchEvent(new Event('input', { bubbles: true })); fecharModal(); toast('Respostas colocadas na História. Edite como quiser.');
    },
    async 'cronista-usar'() {
        const txt = (($('#cr-saida') || {}).value || '').trim(); if (!txt) return;
        if (CR.modo === 3) { FF.dados.Frase = txt.slice(0, 160); const f = $('#ff-Frase'); if (f) f.value = FF.dados.Frase; fecharModal(); return toast('Frase colocada em “Apresentação”.'); }
        const t = $('#ff-Historia'), rot = $('#cr-rotulo'), guardar = $('#cr-guardar'), seg = CR.seg;
        const aplicar = () => {
            t.value = txt.slice(0, 2500); t.dispatchEvent(new Event('input', { bubbles: true }));
            if (rot && rot.checked) FF.dados.HistoriaIA = '1'; else delete FF.dados.HistoriaIA;
            if (CR.modo === 1 && guardar && guardar.checked && seg) { const s = $('#ff-Segredo'); if (s && !s.value.includes(seg)) s.value = (s.value ? s.value + '\n' : '') + seg; }
            fecharModal(); toast('Texto colocado na História. Salve o registro para guardar.');
        };
        if (t && t.value.trim() && t.value.trim() !== txt) { if (await confirmar('Trocar a História?', 'O texto atual será substituído pelo do Cronista.', 'Trocar')) aplicar(); } else if (t) aplicar();
    },
});
/* Salvar também o campo secreto */
(function () {
    const o = ACOES_EDITOR['ff-salvar'];
    ACOES_EDITOR['ff-salvar'] = async function () {
        const s = $('#ff-Segredo'), txt = s ? s.value : null, id = FF.id;
        const r = await o.apply(this, arguments);
        if (txt !== null && !(txt === '' && !FF.segredo)) { try { await X8.segSalvar(id, txt); } catch (e) { } }
        return r;
    };
})();

/* Ficha: rótulo do Cronista + bloco secreto (dono e Mestre) */
(function () {
    const _v = vFicha;
    vFicha = async function (id) {
        const r = await _v.apply(this, arguments); if (!r || !r.html || !/ficha papel/.test(r.html)) return r;
        try {
            const c = await API.personagem(id); if (!c) return r; const d = c.dados || {};
            if (d.HistoriaIA && d.Historia) r.html = r.html.replace(/(História do Personagem[^<]*<\/h2>)/, '$1<div class="cr-rotulo">✨ escrito com ajuda do Cronista</div>');
            if (d.Frase) r.html = r.html.replace('<div class="alcunha">', `<div class="alcunha">`).replace(/(<div class="ficha-chips">)/, `<div class="frase-ficha">“${esc(d.Frase)}”</div>$1`);
            if (podeMexer(c.dono_id) || ehMestre()) {
                const s = await X8.segGet(id);
                if (s) r.html = r.html.replace('</article>', `<section class="secao-ficha cr-segredo"><h2><span class="gl">🔒</span>Só o Mestre vê</h2><p style="white-space:pre-wrap;margin:0">${esc(s)}</p><p class="dica">${ehMestre() ? 'Segredo escrito pelo jogador.' : 'Só você e o Mestre leem isto.'}</p></section></article>`);
            }
        } catch (e) { }
        return r;
    };
})();

/* =====================================================
   MESTRE · Histórias do grupo (+ ganchos de aventura)
   ===================================================== */
let _ganchos = {};
function ganchosHtml(g) { return `<div class="gancho-lista">${(g.ideias || []).map(x => `<div class="gancho">${esc(x)}</div>`).join('')}</div>`; }
async function vHistorias() {
    if (!ehMestre()) return { ativo: 'historias', html: vazio('Só o Mestre', 'Esta tela é do Mestre.', '<a class="btn" href="#/">Voltar</a>') };
    const [pers, segs] = await Promise.all([API.personagens(), X8.segTodos()]);
    const lista = pers.filter(p => (p.dados && p.dados.Historia) || segs[p.id]);
    const sem = pers.length - lista.length;
    const card = p => { const d = p.dados || {}, dono = perfil(p.dono_id);
        return `<article class="papel hist-card" data-pid="${esc(p.id)}"><header><b><a href="#/registro/${esc(p.id)}">${esc(p.nome)}</a></b><small>de ${esc(dono.nome)}${d.HistoriaIA ? ' · com ajuda do Cronista' : ''}</small></header>
            ${d.Historia ? `<p class="hist-txt">${esc(d.Historia)}</p>` : '<p class="dica">Sem história escrita.</p>'}
            ${segs[p.id] ? `<div class="cr-segredo-bloco"><b>🔒 Segredo</b><p>${esc(segs[p.id])}</p></div>` : ''}
            <div class="barra-acoes"><button class="btn btn-peq" data-acao="hist-ganchos" data-id="${esc(p.id)}">Extrair ganchos</button><button class="btn btn-peq" data-acao="visao-nova" data-id="${esc(p.id)}">Criar visão</button></div>
            <div class="hist-ganchos" id="g-${esc(p.id)}">${_ganchos[p.id] ? ganchosHtml(_ganchos[p.id]) : ''}</div></article>`; };
    return { ativo: 'historias', html: `<div class="cab-vista"><div><h1>Histórias do grupo</h1><p>O que cada personagem escreveu, mais os segredos que só você vê.</p></div>
        ${lista.length ? '<button class="btn btn-primario" data-acao="hist-ganchos" data-id="">✨ Ganchos para todos</button>' : ''}</div>
        ${lista.length ? `<div class="hist-grade">${lista.map(card).join('')}</div>` : vazio('Ninguém escreveu história ainda', 'Quando os jogadores preencherem a História ou os segredos na ficha, tudo aparece aqui.')}
        ${sem > 0 && lista.length ? `<p class="dica">${sem} personagem(ns) sem história nem segredo.</p>` : ''}` };
}
Object.assign(ACOES_EDITOR, {
    async 'hist-ganchos'(el) {
        const id = el.dataset.id || null;
        const r = await comIA(el, () => X8.ia('ia_ganchos', { personagem_id: id })); if (!r) return;
        (r.ganchos || []).forEach(g => {
            const card = [...document.querySelectorAll('.hist-card')].find(c => (c.querySelector('b a') || {}).textContent === g.personagem) || (id && document.querySelector(`.hist-card[data-pid="${CSS.escape(id)}"]`));
            if (card) { const pid = card.dataset.pid; _ganchos[pid] = g; card.querySelector('.hist-ganchos').innerHTML = ganchosHtml(g); }
        });
        toast('Ganchos prontos, logo abaixo de cada personagem.');
    },
});

/* =====================================================
   MESTRE · Gerador de NPC
   ===================================================== */
(function () {
    const _v = vNpcs;
    vNpcs = async function (id) {
        const r = await _v.apply(this, arguments);
        if (!id && ehMestre() && r && r.html) r.html = r.html.replace('<button class="btn btn-primario" data-acao="npc-novo">', '<button class="btn" data-acao="npc-ia">✨ Criar com IA</button> <button class="btn btn-primario" data-acao="npc-novo">');
        return r;
    };
})();
let _npcIA = null;
function npcPrevia(n) { return `<div class="papel npc-previa"><h3>${esc(n.nome)}</h3><p>${esc(n.resumo)}</p>${n.blocos.map(b => `<div class="npc-bloco ${b.revelado ? '' : 'oculto'}"><b>${esc(b.titulo)}</b> <span class="etq">${b.revelado ? 'Os jogadores veem' : 'Só você vê'}</span><p>${esc(b.texto)}</p></div>`).join('')}</div>`; }
Object.assign(ACOES_EDITOR, {
    'npc-ia'() { _npcIA = null; abrirModal(`<h2>✨ NPC com IA</h2><div class="campo"><label for="ni-desc">Descreva o NPC</label><textarea id="ni-desc" rows="3" maxlength="600" placeholder="Ex.: estalajadeira desconfiada de um vilarejo na fronteira, sabe mais do que diz"></textarea></div>
        <button class="btn btn-primario" data-acao="npc-ia-gerar">Gerar</button><div id="ni-prev"></div><div class="modal-acoes"><button class="btn" data-acao="fechar-modal">Fechar</button></div>`); },
    async 'npc-ia-gerar'(el) {
        const desc = ($('#ni-desc') || {}).value.trim(); if (desc.length < 8) return toast('Descreva o NPC em pelo menos uma frase.', true);
        const r = await comIA(el, () => X8.ia('ia_npc', { descricao: desc })); if (!r) return; _npcIA = r;
        $('#ni-prev').innerHTML = npcPrevia(r) + '<p class="dica">O NPC é criado escondido dos jogadores. Você libera cada bloco depois.</p><div class="modal-acoes"><button class="btn btn-primario" data-acao="npc-ia-criar">Criar este NPC</button></div>';
    },
    async 'npc-ia-criar'() {
        const n = _npcIA; if (!n) return;
        const c = await API.salvarNpc({ nome: n.nome, resumo: n.resumo, retrato: '', visivel: false });
        const id = (c && c.id) || ((await API.npcs()).find(x => x.nome === n.nome) || {}).id;
        for (let i = 0; i < n.blocos.length; i++) await API.salvarBloco({ npc_id: id, ordem: i, titulo: n.blocos[i].titulo, texto: n.blocos[i].texto, revelado: n.blocos[i].revelado });
        fecharModal(); toast('NPC criado (escondido dos jogadores).'); location.hash = '#/npcs/' + id;
    },
});

/* =====================================================
   MESTRE · Gerador de item (rascunho na Forja)
   ===================================================== */
(function () {
    const _v = vForja;
    vForja = async function (nome) {
        const r = await _v.apply(this, arguments);
        if (ehMestre() && r && r.html && !nome) r.html = r.html.replace('<div class="fj-layout">', '<div class="barra-acoes" style="margin-bottom:10px"><button class="btn" data-acao="item-ia">✨ Sugerir item com IA</button></div><div class="fj-layout">');
        return r;
    };
})();
Object.assign(ACOES_EDITOR, {
    'item-ia'() { abrirModal(`<h2>✨ Item com IA</h2><div class="campo"><label for="ii-desc">Descreva a ideia</label><textarea id="ii-desc" rows="3" maxlength="500" placeholder="Ex.: espada curta usada pelos vigias da muralha, de aço escuro"></textarea></div>
        <p class="dica">A IA sugere nome, descrição, raridade e preço. Cai na Forja como rascunho para você revisar e forjar.</p>
        <div class="modal-acoes"><button class="btn" data-acao="fechar-modal">Cancelar</button><button class="btn btn-primario" data-acao="item-ia-gerar">Gerar rascunho</button></div>`); },
    async 'item-ia-gerar'(el) {
        const desc = ($('#ii-desc') || {}).value.trim(); if (desc.length < 5) return toast('Descreva o item em pelo menos uma frase.', true);
        const r = await comIA(el, () => X8.ia('ia_item', { descricao: desc })); if (!r) return;
        _forjaForm = Object.assign(forjaPadrao(), r, { _edit: false, publicar: true, loja_discord: true, estoque: '', imagem: null });
        fecharModal(); toast('Rascunho na Forja. Revise e clique em Forjar.');
        if (location.hash.replace(/^#\/?/, '').split('/')[0] === 'forja' && !location.hash.split('/')[2]) rotear(); else location.hash = '#/forja';
    },
});

/* =====================================================
   VISÕES E SONHOS
   ===================================================== */
let _visEd = null;
function visaoCard(v, mestre) {
    const para = perfil(v.para_id);
    return `<article class="papel visao ${v.lida || mestre ? '' : 'nova'}" data-id="${esc(v.id)}"><header><b>${esc(v.titulo)}</b>${mestre ? `<span class="etq">${v.estado === 'enviada' ? 'Enviada a ' + esc(para.nome) + (v.lida ? ' · lida' : ' · não lida') : 'Rascunho para ' + esc(para.nome)}</span>` : (v.lida ? '' : '<span class="etq nova">nova</span>')}</header>
        <p style="white-space:pre-wrap">${esc(v.texto)}</p><small class="dica">${v.enviada ? quando(v.enviada) : quando(v.criado)}</small>
        ${mestre ? `<div class="barra-acoes"><button class="btn btn-peq" data-acao="visao-editar" data-id="${esc(v.id)}">${v.estado === 'enviada' ? 'Ver / editar' : 'Editar e enviar'}</button><button class="btn btn-peq btn-perigo" data-acao="visao-apagar" data-id="${esc(v.id)}">Apagar</button></div>` : ''}</article>`;
}
async function vVisoes() {
    const mestre = ehMestre(), lista = await X8.visoes();
    if (!mestre) {
        const novas = lista.filter(v => !v.lida); novas.forEach(v => X8.visaoLida(v.id).catch(() => { }));
        return { ativo: 'visoes', estreita: true, html: `<div class="cab-vista"><div><h1>Visões e sonhos</h1><p>O que o Mestre mostrou só para você.</p></div></div>
            ${lista.length ? lista.map(v => visaoCard(Object.assign({}, v, { lida: !novas.includes(v) }), false)).join('') : vazio('Nenhuma visão por enquanto', 'Quando o Mestre enviar uma visão ou sonho, ela aparece aqui e você recebe um aviso.')}` };
    }
    return { ativo: 'visoes', html: `<div class="cab-vista"><div><h1>Visões e sonhos</h1><p>Escreva ou peça um rascunho à IA, edite e envie a um jogador.</p></div><button class="btn btn-primario" data-acao="visao-nova" data-id="">+ Nova visão</button></div>
        ${lista.length ? `<div class="hist-grade">${lista.map(v => visaoCard(v, true)).join('')}</div>` : vazio('Nenhuma visão ainda', 'Crie a primeira para um dos personagens.')}` };
}
async function visaoForm(v) {
    const pers = (await API.personagens()), hist = pers.filter(p => p.dono_id);
    _visEd = Object.assign({ titulo: '', texto: '', personagem_id: '', para_id: '' }, v || {});
    const ops = hist.map(p => `<option value="${esc(p.id)}" ${p.id === _visEd.personagem_id ? 'selected' : ''}>${esc(p.nome)} (${esc(perfil(p.dono_id).nome)})</option>`).join('');
    abrirModal(`<h2>${v && v.id ? 'Editar visão' : 'Nova visão'}</h2>
        <div class="campo"><label for="vs-pers">Para qual personagem?</label><select id="vs-pers"><option value="">Escolha…</option>${ops}</select></div>
        <div class="campo"><label for="vs-tema">Tema ou pedido para a IA (opcional)</label><input id="vs-tema" maxlength="300" placeholder="Ex.: um sonho sobre a casa onde cresceu"></div>
        <button class="btn" data-acao="visao-ia">✨ Rascunho com IA</button>
        <div class="campo"><label for="vs-tit">Título</label><input id="vs-tit" maxlength="100" value="${esc(_visEd.titulo)}"></div>
        <div class="campo"><label for="vs-txt">Texto</label><textarea id="vs-txt" rows="7" maxlength="3000">${esc(_visEd.texto)}</textarea></div>
        <div class="modal-acoes"><button class="btn" data-acao="fechar-modal">Cancelar</button><button class="btn" data-acao="visao-salvar" data-e="rascunho">Salvar rascunho</button><button class="btn btn-primario" data-acao="visao-salvar" data-e="enviada">Enviar ao jogador</button></div>`);
}
Object.assign(ACOES_EDITOR, {
    async 'visao-nova'(el) { await visaoForm(); if (el.dataset.id) $('#vs-pers').value = el.dataset.id; },
    async 'visao-editar'(el) { const v = (await X8.visoes()).find(x => x.id === el.dataset.id); if (v) await visaoForm(v); },
    async 'visao-ia'(el) {
        const pid = $('#vs-pers').value; if (!pid) return toast('Escolha o personagem primeiro.', true);
        const r = await comIA(el, () => X8.ia('ia_visao', { personagem_id: pid, tema: $('#vs-tema').value })); if (!r) return;
        $('#vs-tit').value = r.titulo || ''; $('#vs-txt').value = r.texto || ''; toast('Rascunho pronto. Edite como quiser antes de enviar.');
    },
    async 'visao-salvar'(el) {
        const pid = $('#vs-pers').value, titulo = $('#vs-tit').value.trim(), texto = $('#vs-txt').value.trim();
        if (!pid) return toast('Escolha o personagem.', true); if (!texto) return toast('Escreva o texto da visão.', true);
        const p = await API.personagem(pid); if (!p) return toast('Personagem não encontrado.', true);
        if (el.dataset.e === 'enviada' && !(await confirmar('Enviar a visão?', `${perfil(p.dono_id).nome} vai receber um aviso e lerá o texto.`, 'Enviar'))) return;
        await X8.visaoSalvar({ id: _visEd && _visEd.id, para_id: p.dono_id, personagem_id: pid, titulo: titulo || 'Uma visão', texto, estado: el.dataset.e });
        fecharModal(); toast(el.dataset.e === 'enviada' ? 'Visão enviada.' : 'Rascunho salvo.'); if (location.hash.startsWith('#/visoes')) rotear();
    },
    async 'visao-apagar'(el) { if (!(await confirmar('Apagar a visão?', 'Ela some também para o jogador.', 'Apagar', true))) return; await X8.visaoApagar(el.dataset.id); rotear(); },
});

/* =====================================================
   SUGESTÕES
   ===================================================== */
async function vSugestoes() {
    const mestre = ehMestre();
    if (!mestre) return { ativo: 'sugestoes', estreita: true, html: `<div class="cab-vista"><div><h1>Caixa de sugestões</h1><p>Uma ideia para a mesa ou para o site? Escreva em uma linha. Só o Mestre lê.</p></div></div>
        <div class="papel sug-form"><div class="campo"><label for="sg-txt">Sua sugestão</label><textarea id="sg-txt" rows="3" maxlength="400" placeholder="Ex.: queria um mapa das rotas comerciais"></textarea></div><div class="barra-acoes"><button class="btn btn-primario" data-acao="sug-enviar">Enviar ao Mestre</button></div></div>` };
    const l = await X8.sugLista();
    return { ativo: 'sugestoes', estreita: true, html: `<div class="cab-vista"><div><h1>Caixa de sugestões</h1><p>${l.filter(s => !s.lida).length} não lida(s) de ${l.length}.</p></div></div>
        ${l.length ? l.map(s => `<div class="papel sug ${s.lida ? 'lida' : ''}"><p>${esc(s.texto)}</p><small class="dica">${esc(perfil(s.autor_id).nome)} · ${quando(s.criado)}</small>
            <div class="barra-acoes"><button class="btn btn-peq" data-acao="sug-lida" data-id="${esc(s.id)}" data-v="${s.lida ? 0 : 1}">${s.lida ? 'Marcar como não lida' : 'Marcar como lida'}</button><button class="btn btn-peq btn-perigo" data-acao="sug-apagar" data-id="${esc(s.id)}">Apagar</button></div></div>`).join('') : vazio('Nada por aqui', 'Quando os jogadores mandarem ideias, elas aparecem nesta caixa.')}` };
}
Object.assign(ACOES_EDITOR, {
    async 'sug-enviar'(el) { const t = $('#sg-txt'); try { await X8.sugEnviar(t.value); t.value = ''; toast('Enviado ao Mestre. Obrigado!'); } catch (e) { toast(e.message, true); } },
    async 'sug-lida'(el) { await X8.sugMarcar(el.dataset.id, el.dataset.v === '1'); rotear(); },
    async 'sug-apagar'(el) { if (!(await confirmar('Apagar a sugestão?', 'Isto não pode ser desfeito.', 'Apagar', true))) return; await X8.sugApagar(el.dataset.id); rotear(); },
});

/* =====================================================
   QUEM ESTÁ ONLINE
   ===================================================== */
const ONL = { set: new Set(), iniciado: false };
const onlOculto = () => { try { return localStorage.getItem('verden_onl_oculto') === '1'; } catch (e) { return false; } };
(function () {
    const _a = avatarHtml;
    avatarHtml = function (p, cls) {
        let h = _a.apply(this, arguments);
        if (p && p.id) h = h.replace('<span class="retrato', `<span data-uid="${esc(p.id)}" class="retrato${ONL.set.has(p.id) ? ' online' : ''}`);
        return h;
    };
})();
function onlPintar() {
    document.querySelectorAll('.retrato[data-uid]').forEach(e => e.classList.toggle('online', ONL.set.has(e.dataset.uid)));
    const b = document.querySelector('[data-ini="online"]'); if (b) b.innerHTML = onlBloco();
}
function onlBloco() {
    const ids = [...ONL.set]; const gente = ids.map(id => perfil(id));
    return `<h3>Online agora${gente.length ? ` <small>(${gente.length})</small>` : ''}</h3>${gente.length ? `<ul class="onl-lista">${gente.map(p => `<li><a href="#/perfil/${esc(p.id)}">${avatarHtml(p, 'av-p')}<span>${esc(p.nome)}</span></a></li>`).join('')}</ul>` : '<p class="dica" style="margin:0">Ninguém por aqui agora.</p>'}`;
}
async function onlTick() {
    if (!S.me || !S.me.aprovado || document.visibilityState !== 'visible') return;
    try { await X8.ping(onlOculto()); ONL.set = new Set(await X8.online()); onlPintar(); } catch (e) { }
}
(function () {
    const _p = pintar;
    pintar = function () { _p.apply(this, arguments); if (!ONL.iniciado && S.me && S.me.aprovado) { ONL.iniciado = true; onlTick(); setInterval(onlTick, 60000); document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') onlTick(); }); } };
})();
(function () {
    const _vc = vConfig;
    vConfig = async function () {
        const r = await _vc.apply(this, arguments); if (!r || !r.html) return r;
        r.html += `<section class="cfg-sec"><h2>Presença</h2><label class="chk"><input type="checkbox" data-acao="onl-toggle" ${onlOculto() ? '' : 'checked'}> Aparecer online para o grupo</label><p class="dica">Desligado, você some da lista “Online agora” e perde o ponto verde. O Mestre ainda vê.</p></section>`;
        return r;
    };
})();
Object.assign(ACOES_EDITOR, {
    'onl-toggle'(el) { try { localStorage.setItem('verden_onl_oculto', el.checked ? '0' : '1'); } catch (e) { } onlTick(); toast(el.checked ? 'Você aparece como online.' : 'Você está invisível.'); },
});

/* =====================================================
   ENQUANTO VOCÊ ESTEVE FORA + bloco "Online agora" no Início
   ===================================================== */
function visitaAnterior() {
    try {
        if (!S.me) return null; const ks = 'verden_ant_' + S.me.id;
        if (sessionStorage.getItem(ks) === null) { const k = 'verden_visita_' + S.me.id; sessionStorage.setItem(ks, localStorage.getItem(k) || ''); localStorage.setItem(k, new Date().toISOString()); }
        return sessionStorage.getItem(ks) || null;
    } catch (e) { return null; }
}
async function foraHtml() {
    const ant = visitaAnterior(); if (!ant) return '';
    const dt = Date.now() - new Date(ant).getTime(); if (dt < 30 * 60000) return '';
    try { if (sessionStorage.getItem('verden_fora_ok') === '1') return ''; } catch (e) { }
    const eu = S.me.id, itens = [];
    const [posts, notifs, vis, sess] = await Promise.all([API.posts().catch(() => []), API.notificacoes().catch(() => []), X8.visoes().catch(() => []), API.sessoes().catch(() => [])]);
    const novos = posts.filter(p => p.criado > ant && p.autor_id !== eu);
    if (novos.length) { const t = {}; novos.forEach(p => t[p.tipo || 'post'] = (t[p.tipo || 'post'] || 0) + 1); itens.push(`<b>${novos.length}</b> post${novos.length > 1 ? 's' : ''} novo${novos.length > 1 ? 's' : ''} (${Object.entries(t).map(([k, n]) => n + ' ' + k).join(', ')})`); }
    const nn = notifs.filter(n => n.criado > ant && n.tipo !== 'visao'); if (nn.length) itens.push(`<b>${nn.length}</b> aviso${nn.length > 1 ? 's' : ''} no seu sino`);
    const vn = vis.filter(v => !ehMestre() && !v.lida); if (vn.length) itens.push(`<a href="#/visoes"><b>${vn.length}</b> visão(ões) esperando por você</a>`);
    const prox = sess.filter(s => new Date(s.quando) > Date.now()).sort((a, b) => a.quando.localeCompare(b.quando))[0];
    if (prox) itens.push(`Próxima sessão: <b>${esc(prox.titulo)}</b>, ${new Date(prox.quando).toLocaleString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })}`);
    if (!itens.length) return '';
    const horas = Math.round(dt / 3600000), tempo = horas < 1 ? 'alguns minutos' : horas < 48 ? horas + ' h' : Math.round(horas / 24) + ' dias';
    return `<section class="papel fora-card" id="fora-card"><div><h2>Enquanto você esteve fora</h2><small class="dica">Faz ${tempo} desde a sua última visita.</small></div><ul>${itens.map(i => `<li>${i}</li>`).join('')}</ul><button class="btn btn-peq" data-acao="fora-fechar">Entendi</button></section>`;
}
Object.assign(ACOES_EDITOR, { 'fora-fechar'() { try { sessionStorage.setItem('verden_fora_ok', '1'); } catch (e) { } const c = $('#fora-card'); if (c) c.remove(); } });
(function () {
    const _i = iniAjustar;
    iniAjustar = async function () {
        await _i.apply(this, arguments);
        const q = document.querySelector('#vista .quadro'); if (!q) return;
        if (!q.querySelector('[data-ini="online"]')) { const d = document.createElement('div'); d.className = 'quadro-bloco'; d.dataset.ini = 'online'; d.innerHTML = onlBloco(); q.appendChild(d); }
        const vista = $('#vista');
        if (vista && !$('#fora-card') && !vista.dataset.fora) { vista.dataset.fora = '1'; const h = await foraHtml(); if (h && vista.isConnected && !$('#fora-card')) vista.insertAdjacentHTML('afterbegin', h); }
    };
})();
