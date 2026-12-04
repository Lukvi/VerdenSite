/* =====================================================
   EXTRAS 2 — diário de sessão, NPCs com revelação, calendário (.ics), música ambiente, avisos no celular
   ===================================================== */

/* ---------- Diário de sessão ---------- */
Object.assign(ACOES_EDITOR, {
    async 'sessao-resumo'(el) {
        const ss = await API.sessoes(), s = ss.find(x => x.id === el.dataset.id); if (!s) return;
        abrirModal(`<h2>Resumo: ${esc(s.titulo)}</h2><label>O que aconteceu<textarea id="sr-txt" rows="9" maxlength="4000" placeholder="Em poucas linhas: o que o grupo fez, descobriu e deixou pendente.">${esc(s.resumo || '')}</textarea></label>
            <p class="dica">Todos os jogadores leem este resumo na Linha do tempo.</p><div class="modal-acoes"><button class="btn" data-acao="fechar-modal">Cancelar</button><button class="btn btn-primario" data-acao="sessao-resumo-ok" data-id="${esc(s.id)}">Salvar resumo</button></div>`);
    },
    async 'sessao-resumo-ok'(el) { el.disabled = true; try { await API.salvarResumoSessao(el.dataset.id, $('#sr-txt').value.trim()); fecharModal(); toast('Resumo salvo.'); await rotear(true); } catch (e) { el.disabled = false; throw e; } },
});

