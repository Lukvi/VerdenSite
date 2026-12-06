/* ==========================================================
   VERDEN AF — aba do jogador (dados que vêm do bot do Discord)
   ========================================================== */
'use strict';

function barraJ(pct, cls) {
    const p = Math.max(0, Math.min(100, +pct || 0));
    return `<div class="barra-j ${cls || ''}" role="progressbar" aria-valuenow="${Math.round(p)}" aria-valuemin="0" aria-valuemax="100"><span style="width:${p}%"></span></div>`;
}
const numPt = n => (+n || 0).toLocaleString('pt-BR');
const danoDe = t => { const m = /Dano:\s*([^.]+)/i.exec(t || ''); return m ? m[1].trim() : ''; };
/* Defesa: "resiste a N golpes", "N golpes" (barreira/golem) ou escudo "reduz XdY do dano". Textos antigos com "acertos" ainda são lidos. */
const defesaDe = t => {
    t = t || '';
    let m = /reduz\s+(\d{0,2}d\d{1,3}(?:\s*[+-]\s*\d+)?)\s+do\s+dano/i.exec(t); if (m) return 'reduz ' + m[1].replace(/\s/g, '');
    m = /(?:resiste\s+a|aguenta|suporta|apara\s+at[eé]|Barreira[^,.]*,?)\s*(\d+)\s*(?:golpes?|acertos)/i.exec(t); if (m) return m[1] + ' golpes';
    m = /(\d+)\s*golpes/i.exec(t); return m ? m[1] + ' golpes' : '';
};
function progresso(atual, min, prox) { return prox && prox.min > min ? Math.max(0, Math.min(100, (atual - min) / (prox.min - min) * 100)) : 100; }
function chipsMagia(h) {
    const dn = danoDe(h.descricao), df = defesaDe(h.descricao);
    return `${h.categoria ? `<span class="etq">${esc(h.categoria)}</span>` : ''}${dn ? `<span class="etq etq-dano">💥 Dano ${esc(dn)}</span>` : ''}${df ? `<span class="etq etq-def">🛡️ ${esc(df)}</span>` : ''}`;
}
function cartaoMagia(h, tem, saldo, eu) {
    const especial = !h.preco;
    return `<div class="magia-card papel ${tem ? 'tem' : ''}"><div class="mg-topo"><span class="mg-em" aria-hidden="true">${esc(h.emoji || '✦')}</span><div><h3>${esc(h.nome)} ${estrelaHtml('magia', h.nome, h.nome, '#/loja/grimorio')}</h3><div class="chips-l">${chipsMagia(h)}</div></div></div>
        <p>${esc(h.descricao || 'Sem descrição registrada no bot.')}</p>${h.nota ? `<p class="mg-nota">${esc(h.nota)}</p>` : ''}
        <div class="il-pe"><b>${especial ? 'Requer missão' : numPt(h.preco) + ' Mønters'}</b><small>${tem ? '✅ aprendida' : especial ? '🔒 só com o Mestre' : saldo != null && saldo < h.preco ? `💸 faltam ${numPt(h.preco - saldo)}` : '🟢 disponível'}</small></div>
        <div class="barra-acoes"><button class="btn btn-peq" data-acao="magia-ver" data-nome="${esc(h.nome)}">Detalhes</button>${eu && !tem && !especial ? `<button class="btn btn-peq btn-primario" data-acao="magia-comprar" data-nome="${esc(h.nome)}">Aprender</button>` : ''}</div></div>`;
}

