/* efeitos.js — atmosfera de Verden: fundo vivo por área, confete de conquista, conquista de nível.
   Tudo respeita "Sem animações" (html[data-mov=reduzido]) e a preferência do sistema. */
'use strict';
const FX_AREAS = {
    inicio: { cor: [201, 162, 78], tipo: 'brasa', glifo: '⚜' },
    personagem: { cor: [214, 120, 80], tipo: 'brasa', glifo: '♜' },
    mundo: { cor: [120, 170, 200], tipo: 'poeira', glifo: '❖' },
    jogo: { cor: [190, 60, 50], tipo: 'brasa', glifo: '⚔' },
    loja: { cor: [230, 190, 90], tipo: 'poeira', glifo: '⚖' },
    mestre: { cor: [170, 60, 70], tipo: 'brasa', glifo: '✦' },
    config: { cor: [160, 160, 170], tipo: 'poeira', glifo: '⚙' }
};
function fxAreaDe(hash) {
    const r = String(hash || location.hash).replace(/^#\/?/, '').split('/')[0];
    if (['registro', 'registros', 'jogador', 'visoes', 'sugestoes', 'personagem', 'personagens', 'ficha', 'caderno'].includes(r)) return 'personagem';
    if (['wiki', 'mundo', 'tomo', 'mapa', 'cronicas', 'galeria', 'sistemas', 'grimorio', 'bestiario-publico', 'guilda', 'guildas', 'comunidade', 'membros', 'linha-do-tempo', 'relacoes', 'npcs'].includes(r)) return 'mundo';
    if (['batalha', 'combate', 'agenda', 'jogatina', 'contratos', 'sessoes', 'sessao'].includes(r)) return 'jogo';
    if (['loja', 'mercado', 'banco', 'leilao'].includes(r)) return 'loja';
    if (['mestre', 'historias', 'forja', 'concessoes', 'bestiario', 'pedidos', 'painel-mestre'].includes(r)) return 'mestre';
    if (['config'].includes(r)) return 'config';
    return 'inicio';
}
const fxSemMov = () => document.documentElement.dataset.mov === 'reduzido' || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);

const FX = { cv: null, ctx: null, ps: [], area: 'inicio', raf: 0, ultimo: 0 };
function fxIniciar() {
    if (FX.cv) return;
    const cv = document.createElement('canvas'); cv.id = 'fx'; cv.setAttribute('aria-hidden', 'true'); document.body.prepend(cv);
    FX.cv = cv; FX.ctx = cv.getContext('2d');
    const ajusta = () => { FX.cv.width = innerWidth; FX.cv.height = innerHeight; };
    ajusta(); addEventListener('resize', ajusta);
    document.addEventListener('visibilitychange', fxAgenda);
    new MutationObserver(fxAgenda).observe(document.documentElement, { attributes: true, attributeFilter: ['data-mov'] });
    fxArea();
}
function fxNovaParticula(inicio) {
    const A = FX_AREAS[FX.area], brasa = A.tipo === 'brasa', w = FX.cv.width, h = FX.cv.height;
    return { x: Math.random() * w, y: inicio ? Math.random() * h : h + 10, r: brasa ? 0.8 + Math.random() * 2 : 0.6 + Math.random() * 1.6,
        vy: brasa ? -(0.25 + Math.random() * 0.7) : -(0.05 + Math.random() * 0.2), vx: (Math.random() - 0.5) * (brasa ? 0.35 : 0.15),
        a: 0.15 + Math.random() * 0.5, f: Math.random() * 6.28 };
}
function fxArea() {
    FX.area = fxAreaDe(); document.body.dataset.area = FX.area;
    const n = innerWidth < 700 ? 22 : 48;
    FX.ps = Array.from({ length: n }, () => fxNovaParticula(true));
    fxAgenda();
}
function fxAgenda() {
    cancelAnimationFrame(FX.raf); FX.raf = 0;
    if (!FX.ctx) return;
    if (fxSemMov() || document.hidden) { FX.ctx.clearRect(0, 0, FX.cv.width, FX.cv.height); return; }
    FX.raf = requestAnimationFrame(fxQuadro);
}
function fxQuadro(t) {
    FX.raf = requestAnimationFrame(fxQuadro);
    if (t - FX.ultimo < 33) return; FX.ultimo = t;
    const c = FX.ctx, [r, g, b] = FX_AREAS[FX.area].cor; c.clearRect(0, 0, FX.cv.width, FX.cv.height);
    for (let i = 0; i < FX.ps.length; i++) {
        const p = FX.ps[i]; p.y += p.vy; p.f += 0.02; p.x += p.vx + Math.sin(p.f) * 0.25;
        if (p.y < -10 || p.x < -10 || p.x > FX.cv.width + 10) { FX.ps[i] = fxNovaParticula(false); continue; }
        const pisca = 0.65 + Math.sin(p.f * 2) * 0.35;
        c.beginPath(); c.fillStyle = `rgba(${r},${g},${b},${(p.a * pisca).toFixed(3)})`; c.shadowColor = `rgba(${r},${g},${b},.8)`; c.shadowBlur = p.r * 4;
        c.arc(p.x, p.y, p.r, 0, 6.283); c.fill();
    }
}