/* ---------- Calendário (.ics) ---------- */
const icsData = d => new Date(d).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
const icsTxt = t => String(t || '').replace(/\\/g, '\\\\').replace(/;/g, '\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
async function baixarIcs() {
    const ss = (await API.sessoes()).filter(s => new Date(s.quando).getTime() > Date.now() - 864e5);
    if (!ss.length) return toast('Não há sessões marcadas para levar ao calendário.', true);
    const linhas = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Verden//Sessoes//PT', 'CALSCALE:GREGORIAN', 'X-WR-CALNAME:Sessões de Verden'];
    ss.forEach(s => { const ini = new Date(s.quando), fim = new Date(ini.getTime() + 3 * 36e5);
        linhas.push('BEGIN:VEVENT', `UID:${s.id}@verden`, `DTSTAMP:${icsData(Date.now())}`, `DTSTART:${icsData(ini)}`, `DTEND:${icsData(fim)}`, `SUMMARY:${icsTxt('Verden: ' + s.titulo)}`, `LOCATION:${icsTxt(s.local)}`, `DESCRIPTION:${icsTxt(s.descricao)}`,
            'BEGIN:VALARM', 'TRIGGER:-PT1H', 'ACTION:DISPLAY', 'DESCRIPTION:Sessão em 1 hora', 'END:VALARM', 'END:VEVENT'); });
    linhas.push('END:VCALENDAR');
    const blob = new Blob([linhas.join('\r\n')], { type: 'text/calendar' }), a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = 'sessoes-verden.ics'; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
    toast('Arquivo baixado. Abra-o para adicionar as sessões ao seu calendário.');
}
Object.assign(ACOES_EDITOR, { 'baixar-ics'() { return baixarIcs(); } });
(function () {
    const _v = vAgenda;
    vAgenda = async function () { const r = await _v.apply(this, arguments); r.html = r.html.replace('<p>As próximas sessões e quem vai.</p></div>', '<p>As próximas sessões e quem vai.</p></div><button class="btn" data-acao="baixar-ics">📅 Levar para o calendário</button>'); return r; };
})();

/* ---------- NPCs com revelação ---------- */
async function vNpcs(id) {
    const mestre = ehMestre();
    if (id) return vNpc(id);
    const lista = await API.npcs();
    const cartao = n => `<a class="npc-card carta papel" href="#/npcs/${esc(n.id)}">${urlSegura(n.retrato) ? `<div class="npc-ret" ${bg(n.retrato)}></div>` : `<div class="npc-ret npc-sem">${esc(String(n.nome).charAt(0))}</div>`}<h3>${esc(n.nome)}</h3>${n.resumo ? `<p>${esc(n.resumo)}</p>` : ''}${mestre && !n.visivel ? '<span class="etq">Oculto dos jogadores</span>' : ''}</a>`;
    return { ativo: 'npcs', html: `<div class="cab-vista"><div><h1>NPCs</h1><p>As pessoas que o grupo já conheceu.</p></div>${mestre ? '<button class="btn btn-primario" data-acao="npc-novo">+ Novo NPC</button>' : ''}</div>
        ${lista.length ? `<div class="grade-cards npc-grade">${lista.map(cartao).join('')}</div>` : vazio('Nenhum NPC por aqui', mestre ? 'Crie o primeiro e escolha o que cada jogador pode ver.' : 'Conforme o Mestre apresentar personagens, eles aparecem aqui.')}` };
}
async function vNpc(id) {
    const mestre = ehMestre(), r = await API.npcCompleto(id);
    if (!r) return { ativo: 'npcs', html: vazio('Esse NPC não está disponível', 'Ele pode ainda não ter sido apresentado ao grupo.', '<a class="btn" href="#/npcs">Voltar</a>') };
    const { npc: n, blocos } = r;
    const bloco = b => `<section class="npc-bloco papel ${b.revelado ? '' : 'oculto'}"><header><h3>${esc(b.titulo)}</h3>${mestre ? `<span class="etq">${b.revelado ? 'Os jogadores veem' : 'Só você vê'}</span>` : ''}</header><p>${esc(b.texto).replace(/\n/g, '<br>')}</p>
        ${mestre ? `<div class="barra-acoes"><button class="btn btn-peq ${b.revelado ? '' : 'btn-primario'}" data-acao="npc-revelar" data-id="${esc(b.id)}" data-v="${b.revelado ? 0 : 1}">${b.revelado ? 'Esconder' : 'Revelar aos jogadores'}</button><button class="btn btn-peq" data-acao="npc-bloco" data-id="${esc(b.id)}" data-npc="${esc(n.id)}">Editar</button><button class="btn btn-peq btn-perigo" data-acao="npc-bloco-apagar" data-id="${esc(b.id)}">Apagar</button></div>` : ''}</section>`;
    return { ativo: 'npcs', estreita: true, html: `<div class="cab-vista"><div><h1>${esc(n.nome)}</h1><p>${esc(n.resumo || '')}</p></div><a class="btn" href="#/npcs">Todos os NPCs</a></div>
        ${mestre ? `<div class="barra-acoes"><button class="btn btn-peq ${n.visivel ? '' : 'btn-primario'}" data-acao="npc-visivel" data-id="${esc(n.id)}" data-v="${n.visivel ? 0 : 1}">${n.visivel ? 'Esconder dos jogadores' : 'Apresentar aos jogadores'}</button><button class="btn btn-peq" data-acao="npc-editar" data-id="${esc(n.id)}">Editar dados</button><button class="btn btn-peq" data-acao="npc-bloco" data-npc="${esc(n.id)}">+ Nova informação</button><button class="btn btn-peq btn-perigo" data-acao="npc-apagar" data-id="${esc(n.id)}" data-nome="${esc(n.nome)}">Apagar NPC</button></div>` : ''}
        <div class="npc-topo ${urlSegura(n.retrato) ? 'com-ret' : ''}">${urlSegura(n.retrato) ? `<div class="npc-ret npc-grande" ${bg(n.retrato)}></div>` : ''}<div class="npc-blocos">${blocos.length ? blocos.map(bloco).join('') : `<p class="dica">${mestre ? 'Adicione informações e escolha quais os jogadores já podem ver.' : 'O grupo ainda não descobriu mais nada sobre essa pessoa.'}</p>`}</div></div>` };
}
function npcForm(n) {
    n = n || {};
    return `<label>Nome<input id="np-nome" maxlength="60" value="${esc(n.nome || '')}"></label><label>Resumo público<input id="np-res" maxlength="400" value="${esc(n.resumo || '')}" placeholder="Uma linha que os jogadores podem ler"></label>
        <label>Retrato<input type="file" id="np-arq" accept="image/*"></label><input type="hidden" id="np-ret" value="${esc(n.retrato || '')}"><p class="dica" id="np-st">${n.retrato ? 'Imagem salva.' : ''}</p>
        <label class="np-check"><input type="checkbox" id="np-vis" ${n.visivel ? 'checked' : ''}> Já apresentado aos jogadores</label>`;
}
document.addEventListener('change', async ev => {
    const t = ev.target; if (!t || t.id !== 'np-arq' || !t.files[0]) return; const st = $('#np-st'); if (st) st.textContent = 'Enviando imagem…';
    try { $('#np-ret').value = await API.enviarImagem(t.files[0], 800); if (st) st.textContent = 'Imagem enviada.'; } catch (e) { if (st) st.textContent = ''; toast(e.message, true); }
});
Object.assign(ACOES_EDITOR, {
    'npc-novo'() { abrirModal(`<h2>Novo NPC</h2>${npcForm()}<div class="modal-acoes"><button class="btn" data-acao="fechar-modal">Cancelar</button><button class="btn btn-primario" data-acao="npc-salvar">Criar</button></div>`); },
    async 'npc-editar'(el) { const r = await API.npcCompleto(el.dataset.id); abrirModal(`<h2>Editar NPC</h2>${npcForm(r.npc)}<div class="modal-acoes"><button class="btn" data-acao="fechar-modal">Cancelar</button><button class="btn btn-primario" data-acao="npc-salvar" data-id="${esc(el.dataset.id)}">Salvar</button></div>`); },
    async 'npc-salvar'(el) { const nome = $('#np-nome').value.trim(); if (!nome) return toast('Dê um nome ao NPC.', true);
        el.disabled = true; try { const n = await API.salvarNpc({ id: el.dataset.id, nome, resumo: $('#np-res').value.trim(), retrato: $('#np-ret').value, visivel: $('#np-vis').checked }); fecharModal(); if (!el.dataset.id) location.hash = '#/npcs/' + n.id; await rotear(true); } catch (e) { el.disabled = false; throw e; } },
    async 'npc-visivel'(el) { const r = await API.npcCompleto(el.dataset.id); await API.salvarNpc(Object.assign({}, r.npc, { visivel: el.dataset.v === '1' })); toast(el.dataset.v === '1' ? 'NPC apresentado aos jogadores.' : 'NPC escondido.'); await rotear(true); },
    async 'npc-apagar'(el) { if (!await confirmar('Apagar ' + el.dataset.nome + '?', 'O NPC e todas as informações dele somem.', 'Apagar', true)) return; await API.apagarNpc(el.dataset.id); location.hash = '#/npcs'; await rotear(true); },
    async 'npc-bloco'(el) {
        let b = {}; if (el.dataset.id) { const r = await API.npcCompleto(el.dataset.npc); b = r.blocos.find(x => x.id === el.dataset.id) || {}; }
        abrirModal(`<h2>${b.id ? 'Editar informação' : 'Nova informação'}</h2><label>Título<input id="nb-t" maxlength="80" value="${esc(b.titulo || '')}" placeholder="Ex.: Aparência, Segredo, Objetivo"></label><label>Texto<textarea id="nb-x" rows="6" maxlength="2000">${esc(b.texto || '')}</textarea></label>
            <label class="np-check"><input type="checkbox" id="nb-r" ${b.revelado ? 'checked' : ''}> Os jogadores já podem ver</label><div class="modal-acoes"><button class="btn" data-acao="fechar-modal">Cancelar</button><button class="btn btn-primario" data-acao="npc-bloco-ok" data-npc="${esc(el.dataset.npc)}" data-id="${esc(el.dataset.id || '')}">Salvar</button></div>`);
    },
    async 'npc-bloco-ok'(el) { const t = $('#nb-t').value.trim(); if (!t) return toast('Dê um título.', true); el.disabled = true;
        try { await API.salvarBloco({ id: el.dataset.id || undefined, npc_id: el.dataset.npc, titulo: t, texto: $('#nb-x').value.trim(), revelado: $('#nb-r').checked }); fecharModal(); await rotear(true); } catch (e) { el.disabled = false; throw e; } },
    async 'npc-revelar'(el) { const r = await API.npcCompleto(el.dataset.npc || new URLSearchParams('').get('x') || (location.hash.split('/')[2] || '')); const b = r.blocos.find(x => x.id === el.dataset.id); await API.salvarBloco({ id: b.id, npc_id: b.npc_id, titulo: b.titulo, texto: b.texto, revelado: el.dataset.v === '1' }); toast(el.dataset.v === '1' ? 'Revelado aos jogadores.' : 'Escondido.'); await rotear(true); },
    async 'npc-bloco-apagar'(el) { if (!await confirmar('Apagar esta informação?', '', 'Apagar', true)) return; await API.apagarBloco(el.dataset.id); await rotear(true); },
});

/* ---------- Música ambiente (sintetizada, sem arquivos) ---------- */
const AMB_ACORDES = {
    inicio: [110, 164.8, 220, 277.2], personagem: [146.8, 174.6, 220, 293.7], mundo: [130.8, 196, 293.7, 329.6],
    jogo: [82.4, 123.5, 164.8, 196], loja: [174.6, 220, 261.6, 392], mestre: [123.5, 185, 293.7, 440], config: [110, 164.8, 220, 277.2]
};
const AMB = { on: false, vol: 0.35, no: null, area: null };
try { AMB.on = localStorage.getItem('verden_amb') === '1'; AMB.vol = +(localStorage.getItem('verden_amb_vol') || .35); } catch (e) { }
function ambParar(no, seg) {
    if (!no) return; const c = somCtx(); if (!c) return; const t = c.currentTime;
    no.g.gain.cancelScheduledValues(t); no.g.gain.setValueAtTime(no.g.gain.value, t); no.g.gain.linearRampToValueAtTime(0.0001, t + seg);
    setTimeout(() => { try { no.os.forEach(o => o.stop()); no.lfos.forEach(o => o.stop()); no.g.disconnect(); } catch (e) { } }, seg * 1000 + 200);
}
function ambTocar(area) {
    const c = somCtx(); if (!c) return; const acorde = AMB_ACORDES[area] || AMB_ACORDES.inicio;
    ambParar(AMB.no, 3);
    const g = c.createGain(); g.gain.value = 0.0001; g.connect(c.destination);
    const os = [], lfos = [];
    acorde.forEach((f, i) => {
        [-6, 6].forEach(det => {
            const o = c.createOscillator(); o.type = i < 2 ? 'sine' : 'triangle'; o.frequency.value = f; o.detune.value = det;
            const og = c.createGain(); og.gain.value = 0.05 / (1 + i * .25);
            const l = c.createOscillator(), lg = c.createGain(); l.frequency.value = 0.05 + Math.random() * 0.1; lg.gain.value = og.gain.value * .6; l.connect(lg).connect(og.gain);
            o.connect(og).connect(g); o.start(); l.start(); os.push(o); lfos.push(l);
        });
    });
    const t = c.currentTime; g.gain.linearRampToValueAtTime(AMB.vol * 0.5, t + 4);
    AMB.no = { g, os, lfos }; AMB.area = area;
}
function ambAtualizar() {
    if (!AMB.on) { ambParar(AMB.no, 1.5); AMB.no = null; AMB.area = null; return; }
    const area = document.body.dataset.area || 'inicio'; if (AMB.no && AMB.area === area) return; ambTocar(area);
}
new MutationObserver(() => { if (AMB.on) ambAtualizar(); }).observe(document.body, { attributes: true, attributeFilter: ['data-area'] });
document.addEventListener('click', () => { if (AMB.on && !AMB.no) ambAtualizar(); }, { capture: true });
document.addEventListener('visibilitychange', () => { const c = SOM.ctx; if (!c) return; if (document.hidden) c.suspend(); else c.resume(); });
Object.assign(ACOES_EDITOR, {
    'amb-toggle'() { AMB.on = !AMB.on; try { localStorage.setItem('verden_amb', AMB.on ? '1' : '0'); } catch (e) { } const b = document.querySelector('[data-acao="amb-toggle"]'); if (b) { b.classList.toggle('btn-primario', AMB.on); b.setAttribute('aria-pressed', AMB.on); b.textContent = AMB.on ? 'Música ligada' : 'Música desligada'; } ambAtualizar(); },
});
document.addEventListener('input', ev => { if (ev.target && ev.target.id === 'amb-vol') { AMB.vol = +ev.target.value; try { localStorage.setItem('verden_amb_vol', AMB.vol); } catch (e) { } if (AMB.no) AMB.no.g.gain.value = AMB.vol * 0.5; } });
setTimeout(() => { if (AMB.on) toast('Música ambiente ligada. Toque em qualquer lugar para começar.'); }, 2500);

/* ---------- Avisos no celular (push) ---------- */
const pushOk = () => !!(CFG.VAPID_PUBLICA && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window && API.modo === 'real');
function b64u(s) { const p = '='.repeat((4 - s.length % 4) % 4), b = atob((s + p).replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from([...b].map(c => c.charCodeAt(0))); }
async function pushEstado() { try { const reg = await navigator.serviceWorker.ready; return !!(await reg.pushManager.getSubscription()); } catch (e) { return false; } }
Object.assign(ACOES_EDITOR, {
    async 'push-ativar'(el) {
        if (Notification.permission === 'denied') return toast('As notificações estão bloqueadas neste navegador. Libere nas configurações do site.', true);
        const perm = await Notification.requestPermission(); if (perm !== 'granted') return toast('Sem permissão, sem avisos. Dá para tentar de novo quando quiser.', true);
        const reg = await navigator.serviceWorker.ready; let sub = await reg.pushManager.getSubscription();
        if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64u(CFG.VAPID_PUBLICA) });
        await API.salvarPush(sub.toJSON()); toast('Avisos ligados neste aparelho.'); await rotear(true);
    },
    async 'push-desativar'() { const reg = await navigator.serviceWorker.ready, sub = await reg.pushManager.getSubscription(); if (sub) { await API.removerPush(sub.endpoint); await sub.unsubscribe(); } toast('Avisos desligados neste aparelho.'); await rotear(true); },
});
(function () {
    const _v = vConfig; vConfig = function () { const r = _v.apply(this, arguments);
        r.html += `<section class="cfg-sec"><h2>Música ambiente</h2><p class="dica">Um fundo suave que muda conforme a área do site. Gerado no próprio aparelho. Começa desligado.</p>
            <div class="barra-acoes"><button class="btn ${AMB.on ? 'btn-primario' : ''}" data-acao="amb-toggle" aria-pressed="${AMB.on}">${AMB.on ? 'Música ligada' : 'Música desligada'}</button><label class="amb-vol">Volume <input type="range" id="amb-vol" min="0.05" max="1" step="0.05" value="${AMB.vol}"></label></div></section>`;
        if (pushOk()) r.html += `<section class="cfg-sec" id="cfg-push"><h2>Avisos no celular</h2><p class="dica">Receba no aparelho os avisos do sino (convites, lances, concessões, comentários), mesmo com o site fechado. Vale só para este aparelho.</p><div class="barra-acoes" id="push-acoes"><span class="dica">Verificando…</span></div></section>`;
        return r; };
    new MutationObserver(async () => { const box = document.getElementById('push-acoes'); if (!box || box.dataset.ok) return; box.dataset.ok = '1'; const on = await pushEstado();
        box.innerHTML = on ? '<button class="btn" data-acao="push-desativar">Desligar neste aparelho</button><span class="dica">Ligado.</span>' : '<button class="btn btn-primario" data-acao="push-ativar">Ligar avisos</button>'; }).observe(document.body, { childList: true, subtree: true });
})();
