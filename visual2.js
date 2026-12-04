/* =====================================================
   VISUAL 2 — ícones SVG, sons, ilustrações, conquistas em vitrine, linha do tempo
   Carregado depois do app.js.
   ===================================================== */

/* ---------- Ícones SVG no lugar dos emojis ---------- */
const IC_C = (cx, cy, r) => `<circle cx="${cx}" cy="${cy}" r="${r}"/>`;
const IC = {
    '⚔️': 'M14.5 17.5 3 6V3h3l11.5 11.5M13 19l6-6M16 16l4 4M19 21l2-2M14.5 6.5 18 3h3v3l-3.5 3.5M5 14l4 4M7 17l-3 3M3 19l2 2',
    '💰': IC_C(12, 12, 9) + '<path d="M14.5 9.5C14 8.5 13 8 12 8c-1.5 0-2.5.9-2.5 2s1 1.6 2.5 2 2.5.9 2.5 2-1 2-2.5 2c-1 0-2-.5-2.5-1.5M12 6v2M12 16v2"/>',
    '❤️': 'M12 21s-8-5.3-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 10c0 5.7-8 11-8 11z',
    '⭐': 'M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z',
    '🛡️': 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z',
    '👑': 'M3 8l4 4 5-7 5 7 4-4-2 11H5z',
    '🎒': 'M8 7V5a4 4 0 0 1 8 0v2M6 7h12a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2zM9 14h6',
    '🔮': IC_C(12, 11, 7) + '<path d="M8 20h8M9 8a4 4 0 0 1 3-2"/>',
    '📖': 'M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM4 5v16M8 7h7',
    '📜': 'M8 4h11v13a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3v-1h11v1M8 4a3 3 0 0 0-3 3v9M10 8h6M10 12h6',
    '⚒️': 'm15 12-8.5 8.5a2.12 2.12 0 0 1-3-3L12 9M17.64 15 22 10.64M20.91 11.7l-1.25-1.25c-.6-.6-.93-1.4-.93-2.25v-.86L16 4.6a5.56 5.56 0 0 0-3.94-1.64H9l.92.82A6.18 6.18 0 0 1 12 8.4v1.56l2 2h2.47l2.26 1.91',
    '⛏️': 'M5 21 13 11M4 10c2-5 8-7 16-6 1 8-1 14-6 16M13 11l-3-3',
    '🏆': 'M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0zM7 6H4v2a3 3 0 0 0 3 3M17 6h3v2a3 3 0 0 1-3 3',
    '🎖️': IC_C(12, 15, 5) + '<path d="M8 3l4 7 4-7"/>',
    '🌿': 'M5 19C5 9 11 4 20 4c0 9-5 15-15 15zM5 19l8-8',
    '🏹': 'M5 3c10 0 16 6 16 16M5 3l16 16M21 3l-9 9M21 3v5M21 3h-5',
    '🎣': 'M12 3v11a4 4 0 0 1-8 0v-1M4 13l-2-2M4 13l2-2',
    '✉️': 'M3 6h18v12H3zM3 7l9 6 9-6',
    '✏️': 'M4 20l1-5L16 4l4 4L9 19zM14 6l4 4',
    '📅': 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4',
    '🔒': 'M6 11h12v9H6zM8 11V8a4 4 0 0 1 8 0v3',
    '🪓': 'M14 4c4 0 7 3 7 6l-6 2zM13 11 4 21',
    '🧪': 'M9 3h6M10 3v6l-5 9a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-9V3M8 15h8',
    '⚗️': 'M9 3h6M10 3v6l-5 9a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-9V3M8 15h8',
    '💍': IC_C(12, 15, 6) + '<path d="M9 5l3-3 3 3-3 3z"/>',
    '🍲': 'M4 11h16v3a6 6 0 0 1-6 6h-4a6 6 0 0 1-6-6zM3 11h18M8 7c0-1 1-1 1-2M12 7c0-1 1-1 1-2',
    '✒️': 'M12 20l-7-2 3-9 5-5 6 6-5 5zM12 20v-6M8 9l4 4',
    '🎲': 'M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM8 8h.01M16 8h.01M12 12h.01M8 16h.01M16 16h.01',
    '🔹': 'M12 3l7 9-7 9-7-9z',
    '🛍️': 'M5 8h14l-1 12H6zM9 8a3 3 0 0 1 6 0',
    '✅': 'M4 12l5 5L20 6',
    '🧰': 'M3 9h18v11H3zM8 9V6h8v3M3 14h18'
};
const IC_RE = new RegExp('(' + Object.keys(IC).map(k => k.replace('️', '')).join('|') + ')️?', 'g');
const IC_SKIP = new Set(['INPUT', 'TEXTAREA', 'SELECT', 'OPTION', 'SCRIPT', 'STYLE', 'TITLE', 'SVG', 'CANVAS', 'CODE']);
function icSvg(k) {
    const d = IC[k]; if (!d) return null;
    return `<span class="ic" data-e="${k}"><svg viewBox="0 0 24 24" width="1.1em" height="1.1em" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d.startsWith('<') ? d : `<path d="${d}"/>`}</svg><span class="sr">${k}</span></span>`;
}
let _icBusy = false;
function icAplicar(raiz) {
    if (_icBusy || !raiz) return; _icBusy = true;
    try {
        const w = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT, { acceptNode(n) {
            if (!n.nodeValue || n.nodeValue.length > 4000) return NodeFilter.FILTER_REJECT;
            IC_RE.lastIndex = 0; if (!IC_RE.test(n.nodeValue)) return NodeFilter.FILTER_REJECT;
            for (let p = n.parentNode; p && p !== raiz.parentNode; p = p.parentNode) {
                if (p.nodeType === 1 && (IC_SKIP.has(p.tagName.toUpperCase()) || p.classList.contains('ic') || p.classList.contains('no-ic') || p.isContentEditable)) return NodeFilter.FILTER_REJECT;
            }
            return NodeFilter.FILTER_ACCEPT;
        } });
        const nos = []; while (w.nextNode()) nos.push(w.currentNode);
        nos.forEach(n => {
            const tmp = document.createElement('span');
            tmp.innerHTML = esc(n.nodeValue).replace(IC_RE, (m, k) => { const key = Object.keys(IC).find(x => x.replace('️', '') === k); return (key && icSvg(key)) || m; });
            const f = document.createDocumentFragment(); while (tmp.firstChild) f.appendChild(tmp.firstChild);
            n.parentNode.replaceChild(f, n);
        });
    } catch (e) { }
    _icBusy = false;
}
(function () {
    let t = 0;
    const agenda = () => { clearTimeout(t); t = setTimeout(() => icAplicar(document.body), 40); };
    new MutationObserver(agenda).observe(document.body, { childList: true, subtree: true, characterData: true });
    agenda();
})();

