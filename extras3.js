/* =====================================================
   EXTRAS 3 — selos de personagem, primeiro acesso guiado, transições entre páginas
   ===================================================== */

/* ---------- Selos de personagem ---------- */
const SELO_CORES = { ouro: ['#c9a24a', '#2a1d10'], rubi: ['#a8322d', '#fff'], safira: ['#3a62b0', '#fff'], esmeralda: ['#2f8a5a', '#fff'], ametista: ['#7a4aa8', '#fff'], prata: ['#aeb4bd', '#1d2127'] };
const seloChip = (s, mestre) => { const c = SELO_CORES[s.cor] || SELO_CORES.ouro;
    return `<span class="selo-p" style="--sc:${c[0]};--st:${c[1]}" title="${esc(s.descricao || s.nome)}"><span aria-hidden="true">${esc(s.icone)}</span>${esc(s.nome)}${mestre ? `<button class="selo-x" data-acao="selo-tirar" data-id="${esc(s.id)}" aria-label="Remover selo ${esc(s.nome)}">×</button>` : ''}</span>`; };
(function () {
    const _vp = vPerfil;
    vPerfil = async function (id) { const r = await _vp.apply(this, arguments); if (!r || !r.html) return r;
        const ss = await API.selosDe(id).catch(() => []); if (!ss.length) return r;
        r.html = r.html.replace('<p class="perfil-bio">', `<div class="selos-p" aria-label="Selos">${ss.map(s => seloChip(s, ehMestre())).join('')}</div><p class="perfil-bio">`); return r; };
    const _vc = vConcessoes;
    vConcessoes = async function () { const r = await _vc.apply(this, arguments); if (!r || !/cc-grade/.test(r.html || '')) return r;
        const ss = await API.selosDe(_ccQuem).catch(() => []);
        r.html += `<section class="papel cc-card cc-selo"><h2>🏅 Selo de personagem</h2><p class="dica">Um título da história, como "Matador do Lich". Aparece no perfil do jogador.</p>
            <div class="campo"><label for="sl-nome">Título</label><input id="sl-nome" maxlength="40" placeholder="Ex.: Herói de Norder"></div>
            <div class="campo"><label for="sl-ic">Ícone (um emoji)</label><input id="sl-ic" maxlength="4" value="🏅"></div>
            <div class="campo"><label for="sl-cor">Cor</label><select id="sl-cor">${Object.keys(SELO_CORES).map(c => `<option value="${c}">${c[0].toUpperCase() + c.slice(1)}</option>`).join('')}</select></div>
            <div class="campo"><label for="sl-desc">Motivo <small>(aparece ao passar o mouse)</small></label><input id="sl-desc" maxlength="200"></div>
            <div class="barra-acoes"><button class="btn btn-primario" data-acao="selo-dar">Entregar selo</button></div>
            ${ss.length ? `<div class="selos-p" style="margin-top:12px">${ss.map(s => seloChip(s, true)).join('')}</div>` : ''}</section>`; return r; };
})();
Object.assign(ACOES_EDITOR, {
    async 'selo-dar'(el) { const nome = $('#sl-nome').value.trim(); if (!nome) return toast('Dê um título ao selo.', true); el.disabled = true;
        try { await API.darSelo({ user_id: _ccQuem, nome, icone: $('#sl-ic').value.trim() || '🏅', cor: $('#sl-cor').value, descricao: $('#sl-desc').value.trim() }); toast('Selo entregue.'); await rotear(true); } finally { el.disabled = false; } },
    async 'selo-tirar'(el) { if (!await confirmar('Remover este selo?', 'O jogador deixa de ter esse título.', 'Remover', true)) return; await API.tirarSelo(el.dataset.id); toast('Selo removido.'); await rotear(true); },
});

/* ---------- Transições entre páginas ---------- */
let _ultimaRota = null;
(function () {
    const _p = pintar;
    pintar = function (html) { _p.apply(this, arguments);
        const h = location.hash, nova = h !== _ultimaRota; _ultimaRota = h;
        const v = document.getElementById('vista'); if (!v || !nova || /<div class="vazio"><img[^>]*><b>Carregando/.test(html)) return;
        v.classList.remove('entrando'); void v.offsetWidth; v.classList.add('entrando'); setTimeout(() => v.classList.remove('entrando'), 700); };
})();

