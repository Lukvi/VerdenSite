/* =====================================================
   EXTRAS 4 — reações com qualquer emoji (seletor completo)
   ===================================================== */
const EMO_PT = { coracao: 'heart', amor: 'heart', fogo: 'fire', espada: 'sword', caveira: 'skull', morte: 'skull', riso: 'grinning laughing', rir: 'laughing', feliz: 'smiling', triste: 'crying sad', choro: 'crying', raiva: 'angry', medo: 'fearful', susto: 'astonished', estrela: 'star', lua: 'moon', sol: 'sun', dragao: 'dragon', rei: 'crown', coroa: 'crown', magia: 'sparkles', brilho: 'sparkles', raio: 'high voltage', gelo: 'snowflake ice', agua: 'water', terra: 'earth', ouro: 'money coin', dinheiro: 'money', moeda: 'coin', cerveja: 'beer', vinho: 'wine', comida: 'food', pao: 'bread', carne: 'meat', gato: 'cat', cachorro: 'dog', lobo: 'wolf', cavalo: 'horse', passaro: 'bird', cobra: 'snake', livro: 'book', pergaminho: 'scroll', mapa: 'map', casa: 'house', castelo: 'castle', barco: 'ship boat', arco: 'bow', escudo: 'shield', flecha: 'arrow', dado: 'die', jogo: 'game', musica: 'music', maos: 'hands', palmas: 'clapping', joinha: 'thumbs up', ok: 'ok', forca: 'flexed biceps', olho: 'eye', fantasma: 'ghost', diabo: 'devil', anjo: 'angel', bruxa: 'witch', mago: 'mage', elfo: 'elf', flor: 'flower blossom', arvore: 'tree', fogueira: 'campfire', veneno: 'poison', pocao: 'flask alembic', chave: 'key', bomba: 'bomb', sino: 'bell', luz: 'light bulb' };
const emoRecentes = () => { try { return JSON.parse(localStorage.getItem('verden_emo_rec') || '[]'); } catch (e) { return []; } };
const emoLembrar = e => { try { localStorage.setItem('verden_emo_rec', JSON.stringify([e, ...emoRecentes().filter(x => x !== e)].slice(0, 16))); } catch (x) { } };
const ehEmoji = s => { s = String(s || '').trim(); return s.length > 0 && s.length <= 16 && /\p{Extended_Pictographic}/u.test(s) && !/[A-Za-z0-9]/.test(s.replace(/[\u{1F1E6}-\u{1F1FF}]/gu, '')); };
reacoesHtml = function (postId, reac) {
    const rs = reac.filter(r => r.post_id === postId), ids = new Set(SELOS.map(s => s.id));
    const botao = (id, gl, nome, n, minha) => `<button class="reacao ${minha ? 'minha' : ''}" data-acao="reagir" data-pid="${esc(postId)}" data-selo="${esc(id)}" aria-pressed="${minha}" title="${esc(nome)}"><span class="gl">${esc(gl)}</span>${ids.has(id) ? esc(nome) : ''}${n ? `${ids.has(id) ? ' · ' : ''}${n}` : ''}</button>`;
    const fixas = SELOS.map(s => { const n = rs.filter(r => r.selo === s.id).length; return botao(s.id, s.gl, s.nome, n, rs.some(r => r.selo === s.id && r.user_id === S.me.id)); }).join('');
    const livres = {}; rs.filter(r => !ids.has(r.selo)).forEach(r => { (livres[r.selo] = livres[r.selo] || []).push(r.user_id); });
    const extras = Object.entries(livres).sort((a, b) => b[1].length - a[1].length).map(([e, us]) => botao(e, e, 'Reação ' + e, us.length, us.includes(S.me.id))).join('');
    return fixas + extras + `<button class="reacao reacao-mais" data-acao="emoji-abrir" data-pid="${esc(postId)}" aria-label="Reagir com outro emoji" title="Outro emoji">＋</button>`;
};
function emoGrade(filtro, pid) {
    const f = String(filtro || '').trim().toLowerCase(), alvo = f ? (EMO_PT[f.normalize('NFD').replace(/[̀-ͯ]/g, '')] || f) : '';
    const bt = e => `<button class="emo" data-acao="emoji-pick" data-pid="${esc(pid)}" data-e="${esc(e)}">${esc(e)}</button>`;
    if (alvo) { const pal = alvo.split(' '), pont = r => { const ws = r[2].split(' '); return pal.some(w => r[2] === w) ? 0 : pal.some(w => ws.includes(w)) ? 1 : 2; }; const hit = EMOJI_DATA.filter(r => pal.some(w => r[2].includes(w))).sort((a, b) => pont(a) - pont(b)).slice(0, 120); return hit.length ? `<div class="emo-grade">${hit.map(r => bt(r[1])).join('')}</div>` : '<p class="dica">Nada encontrado. Tente em inglês ou outra palavra.</p>'; }
    const rec = emoRecentes();
    const sec = (t, l) => l.length ? `<h4>${t}</h4><div class="emo-grade">${l.map(bt).join('')}</div>` : '';
    const cats = [...new Set(EMOJI_DATA.map(r => r[0]))];
    return sec('Recentes', rec) + sec('Verden', EMOJI_RPG) + cats.map(c => sec(c, EMOJI_DATA.filter(r => r[0] === c).map(r => r[1]))).join('');
}
Object.assign(ACOES_EDITOR, {
    'emoji-abrir'(el) { abrirModal(`<h2>Reagir com um emoji</h2><label>Buscar<input id="emo-q" placeholder="fogo, coração, espada… ou digite/cole um emoji" autocomplete="off"></label><div id="emo-lista" class="emo-lista">${emoGrade('', el.dataset.pid)}</div>`); setTimeout(() => { const q = $('#emo-q'); if (q) q.focus(); }, 50); window._emoPid = el.dataset.pid; },
    async 'emoji-pick'(el) { const e = el.dataset.e; if (!ehEmoji(e)) return; emoLembrar(e); fecharModal(); const pid = el.dataset.pid;
        const tinha = S._post && S._post.reac.some(r => r.post_id === pid && r.user_id === S.me.id && r.selo === e);
        await API.alternarReacao(pid, e); if (!tinha && S._post) await API.notificar({ user_id: S._post.post.autor_id, tipo: 'reacao', post_id: pid, texto: 'reagiu ao seu post com ' + e });
        if (S._post) { S._post.reac = await API.reacoes(); $('#reacoes').innerHTML = reacoesHtml(S._post.id, S._post.reac); } },
});
document.addEventListener('input', ev => { if (!ev.target || ev.target.id !== 'emo-q') return; const v = ev.target.value.trim(), l = $('#emo-lista');
    if (v && ehEmoji(v)) { l.innerHTML = `<div class="emo-grade"><button class="emo" data-acao="emoji-pick" data-pid="${esc(window._emoPid)}" data-e="${esc(v)}">${esc(v)}</button></div><p class="dica">Toque para reagir com este emoji.</p>`; return; }
    l.innerHTML = emoGrade(v, window._emoPid); });