/* ---------- Sons (desligados por padrão) ---------- */
const SOM = { ctx: null, on: (() => { try { return localStorage.getItem('verden_som') === '1'; } catch (e) { return false; } })() };
function somCtx() { if (!SOM.ctx) { try { SOM.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { } } if (SOM.ctx && SOM.ctx.state === 'suspended') SOM.ctx.resume(); return SOM.ctx; }
function somTom(f, dur, tipo, vol, atraso, f2) {
    const c = somCtx(); if (!c) return; const t0 = c.currentTime + (atraso || 0), o = c.createOscillator(), g = c.createGain();
    o.type = tipo || 'sine'; o.frequency.setValueAtTime(f, t0); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol || 0.08, t0 + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g).connect(c.destination); o.start(t0); o.stop(t0 + dur + 0.02);
}
function tocar(nome) {
    if (!SOM.on) return;
    try {
        if (nome === 'ok') { somTom(660, .09, 'sine', .07); somTom(880, .12, 'sine', .07, .08); }
        else if (nome === 'erro') somTom(220, .2, 'square', .05, 0, 150);
        else if (nome === 'moeda') { somTom(1318, .07, 'triangle', .07); somTom(1760, .16, 'triangle', .07, .06); }
        else if (nome === 'dado') for (let i = 0; i < 6; i++) somTom(180 + Math.random() * 260, .05, 'square', .035, i * .06);
        else if (nome === 'nivel') [523, 659, 784, 1047].forEach((f, i) => somTom(f, .22, 'triangle', .08, i * .12));
        else if (nome === 'pagina') somTom(300, .12, 'sine', .025, 0, 120);
    } catch (e) { }
}
(function () {
    const _t = toast;
    toast = function (msg, erro) { _t(msg, erro); tocar(erro ? 'erro' : /M[øo]nters|compr|vend|pag|sac|depos/i.test(String(msg)) ? 'moeda' : 'ok'); };
    if (typeof confete === 'function') { const _c = confete; confete = function (c) { tocar('nivel'); return _c(c); }; }
    document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-acao="rolar-dado"],[data-acao="rolar-formula"],[data-acao^="rolar-"]'); if (b) tocar('dado'); }, true);
    window.addEventListener('hashchange', () => tocar('pagina'));
})();
Object.assign(ACOES_EDITOR, {
    'som-toggle'() { SOM.on = !SOM.on; try { localStorage.setItem('verden_som', SOM.on ? '1' : '0'); } catch (e) { } const b = document.querySelector('[data-acao="som-toggle"]'); if (b) { b.classList.toggle('btn-primario', SOM.on); b.setAttribute('aria-pressed', SOM.on); b.textContent = SOM.on ? 'Sons ligados' : 'Sons desligados'; } if (SOM.on) tocar('nivel'); },
});
(function () {
    const _v = vConfig;
    vConfig = function () { const r = _v.apply(this, arguments);
        r.html += `<section class="cfg-sec"><h2>Sons</h2><p class="dica">Dado rolando, moeda, subir de nível e virar de página. Começam desligados.</p><div class="barra-acoes"><button class="btn ${SOM.on ? 'btn-primario' : ''}" data-acao="som-toggle" aria-pressed="${SOM.on}">${SOM.on ? 'Sons ligados' : 'Sons desligados'}</button></div></section>`; return r; };
})();