async function vJogador(id, aba) {
    id = id || S.me.id;
    const p = S.perfis.get(id);
    if (!p) return { html: vazio('Jogador não encontrado', '', '<a class="btn" href="#/">Voltar</a>'), ativo: 'jogador' };
    const eu = id === S.me.id;
    const reg = await API.botJogador(p);
    const mesa = Array.from(S.perfis.values()).filter(x => x.aprovado);
    const seletor = `<div class="jog-mesa" aria-label="Escolher jogador">${mesa.map(x => `<a class="jog-mini ${x.id === id ? 'on' : ''}" href="#/jogador/${esc(x.id)}" title="${esc(x.nome)}">${avatarHtml(x, 'av-pp')}<span>${esc(x.nome)}</span></a>`).join('')}</div>`;
    const cab = `<div class="cab-vista"><div><h1>${eu ? 'Meu jogador' : esc(p.nome)}</h1><p>${eu ? 'Seus dados de jogo, direto do bot do Discord.' : 'Dados de jogo de ' + esc(p.nome) + '.'}</p></div>
        <a class="btn" href="#/perfil/${esc(id)}">Ver perfil</a></div>${seletor}`;

    if (reg && (reg.semTabelas || reg.semDiscord)) return { ativo: 'jogador', html: cab + await painelDiagnostico() };
    if (!reg) return { ativo: 'jogador', html: cab + (eu || ehMestre() ? await painelDiagnostico() : '') + vazio(eu ? 'Seus dados ainda não chegaram do bot' : 'Ainda não há dados deste jogador',
        eu ? `Use qualquer comando do bot no Discord (por exemplo /saldo) e depois /sincronizar. Os dados aparecem aqui sozinhos, em segundos. ID do Discord ligado a este perfil: ${p.discord_id || 'nenhum'}.` : 'O jogador ainda não usou o bot, ou o bot ainda não sincronizou.', '') };

    const d = reg.publico || {}, pv = reg.privado;
    const hpPct = d.hp_total ? d.hp_atual / d.hp_total * 100 : 0;
    const hpCls = hpPct <= 25 ? 'perigo' : hpPct <= 50 ? 'aviso' : '';
    const on = d.status === 'ONLINE';
    const tile = (t, v, extra) => `<div class="jog-tile"><small>${t}</small><b>${v}</b>${extra || ''}</div>`;
    const rp = d.reputacao, hn = d.honra, gl = d.guilda;
    const falta = (x) => x && x.prox ? `<small>faltam ${numPt(Math.max(0, x.prox.min - x.total))} para ${esc(x.prox.emoji)} ${esc(x.prox.titulo)}</small>` : '<small>título máximo</small>';
    const tiles = [
        d.hp_total != null ? tile('Vida', `${numPt(d.hp_atual)} / ${numPt(d.hp_total)}`, barraJ(hpPct, 'hp ' + hpCls) + `<small>${hpPct >= 100 ? 'em plena forma' : 'faltam ' + numPt(d.hp_total - d.hp_atual) + ' de vida'}</small>`) : '',
        tile(`Nível ${d.nivel || 1}`, `${numPt(d.xp)} / ${numPt(d.xp_prox)} XP`, barraJ(d.pct, 'xp') + `<small>faltam ${numPt(Math.max(0, (d.xp_prox || 0) - (d.xp || 0)))} XP para o nível ${(d.nivel || 1) + 1}</small>`),
        pv ? tile('Mønters', `💰 ${numPt(pv.monters)}`, `<small>${(pv.itens || []).reduce((s, i) => s + (+i.qtd || 0), 0)} itens · ${(d.magias || []).length} habilidades</small>`) : '',
        rp ? tile('Reputação', `${esc(rp.emoji)} ${esc(rp.titulo)}`, (rp.prox ? barraJ(progresso(rp.total, rp.min || 0, rp.prox), 'xp') : '') + `<small>${numPt(rp.total)} pontos</small>` + falta(rp)) : '',
        hn ? tile('Honra', `${esc(hn.emoji)} ${esc(hn.titulo)}`, (hn.prox ? barraJ(progresso(hn.total, hn.min || 0, hn.prox), 'xp') : '') + `<small>${numPt(hn.total)} pontos</small>` + falta(hn)) : '',
        gl ? tile('Guilda', `<a href="#/guilda/${encodeURIComponent(gl.nome)}">${esc(gl.nome)}</a>` + (gl.tag ? ` <span class="etq">${esc(gl.tag)}</span>` : ''), `<small>${esc(gl.cargo || 'membro')}${gl.membros ? ' · ' + gl.membros + ' membro' + (gl.membros > 1 ? 's' : '') : ''}</small>`) : '',
        d.profissao ? tile('Profissão ativa', esc(d.profissao.nome), `<small>nível ${esc(d.profissao.nivel)}</small>`) : '',
        pv && pv.efeitos && pv.efeitos.length ? tile('🧪 Efeitos ativos', efeitosChips(pv.efeitos), '<small>do Alquimista</small>') : '',
        d.estante && d.estante.length ? tile('🕯️ Estante', d.estante.map(n => `<span class="etq">${esc(n)}</span>`).join(' '), '') : ''
    ].join('');

    const itens = (pv && pv.itens) || [];
    const totalItens = itens.reduce((s, i) => s + (+i.qtd || 0), 0);
    const catMapa = new Map(); try { (await API.catalogoBot()).forEach(c => catMapa.set(normWiki(c.nome), c)); } catch (e) { }
    const lojaMapa = new Map(); if (eu) { try { (await API.loja()).filter(x => x.ativo).forEach(x => lojaMapa.set(normWiki(x.nome), x)); } catch (e) { } }
    const inv = pv ? `<section class="jog-sec"><div class="jog-sec-cab"><h2>Inventário <small>${pv && pv.mochila ? `${itens.length}/${pv.mochila.max} slots` : `${itens.length} tipos`} · ${totalItens} itens</small></h2>
            ${itens.length > 6 ? '<input type="search" id="inv-q" placeholder="Filtrar itens…" aria-label="Filtrar itens">' : ''}</div>
        ${itens.length ? `<div class="inv-grade">${itens.map(i => `<div class="item-inv papel" data-busca="${esc(normWiki(i.nome + ' ' + (i.descricao || '')))}">
            <span class="qtd">×${numPt(i.qtd)}</span>${urlSegura(i.imagem) ? `<img class="item-img" src="${esc(i.imagem)}" alt="${esc(i.nome)}" loading="lazy">` : ''}<b>${esc(i.nome)}${i.ilimitado ? ' <small title="Uso ilimitado">♾️</small>' : ''} ${estrelaHtml('item', i.nome, i.nome, '#/jogador/' + id + '/economia')}</b>${(catMapa.get(normWiki(i.nome)) || {}).categoria ? `<span class="etq">${esc(catMapa.get(normWiki(i.nome)).categoria)}</span>` : ''}${(i.descricao || (catMapa.get(normWiki(i.nome)) || {}).descricao) ? `<p>${esc(i.descricao || catMapa.get(normWiki(i.nome)).descricao)}</p>` : ''}${i.preco != null ? `<small>vale ${numPt(i.preco)} Mønters${i.qtd > 1 ? ` cada · ${numPt(i.preco * i.qtd)} no total` : ''}</small>` : ''}<button class="btn btn-peq" data-acao="item-ver" data-nome="${esc(i.nome)}">Detalhes</button>${eu && i.usavel ? `<button class="btn btn-peq btn-primario" data-acao="inv-usar" data-nome="${esc(i.nome)}">Usar</button>` : ''}${eu ? `<button class="btn btn-peq" data-acao="inv-vender" data-nome="${esc(i.nome)}" data-max="${+i.qtd || 1}" ${i.preco ? `data-preco="${+i.preco}"` : 'disabled title="Este item não tem preço no bot"'}>Vender</button><button class="btn btn-peq" data-acao="inv-descartar" data-nome="${esc(i.nome)}" data-max="${+i.qtd || 1}">Descartar</button>` : ''}${lojaMapa.has(normWiki(i.nome)) ? `<button class="btn btn-peq" data-acao="loja-comprar" data-id="${esc(lojaMapa.get(normWiki(i.nome)).id)}">Comprar mais · ${numPt(lojaMapa.get(normWiki(i.nome)).preco)} 💰</button>` : ''}</div>`).join('')}</div>
            <p class="dica" id="inv-nada" hidden>Nenhum item com esse nome.</p>` : '<p class="dica">Inventário vazio.</p>'}</section>`
        : `<section class="jog-sec"><p class="dica">🔒 Inventário e Mønters aparecem só para o próprio jogador e para o Mestre.</p></section>`;

    const magias = (d.magias || []);
    const grimLista = []; try { grimLista.push(...await API.grimorio()); } catch (e) { }
    const grimMapa = new Map(grimLista.map(h => [normWiki(h.nome), h]));
    const meus = new Set(magias.map(normWiki));
    const saldoJ = pv ? pv.monters : null;
    const gTotal = grimLista.length, gTem = grimLista.filter(h => meus.has(normWiki(h.nome))).length;
    const aprendidas = magias.map(m => grimMapa.get(normWiki(m)) || { nome: m, descricao: '', preco: 1 });
    const faltam = grimLista.filter(h => !meus.has(normWiki(h.nome)));
    const grim = `<section class="jog-sec"><h2>Meu grimório <small>${magias.length} habilidade(s)${gTotal ? ` · ${gTem} de ${gTotal} do grimório` : ''}</small></h2>
        ${gTotal ? barraJ(gTem / gTotal * 100, 'xp') : ''}
        ${magias.length ? `<div class="grade-cards magias">${aprendidas.map(h => cartaoMagia(h, true, saldoJ, false)).join('')}</div>` : '<p class="dica">Nenhuma habilidade mágica aprendida ainda.</p>'}</section>
        ${faltam.length ? `<section class="jog-sec"><details class="mg-faltam"><summary><h2>Ainda não aprendidas <small>${faltam.length}</small></h2></summary>
            <div class="grade-cards magias">${faltam.map(h => cartaoMagia(h, false, saldoJ, eu)).join('')}</div></details></section>` : ''}`;
    const profs = (pv && pv.profissoes) || [];
    const prof = pv ? `<section class="jog-sec"><h2>Profissões</h2>${profs.length ? `<div class="prof-lista">${profs.map(x => `<div class="prof-linha"><span>${esc(x.nome)}${x.ativa ? ' <span class="etq">ativa</span>' : ''}</span>
        <span class="prof-nv">nível ${esc(x.nivel)}${x.max ? ' de ' + esc(x.max) : ''}</span>${x.xp_prox ? barraJ(x.xp / x.xp_prox * 100, 'xp') + `<small class="prof-xp">${numPt(x.xp)} / ${numPt(x.xp_prox)} XP</small>` : '<span class="dica">nível máximo</span>'}</div>`).join('')}</div>` : '<p class="dica">Nenhuma profissão ainda.</p>'}</section>` : '';

    const extrato = await extratoHtml(p).catch(() => '');
    aba = ['perfil', 'economia', 'magia', 'atividades', 'historico', 'social'].includes(aba) ? aba : 'perfil';
    const abas = [['perfil', '🧬', 'Perfil'], ['economia', '💰', 'Economia'], ['magia', '📖', 'Magia'], ['atividades', '⚒️', 'Profissões'], ['historico', '📜', 'Histórico'], ['social', '🎭', 'Social']];
    const navAbas = `<nav class="abas-inicio painel-abas" aria-label="Seções do painel">${abas.map(a => `<a class="aba-i ${aba === a[0] ? 'on' : ''}" href="#/jogador/${esc(id)}/${a[0]}">${a[1]} ${a[2]}</a>`).join('')}</nav>`;
    const cabJog = `<article class="jog-cab papel">${avatarHtml(p, 'av-g')}
            <div><h2>${esc(p.nome)}</h2><div class="meta">${d.id_jogador ? `<span>ID ${esc(d.id_jogador)}</span>` : ''}${d.status ? `<span class="${on ? 'on-linha' : 'off-linha'}">${on ? '🟢 Online' : '🔴 Offline (protegido)'}</span>` : ''}
            <span title="${esc(dataCompleta(reg.atualizado))}">atualizado ${quando(reg.atualizado)}</span>${API.modo === 'real' ? '<span class="ao-vivo" title="Esta página se atualiza sozinha">● ao vivo</span>' : ''}</div></div></article>`;
    const per = d.pericias;
    const pericias = `<section class="jog-sec"><h2>Perícias</h2>${per && per.lista && per.lista.length
        ? `<div class="linha-chips">${per.lista.map(x => `<span class="chip" title="Habilidade-chave: ${esc((per.chaves || {})[x] || '')}">${esc(x)}${(per.chaves || {})[x] ? ` <small>· ${esc(per.chaves[x])}</small>` : ''}</span>`).join('')}</div>
           <p class="dica">${per.vantagem && per.vantagem.length ? `Em testes de <b>${esc(per.vantagem.join(', ').toLowerCase())}</b>: bônus de habilidade-chave: role 2d20, use o maior e some 2.` : 'Sem duas perícias com a mesma habilidade-chave: role 1d20. Se nenhuma perícia se aplica ao teste, role 2d20 e use o menor.'}</p>`
        : '<p class="dica">Nenhuma perícia registrada pelos cargos do Discord.</p>'}</section>`;
    let corpo = '';
    if (aba === 'perfil') corpo = `${eu ? await proximaSessaoHtml() : ''}${eu ? '<p><a class="btn btn-primario" href="#/batalha">⚔️ Abrir ficha de batalha</a></p>' : ''}<div class="jog-tiles">${tiles}</div>${pericias}${eu && d.id_jogador ? `<section class="jog-sec"><h2>Presença</h2><p class="dica">${on ? 'Você está online. Ficar OFF protege seu personagem enquanto você está fora (igual ao /off do Discord).' : 'Você está OFFLINE e protegido. Volta sozinho quando você manda uma mensagem no Discord, ou aqui:'}</p>
            <button class="btn ${on ? '' : 'btn-primario'}" data-acao="presenca" data-estado="${on ? 'off' : 'on'}">${on ? '📴 Ficar OFF' : '🟢 Voltar ao RPG'}</button></section>` : ''}`;
    else if (aba === 'economia') corpo = `${pv ? `<section class="jog-sec jog-saldo"><div><small>Saldo</small><b>💰 ${numPt(pv.monters)} Mønters</b><span class="dica">🎒 ${totalItens} itens no inventário</span></div>
            ${eu ? `<div class="barra-acoes"><a class="btn btn-primario" href="#/loja">🛍️ Comprar na loja</a><button class="btn" data-acao="pagar-jogador">💸 Pagar jogador</button><a class="btn" href="#/ranking">🏆 Rankings</a></div>` : ''}</section>` : ''}${inv}${extrato}`;
    else if (aba === 'magia') corpo = `${grim}${eu ? '<p><a class="btn btn-primario" href="#/loja/grimorio">🔮 Aprender habilidades</a></p>' : ''}`;
    else if (aba === 'historico') corpo = await historicoHtml(p, eu);
    else if (aba === 'atividades') corpo = await profissoesHtml(pv, eu, id);
    else {
        let todos = []; try { todos = await API.botTodos(); } catch (e) { }
        const on2 = todos.filter(x => x.dados.status === 'ONLINE'), off2 = todos.filter(x => x.dados.status === 'OFFLINE');
        const linha = x => `<a class="jog-mini ${x.dados.status === 'ONLINE' ? 'on' : ''}" href="#/jogador/${esc(x.perfil_id)}">${avatarHtml(perfil(x.perfil_id), 'av-pp')}<span>${esc(perfil(x.perfil_id).nome)}</span></a>`;
        corpo = `<section class="jog-sec"><h2>Jogadores <small>🟢 ${on2.length} online · 🔴 ${off2.length} offline</small></h2>
            ${todos.length ? `<div class="jog-mesa">${on2.map(linha).join('')}${off2.map(linha).join('')}</div>` : '<p class="dica">Ninguém sincronizado ainda.</p>'}</section>
            <section class="jog-sec"><h2>Rolar dados</h2><div class="dados-box">${[4, 6, 8, 10, 12, 14, 16, 20, 100].map(n => `<button class="btn btn-peq" data-acao="rolar-dado" data-n="${n}">d${n}</button>`).join('')}
            <input type="text" id="dado-formula" placeholder="Ex.: 2d20+3" aria-label="Fórmula de dados"><button class="btn btn-primario btn-peq" data-acao="rolar-formula">Rolar</button></div>
            <p class="dado-res" id="dado-res" aria-live="polite">Escolha um dado.</p><p class="dica">A rolagem é só sua, aqui na tela. Para valer na cena, role no Discord (/rolar).</p></section>
            <section class="jog-sec"><h2>Personagens</h2><p><a class="btn" href="#/registros">♜ Ver personagens da mesa</a></p></section>`;
    }
    const html = cab + cabJog + (aba === 'perfil' && typeof rankResumoJogador === 'function' ? await rankResumoJogador(p, eu) : '') + (typeof blocoCondicoes === 'function' ? await blocoCondicoes(id) : '') + navAbas + corpo;
    return { html, ativo: 'jogador' };
}
document.addEventListener('input', ev => {
    if (ev.target.id !== 'inv-q') return;
    const q = normWiki(ev.target.value); let vis = 0;
    $$('.item-inv').forEach(c => { const o = !!q && !c.dataset.busca.includes(q); c.hidden = o; if (!o) vis++; });
    const n = $('#inv-nada'); if (n) n.hidden = vis > 0;
});

