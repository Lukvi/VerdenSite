/* ===== Extras 12: Diário da campanha (cenas registradas pelo bot) ===== */
const _cenaK = 'verden_cenas_demo_v1';
function _cenaSemente() {
    const t = (s, canal, autor, tipo, texto, pin) => ({ seq: s, canal, autor, tipo, texto, ts: new Date(Date.now() - (50 - s) * 60000).toISOString(), pin: !!pin });
    return [{
        id: 'demo1', nome: 'Noite no porto', titulo: 'A Noite do Porto', sessao: 'Sessão 1 · O rastro da chave', estado: 'publicada', publicada: true,
        inicio: new Date(Date.now() - 86400000 * 3).toISOString(), n_trechos: 6,
        resumo: 'Sob uma chuva pesada, o grupo procura o barqueiro desaparecido e segue o rastro até o armazém do porto, onde encontra uma chave estranha.',
        cronica: 'A chuva caía sem pressa sobre o cais, e as lanternas tremiam como se também tivessem medo.\n\nKael perguntou aos que ainda velavam nas docas se alguém vira o barqueiro. Ninguém respondeu. Mira, calada, examinou as cordas amarradas ao poste e notou que haviam sido cortadas, não rompidas.\n\nFoi Bia quem lembrou do armazém. Seguiram antes que a água apagasse o rastro, e lá dentro, entre caixas molhadas, encontraram uma chave de ferro que não pertencia a nenhuma porta conhecida.',
        ficha: { participantes: ['Kael', 'Mira', 'Bia'], locais: ['Cais do porto', 'Armazém'], npcs: ['Barqueiro desaparecido'], itens: ['Chave de ferro estranha'], decisoes: ['Seguir o rastro até o armazém'], ganchos: ['Quem cortou as cordas?', 'Que porta a chave abre?'], momentos: [{ autor: 'Bia', texto: 'Vamos seguir antes que a chuva apague o rastro.' }] },
        trechos: [t(0, 'cais', 'Narrador', 'narracao', 'Chove forte no cais, e as lanternas tremem.'), t(1, 'cais', 'Kael', 'fala', 'Alguém viu o barqueiro?'), t(2, 'cais', 'Mira', 'acao', '*Mira examina as cordas presas ao poste*'), t(3, 'cais', 'Narrador', 'narracao', 'As cordas foram cortadas com lâmina, não rompidas pelo tempo.'), t(4, 'armazem', 'Bia', 'fala', 'Vamos seguir antes que a chuva apague o rastro.', true), t(5, 'armazem', 'Narrador', 'rolagem', 'Kael rolou 1d20 = 17')]
    }, {
        id: 'demo2', nome: 'Entre as caixas', titulo: 'A Porta que a Chave Procura', sessao: 'Sessão 1 · O rastro da chave', estado: 'rascunho', publicada: false,
        inicio: new Date(Date.now() - 3600000).toISOString(), n_trechos: 2,
        resumo: 'Rascunho de demonstração: o grupo testa a chave em portas do porto.', cronica: 'Este é um rascunho de demonstração. Edite o texto, ajuste o título e publique para os jogadores lerem.',
        ficha: { participantes: ['Kael', 'Mira'], locais: ['Armazém'], npcs: [], itens: [], decisoes: [], ganchos: ['A chave não serve em nenhuma porta'], momentos: [] },
        trechos: [t(0, 'armazem', 'Kael', 'fala', 'Experimente nessa porta lateral.'), t(1, 'armazem', 'Mira', 'acao', '*Mira gira a chave, sem resultado*')]
    }];
}
function _cenaDemo() { try { const v = JSON.parse(localStorage.getItem(_cenaK)); if (Array.isArray(v)) return v; } catch (e) { } const s = _cenaSemente(); localStorage.setItem(_cenaK, JSON.stringify(s)); return s; }
const _cenaDemoGravar = v => localStorage.setItem(_cenaK, JSON.stringify(v));
const _CAMPOS_LISTA = 'id,nome,titulo,sessao,estado,inicio,fim,resumo,publicada,n_trechos,progresso,ficha';

