/* Aparência personalizável: tema, cor de destaque, tamanho e fonte da letra, movimento.
   Fica salvo neste aparelho (localStorage). Este arquivo roda ANTES de tudo para não piscar o tema errado. */
const VIS_PADRAO = { tema: 'classico', cor: 'vermelho', tam: 'normal', fonte: 'classica', mov: 'normal' };
const VIS_OPCOES = {
    tema: [['classico', 'Clássico', 'Sala de arquivo à luz de vela (o padrão).', ['#100e0c', '#231d17', '#ebe0c8']],
           ['grafite', 'Grafite', 'Escuro neutro, sem o tom marrom.', ['#0f1114', '#1f242b', '#e8eaed']],
           ['pergaminho', 'Pergaminho', 'Claro, com letras escuras. Bom para o dia.', ['#e7dcc0', '#fbf6e7', '#2b2118']],
           ['contraste', 'Alto contraste', 'Preto e branco puros, máxima leitura.', ['#000000', '#141414', '#ffffff']],
           ['norder', 'Nørder', 'Azul-gelo e prata, o frio do norte.', ['#0b1118', '#17222d', '#e3edf5']],
           ['clave', 'Clave', 'Vinho profundo e ouro, a cor do Tribunal.', ['#12080b', '#26121a', '#f0e2cf']]],
    cor: [['vermelho', 'Selo vermelho', '#b03030'], ['dourado', 'Latão dourado', '#b8923f'], ['musgo', 'Musgo', '#3f7a63'], ['azul', 'Azul real', '#3a63ad'], ['violeta', 'Violeta', '#7a45ad']],
    tam: [['normal', 'Normal', 100], ['grande', 'Grande', 112], ['maior', 'Maior', 125]],
    fonte: [['classica', 'Clássica', 'IM Fell English: bonita, mas fina em textos longos.'], ['legivel', 'Legível', 'Lora: serifada e confortável para ler.'], ['hiper', 'Hiper-legível', 'Atkinson Hyperlegible: sem serifa, letras bem distintas.']],
    mov: [['normal', 'Com animações'], ['reduzido', 'Sem animações']]
};
function visLer() {
    let v = {}; try { v = JSON.parse(localStorage.getItem('verden_visual_v1') || '{}') || {}; } catch (e) { }
    const r = {}; for (const k in VIS_PADRAO) r[k] = VIS_OPCOES[k].some(o => o[0] === v[k]) ? v[k] : VIS_PADRAO[k];
    return r;
}
function visAplicar(v) {
    v = v || visLer(); const h = document.documentElement;
    h.dataset.tema = v.tema; h.dataset.cor = v.cor; h.dataset.tam = v.tam; h.dataset.fonte = v.fonte; h.dataset.mov = v.mov;
    const m = document.querySelector('meta[name=theme-color]'); if (m) m.content = { classico: '#100e0c', grafite: '#0f1114', pergaminho: '#e7dcc0', contraste: '#000000', norder: '#0b1118', clave: '#12080b' }[v.tema];
}
function visSalvar(parcial) {
    const v = Object.assign(visLer(), parcial);
    try { localStorage.setItem('verden_visual_v1', JSON.stringify(v)); } catch (e) { }
    visAplicar(v); return v;
}
visAplicar();