/* Confete dourado (conquista) */
function confete(cores) {
    if (fxSemMov()) return;
    const cv = document.createElement('canvas'); cv.className = 'confete'; cv.setAttribute('aria-hidden', 'true');
    cv.width = innerWidth; cv.height = innerHeight; document.body.appendChild(cv);
    const c = cv.getContext('2d'), pal = cores || ['#e6c677', '#c9a24e', '#b03030', '#f0e2cf', '#7a2020'];
    const ps = Array.from({ length: 110 }, () => ({ x: innerWidth / 2 + (Math.random() - .5) * 120, y: innerHeight * 0.45, vx: (Math.random() - .5) * 13, vy: -6 - Math.random() * 9,
        w: 5 + Math.random() * 6, h: 3 + Math.random() * 4, r: Math.random() * 6, vr: (Math.random() - .5) * .4, c: pal[Math.floor(Math.random() * pal.length)] }));
    let f = 0;
    (function passo() {
        f++; c.clearRect(0, 0, cv.width, cv.height);
        ps.forEach(p => { p.vy += 0.32; p.vx *= 0.99; p.x += p.vx; p.y += p.vy; p.r += p.vr; c.save(); c.translate(p.x, p.y); c.rotate(p.r); c.fillStyle = p.c; c.globalAlpha = Math.max(0, 1 - f / 140); c.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); c.restore(); });
        if (f < 140) requestAnimationFrame(passo); else cv.remove();
    })();
}

/* Conquista de nível: avisa uma vez quando o nível sobe em relação à última visita */
function conquistaNivel(id, nivel) {
    try {
        const k = 'verden_nivel_visto_' + id, antes = +localStorage.getItem(k) || 0;
        localStorage.setItem(k, String(nivel));
        if (antes && nivel > antes) { confete(); toast(`✦ Você chegou ao nível ${nivel}!`); }
    } catch (e) { }
}

/* Raridade por preço (quando o item não traz uma raridade própria) */
function raridadeDe(it) {
    const r = String((it && it.raridade) || '').toLowerCase();
    if (['comum', 'raro', 'epico', 'lendario'].includes(r)) return r;
    const p = +(it && it.preco) || 0;
    return p >= 5000 ? 'lendario' : p >= 1000 ? 'epico' : p >= 250 ? 'raro' : 'comum';
}
const RARIDADE_NOME = { comum: 'Comum', raro: 'Raro', epico: 'Épico', lendario: 'Lendário' };

addEventListener('hashchange', () => { if (FX.cv) fxArea(); });
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fxIniciar); else fxIniciar();

