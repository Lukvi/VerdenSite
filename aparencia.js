/* Página #/config (usa visual.js, que já aplicou o tema ao abrir) */
/* ---------- Página de configurações ---------- */
function vConfig() {
    const v = visLer(), O = VIS_OPCOES;
    const temas = O.tema.map(([k, nome, desc, c]) => `<button class="cfg-tema ${v.tema === k ? 'on' : ''}" data-acao="vis" data-k="tema" data-v="${k}" aria-pressed="${v.tema === k}">
        <span class="cfg-amostra" style="background:${c[0]}"><i style="background:${c[1]}"></i><b style="color:${c[2]}">Aa</b></span><strong>${esc(nome)}</strong><small>${esc(desc)}</small></button>`).join('');
    const cores = O.cor.map(([k, nome, hex]) => `<button class="cfg-cor ${v.cor === k ? 'on' : ''}" data-acao="vis" data-k="cor" data-v="${k}" aria-pressed="${v.cor === k}" title="${esc(nome)}"><i style="background:${hex}"></i><span>${esc(nome)}</span></button>`).join('');
    const tams = O.tam.map(([k, nome]) => `<button class="btn ${v.tam === k ? 'btn-primario' : ''}" data-acao="vis" data-k="tam" data-v="${k}" aria-pressed="${v.tam === k}">${esc(nome)}</button>`).join('');
    const fontes = O.fonte.map(([k, nome, desc]) => `<label class="cfg-fonte ${v.fonte === k ? 'on' : ''}" data-fonte-ex="${k}"><input type="radio" name="vis-fonte" value="${k}" data-acao="vis" data-k="fonte" data-v="${k}" ${v.fonte === k ? 'checked' : ''}><span><b>${esc(nome)}</b><small>${esc(desc)}</small></span></label>`).join('');
    const movs = O.mov.map(([k, nome]) => `<button class="btn ${v.mov === k ? 'btn-primario' : ''}" data-acao="vis" data-k="mov" data-v="${k}" aria-pressed="${v.mov === k}">${esc(nome)}</button>`).join('');
    const html = `<div class="cab-vista"><div><h1>Configurações</h1><p>Deixe o site do seu jeito. As escolhas ficam salvas neste aparelho.</p></div></div>
        <section class="cfg-sec"><h2>Tema</h2><div class="cfg-temas">${temas}</div></section>
        <section class="cfg-sec"><h2>Cor de destaque</h2><p class="dica">Botões, selos e barras.</p><div class="cfg-cores">${cores}</div></section>
        <section class="cfg-sec"><h2>Tamanho da letra</h2><div class="barra-acoes">${tams}</div></section>
        <section class="cfg-sec"><h2>Fonte de leitura</h2><div class="cfg-fontes">${fontes}</div></section>
        <section class="cfg-sec"><h2>Movimento</h2><p class="dica">Desligue se animações incomodam.</p><div class="barra-acoes">${movs}</div></section>
        <section class="cfg-sec"><h2>Página Início</h2><p class="dica">Escolha o que aparece no seu Início.</p><div class="cfg-blocos">${INICIO_BLOCOS.map(([k, n]) => `<label class="cfg-bloco"><input type="checkbox" data-acao="ini-bloco" data-k="${k}" ${inicioOn(k) ? 'checked' : ''}> ${esc(n)}</label>`).join('')}</div></section>
        <section class="cfg-sec cfg-previa"><h2>Prévia</h2><div class="papel cfg-previa-caixa"><h3>Edito de Registro Obrigatório</h3><p>Todo viajante que cruzar os portões de Verden deve registrar nome, raça e propósito nos arquivos da Clave. Quem se recusar será vigiado.</p><div class="barra-acoes"><button class="btn btn-primario">Botão principal</button><button class="btn">Botão comum</button></div></div></section>
        <div class="barra-acoes"><button class="btn" data-acao="vis-padrao">Voltar ao padrão</button></div>`;
    return { html, ativo: 'config', estreita: true };
}
Object.assign(ACOES_EDITOR, {
    async vis(el) {
        visSalvar({ [el.dataset.k]: el.dataset.v });
        const raiz = document.querySelector('.cfg-sec') && document.getElementById('vista'); if (raiz) raiz.innerHTML = (await vConfig()).html;
    },
    'ini-bloco'(el) { const v = inicioLer(); v[el.dataset.k] = el.checked; try { localStorage.setItem('verden_inicio_v1', JSON.stringify(v)); } catch (e) { } },
    async 'vis-padrao'() { try { localStorage.removeItem('verden_inicio_v1'); } catch (e) { } visSalvar(VIS_PADRAO); const raiz = document.getElementById('vista'); if (raiz) raiz.innerHTML = (await vConfig()).html; toast('Aparência padrão restaurada'); }
});