/* ---------- Carregando e telas vazias com ilustração ---------- */
const ILU = {
    pergaminho: '<path d="M14 12h38v34a8 8 0 0 1-8 8H18a8 8 0 0 1-8-8v-4h28v4M14 12a8 8 0 0 0-8 8v22"/><path d="M22 24h20M22 32h20"/>',
    bau: '<path d="M8 28h48v24H8zM8 28a24 18 0 0 1 48 0M8 38h48M32 34v10"/>',
    bussola: '<circle cx="32" cy="32" r="22"/><path d="M40 24l-5 11-11 5 5-11z"/>',
    pena: '<path d="M52 8C30 10 16 26 14 44l-4 10 10-4C38 48 52 34 52 8zM14 44l22-22"/>'
};
const iluSvg = (k, cls) => `<svg class="ilu ${cls || ''}" viewBox="0 0 64 64" width="84" height="84" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ILU[k]}</svg>`;
carregando = function () { return `<div class="carregando"><div class="carga-pena">${iluSvg('pena')}</div><p>Abrindo os arquivos…</p></div>`; };
(function () {
    const escolher = t => { t = String(t).toLowerCase(); return /guilda|convite|membro/.test(t) ? 'bau' : /mapa|lugar|local|região|regiao|jogador|encontrad/.test(t) ? 'bussola' : /post|recado|mural|coment|cr[oô]nica|hist[oó]ria/.test(t) ? 'pena' : /item|invent|loja|bau|baú/.test(t) ? 'bau' : 'pergaminho'; };
    vazio = function (titulo, texto, acao) { return `<div class="vazio">${iluSvg(escolher(titulo), 'vazio-ilu')}<b>${esc(titulo)}</b>${esc(texto)}${acao ? `<div style="margin-top:14px">${acao}</div>` : ''}</div>`; };
})();