API.cenasListar = async function () {
    if (API.modo === 'real') { const r = await API.sb.from('cenas').select(_CAMPOS_LISTA).order('inicio', { ascending: false }); return r.error ? [] : r.data; }
    return _cenaDemo().map(c => { const { trechos, cronica, ...x } = c; return x; }).sort((a, b) => String(b.inicio).localeCompare(String(a.inicio)));
};
API.cenaGet = async function (id) {
    if (API.modo === 'real') {
        const [c, t] = await Promise.all([API.sb.from('cenas').select('*').eq('id', id).maybeSingle(), API.sb.from('cena_trechos').select('seq,canal,autor,tipo,texto,ts,pin').eq('cena_id', id).order('seq')]);
        return c.data ? { cena: c.data, trechos: t.data || [] } : null;
    }
    const c = _cenaDemo().find(x => x.id === id); if (!c) return null; const { trechos, ...cena } = c; return { cena, trechos: trechos || [] };
};
API.cenaSalvar = async function (id, campos) {
    if (API.modo === 'real') { const r = await API.sb.from('cenas').update(campos).eq('id', id); if (r.error) throw new Error(r.error.message); return; }
    const v = _cenaDemo(), c = v.find(x => x.id === id); Object.assign(c, campos); if (campos.publicada === true) c.estado = 'publicada'; if (campos.publicada === false && c.estado === 'publicada') c.estado = 'rascunho'; _cenaDemoGravar(v);
};
API.cenaApagar = async function (id) {
    if (API.modo === 'real') { const r = await API.sb.from('cenas').delete().eq('id', id); if (r.error) throw new Error(r.error.message); return; }
    _cenaDemoGravar(_cenaDemo().filter(x => x.id !== id));
};
API.cenaPedido = async function (tipo, dados) {
    if (API.modo === 'real') return API.pedidoGuilda(tipo, dados || {});
    const v = _cenaDemo(), ativa = v.find(c => ['aberta', 'pausada'].includes(c.estado)), E = m => { throw new Error(m); };
    if (tipo === 'cena_abrir') { if (ativa) E('Já existe uma cena em andamento.'); v.push({ id: 'd' + Date.now(), nome: String(dados.nome || 'Cena sem nome').slice(0, 80), estado: 'aberta', publicada: false, inicio: new Date().toISOString(), ficha: {}, trechos: [] }); _cenaDemoGravar(v); return { resultado: 'Cena aberta (demonstração).' }; }
    if (tipo === 'cena_nota') { if (!ativa) E('Não há cena em andamento.'); return { resultado: 'Nota registrada.' }; }
    if (tipo === 'cena_pausar') { if (!ativa || ativa.estado !== 'aberta') E('Não há cena aberta.'); ativa.estado = 'pausada'; _cenaDemoGravar(v); return { resultado: 'Cena pausada.' }; }
    if (tipo === 'cena_continuar') { if (!ativa || ativa.estado !== 'pausada') E('Não há cena pausada.'); ativa.estado = 'aberta'; _cenaDemoGravar(v); return { resultado: 'Cena retomada.' }; }
    if (tipo === 'cena_encerrar' || tipo === 'cena_reprocessar') {
        const c = tipo === 'cena_encerrar' ? ativa : v.find(x => x.id === dados.id); if (!c) E('Não há cena em andamento.');
        Object.assign(c, { estado: 'rascunho', titulo: c.titulo || c.nome, resumo: 'Resumo gerado na demonstração.', cronica: 'Crônica gerada na demonstração. No site de verdade, a IA escreve aqui o capítulo a partir de tudo o que foi dito no Discord.', ficha: { participantes: ['Você'], locais: [], npcs: [], itens: [], decisoes: [], ganchos: [], momentos: [] }, n_trechos: 1, trechos: [{ seq: 0, canal: 'geral', autor: 'Narrador', tipo: 'narracao', texto: 'Texto de demonstração.', ts: new Date().toISOString(), pin: false }] });
        _cenaDemoGravar(v); return { resultado: 'Rascunho gerado (demonstração).' };
    }
    E('Pedido desconhecido.');
};