/* ---------- Primeiro acesso guiado ---------- */
const PASSEIO = [
    { t: 'Bem-vindo a Verden', x: 'Um passeio de 1 minuto mostra onde ficam as coisas. Dá para pular quando quiser.' },
    { sel: '.rail .nav', t: 'O menu', x: 'Cada item é um grupo. Dentro dele aparecem abas no topo da página.' },
    { sel: '.rail .nav a[href*="jogador"], .rail .nav a[href*="registros"], .rail .nav a[href*="caderno"]', t: 'Seu personagem', x: 'Sua ficha, seu inventário e seu caderno de anotações ficam aqui.' },
    { sel: '.rail .nav a[href*="wiki"], .rail .nav a[href*="tomo"], .rail .nav a[href*="mapa"]', t: 'O mundo', x: 'Enciclopédia, Tomo de raças e classes, mapa, linha do tempo e NPCs.' },
    { sel: '.rail .nav a[href*="loja"], .rail .nav a[href*="batalha"], .rail .nav a[href*="agenda"]', t: 'Jogo', x: 'Combate, agenda das sessões, contratos e guilda (a Loja fica no computador).' },
    { sel: '.rail .eu', t: 'Seu perfil', x: 'Complete o perfil com foto, banner e uma frase. É a primeira coisa que o grupo vê.', ultimo: true },
];
const tourChave = () => 'verden_tour_' + (S.me ? S.me.id : '');
function tourFeito() { try { return localStorage.getItem(tourChave()) === '1'; } catch (e) { return true; } }
function tourFechar() { try { localStorage.setItem(tourChave(), '1'); } catch (e) { } const t = document.getElementById('tour'); if (t) t.remove(); }
function tourPasso(i) {
    const lista = PASSEIO.filter(p => !p.sel || [...document.querySelectorAll(p.sel)].some(e => e.getBoundingClientRect().width > 0));
    const p = lista[i]; if (!p) return tourFechar();
    let t = document.getElementById('tour'); if (!t) { t = document.createElement('div'); t.id = 'tour'; t.setAttribute('role', 'dialog'); t.setAttribute('aria-label', 'Passeio guiado'); document.body.appendChild(t); }
    const el = p.sel ? [...document.querySelectorAll(p.sel)].find(e => e.getBoundingClientRect().width > 0) : null, r = el ? el.getBoundingClientRect() : null, ult = i === lista.length - 1;
    t.innerHTML = `${r ? `<div class="tour-foco" style="top:${r.top - 6}px;left:${r.left - 6}px;width:${r.width + 12}px;height:${r.height + 12}px"></div>` : '<div class="tour-fundo"></div>'}
        <div class="tour-caixa" style="${r ? '' : 'top:50%;left:50%;transform:translate(-50%,-50%)'}"><h3>${esc(p.t)}</h3><p>${esc(p.x)}</p>
        <div class="tour-acoes"><button class="btn btn-peq" data-tour="pular">Pular</button><span class="dica">${i + 1} de ${lista.length}</span>
        <button class="btn btn-peq btn-primario" data-tour="${ult ? 'fim' : 'prox'}" data-i="${i + 1}">${ult ? 'Ir ao meu perfil' : 'Próximo'}</button></div></div>`;
    if (r) { const c = t.querySelector('.tour-caixa'), w = Math.min(300, innerWidth - 24); c.style.width = w + 'px';
        const noFundo = r.top > innerHeight / 2; c.style.left = Math.max(12, Math.min(innerWidth - w - 12, r.left)) + 'px';
        if (noFundo) c.style.bottom = (innerHeight - r.top + 14) + 'px'; else c.style.top = (r.bottom + 14) + 'px'; }
}
document.addEventListener('click', ev => { const b = ev.target.closest && ev.target.closest('[data-tour]'); if (!b) return;
    const k = b.dataset.tour; if (k === 'pular') return tourFechar(); if (k === 'fim') { tourFechar(); if (S.me) location.hash = '#/perfil/' + S.me.id; return; } tourPasso(+b.dataset.i); });
document.addEventListener('keydown', ev => { if (ev.key === 'Escape' && document.getElementById('tour')) tourFechar(); });
function tourIniciar(forcar) { if (forcar) { try { localStorage.removeItem(tourChave()); } catch (e) { } } if (!S.me || !S.me.aprovado || document.getElementById('tour') || tourFeito()) return; tourPasso(0); }
(function () {
    const _p = pintar;
    pintar = function () { _p.apply(this, arguments); if (S.me && S.me.aprovado && !tourFeito() && !(navigator.webdriver && !localStorage.getItem('verden_tour_teste'))) setTimeout(() => tourIniciar(), 700); };
})();
Object.assign(ACOES_EDITOR, { 'tour-rever'() { location.hash = '#/'; setTimeout(() => tourIniciar(true), 400); } });
(function () {
    const _v = vConfig; vConfig = function () { const r = _v.apply(this, arguments);
        r.html += '<section class="cfg-sec"><h2>Passeio guiado</h2><p class="dica">Rever o passeio de boas-vindas que mostra onde ficam as coisas.</p><div class="barra-acoes"><button class="btn" data-acao="tour-rever">Rever o passeio</button></div></section>'; return r; };
})();