/* ---------- Conquistas: medalhas e celebração ---------- */
(function () {
    const _c = conquistasDe;
    conquistasDe = function () {
        const l = _c.apply(this, arguments), id = arguments[0];
        l.forEach(q => { const tier = q.alvo >= 100 ? 'ouro' : q.alvo >= 10 ? 'prata' : 'bronze'; if (!String(q.gl).includes('medalha')) q.gl = `<i class="medalha t-${tier}${q.ok ? '' : ' off'}">${q.gl}</i>`; });
        if (S.me && id === S.me.id) {
            try {
                const k = 'verden_conq_' + id, ok = l.filter(q => q.ok).map(q => q.nome), antes = localStorage.getItem(k);
                if (antes !== null) { const vistos = new Set(JSON.parse(antes)), novas = ok.filter(n => !vistos.has(n));
                    if (novas.length) setTimeout(() => { toast('🏆 Nova conquista: ' + novas.join(', ')); if (typeof confete === 'function') confete(); }, 600); }
                localStorage.setItem(k, JSON.stringify(ok));
            } catch (e) { }
        }
        return l;
    };
})();

/* ---------- Linha do tempo da campanha ---------- */
async function vLinhaTempo() {
    const cab = `<div class="cab-vista"><div><h1>Linha do tempo</h1><p>As sessões da campanha, do começo até a próxima.</p></div><div class="barra-acoes"><button class="btn" data-acao="baixar-ics">📅 Levar para o calendário</button>${ehMestre() ? '<a class="btn btn-primario" href="#/agenda">+ Marcar sessão</a>' : ''}</div></div>`;
    let ss = []; try { ss = await API.sessoes(); } catch (e) { }
    if (!ss.length) return { ativo: 'linha-do-tempo', estreita: true, html: cab + vazio('A história ainda não começou', ehMestre() ? 'Marque a primeira sessão na Agenda e ela aparece aqui.' : 'Quando o Mestre marcar sessões, elas aparecem aqui.') };
    const agora = Date.now(), proxima = ss.find(s => new Date(s.quando).getTime() >= agora);
    const mes = d => { const m = d.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' }); return m.charAt(0).toUpperCase() + m.slice(1); };
    let ultimo = '', n = 0;
    const itens = ss.map(s => {
        const d = new Date(s.quando), passou = d.getTime() < agora, m = mes(d); n++;
        const cabm = m !== ultimo ? `<li class="lt-mes" aria-hidden="true"><span>${esc(m)}</span></li>` : ''; ultimo = m;
        return cabm + `<li class="lt-i ${passou ? 'passou' : 'futuro'} ${proxima && proxima.id === s.id ? 'prox' : ''} ${n % 2 ? 'e' : 'd'}"><span class="lt-pino"></span>
            <article class="lt-card papel"><time datetime="${esc(s.quando)}">${d.toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: 'short' })} · ${d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</time>
            <h3>${proxima && proxima.id === s.id ? '<span class="etq">Próxima</span> ' : ''}${esc(s.titulo)}</h3><small>📍 ${esc(s.local || 'Discord')}</small>${s.descricao ? `<p>${esc(s.descricao)}</p>` : ''}
            ${s.resumo ? `<details class="lt-resumo" ${proxima && proxima.id === s.id ? '' : ''}><summary>O que aconteceu</summary><p>${esc(s.resumo).replace(/\n/g, '<br>')}</p></details>` : ''}
            ${ehMestre() && passou ? `<div class="barra-acoes"><button class="btn btn-peq" data-acao="sessao-resumo" data-id="${esc(s.id)}">📝 ${s.resumo ? 'Editar resumo' : 'Escrever resumo'}</button></div>` : ''}</article></li>`;
    }).join('');
    return { ativo: 'linha-do-tempo', html: cab + `<ol class="lt">${itens}</ol>` };
}
