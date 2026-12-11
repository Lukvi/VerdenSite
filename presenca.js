/* Seção "Presença no Discord" dentro de #/config */
(function () {
    'use strict';
    const OPCOES = [['ativo', 'Ativar presença', 'Liga ou desliga tudo'], ['mostrar_hp', '❤️ Vida', 'HP atual e máximo'],
        ['mostrar_local', '📍 Local', 'Último canal de RP'], ['mostrar_tempo', '⏱️ Cronômetro', 'Tempo na cena'],
        ['mostrar_detalhes', '📜 Ficha', 'Raça, classe e nível ao passar o mouse']];

    const CSS = `#cfg-presenca{margin-top:32px}
    .pr-card{border:1px solid color-mix(in srgb,currentColor 16%,transparent);border-radius:14px;padding:16px;margin-top:12px;background:color-mix(in srgb,currentColor 4%,transparent)}
    .pr-card h3{margin:0 0 8px;font-size:1rem}
    .pr-linha{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:10px 0;cursor:pointer}
    .pr-linha+.pr-linha{border-top:1px solid color-mix(in srgb,currentColor 10%,transparent)}
    .pr-linha small{display:block;opacity:.65}
    .pr-linha input{appearance:none;flex:none;width:42px;height:24px;margin:0;border-radius:99px;cursor:pointer;background:color-mix(in srgb,currentColor 22%,transparent);position:relative;transition:background .2s}
    .pr-linha input::after{content:"";position:absolute;top:3px;left:3px;width:18px;height:18px;border-radius:50%;background:#fff;transition:left .2s}
    .pr-linha input:checked{background:var(--selo,#8b2e22)}.pr-linha input:checked::after{left:21px}
    .pr-card select{width:100%}.pr-off{opacity:.45}
    .pr-botoes{display:flex;flex-wrap:wrap;gap:10px}
    .pr-status{display:inline-block;padding:4px 12px;border-radius:99px;border:1px solid currentColor;font-size:.85rem}
    .pr-card .dica{overflow-wrap:anywhere}`;
    document.head.append(Object.assign(document.createElement('style'), { textContent: CSS }));

    const cartao = (titulo, ...filhos) => {
        const d = document.createElement('div'); d.className = 'pr-card';
        d.append(Object.assign(document.createElement('h3'), { textContent: titulo }), ...filhos);
        return d;
    };

    async function montar(sec) {
        const sb = window.API && window.API.sb;
        if (!sb) { sec.append('Entre com sua conta para configurar.'); return; }
        const ok = r => { if (r.error) throw r.error; return r.data; };
        const id = ok(await sb.rpc('meu_discord_id'));
        const cfg = ok(await sb.from('presenca_config').select('*').eq('discord_id', id).maybeSingle()) || {};
        const chars = ok(await sb.from('bot_personagens').select('id,nome').eq('discord_id', id));
        const aviso = document.createElement('p'); aviso.className = 'dica';
        const salvar = async dados => {
            try { ok(await sb.from('presenca_config').upsert({ discord_id: id, ...dados })); if (!dados.codigo_hash) aviso.textContent = 'Salvo.'; return true; }
            catch (e) { aviso.textContent = 'Não consegui salvar: ' + e.message; return false; }
        };
        const linhas = OPCOES.map(([k, nome, desc]) => {
            const l = document.createElement('label'); l.className = 'pr-linha';
            const texto = document.createElement('span');
            texto.append(Object.assign(document.createElement('b'), { textContent: nome }), Object.assign(document.createElement('small'), { textContent: desc }));
            const i = document.createElement('input'); i.type = 'checkbox';
            i.checked = k in cfg ? cfg[k] : k !== 'ativo';
            i.onchange = () => { salvar({ [k]: i.checked }); if (k === 'ativo') apagar(); };
            l.append(texto, i); return l;
        });
        const apagar = () => { const off = !linhas[0].querySelector('input').checked; mostra.classList.toggle('pr-off', off); quem.classList.toggle('pr-off', off); };
        const sel = document.createElement('select');
        sel.append(new Option('O último que falou', ''), ...chars.map(c => new Option(c.nome, c.id)));
        sel.value = cfg.personagem || '';
        sel.onchange = () => salvar({ personagem: sel.value || null });
                const btn = document.createElement('button'); btn.className = 'btn btn-primario'; btn.textContent = 'Conectar programa';
        btn.onclick = async () => {
            const codigo = Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join('');
            const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(codigo));
            const hash = Array.from(new Uint8Array(h), b => b.toString(16).padStart(2, '0')).join('');
            if (!await salvar({ codigo_hash: hash, visto_programa: null })) return;
            const link = document.createElement('a'); link.href = 'verdenrpg://conectar/' + codigo; link.textContent = 'Abrir o programa';
            aviso.replaceChildren(link, ' (instale e abra o programa uma vez antes). Se não abrir, cole este código nele: ' + codigo);
        };
        const baixar = document.createElement('a'); baixar.className = 'btn'; baixar.textContent = 'Baixar programa (Windows)';
        baixar.href = 'https://github.com/Lukvi/VerdenSite/releases/latest/download/verden_presenca.exe';
        const status = document.createElement('span'); status.className = 'pr-status'; status.textContent = 'Verificando…';
        const ver = async () => {
            if (!sec.isConnected) return;
            const r = await sb.from('presenca_config').select('visto_programa').eq('discord_id', id).maybeSingle();
            const t = r.data && r.data.visto_programa;
            const min = t ? Math.max(0, Math.floor((Date.now() - new Date(t)) / 60000)) : null;
            status.textContent = r.error ? '' : min === null ? '❌ O programa ainda não conectou.'
                : min < 2 ? '✅ Programa conectado.' : `⚠️ Programa sem contato há ${min} min (fechado ou pausado).`;
            setTimeout(ver, 15000);
        };
        ver();
        const botoes = document.createElement('div'); botoes.className = 'pr-botoes'; botoes.append(baixar, btn);
        const passos = Object.assign(document.createElement('p'), { className: 'dica', textContent: 'Primeira vez? Baixe, abra o programa e depois clique em Conectar.' });
        const mostra = cartao('O que aparece', ...linhas.slice(1));
        const quem = cartao('Personagem', sel);
        sec.append(status, cartao('Presença', linhas[0]), cartao('Programa', passos, botoes, aviso), mostra, quem);
        apagar();
    }

    new MutationObserver(() => {
        const previa = document.querySelector('.cfg-previa');
        if (!previa || document.getElementById('cfg-presenca')) return;
        const sec = document.createElement('section'); sec.className = 'cfg-sec'; sec.id = 'cfg-presenca';
        sec.innerHTML = '<h2>Presença no Discord</h2><p class="dica">Quem vê seu perfil no Discord vê o que estiver marcado.</p>';
        previa.parentElement.append(sec);
        montar(sec).catch(e => sec.append('Erro ao carregar: ' + e.message));
    }).observe(document.body, { childList: true, subtree: true });
})();
