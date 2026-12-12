/* =====================================================
   EXTRAS 7 — tema próprio, capa viva (hora do dia), clima de Verden (partículas),
   ficha como livro
   ===================================================== */

/* ---------- Tema próprio ---------- */
const TP_PADRAO = { fundo: '#14100c', painel: '#241c15', texto: '#efe4cc', destaque: '#c9a24a', papel: '#e8dbbc', fonte: 'Georgia, serif', textura: 'ruido' };
const TP_FONTES = [['Georgia, serif', 'Georgia (clássica)'], ["'Palatino Linotype', Palatino, serif", 'Palatino'], ['system-ui, sans-serif', 'Moderna (sistema)'], ["'Trebuchet MS', sans-serif", 'Trebuchet'], ["'Courier New', monospace", 'Máquina de escrever']];
const tpLer = () => { try { return Object.assign({}, TP_PADRAO, JSON.parse(localStorage.getItem('verden_tema_meu') || '{}')); } catch (e) { return Object.assign({}, TP_PADRAO); } };
const hexOk = s => /^#[0-9a-f]{6}$/i.test(String(s || ''));
const h2r = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const r2h = r => '#' + r.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
const mixc = (a, b, t) => { const x = h2r(a), y = h2r(b); return r2h(x.map((v, i) => v + (y[i] - v) * t)); };
const lumi = h => { const [r, g, b] = h2r(h).map(v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }); return .2126 * r + .7152 * g + .0722 * b; };
const VARS_TP = ['--noite', '--tinta', '--tinta-2', '--linha', '--claro', '--claro-2', '--latao', '--latao-2', '--papel', '--papel-2', '--letra', '--letra-2', '--painel', '--campo', '--f-texto', '--f-titulo', '--ruido'];
function tpAplicar() {
    const h = document.documentElement; if (h.dataset.tema !== 'meu') { VARS_TP.forEach(v => h.style.removeProperty(v)); h.classList.remove('tema-meu-claro'); return; }
    const t = tpLer(); if (!['fundo', 'painel', 'texto', 'destaque', 'papel'].every(k => hexOk(t[k]))) return; const claro = lumi(t.fundo) > .45, s = (k, v) => h.style.setProperty(k, v);
    s('--noite', t.fundo); s('--tinta', t.painel); s('--tinta-2', mixc(t.painel, claro ? '#000000' : '#ffffff', .08)); s('--linha', mixc(t.painel, t.texto, .28)); s('--claro', t.texto); s('--claro-2', mixc(t.texto, t.fundo, .3));
    s('--latao', t.destaque); s('--latao-2', mixc(t.destaque, '#ffffff', .25)); s('--papel', t.papel); s('--papel-2', mixc(t.papel, '#000000', .06));
    const escuro = lumi(t.papel) > .4; s('--letra', escuro ? '#1d1710' : '#f4ead2'); s('--letra-2', escuro ? '#4a3c28' : '#cdbf9f');
    s('--painel', hexA(t.painel, .8)); s('--campo', mixc(t.fundo, claro ? '#ffffff' : '#000000', .35)); s('--f-texto', t.fonte); s('--f-titulo', t.fonte);
    if (t.textura === 'nenhuma') s('--ruido', 'none'); else if (t.textura === 'linhas') s('--ruido', "repeating-linear-gradient(0deg, rgba(255,255,255,.035) 0 1px, transparent 1px 4px)"); else h.style.removeProperty('--ruido');
    h.style.colorScheme = claro ? 'light' : 'dark';
}
const hexA = (h, a) => { const [r, g, b] = h2r(h); return `rgba(${r},${g},${b},${a})`; };
VIS_OPCOES.tema.push(['meu', 'Meu tema', 'Cores, fonte e textura escolhidas por você.', [tpLer().fundo, tpLer().painel, tpLer().texto]]);
new MutationObserver(tpAplicar).observe(document.documentElement, { attributes: true, attributeFilter: ['data-tema'] }); tpAplicar();
function tpForm(t) {
    const cor = (k, n) => `<label class="tp-cor">${n}<input type="color" id="tp-${k}" value="${esc(t[k])}"></label>`;
    return `<div class="tp-grade">${cor('fundo', 'Fundo')}${cor('painel', 'Painéis')}${cor('texto', 'Texto')}${cor('destaque', 'Destaque')}${cor('papel', 'Papel (posts e fichas)')}</div>
        <div class="campo"><label for="tp-fonte">Fonte</label><select id="tp-fonte">${TP_FONTES.map(([v, n]) => `<option value="${esc(v)}" ${t.fonte === v ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select></div>
        <div class="campo"><label for="tp-textura">Textura</label><select id="tp-textura">${[['ruido', 'Papel (padrão)'], ['linhas', 'Linhas finas'], ['nenhuma', 'Lisa']].map(([v, n]) => `<option value="${v}" ${t.textura === v ? 'selected' : ''}>${n}</option>`).join('')}</select></div>`;
}
const tpLerForm = () => ({ fundo: $('#tp-fundo').value, painel: $('#tp-painel').value, texto: $('#tp-texto').value, destaque: $('#tp-destaque').value, papel: $('#tp-papel').value, fonte: $('#tp-fonte').value, textura: $('#tp-textura').value });
Object.assign(ACOES_EDITOR, {
    'tp-aplicar'() { try { localStorage.setItem('verden_tema_meu', JSON.stringify(tpLerForm())); } catch (e) { } visSalvar({ tema: 'meu' }); tpAplicar(); toast('Meu tema aplicado.'); rotear(true); },
    async 'tp-copiar'() { const c = 'VERDEN-TEMA:' + btoa(unescape(encodeURIComponent(JSON.stringify(tpLerForm())))); try { await navigator.clipboard.writeText(c); toast('Código copiado. Cole no Discord para compartilhar.'); } catch (e) { prompt('Copie o código:', c); } },
    'tp-importar'() { const c = ($('#tp-codigo').value || '').trim(); if (!c.startsWith('VERDEN-TEMA:')) return toast('Código inválido. Ele começa com VERDEN-TEMA:', true);
        try { const t = JSON.parse(decodeURIComponent(escape(atob(c.slice(12))))); if (!['fundo', 'painel', 'texto', 'destaque', 'papel'].every(k => hexOk(t[k]))) throw 0; t.fonte = TP_FONTES.some(f => f[0] === t.fonte) ? t.fonte : TP_PADRAO.fonte; t.textura = ['ruido', 'linhas', 'nenhuma'].includes(t.textura) ? t.textura : 'ruido'; localStorage.setItem('verden_tema_meu', JSON.stringify(t)); visSalvar({ tema: 'meu' }); tpAplicar(); toast('Tema importado e aplicado.'); rotear(true); }
        catch (e) { toast('Código inválido ou corrompido.', true); } },
});

/* ---------- Capa viva (hora do dia) e clima de Verden ---------- */
const CLIMAS = { nenhum: ['Sem clima', '·'], inverno: ['Inverno', '❄️', 'rgba(150,190,255,.20)'], outono: ['Outono', '🍂', 'rgba(220,130,50,.18)'], primavera: ['Primavera', '🌸', 'rgba(240,150,190,.16)'], guerra: ['Guerra', '⚔️', 'rgba(170,30,30,.24)'], festival: ['Festival', '🎪', 'rgba(255,200,70,.18)'], tempestade: ['Tempestade', '⛈️', 'rgba(60,80,120,.30)'], chuva: ['Chuva', '🌧️', 'rgba(90,120,170,.22)'], neblina: ['Neblina', '🌫️', 'rgba(200,205,215,.22)'], verao: ['Verão', '☀️', 'rgba(255,190,60,.18)'] };
let _clima = 'nenhum', _climaT = 0;
function fasaDia() { const h = new Date().getHours(); return h >= 5 && h < 8 ? 'amanhecer' : h >= 8 && h < 17 ? 'dia' : h >= 17 && h < 19 ? 'entardecer' : 'noite'; }
function capaMontar() {
    let c = document.getElementById('capa-viva'); if (!c) { c = document.createElement('div'); c.id = 'capa-viva'; c.setAttribute('aria-hidden', 'true'); document.body.insertBefore(c, document.body.firstChild); }
    c.dataset.fase = fasaDia(); let t = document.getElementById('clima-tint'); if (!t) { t = document.createElement('div'); t.id = 'clima-tint'; t.setAttribute('aria-hidden', 'true'); document.body.insertBefore(t, document.body.firstChild); }
    t.style.background = _clima !== 'nenhum' ? `radial-gradient(120% 90% at 50% 0%, ${CLIMAS[_clima][2]}, transparent 70%)` : 'none'; document.documentElement.dataset.clima = _clima;
    let f = document.getElementById('clima-fx'); if (!f) { f = document.createElement('canvas'); f.id = 'clima-fx'; f.setAttribute('aria-hidden', 'true'); document.body.appendChild(f); }
}
const reduzido = () => document.documentElement.dataset.mov === 'reduzido' || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
const CLX = { rodando: false, ps: [], tipo: null };
function fxIniciar() {
    const cv = document.getElementById('clima-fx'); if (!cv) return; const tipo = _clima; if (CLX.tipo === tipo && CLX.rodando) return; CLX.tipo = tipo; CLX.ps = [];
    if (tipo === 'nenhum' || reduzido()) { CLX.rodando = false; const x = cv.getContext('2d'); x.clearRect(0, 0, cv.width, cv.height); return; }
    const W = cv.width = innerWidth, H = cv.height = innerHeight, n = innerWidth < 700 ? 28 : 55, x = cv.getContext('2d'), cores = { festival: ['#e8c872', '#d9695f', '#7aa2f0', '#7cc29a', '#d890d8'], outono: ['#c9742a', '#a8501f', '#d9a02e'], primavera: ['#f2a7c3', '#f7c6d6', '#c8e6a0'], guerra: ['#ff7a2f', '#ffb347', '#9a9a9a'], inverno: ['#ffffff', '#dbe9ff'], tempestade: ['#aac4ff'], chuva: ['#aac4ff'], verao: ['#ffd36b', '#ffb347', '#fff1b0'] }[tipo];
    for (let i = 0; i < n; i++) CLX.ps.push({ x: Math.random() * W, y: Math.random() * H, r: 1 + Math.random() * 3, v: .4 + Math.random() * 1.2, a: Math.random() * 6.28, c: cores[i % cores.length] });
    CLX.rodando = true; let ult = 0;
    const quadro = ts => { if (!CLX.rodando || CLX.tipo !== tipo) return; if (document.hidden || ts - ult < 33) return requestAnimationFrame(quadro); ult = ts; x.clearRect(0, 0, cv.width, cv.height);
        CLX.ps.forEach(p => { p.a += .02;
            if (tipo === 'tempestade' || tipo === 'chuva') { p.y += p.v * (tipo === 'chuva' ? 6 : 9); p.x -= tipo === 'chuva' ? 0.8 : 2.2; x.strokeStyle = 'rgba(170,196,255,.35)'; x.lineWidth = 1; x.beginPath(); x.moveTo(p.x, p.y); x.lineTo(p.x + 3, p.y - 14); x.stroke(); }
            else if (tipo === 'guerra' || tipo === 'verao') { p.y -= p.v * .8; p.x += Math.sin(p.a) * .6; x.fillStyle = p.c; x.globalAlpha = .75; x.beginPath(); x.arc(p.x, p.y, p.r * .7, 0, 6.28); x.fill(); x.globalAlpha = 1; }
            else if (tipo === 'festival') { p.y += p.v * 1.3; p.x += Math.sin(p.a) * .8; x.save(); x.translate(p.x, p.y); x.rotate(p.a); x.fillStyle = p.c; x.fillRect(-p.r, -p.r / 2, p.r * 2.4, p.r); x.restore(); }
            else if (tipo === 'inverno') { p.y += p.v * .8; p.x += Math.sin(p.a) * .5; x.fillStyle = p.c; x.globalAlpha = .85; x.beginPath(); x.arc(p.x, p.y, p.r, 0, 6.28); x.fill(); x.globalAlpha = 1; }
            else { p.y += p.v; p.x += Math.sin(p.a) * 1.1; x.save(); x.translate(p.x, p.y); x.rotate(p.a); x.fillStyle = p.c; x.globalAlpha = .8; x.beginPath(); x.ellipse(0, 0, p.r * 1.8, p.r, 0, 0, 6.28); x.fill(); x.restore(); x.globalAlpha = 1; }
            if (p.y > H + 20) { p.y = -10; p.x = Math.random() * W; } if (p.y < -20) { p.y = H + 10; p.x = Math.random() * W; } if (p.x < -20) p.x = W + 10; if (p.x > W + 20) p.x = -10; });
        requestAnimationFrame(quadro); };
    requestAnimationFrame(quadro);
}
async function climaAtualizar() { if (Date.now() - _climaT < 30000) return; _climaT = Date.now(); try { const c = await API.clima(); if (CLIMAS[c] && c !== _clima) { _clima = c; capaMontar(); CLX.rodando = false; fxIniciar(); } } catch (e) { } }
(function () { const _p = pintar; pintar = function () { _p.apply(this, arguments); capaMontar(); climaAtualizar(); fxIniciar(); }; })();
window.addEventListener('resize', () => { if (CLX.rodando) { CLX.rodando = false; fxIniciar(); } });
new MutationObserver(() => { CLX.rodando = false; fxIniciar(); }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-mov'] });
setInterval(capaMontar, 300000);
Object.assign(ACOES_EDITOR, { async 'clima-set'(el) { await API.salvarClima(el.dataset.c); _climaT = 0; _clima = el.dataset.c; capaMontar(); CLX.rodando = false; fxIniciar(); toast('Clima de Verden: ' + CLIMAS[el.dataset.c][0] + '. Todos veem em até 30 segundos.'); await rotear(true); } });
(function () {
    const _v = vPainelMestre; vPainelMestre = async function () { const r = await _v.apply(this, arguments); if (!r || !r.html || !ehMestre()) return r; const atual = await API.clima().catch(() => 'nenhum');
        r.html += `<section class="papel pm-clima" style="padding:14px;margin-top:16px"><h2>Clima de Verden</h2><p class="dica">Muda o fundo e os efeitos do site para todos os jogadores.</p><div class="barra-acoes">${Object.entries(CLIMAS).map(([k, c]) => `<button class="btn ${atual === k ? 'btn-primario' : ''}" data-acao="clima-set" data-c="${k}" aria-pressed="${atual === k}">${c[1]} ${esc(c[0])}</button>`).join('')}</div></section>`; return r; }; })();

/* ---------- Configurações: tema próprio ---------- */
(function () {
    const _v = vConfig; vConfig = async function () { const r = await _v.apply(this, arguments), t = tpLer();
        r.html += `<section class="cfg-sec" id="cfg-meu"><h2>Meu tema</h2><p class="dica">Monte o seu: escolha as cores, a fonte e a textura. Depois escolha "Meu tema" na lista de temas, ou toque em Aplicar.</p>${tpForm(t)}
            <div class="barra-acoes"><button class="btn btn-primario" data-acao="tp-aplicar">Aplicar</button><button class="btn" data-acao="tp-copiar">Copiar código para compartilhar</button></div>
            <div class="campo"><label for="tp-codigo">Tem um código de tema de outra pessoa?</label><input id="tp-codigo" placeholder="VERDEN-TEMA:…"></div><div class="barra-acoes"><button class="btn" data-acao="tp-importar">Importar código</button></div></section>`; return r; }; })();

/* ---------- Ficha como livro ---------- */
const livroOn = () => { try { const v = localStorage.getItem('verden_ficha_livro'); return v === null ? innerWidth > 700 : v === '1'; } catch (e) { return false; } };
function livroMontar() {
    const art = document.querySelector('#vista article.ficha'); if (!art || art.dataset.livro) return; art.dataset.livro = '1'; if (!livroOn()) { livroBotao(art, false); return; }
    const filhos = [...art.children], paginas = [[]]; let tam = 0;
    filhos.forEach(f => { const grande = f.classList.contains('secao-ficha'), t = (f.innerText || '').length; if (f.classList.contains('ficha-topo') || paginas[0].length === 0) { paginas[0].push(f); tam += t; return; }
        if (paginas.length === 1 && !grande) { paginas[0].push(f); return; } const ult = paginas[paginas.length - 1]; if (paginas.length > 1 && tam + t < 1400 && !(ult.length > 2)) { ult.push(f); tam += t; } else { paginas.push([f]); tam = t; } });
    if (paginas.length < 2) { livroBotao(art, false); return; }
    art.classList.add('livro'); art.innerHTML = ''; paginas.forEach((p, i) => { const d = document.createElement('div'); d.className = 'pagina'; d.hidden = i !== 0; p.forEach(f => d.appendChild(f)); const n = document.createElement('div'); n.className = 'pag-num'; n.textContent = '— ' + (i + 1) + ' —'; d.appendChild(n); art.appendChild(d); });
    const nav = document.createElement('div'); nav.className = 'livro-nav'; nav.innerHTML = `<button class="btn" data-livro="-1" aria-label="Página anterior">‹ Anterior</button><span class="livro-pos">1 / ${paginas.length}</span><button class="btn" data-livro="1" aria-label="Próxima página">Próxima ›</button><button class="btn btn-peq" data-livro="lista">Ver como lista</button>`; art.after(nav); art.dataset.pag = '0';
}
function livroBotao(art, aberto) { if (document.querySelector('.livro-nav')) return; const nav = document.createElement('div'); nav.className = 'livro-nav'; nav.innerHTML = '<button class="btn btn-peq" data-livro="livro">Ver como livro</button>'; art.after(nav); }
function livroIr(d) { const art = document.querySelector('#vista article.ficha.livro'); if (!art) return; const ps = [...art.querySelectorAll('.pagina')], i = +art.dataset.pag, j = Math.max(0, Math.min(ps.length - 1, i + d)); if (j === i) return;
    ps[i].hidden = true; ps[j].hidden = false; art.dataset.pag = String(j); ps[j].classList.remove('virando-d', 'virando-e'); void ps[j].offsetWidth; ps[j].classList.add(d > 0 ? 'virando-d' : 'virando-e'); const pos = document.querySelector('.livro-pos'); if (pos) pos.textContent = (j + 1) + ' / ' + ps.length; art.scrollIntoView({ block: 'nearest', behavior: reduzido() ? 'auto' : 'smooth' }); }
document.addEventListener('click', ev => { const b = ev.target.closest && ev.target.closest('[data-livro]'); if (!b) return; const k = b.dataset.livro;
    if (k === 'lista' || k === 'livro') { try { localStorage.setItem('verden_ficha_livro', k === 'livro' ? '1' : '0'); } catch (e) { } rotear(true); } else livroIr(+k); });
document.addEventListener('keydown', ev => { if (!document.querySelector('#vista article.ficha.livro') || /INPUT|TEXTAREA|SELECT/.test((ev.target || {}).tagName || '') || document.getElementById('lb2') && !document.getElementById('lb2').hidden) return; if (ev.key === 'ArrowRight') livroIr(1); else if (ev.key === 'ArrowLeft') livroIr(-1); });
(function () { const _p = pintar; pintar = function () { _p.apply(this, arguments); setTimeout(() => { try { livroMontar(); } catch (e) { } }, 90); }; })();

/* ---------- Estação do ano (Atlas) ---------- */
const ESTACOES = { auto: ['Automática', '🔄'], primavera: ['Primavera', '🌱'], verao: ['Verão', '☀️'], outono: ['Outono', '🍂'], inverno: ['Inverno', '❄️'] };
Object.assign(ACOES_EDITOR, { async 'estacao-set'(el) { await API.salvarEstacao(el.dataset.e); toast('Estação de Verden: ' + ESTACOES[el.dataset.e][0] + '. O Atlas mostra a mudança na próxima abertura.'); await rotear(true); } });
(function () {
    const _v = vPainelMestre; vPainelMestre = async function () { const r = await _v.apply(this, arguments); if (!r || !r.html || !ehMestre()) return r; const atual = await API.estacao().catch(() => 'auto');
        r.html += `<section class="papel pm-estacao" style="padding:14px;margin-top:16px"><h2>Estação do ano</h2><p class="dica">Muda a paisagem do Atlas (neve, folhas de outono, verde de primavera e verão) para todos os jogadores.</p><div class="barra-acoes">${Object.entries(ESTACOES).map(([k, c]) => `<button class="btn ${atual === k ? 'btn-primario' : ''}" data-acao="estacao-set" data-e="${k}" aria-pressed="${atual === k}">${c[1]} ${esc(c[0])}</button>`).join('')}</div></section>`; return r; }; })();
