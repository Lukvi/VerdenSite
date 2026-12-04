/* =====================================================
   EXTRAS 5 — mercado vivo (setas de preço), ficha em PDF, cartas de colecionador
   ===================================================== */

/* ---------- Mercado vivo ---------- */
function tendHtml(i) {
    const base = i.preco_base, t = i.tendencia || 0; if (i.preco_fixo) return '<small class="mk-fixo" title="O Mestre fixou este preço">preço fixo</small>';
    if (!base || base === i.preco) return '';
    const sobe = i.preco > base, pct = Math.round(Math.abs(i.preco - base) / base * 100);
    return `<small class="mk ${sobe ? 'mk-alta' : 'mk-baixa'}" title="Preço normal: ${base}. ${sobe ? 'Em alta por causa da procura.' : 'Em promoção porque ninguém compra.'}">${sobe ? '▲' : '▼'} ${pct}%${t ? '' : ''}</small>`;
}
const precoBtn = i => `<button class="btn btn-peq" data-acao="preco-fixo" data-id="${esc(i.id)}" data-v="${i.preco_fixo ? 0 : 1}" title="Fixado: o preço para de variar com a procura">${i.preco_fixo ? 'Liberar preço' : 'Fixar preço'}</button>`;
Object.assign(ACOES_EDITOR, { async 'preco-fixo'(el) { await API.fixarPrecoLoja(el.dataset.id, el.dataset.v === '1'); toast(el.dataset.v === '1' ? 'Preço fixado.' : 'Preço volta a variar com a procura.'); await rotear(true); } });

/* ---------- Ficha em PDF (imprimir / salvar como PDF) ---------- */
(function () {
    const _v = vFicha;
    vFicha = async function (id) { const r = await _v.apply(this, arguments); if (!r || !/data-acao="baixar-ficha"/.test(r.html)) return r;
        r.html = r.html.replace(/(<button class="btn" data-acao="baixar-ficha"[^>]*>Baixar \.json<\/button>)/, `$1<button class="btn" data-acao="ficha-pdf">Baixar PDF</button><button class="btn" data-acao="carta-baixar" data-id="${esc(id)}">Baixar carta</button>`); return r; };
})();
Object.assign(ACOES_EDITOR, {
    'ficha-pdf'() { document.body.classList.add('imprimindo'); const fim = () => { document.body.classList.remove('imprimindo'); window.removeEventListener('afterprint', fim); }; window.addEventListener('afterprint', fim);
        toast('Na janela que abrir, escolha "Salvar como PDF" como destino.'); setTimeout(() => window.print(), 350); },
});

/* ---------- Cartas de colecionador ---------- */
const CARTA_CORES = { Guerreiro: ['#8a2d2a', '#d9695f'], Mago: ['#2f4f9a', '#7aa2f0'], Ladino: ['#3a3a4a', '#9a9ab8'], Clérigo: ['#a48a2c', '#f0d878'], Ranger: ['#2f7a4f', '#7cc29a'], Bardo: ['#8a3a8a', '#d890d8'] };
function cartaCor(classe) { const k = Object.keys(CARTA_CORES).find(c => String(classe || '').toLowerCase().includes(c.toLowerCase())); if (k) return CARTA_CORES[k]; let h = 0; for (const ch of String(classe || 'x')) h = (h * 31 + ch.charCodeAt(0)) % 360; return [`hsl(${h} 45% 28%)`, `hsl(${h} 60% 68%)`]; }
function carregarImg(u) { return new Promise(res => { if (!u) return res(null); const i = new Image(); i.crossOrigin = 'anonymous'; i.onload = () => res(i); i.onerror = () => res(null); i.src = u; }); }
function quebrar(ctx, t, larg) { const ps = String(t).split(' '), ls = []; let l = ''; ps.forEach(p => { const x = l ? l + ' ' + p : p; if (ctx.measureText(x).width > larg && l) { ls.push(l); l = p; } else l = x; }); if (l) ls.push(l); return ls; }
async function desenharCarta(c) {
    const d = c.dados || {}, W = 600, H = 840, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const x = cv.getContext('2d'), [esc1, esc2] = cartaCor(d.Classe);
    const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, esc2); g.addColorStop(.35, esc1); g.addColorStop(1, '#14100c'); x.fillStyle = g; x.fillRect(0, 0, W, H);
    x.strokeStyle = '#e8c872'; x.lineWidth = 8; x.strokeRect(14, 14, W - 28, H - 28); x.lineWidth = 2; x.strokeRect(30, 30, W - 60, H - 60);
    x.fillStyle = 'rgba(20,14,8,.78)'; x.fillRect(46, 46, W - 92, 70); x.fillStyle = '#f7e8c4'; x.textAlign = 'center'; x.font = 'bold 36px Georgia, serif';
    let nome = c.nome || ''; while (x.measureText(nome).width > W - 120 && nome.length > 4) nome = nome.slice(0, -2) + '…'; x.fillText(nome, W / 2, 93);
    const ix = 62, iy = 132, iw = W - 124, ih = 430; x.fillStyle = '#0b0805'; x.fillRect(ix, iy, iw, ih); const img = await carregarImg(urlSegura(c.avatar));
    if (img) { const r = Math.max(iw / img.width, ih / img.height), w = img.width * r, h = img.height * r; x.save(); x.beginPath(); x.rect(ix, iy, iw, ih); x.clip(); x.drawImage(img, ix + (iw - w) / 2, iy + (ih - h) / 2, w, h); x.restore(); }
    else { x.fillStyle = 'rgba(247,232,196,.35)'; x.font = 'bold 190px Georgia, serif'; x.fillText((c.nome || '?').charAt(0).toUpperCase(), W / 2, iy + ih / 2 + 65); }
    x.strokeStyle = '#e8c872'; x.lineWidth = 3; x.strokeRect(ix, iy, iw, ih);
    x.fillStyle = '#e8c872'; x.fillRect(ix, iy + ih + 14, iw, 40); x.fillStyle = '#2a1d10'; x.font = 'bold 22px Georgia, serif'; x.fillText([d.Raca, d.Classe].filter(Boolean).join('  ·  ') || 'Aventureiro', W / 2, iy + ih + 42);
    x.fillStyle = '#f7e8c4'; x.font = 'italic 21px Georgia, serif'; const sub = [d.Subclasse, d.Faccao].filter(Boolean).join(' · '); if (sub) x.fillText(sub, W / 2, iy + ih + 86);
    const frase = d.Apelido ? `“${d.Apelido}”` : (d.Titulo || ''); if (frase) { x.font = 'italic 20px Georgia, serif'; quebrar(x, frase, W - 140).slice(0, 2).forEach((l, i) => x.fillText(l, W / 2, iy + ih + 118 + i * 26)); }
    x.fillStyle = 'rgba(247,232,196,.7)'; x.font = '15px Georgia, serif'; x.fillText('VERDEN · ' + (CFG.NOME_REDE || 'Clave'), W / 2, H - 46);
    return cv;
}
Object.assign(ACOES_EDITOR, {
    async 'carta-baixar'(el) { const c = await API.personagem(el.dataset.id); if (!c) return toast('Personagem não encontrado.', true); el.disabled = true;
        try { const cv = await desenharCarta(c); cv.toBlob(b => { if (!b) { toast('Não consegui gerar a carta (a imagem do retrato bloqueou o download).', true); return; }
            const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'carta-' + String(c.nome).toLowerCase().replace(/[^a-z0-9]+/g, '-') + '.png'; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500); toast('Carta baixada. Poste no Discord!'); }, 'image/png'); }
        finally { el.disabled = false; } },
});