/* ---------- Faixas editáveis pelo Mestre ---------- */
const FAIXA_AREAS = { inicio: 'Início', personagem: 'Meu personagem', mundo: 'Mundo', jogo: 'Jogo', loja: 'Loja', mestre: 'Mestre', config: 'Configurações' };
const FAIXA = { dados: null, quando: 0 };
async function faixaCarregar(força) {
    if (!força && FAIXA.dados && Date.now() - FAIXA.quando < 30000) return FAIXA.dados;
    try { FAIXA.dados = await API.faixas(); FAIXA.quando = Date.now(); } catch (e) { FAIXA.dados = FAIXA.dados || {}; }
    return FAIXA.dados;
}
async function faixaAplicar() {
    const cab = document.querySelector('.cab-vista'); if (!cab) return;
    const area = document.body.dataset.area || 'inicio', dados = await faixaCarregar();
    if (!document.body.contains(cab)) return;
    let f = dados[area]; if (f && f.ate && new Date(f.ate) < new Date()) f = null;
    cab.classList.remove('com-faixa');
    document.querySelectorAll('.faixa-aviso').forEach(x => x.remove());
    if (f && urlSegura(f.imagem)) { cab.classList.add('com-faixa'); cab.style.setProperty('--banner', `url("${f.imagem.replace(/"/g, '%22')}")`); } else cab.style.removeProperty('--banner');
    if (f && (f.titulo || f.texto)) cab.insertAdjacentHTML('afterend', `<div class="faixa-aviso" role="note">${f.titulo ? `<b>${esc(f.titulo)}</b>` : ''}${f.texto ? `<span>${esc(f.texto)}</span>` : ''}</div>`);
    if (ehMestre() && !cab.querySelector('.faixa-edit')) cab.insertAdjacentHTML('beforeend', `<button type="button" class="faixa-edit" data-acao="faixa-editar" title="Trocar a imagem desta faixa ou publicar um aviso">✎ Faixa</button>`);
}
Object.assign(ACOES_EDITOR, {
    async 'faixa-editar'() {
        const area = document.body.dataset.area || 'inicio', f = (await faixaCarregar())[area] || {};
        abrirModal(`<h2>Faixa: ${esc(FAIXA_AREAS[area] || area)}</h2>
            <p class="dica">Vale para todas as páginas desta área, para todos os jogadores. Use para cenas, eventos ou avisos.</p>
            <div class="campo"><label for="fx-img">Imagem da faixa</label><input type="file" id="fx-img" accept="image/*">${urlSegura(f.imagem) ? '<p class="dica">Já há uma imagem personalizada. Envie outra para trocar.</p>' : ''}</div>
            <div class="campo"><label for="fx-tit">Aviso: título (opcional)</label><input type="text" id="fx-tit" maxlength="80" value="${esc(f.titulo || '')}" placeholder="Ex: Sessão sábado às 20h"></div>
            <div class="campo"><label for="fx-txt">Aviso: texto (opcional)</label><textarea id="fx-txt" maxlength="400">${esc(f.texto || '')}</textarea></div>
            <div class="campo"><label for="fx-ate">Durante quanto tempo?</label><select id="fx-ate"><option value="">Até eu mudar</option><option value="1">1 dia</option><option value="3">3 dias</option><option value="7">7 dias</option></select></div>
            <div class="modal-acoes"><button class="btn" data-acao="faixa-padrao">Voltar ao padrão</button><button class="btn" data-acao="fechar-modal">Cancelar</button><button class="btn btn-primario" data-acao="faixa-salvar">Publicar</button></div>`);
    },
    async 'faixa-salvar'(el) {
        const area = document.body.dataset.area || 'inicio', ant = (await faixaCarregar())[area] || {};
        el.disabled = true;
        try {
            let imagem = ant.imagem || ''; const arq = $('#fx-img').files[0];
            if (arq) { toast('Enviando imagem…'); imagem = await API.enviarImagem(arq, 1600); }
            const dias = +$('#fx-ate').value, ate = dias ? new Date(Date.now() + dias * 864e5).toISOString() : null;
            FAIXA.dados = await API.salvarFaixa(area, { imagem, titulo: $('#fx-tit').value.trim(), texto: $('#fx-txt').value.trim(), ate }); FAIXA.quando = Date.now();
            fecharModal(); toast('Faixa publicada'); faixaAplicar();
        } catch (e) { el.disabled = false; toast(e.message, true); }
    },
    async 'faixa-padrao'() {
        try { FAIXA.dados = await API.limparFaixa(document.body.dataset.area || 'inicio'); FAIXA.quando = Date.now(); fecharModal(); toast('Faixa restaurada'); faixaAplicar(); } catch (e) { toast(e.message, true); }
    }
});