/* ---- página ---- */
const _ESTADOS = { aberta: ['Registrando', 'etq-def'], pausada: ['Pausada', ''], processando: ['Gerando…', ''], rascunho: ['Rascunho', ''], erro: ['Falhou', ''], publicada: ['Publicada', 'etq-def'] };
const _est = c => c.publicada ? 'publicada' : c.estado;
const _paras = t => String(t || '').split(/\n{2,}/).map(p => p.trim()).filter(Boolean).map(p => `<p>${esc(p).replace(/\n/g, '<br>')}</p>`).join('');
const _dataLonga = iso => iso ? new Date(iso).toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' }) : '';
let _diaTimer = null;
function _diaRevisitar(lista) {
    clearTimeout(_diaTimer);
    if (lista.some(c => c.estado === 'processando')) _diaTimer = setTimeout(() => { if (/^#\/diario/.test(location.hash)) rotear(true); }, 5000);
}

function _diaPainelMestre(lista) {
    const at = lista.find(c => ['aberta', 'pausada', 'processando'].includes(c.estado));
    if (!at) return `<section class="papel dia-mestre"><h2>🎬 Abrir cena</h2><p class="dica">Ao abrir, o bot registra tudo o que for dito nos canais do servidor (inclusive os personagens do Tupperbox). Use <code>(( ))</code> para conversa fora de jogo.</p>
        <div class="dia-form"><input id="dia-nome" maxlength="80" placeholder="Nome da cena (ex.: Noite no porto)"><button class="btn btn-primario" data-acao="dia-abrir">Abrir cena</button></div></section>`;
    if (at.estado === 'processando') return `<section class="papel dia-mestre"><h2>⏳ Organizando “${esc(at.nome)}”</h2><p>${esc(at.progresso || 'Organizando…')}</p><p class="dica">O rascunho aparece aqui sozinho quando terminar. Cenas longas levam alguns minutos.</p></section>`;
    return `<section class="papel dia-mestre ${at.estado}"><h2>${at.estado === 'aberta' ? '🔴 Registrando' : '⏸️ Pausada'}: ${esc(at.nome)}</h2><p class="dica">Aberta ${esc(quando(at.inicio))}. Reaja com 📌 no Discord para marcar momentos épicos.</p>
        <div class="dia-botoes">${at.estado === 'aberta' ? '<button class="btn" data-acao="dia-pausar">⏸ Pausar</button>' : '<button class="btn" data-acao="dia-continuar">▶ Continuar</button>'}<button class="btn" data-acao="dia-nota">📝 Nota</button><button class="btn btn-primario" data-acao="dia-encerrar">Encerrar cena</button></div></section>`;
}
function _diaCard(c) {
    const e = _est(c), [rot, cls] = _ESTADOS[e] || [e, ''], f = c.ficha || {}, part = (f.participantes || []).slice(0, 5);
    return `<a class="papel dia-card" href="#/diario/${esc(c.id)}"><header><h3>${esc(c.titulo || c.nome)}</h3>${e === 'publicada' ? '' : `<span class="etq ${cls}">${rot}</span>`}</header>
        <small class="dica">${esc(_dataLonga(c.inicio))}${c.n_trechos ? ` · ${c.n_trechos} trechos` : ''}</small>
        ${c.resumo ? `<p>${esc(c.resumo.length > 190 ? c.resumo.slice(0, 190) + '…' : c.resumo)}</p>` : c.progresso ? `<p class="dica">${esc(c.progresso)}</p>` : ''}
        ${part.length ? `<div class="chips-l">${part.map(p => `<span class="etq">${esc(p)}</span>`).join('')}</div>` : ''}</a>`;
}
async function vDiario(b) {
    if (b === 'livro') return vLivro();
    if (b) return vCena(b);
    const lista = await API.cenasListar(); _diaRevisitar(lista);
    const vis = lista.filter(c => !['aberta', 'pausada'].includes(c.estado) || c.publicada), grupos = new Map();
    vis.slice().sort((a, b) => String(a.inicio).localeCompare(String(b.inicio))).forEach(c => { const k = c.sessao || 'Sem sessão'; if (!grupos.has(k)) grupos.set(k, []); grupos.get(k).push(c); });
    const ordem = [...grupos.entries()].sort((a, b) => String(b[1][b[1].length - 1].inicio).localeCompare(String(a[1][a[1].length - 1].inicio)));
    const pub = lista.filter(c => c.publicada).length;
    return {
        ativo: 'diario', html: `<div class="cab-vista"><div><h1>Diário da campanha</h1><p>Cada cena jogada no Discord vira um capítulo: crônica, resumo e registro do que aconteceu.</p></div></div>
        ${pub ? '<p><a class="btn" href="#/diario/livro">📖 Ler como livro</a></p>' : ''}${ehMestre() ? _diaPainelMestre(lista) : ''}
        ${ordem.length ? ordem.map(([k, L]) => `<section class="dia-sessao"><h2>${esc(k)}</h2><div class="dia-grade">${L.map(_diaCard).join('')}</div></section>`).join('') : vazio('Nenhum capítulo ainda', ehMestre() ? 'Abra uma cena acima: quando você encerrar, o rascunho do capítulo aparece aqui.' : 'Quando o Mestre publicar a primeira cena, ela aparece aqui.')}`
    };
}
async function vCena(id) {
    const r = await API.cenaGet(id); if (!r) return { ativo: 'diario', html: vazio('Capítulo não encontrado', 'Ele pode ter sido apagado ou ainda não foi publicado.') };
    const { cena: c, trechos } = r, e = _est(c), f = c.ficha || {}, [rot, cls] = _ESTADOS[e] || [e, ''];
    if (c.estado === 'processando') _diaRevisitar([c]);
    const lista = (t, itens) => (itens && itens.length) ? `<h3>${t}</h3><div class="chips-l">${itens.map(x => `<span class="etq">${esc(x)}</span>`).join('')}</div>` : '';
    const topicos = (t, itens) => (itens && itens.length) ? `<h3>${t}</h3><ul>${itens.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : '';
    let canalAnt = null;
    const linhas = trechos.map(t => {
        const sep = t.canal !== canalAnt && t.canal !== 'nota' ? `<div class="tr-local">#${esc(t.canal)}</div>` : ''; if (t.canal !== 'nota') canalAnt = t.canal;
        const txt = esc(String(t.texto).replace(/^[*_]+|[*_]+$/g, (m, o) => t.tipo === 'acao' ? '' : m));
        const corpo = t.tipo === 'narracao' ? `<p class="tr-narr">${txt}</p>` : t.tipo === 'nota' ? `<p class="tr-nota">📝 ${txt}</p>` : t.tipo === 'rolagem' ? `<p class="tr-rol">🎲 ${txt.replace(/^🎲\s*/, '')}</p>`
            : t.tipo === 'acao' ? `<p class="tr-acao"><b>${esc(t.autor)}</b> ${txt}</p>` : `<p class="tr-fala"><b>${esc(t.autor)}:</b> ${txt}</p>`;
        return `${sep}<div class="tr-linha ${t.pin ? 'pin' : ''}" data-t="${esc((t.autor + ' ' + t.texto).toLowerCase())}">${t.pin ? '<span class="tr-pin" title="Momento épico">📌</span>' : ''}${corpo}</div>`;
    }).join('');
    const mestre = ehMestre() ? `<div class="dia-botoes">${c.estado === 'processando' ? '' : `<button class="btn" data-acao="dia-editar" data-id="${esc(c.id)}">✏️ Editar texto</button>`}
        ${c.publicada ? `<button class="btn" data-acao="dia-despublicar" data-id="${esc(c.id)}">Tirar do ar</button>` : (c.estado === 'rascunho' ? `<button class="btn btn-primario" data-acao="dia-publicar" data-id="${esc(c.id)}">Publicar para os jogadores</button>` : '')}
        ${['rascunho', 'erro'].includes(c.estado) || c.publicada ? `<button class="btn" data-acao="dia-refazer" data-id="${esc(c.id)}">↻ Gerar de novo</button>` : ''}<button class="btn btn-perigo" data-acao="dia-apagar" data-id="${esc(c.id)}">Apagar</button></div>` : '';
    const aviso = !c.publicada && ehMestre() ? `<p class="dia-aviso">${c.estado === 'erro' ? '⚠️ ' + esc(c.progresso || 'A geração falhou.') : c.estado === 'processando' ? '⏳ ' + esc(c.progresso || 'Gerando…') : '📝 Rascunho: só você vê. Leia, corrija o que a IA errou e publique.'}</p>` : '';
    return {
        ativo: 'diario', html: `<p><a href="#/diario">← Diário</a></p><div class="cab-vista"><div><h1>${esc(c.titulo || c.nome)}</h1><p>${esc(_dataLonga(c.inicio))}${c.sessao ? ' · ' + esc(c.sessao) : ''}${c.publicada ? '' : ` · <span class="etq ${cls}">${rot}</span>`}</p></div></div>${mestre}${aviso}
        <div class="abas-inicio dia-abas" role="tablist"><button class="aba on" data-acao="dia-aba" data-aba="cronica">Crônica</button><button class="aba" data-acao="dia-aba" data-aba="ficha">Resumo e ficha</button><button class="aba" data-acao="dia-aba" data-aba="transcricao">Transcrição (${trechos.length})</button></div>
        <section class="papel dia-texto" data-sec="cronica">${c.cronica ? _paras(c.cronica) : '<p class="dica">A crônica ainda não foi escrita.</p>'}</section>
        <section class="papel dia-texto" data-sec="ficha" hidden>${c.resumo ? `<h3>Resumo</h3>${_paras(c.resumo)}` : ''}${lista('Participantes', f.participantes)}${lista('Locais', f.locais)}${lista('NPCs', f.npcs)}${lista('Itens e recompensas', f.itens)}${topicos('Decisões', f.decisoes)}${topicos('Ganchos em aberto', f.ganchos)}
            ${(f.momentos || []).length ? `<h3>📌 Momentos épicos</h3>${f.momentos.map(m => `<blockquote><b>${esc(m.autor)}:</b> ${esc(m.texto)}</blockquote>`).join('')}` : ''}</section>
        <section class="papel dia-texto dia-trans" data-sec="transcricao" hidden><input class="dia-busca" type="search" placeholder="Buscar na transcrição" data-acao-input="dia-busca" aria-label="Buscar na transcrição">${linhas || '<p class="dica">Sem trechos.</p>'}</section>`
    };
}
async function vLivro() {
    const lista = (await API.cenasListar()).filter(c => c.publicada).sort((a, b) => String(a.inicio).localeCompare(String(b.inicio)));
    const caps = await Promise.all(lista.map(c => API.cenaGet(c.id).then(r => r && r.cena)));
    let sessaoAnt = null, n = 0;
    const corpo = caps.filter(Boolean).map(c => { const novaSessao = (c.sessao || '') !== sessaoAnt; sessaoAnt = c.sessao || ''; n++;
        return `${novaSessao && c.sessao ? `<h2 class="liv-sessao">${esc(c.sessao)}</h2>` : ''}<article class="liv-cap"><h3>Capítulo ${n} · ${esc(c.titulo || c.nome)}</h3><p class="liv-data">${esc(_dataLonga(c.inicio))}</p>${_paras(c.cronica)}</article>`; }).join('');
    const indice = caps.filter(Boolean).map((c, i) => `<li>${esc(c.titulo || c.nome)}</li>`).join('');
    return {
        ativo: 'diario', html: `<p class="no-print"><a href="#/diario">← Diário</a> <button class="btn" data-acao="dia-imprimir">🖨 Imprimir ou salvar em PDF</button></p>
        <div class="livro"><div class="liv-capa"><h1>Crônicas de Verden</h1><p>${caps.filter(Boolean).length} capítulos</p></div>${indice ? `<ol class="liv-indice">${indice}</ol>` : ''}${corpo || vazio('Nenhum capítulo publicado', 'Publique cenas no Diário para formar o livro.')}</div>`
    };
}

/* ---- ações ---- */
const _diaFazer = async (tipo, dados, ok) => { try { const r = await API.cenaPedido(tipo, dados); toast((r && r.resultado) || ok); } catch (e) { toast(e.message || 'Não deu certo.', true); } await rotear(true); };
Object.assign(ACOES_EDITOR, {
    async 'dia-abrir'() { const n = ($('#dia-nome').value || '').trim(); if (!n) { toast('Dê um nome à cena.', true); return; } await _diaFazer('cena_abrir', { nome: n }, 'Cena aberta.'); },
    async 'dia-pausar'() { await _diaFazer('cena_pausar', {}, 'Cena pausada.'); },
    async 'dia-continuar'() { await _diaFazer('cena_continuar', {}, 'Cena retomada.'); },
    async 'dia-nota'() {
        abrirModal(`<h2>Nota na cena</h2><p class="dica">A IA usa a nota como contexto na crônica (ex.: “O grupo viaja dois dias até a capital”).</p><textarea id="dia-nota-t" rows="4" maxlength="500"></textarea><div class="modal-acoes"><button class="btn" data-acao="fechar-modal">Cancelar</button><button class="btn btn-primario" data-acao="dia-nota-ok">Anotar</button></div>`);
    },
    async 'dia-nota-ok'() { const t = ($('#dia-nota-t').value || '').trim(); if (!t) return; fecharModal(); await _diaFazer('cena_nota', { texto: t }, 'Nota registrada.'); },
    async 'dia-encerrar'() { if (!await confirmar('Encerrar a cena?', 'O bot para de registrar e a IA monta o rascunho do capítulo. Você revisa antes de publicar.', 'Encerrar cena', false)) return; await _diaFazer('cena_encerrar', {}, 'Cena encerrada.'); },
    async 'dia-refazer'(el) { if (!await confirmar('Gerar de novo?', 'A IA escreve outra versão a partir do registro. Edições feitas à mão neste texto serão substituídas.', 'Gerar de novo', false)) return; await _diaFazer('cena_reprocessar', { id: el.dataset.id }, 'Refazendo o rascunho.'); },
    async 'dia-aba'(el) {
        $$('.dia-abas .aba').forEach(b => b.classList.toggle('on', b === el));
        $$('[data-sec]').forEach(s => { s.hidden = s.dataset.sec !== el.dataset.aba; });
    },
    async 'dia-editar'(el) {
        const r = await API.cenaGet(el.dataset.id); if (!r) return; const c = r.cena, sess = [...new Set((await API.cenasListar()).map(x => x.sessao).filter(Boolean))];
        abrirModal(`<h2>Editar capítulo</h2><label>Título<input id="dia-e-tit" maxlength="120" value="${esc(c.titulo || c.nome)}"></label>
            <label>Sessão (agrupa os capítulos no Diário e no livro)<input id="dia-e-ses" list="dia-ses" maxlength="80" value="${esc(c.sessao || '')}" placeholder="Ex.: Sessão 12 · O Cerco"><datalist id="dia-ses">${sess.map(s => `<option value="${esc(s)}">`).join('')}</datalist></label>
            <label>Resumo<textarea id="dia-e-res" rows="4">${esc(c.resumo || '')}</textarea></label><label>Crônica (separe os parágrafos com uma linha em branco)<textarea id="dia-e-cro" rows="12">${esc(c.cronica || '')}</textarea></label>
            <div class="modal-acoes"><button class="btn" data-acao="fechar-modal">Cancelar</button><button class="btn btn-primario" data-acao="dia-editar-ok" data-id="${esc(c.id)}">Salvar</button></div>`);
    },
    async 'dia-editar-ok'(el) {
        await API.cenaSalvar(el.dataset.id, { titulo: $('#dia-e-tit').value.trim().slice(0, 120), sessao: $('#dia-e-ses').value.trim().slice(0, 80) || null, resumo: $('#dia-e-res').value.trim(), cronica: $('#dia-e-cro').value.trim() });
        fecharModal(); toast('Capítulo salvo.'); await rotear(true);
    },
    async 'dia-publicar'(el) { if (!await confirmar('Publicar este capítulo?', 'Todos os jogadores passam a ver a crônica e a transcrição, e o bot avisa no Discord.', 'Publicar', false)) return; await API.cenaSalvar(el.dataset.id, { publicada: true }); toast('Capítulo publicado.'); await rotear(true); },
    async 'dia-despublicar'(el) { await API.cenaSalvar(el.dataset.id, { publicada: false }); toast('Capítulo voltou a ser rascunho.'); await rotear(true); },
    async 'dia-apagar'(el) { if (!await confirmar('Apagar este capítulo?', 'A crônica e a transcrição somem do site. Isso não pode ser desfeito.', 'Apagar', true)) return; await API.cenaApagar(el.dataset.id); toast('Capítulo apagado.'); location.hash = '#/diario'; },
    async 'dia-imprimir'() { window.print(); },
});
document.addEventListener('input', e => {
    const i = e.target.closest && e.target.closest('[data-acao-input="dia-busca"]'); if (!i) return;
    const q = i.value.trim().toLowerCase(); $$('.dia-trans .tr-linha').forEach(l => { l.hidden = !!q && !l.dataset.t.includes(q); }); $$('.dia-trans .tr-local').forEach(l => { l.hidden = !!q; });
});

/* ---- Atlas 3D: mostra o arquivo mapa-verden.html (para trocar depois, basta substituir esse arquivo) ---- */
/* ---- dados do mapa compartilhados (tabela mapa_dados: linha 'mestre' só o Mestre lê; linha 'publico' todos os membros leem) ---- */
API.mapaCarregar = async function (mestre) {
    if (API.modo === 'real') {
        const r = await API.sb.from('mapa_dados').select('id,dados,atualizado').in('id', mestre ? ['mestre', 'publico'] : ['publico']);
        if (r.error) return { dados: null, v: null };
        const linha = (r.data || []).find(x => x.id === (mestre ? 'mestre' : 'publico')) || (mestre ? null : null);
        return linha ? { dados: linha.dados, v: linha.atualizado } : { dados: null, v: null };
    }
    try { const o = JSON.parse(localStorage.getItem('verden_mapa_demo_' + (mestre ? 'mestre' : 'publico')) || 'null'); return o || { dados: null, v: null }; } catch (e) { return { dados: null, v: null }; }
};
API.mapaSalvar = async function (mestre, publico) {
    const agora = new Date().toISOString();
    if (API.modo === 'real') {
        const r = await API.sb.from('mapa_dados').upsert([{ id: 'mestre', dados: mestre, atualizado: agora }, { id: 'publico', dados: publico, atualizado: agora }]);
        if (r.error) throw new Error(/mapa_dados/.test(r.error.message) ? 'falta rodar o supabase-mapa.sql' : r.error.message);
        return;
    }
    localStorage.setItem('verden_mapa_demo_mestre', JSON.stringify({ dados: mestre, v: agora }));
    localStorage.setItem('verden_mapa_demo_publico', JSON.stringify({ dados: publico, v: agora }));
};
async function _atlasContexto(f) {
    let achados = [], verbetes = {}, locaisWiki = [];
    try { const me = await API.botJogador(perfil(S.me.id)); achados = (me && me.privado && me.privado.colecao && me.privado.colecao.nomes) || []; } catch (e) { }
    try { const w = await carregarWiki(); w.idx.forEach((p, k) => { verbetes[k] = p.id; if (meta(p).categoria === 'local') locaisWiki.push({ nome: p.titulo, id: p.id }); }); } catch (e) { }
    let cenas = []; try { cenas = (await API.cenasListar()).filter(c => c.publicada).map(c => ({ id: c.id, titulo: c.titulo || c.nome, sessao: c.sessao || '', locais: (c.ficha && c.ficha.locais) || [], data: c.inicio || '' })); } catch (e) { }
    let missoes = []; try { missoes = (await API.posts()).filter(p => p.tipo === 'missao' && !p.rascunho && p.meta && p.meta.local && p.meta.status !== 'concluida').map(p => ({ id: p.id, titulo: p.titulo || 'Missão', local: p.meta.local, status: p.meta.status || 'aberta' })); } catch (e) { }
    let clima = 'nenhum'; try { clima = await API.clima(); } catch (e) { }
    let estacao = 'auto'; try { estacao = await API.estacao(); } catch (e) { }
    const catalogo = (typeof DESC_ITENS !== 'undefined' ? DESC_ITENS : []).map(i => ({ nome: i.nome, cat: i.cat, emoji: i.emoji, onde: i.onde, raro: !!i.raro }));
    try { f.contentWindow.postMessage({ atlas: 'contexto', achados, verbetes, locaisWiki, cenas, catalogo, clima, estacao, missoes }, location.origin); } catch (e) { }
}
let _atlasPoll = null;
function _atlasFrame() { return document.getElementById('atlas-frame'); }
async function _atlasEnviarDados(f) {
    const mestre = ehMestre();
    let r = { dados: null, v: null };
    try { r = await API.mapaCarregar(mestre); } catch (e) { }
    try { f.contentWindow.postMessage({ atlas: 'dados', papel: mestre ? 'mestre' : 'jogador', dados: r.dados, v: r.v }, location.origin); } catch (e) { }
}
if (!window._atlasMsgLigado) {
    window._atlasMsgLigado = true;
    window.addEventListener('message', async e => {
        const f = _atlasFrame();
        if (e.origin !== location.origin || !f || e.source !== f.contentWindow) return;
        const d = e.data || {};
        if (d.atlas === 'pronto') {
            await _atlasEnviarDados(f);
            _atlasContexto(f);
            clearInterval(_atlasPoll);
            _atlasPoll = setInterval(() => { const g = _atlasFrame(); if (!g) { clearInterval(_atlasPoll); return; } if (!ehMestre()) _atlasEnviarDados(g); _atlasContexto(g); }, 60000);
        } else if (d.atlas === 'ir' && typeof d.hash === 'string' && /^#\/(post\/[\w-]+|novo\/verbete\/[^\s]{1,120}|diario\/[\w-]+|descobertas|wiki)$/.test(d.hash)) {
            location.hash = d.hash;
        } else if (d.atlas === 'link' && typeof d.id === 'string' && /^[\w-]{1,80}$/.test(d.id)) {
            const url = location.origin + location.pathname + '#/atlas/' + d.id;
            try { await navigator.clipboard.writeText(url); toast('Link do lugar copiado'); } catch (e2) { window.prompt('Copie o link:', url); }
        } else if (d.atlas === 'salvar' && ehMestre()) {
            let ok = true, erro = '';
            try { await API.mapaSalvar(d.mestre, d.publico); } catch (err) { ok = false; erro = err.message || String(err); }
            try { f.contentWindow.postMessage({ atlas: 'salvo', ok, erro }, location.origin); } catch (e2) { }
        }
    });
}
async function vAtlas(lugar) {
    return {
        ativo: 'atlas', html: `<div class="cab-vista"><div><h1>Atlas de Verden em 3D</h1><p>Arraste para girar, role para aproximar. ${ehMestre() ? 'Como Mestre, o que você marcar e revelar aparece para todos.' : 'Os controles ficam no painel do mapa.'}</p></div>
        <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn" data-acao="atlas-tela-cheia">⛶ Tela cheia</button></div></div>
        <div class="atlas-quadro"><iframe id="atlas-frame" src="atlas.html${lugar && /^[\w-]{1,80}$/.test(lugar) ? '#lugar=' + lugar : (lugar && /^rota~[\w-]{1,60}~[\w-]{1,60}$/.test(lugar) ? '#rota=' + lugar.slice(5) : '')}" title="Atlas de Verden em 3D" allow="fullscreen; accelerometer; gyroscope" referrerpolicy="no-referrer"></iframe></div>`
    };
}
Object.assign(ACOES_EDITOR, {
    async 'atlas-tela-cheia'() { const f = $('#atlas-frame'); if (f && f.requestFullscreen) { try { await f.requestFullscreen(); } catch (e) { toast('Seu navegador não liberou a tela cheia. Use “Abrir em outra aba”.', true); } } else toast('Seu navegador não tem tela cheia para o mapa. Gire o celular para o modo horizontal.', true); },
});

/* ---------- “Ver no mapa” nos verbetes e missões ---------- */
const _slugMapa = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
(function () {
    const _vp = vPost;
    vPost = async function (id) {
        const r = await _vp.apply(this, arguments);
        try {
            const p = S._post && S._post.post; if (!p || !r || !r.html) return r;
            const alvo = p.tipo === 'missao' ? _slugMapa(p.meta && p.meta.local) : (p.tipo === 'verbete' ? _slugMapa(p.titulo) : '');
            if (!alvo || !LUGARES_IDS.has(alvo)) return r;
            const nome = (LUGARES_MAPA.find(x => x[1] === alvo) || [alvo])[0];
            const botao = `<a class="btn" href="#/atlas/${alvo}">🗺️ Ver no mapa${p.tipo === 'missao' ? ' · ' + esc(nome) : ''}</a>`;
            r.html = r.html.replace('<button class="btn" data-acao="copiar-link">Copiar link</button>', '<button class="btn" data-acao="copiar-link">Copiar link</button>' + botao);
        } catch (e) { }
        return r;
    };
})();

/* ---------- Viagens (usa o cálculo de rota do Atlas) ---------- */
async function vViagem() {
    const op = LUGARES_MAPA.filter(x => !/^(mar-|rio-|lago-)/.test(x[1])).map(x => `<option value="${esc(x[0])}"></option>`).join('');
    return {
        ativo: 'viagem', html: `<div class="cab-vista"><div><h1>Viagens</h1><p>Escolha de onde e para onde. O Atlas traça o caminho pelo terreno real, com rios, florestas e montanhas, e mostra a distância e o tempo a pé, a cavalo e de carroça.</p></div></div>
        <section class="papel" style="padding:16px;max-width:560px"><datalist id="lista-viagem">${op}</datalist>
        <div class="campo"><label for="vg-de">De</label><input id="vg-de" list="lista-viagem" placeholder="Ex.: Veroogh" autocomplete="off"></div>
        <div class="campo"><label for="vg-para">Para</label><input id="vg-para" list="lista-viagem" placeholder="Ex.: Flerin" autocomplete="off"></div>
        <div class="barra-acoes"><button class="btn btn-primario" data-acao="viagem-ir">🧭 Traçar no Atlas</button></div>
        <p class="dica">Dica: o botão “Enviar viagem” no Atlas é só do Mestre. Qualquer pessoa pode traçar rotas e ver os tempos.</p></section>`
    };
}
Object.assign(ACOES_EDITOR, {
    async 'viagem-ir'() {
        const a = _slugMapa($('#vg-de').value), b = _slugMapa($('#vg-para').value);
        if (!LUGARES_IDS.has(a) || !LUGARES_IDS.has(b)) { toast('Escolha dois lugares da lista.', true); return; }
        if (a === b) { toast('Origem e destino são o mesmo lugar.', true); return; }
        location.hash = '#/atlas/rota~' + a + '~' + b;
    },
});

/* ---------- Jornada dos personagens ---------- */
async function vJornada(b) {
    let lista = []; try { lista = (await API.cenasListar()).filter(c => c.publicada || ehMestre()); } catch (e) { }
    lista.sort((x, y) => String(x.inicio).localeCompare(String(y.inicio)));
    const pessoas = new Map();
    lista.forEach(c => ((c.ficha && c.ficha.participantes) || []).forEach(n => { const k = String(n).trim(); if (k) pessoas.set(k, (pessoas.get(k) || 0) + 1); }));
    const achar = t => { const s = _slugMapa(t); const x = LUGARES_MAPA.find(y => y[1] === s) || LUGARES_MAPA.find(y => s && (s.includes(y[1]) && y[1].length > 3)); return x || null; };
    if (!b) {
        const cards = [...pessoas.entries()].sort((x, y) => y[1] - x[1]).map(([n, q]) => `<a class="btn" style="margin:4px" href="#/jornada/${encodeURIComponent(n)}">${esc(n)} <small>(${q} cena${q > 1 ? 's' : ''})</small></a>`).join('');
        return { ativo: 'jornada', html: `<div class="cab-vista"><div><h1>Jornadas</h1><p>O caminho de cada personagem pela campanha, cena a cena, com os lugares no Atlas.</p></div></div><section class="papel" style="padding:16px">${cards || vazio('Nenhuma cena com participantes ainda', 'As jornadas aparecem quando houver cenas publicadas.')}</section>` };
    }
    const nome = decodeURIComponent(b), minhas = lista.filter(c => ((c.ficha && c.ficha.participantes) || []).some(n => String(n).trim() === nome));
    let ant = null; const passos = [];
    const itens = minhas.map(c => {
        const locs = ((c.ficha && c.ficha.locais) || []).map(t => ({ t, m: achar(t) }));
        const mapas = locs.filter(x => x.m);
        const prim = mapas.length ? mapas[0].m[1] : null;
        let rota = '';
        if (ant && prim && ant !== prim) rota = `<a class="btn" href="#/atlas/rota~${esc(ant)}~${esc(prim)}">🧭 Caminho até aqui</a>`;
        if (mapas.length) ant = mapas[mapas.length - 1].m[1];
        if (prim) passos.push(prim);
        const chips = locs.map(x => x.m ? `<a class="etq" href="#/atlas/${esc(x.m[1])}">📍 ${esc(x.m[0])}</a>` : `<span class="etq">${esc(x.t)}</span>`).join('');
        return `<li style="margin:0 0 14px"><div><strong><a href="#/diario/${esc(c.id)}">${esc(c.titulo || c.nome || 'Cena')}</a></strong> <small>${esc(String(c.inicio || '').slice(0, 10))}${c.sessao ? ' · ' + esc(c.sessao) : ''}</small></div>${c.resumo ? `<p>${esc(String(c.resumo).slice(0, 220))}${String(c.resumo).length > 220 ? '…' : ''}</p>` : ''}<div class="chips-l">${chips}</div>${rota}</li>`;
    }).join('');
    const uni = [...new Set(passos)];
    return { ativo: 'jornada', html: `<div class="cab-vista"><div><h1>Jornada de ${esc(nome)}</h1><p>${minhas.length} cena${minhas.length === 1 ? '' : 's'}${uni.length ? ' · ' + uni.length + ' lugar' + (uni.length === 1 ? '' : 'es') + ' no mapa' : ''}</p></div></div><section class="papel" style="padding:16px"><ol style="padding-left:18px">${itens || '<li>Sem cenas.</li>'}</ol><p><a class="btn" href="#/jornada">← Todos os personagens</a></p></section>` };
}

/* ---------- Eras de Verden ---------- */
async function vEras() {
    const OC = ['Montainezz', 'Templo Yak', 'Academia do Norte', 'Bairro dos Templos', 'Pousadas e Tendas', 'Ruas de Pedra', 'Terraço Nevado', 'Casa da Paz', 'Jardim Místico'].map(_slugMapa);
    let ocultos = new Set(OC), extra = [], descA = 'O mundo antes do Grande Alvorecer.', descP = 'O mundo como é hoje, depois do Grande Alvorecer.';
    try {
        const r = await API.mapaCarregar(false), d = r && r.dados;
        if (d) {
            const ov = (d.eraOv && d.eraOv.antes) || {};
            Object.keys(ov).forEach(id => { if (ov[id] && ov[id].existe === false) ocultos.add(id); else if (ov[id] && ov[id].existe !== false) ocultos.delete(id) });
            (d.eras || []).forEach(e => { if (e.id === 'antes' && e.descricao) descA = e.descricao; if (e.id === 'atual' && e.descricao) descP = e.descricao; });
        }
    } catch (e) { }
    LUGARES_MAPA.forEach(x => { if (/^montainezz|^bairro-montainezz/.test(x[1])) ocultos.add(x[1]); });
    const nome = id => (LUGARES_MAPA.find(x => x[1] === id) || [id])[0];
    const lista = [...ocultos].filter(id => LUGARES_MAPA.some(x => x[1] === id)).sort((a, b) => nome(a).localeCompare(nome(b)));
    const linhas = lista.map(id => `<li><a href="#/atlas/${esc(id)}">${esc(nome(id))}</a></li>`).join('');
    return {
        ativo: 'eras', html: `<div class="cab-vista"><div><h1>Eras de Verden</h1><p>O Atlas 3D mostra o mundo em dois momentos. Use o seletor de era no canto do mapa para alternar.</p></div></div>
        <section class="papel" style="padding:16px;margin-bottom:12px"><h2>Antes do Grande Alvorecer</h2><p>${esc(descA)}</p>
        <p><strong>Ainda não existiam (${lista.length}):</strong></p><ul>${linhas || '<li>Nenhum lugar marcado.</li>'}</ul></section>
        <section class="papel" style="padding:16px"><h2>Pós Grande Alvorecer</h2><p>${esc(descP)}</p><p>Todos os lugares do mapa existem nesta era.</p>
        <div class="barra-acoes"><a class="btn btn-primario" href="#/atlas">🗺️ Abrir o Atlas</a></div></section>`
    };
}

/* ---------- Cartão do Atlas na página inicial ---------- */
const CAPITAIS_MAPA = [['Veroogh', 480, 170], ['Nagdaar', 275, 300], ['Jord', 468, 552], ['Flerin', 730, 405], ['Montainezz', 330, 150], ['Maariz', 952, 312]];
(function () {
    const _vm = vMural;
    vMural = async function () {
        const r = await _vm.apply(this, arguments);
        try {
            if (!r || !r.html) return r;
            let clima = 'nenhum', est = 'auto', ce = [];
            try { clima = await API.clima(); } catch (e) { }
            try { est = await API.estacao(); } catch (e) { }
            try { ce = (await API.cenasListar()).filter(c => c.publicada).sort((a, b) => String(b.inicio).localeCompare(String(a.inicio))).slice(0, 2); } catch (e) { }
            if (est === 'auto') { const m = new Date().getMonth() + 1; est = m >= 12 || m <= 2 ? 'verao' : m <= 5 ? 'outono' : m <= 8 ? 'inverno' : 'primavera'; }
            const C = (typeof CLIMAS !== 'undefined' && CLIMAS[clima]) || null, E = ESTACOES[est] || ESTACOES.primavera;
            const pontos = CAPITAIS_MAPA.map(c => `<span style="position:absolute;left:${c[1] / 10}%;top:${c[2] / 7.5}%;transform:translate(-50%,-50%);width:9px;height:9px;border-radius:50%;background:#ffd27a;border:2px solid #2b1c0e;box-shadow:0 0 6px rgba(255,210,122,.9)" title="${esc(c[0])}"></span>`).join('');
            const cartao = `<a href="#/atlas" class="papel" style="display:block;margin:0 0 18px;padding:0;overflow:hidden;text-decoration:none;color:inherit" aria-label="Abrir o Atlas de Verden em 3D">
                <div style="position:relative;aspect-ratio:4/3;max-height:240px;background:#1c4a6a url(mini-mapa.jpg) center/cover">${pontos}</div>
                <div style="padding:12px 16px;display:flex;gap:10px;flex-wrap:wrap;align-items:center"><b>Atlas de Verden</b>
                <span class="tag">${E[1]} ${esc(E[0] === 'Automática' ? 'Estação' : E[0])}</span>${C && clima !== 'nenhum' ? `<span class="tag">${esc(C[1] || '')} ${esc(C[0] || clima)}</span>` : ''}
                ${ce.map(c => `<span class="tag" title="Última sessão">📖 ${esc(c.titulo || c.nome || 'Sessão')}</span>`).join('')}
                <span style="margin-left:auto" class="btn btn-peq">Abrir o mapa 3D</span></div></a>`;
            r.html = cartao + r.html;
        } catch (e) { }
        return r;
    };
})();