/* ---------- Personagens do Discord (vindos do painel do bot) ---------- */
function dono(did) { return Array.from(S.perfis.values()).find(x => (x.discord_id || x.id) === did); }
function cartaoPJ(c) {
    const o = dono(c.discord_id);
    const tier = (+c.msgs || 0) >= 1000 ? 'ouro' : (+c.msgs || 0) >= 300 ? 'prata' : (+c.msgs || 0) >= 50 ? 'bronze' : 'comum';
    return `<a class="cartao-ficha carta papel" data-tier="${tier}" href="#/pj/${encodeURIComponent(c.id)}"><span class="carta-selo" title="Experiência de interpretação">${tier === 'comum' ? 'Novo' : tier}</span>${avatarHtml({ avatar: c.avatar, nome: c.nome }, 'av-p')}
        <h3>${esc(c.nome)}</h3>
        <div class="sub">${numPt(c.msgs)} mensagens${c.ultimo ? ' · ativo ' + quando(c.ultimo) : ''}</div>
        <div class="carta-por">por ${esc(o ? o.nome : 'alguém')}</div></a>`;
}
async function secaoPJ() {
    let r;
    try { r = await API.botPersonagens(); } catch (e) { return ''; }
    const meuId = S.me.discord_id || S.me.id;
    if (r.semTabelas) return ehMestre() ? '<p class="dica" style="margin-top:24px">Para mostrar os personagens do Discord, rode o arquivo supabase-bot.sql no Supabase.</p>' : '';
    const meus = r.lista.filter(c => c.discord_id === meuId), outros = r.lista.filter(c => c.discord_id !== meuId);
    return `<h2 class="sec-titulo">Seus personagens do Discord</h2>
        ${meus.length ? `<div class="grade-cards">${meus.map(cartaoPJ).join('')}</div>`
        : '<p class="dica">Nenhum personagem seu chegou do bot ainda. Fale com seu personagem no Discord e use /sincronizar. Eles aparecem aqui sozinhos, em segundos.</p>'}
        ${outros.length ? `<h2 class="sec-titulo">Da mesa, no Discord</h2><div class="grade-cards">${outros.map(cartaoPJ).join('')}</div>` : ''}`;
}
async function vPJ(id) {
    const r = await API.botPersonagens();
    const c = r.lista.find(x => x.id === id);
    if (!c) return { html: vazio('Personagem não encontrado', 'Ele pode ter sido removido do bot.', '<a class="btn" href="#/registros">Voltar aos personagens</a>'), ativo: 'personagens' };
    const priv = await API.botPersonagemPriv(id);
    const o = dono(c.discord_id), meu = c.discord_id === (S.me.discord_id || S.me.id);
    const f = (priv && priv.ficha) || {};
    const sec = [['aparencia', 'Aparência'], ['personalidade', 'Personalidade'], ['historia', 'História'], ['objetivo', 'Objetivo']]
        .filter(([k]) => (f[k] || '').trim()).map(([k, t]) => `<section class="jog-sec"><h2>${t}</h2><p style="white-space:pre-wrap">${esc(f[k])}</p></section>`).join('');
    const html = `<div class="migalhas"><a href="#/registros">Personagens</a> / ${esc(c.nome)}</div>
        <article class="jog-cab papel carta-cab">${avatarHtml({ avatar: c.avatar, nome: c.nome }, 'av-g')}
            <div><h2>${esc(c.nome)}</h2><div class="meta"><span>por ${o ? `<a href="#/perfil/${esc(o.id)}">${esc(o.nome)}</a>` : 'alguém'}</span>
            <span>${numPt(c.msgs)} mensagens</span>${c.ultimo ? `<span>ativo ${quando(c.ultimo)}</span>` : ''}</div>${priv && (meu || ehMestre()) ? `<div class="barra-acoes"><button class="btn btn-peq" data-acao="pj-editar" data-id="${esc(c.id)}">✏️ Editar ficha e diário</button></div>` : ''}</div></article>
        ${priv ? (sec || `<p class="dica">${meu || ehMestre() ? 'A ficha está vazia. Use “Editar ficha” acima.' : 'Ficha vazia.'}</p>`)
            + (priv.diario ? `<section class="jog-sec"><h2>Diário <small>${priv.diario_em ? 'escrito ' + quando(priv.diario_em) : ''}</small></h2><div class="diario-pj papel"><p style="white-space:pre-wrap">${esc(priv.diario)}</p></div></section>` : '')
            : '<p class="dica">🔒 A ficha e o diário aparecem só para o dono do personagem e para o Mestre.</p>'}`;
    return { html, ativo: 'personagens', estreita: true };
}


/* ---------- Diagnóstico da ligação com o bot (mostra exatamente onde parou) ---------- */
async function painelDiagnostico() {
    let d; try { d = await API.diagnosticoBot(); } catch (e) { return `<p class="dica">Não consegui checar a ligação: ${esc(e.message)}</p>`; }
    const min = d.ultimo ? Math.round((Date.now() - new Date(d.ultimo).getTime()) / 60000) : null;
    const quando = min == null ? '' : min < 1 ? 'agora há pouco' : min < 90 ? `há ${min} min` : `há ${Math.round(min / 60)} h`;
    const L = (ok, titulo, ajuda) => `<li class="${ok ? 'ok' : 'falha'}"><span class="diag-i">${ok ? '✓' : '✗'}</span><span><b>${titulo}</b>${ok ? '' : `<small>${ajuda}</small>`}</span></li>`;
    const itens = [
        L(!!d.discord, 'Seu perfil guarda o ID do Discord', 'Rode o arquivo supabase-bot.sql no Supabase (ele corrige isso) e depois saia e entre no site de novo.'),
        L(d.tabelas, 'Tabelas do bot existem no Supabase', 'Rode o arquivo supabase-bot.sql no SQL Editor do Supabase.'),
        L(d.sincronizados > 0, `O bot já enviou dados ao site${d.sincronizados ? ` (${d.sincronizados} jogador${d.sincronizados > 1 ? 'es' : ''}, último envio ${quando})` : ''}`,
            'Nada chegou ainda. No Discord, use /diagnostico_site: ele diz qual passo do bot está falhando. Confira também SUPABASE_URL e SUPABASE_SERVICE_KEY no .env do bot e se o bot foi reiniciado com os arquivos novos.'),
        L(d.meu, 'Seus dados chegaram', `O bot envia dados de outros jogadores, mas não os seus. Use um comando do bot (por exemplo /saldo) e depois /sincronizar. O ID do Discord deste perfil é ${esc(d.discord || 'nenhum')}; ele precisa ser o mesmo da sua conta no Discord.`)
    ];
    const membros = d.membros ? `<details class="diag-membros"><summary>Jogadores aprovados (${d.membros.length})</summary><ul>${d.membros.map(m =>
        `<li class="${m.tem_dados ? 'ok' : 'falha'}"><span class="diag-i">${m.tem_dados ? '✓' : '✗'}</span><span><b>${esc(m.nome)}</b><small>${m.discord_id ? 'Discord ID ' + esc(m.discord_id) : 'sem Discord ID no perfil'}${m.tem_dados ? '' : ' · sem dados do bot'}</small></span></li>`).join('')}</ul></details>` : '';
    return `<section class="diag papel"><h2>Estado da ligação com o bot</h2><ul class="diag-lista">${itens.join('')}</ul>${membros}</section>`;
}

Object.assign(ACOES_EDITOR, {
    async 'pj-editar'(el) {
        const id = el.dataset.id, priv = await API.botPersonagemPriv(id) || {}, f = priv.ficha || {};
        const campo = (k, t, n, l) => `<label>${t}<textarea id="pj-${k}" maxlength="${n}" rows="${l}">${esc(f[k] || '')}</textarea></label>`;
        abrirModal(`<h2>Editar ficha</h2>${campo('aparencia', 'Aparência', 500, 3)}${campo('personalidade', 'Personalidade', 400, 3)}${campo('historia', 'História', 1000, 5)}${campo('objetivo', 'Objetivo', 300, 2)}
            <label>Diário<textarea id="pj-diario" maxlength="3000" rows="5">${esc(priv.diario || '')}</textarea></label>
            <p class="dica">Vale no Discord também. No Discord pode levar até um minuto para refletir.</p>
            <div class="modal-acoes"><button class="btn" data-acao="fechar-modal">Cancelar</button><button class="btn btn-primario" data-acao="pj-salvar" data-id="${esc(id)}">Salvar</button></div>`);
    },
    async 'pj-salvar'(el) {
        const v = {}; ['aparencia', 'personalidade', 'historia', 'objetivo', 'diario'].forEach(k => v[k] = $('#pj-' + k).value);
        el.disabled = true; toast('Falando com o bot…');
        try { const r = await API.editarPersonagem(el.dataset.id, v); fecharModal(); toast(r.resultado || 'Salvo'); } catch (e) { el.disabled = false; throw e; }
        await rotear(true);
    },
});
