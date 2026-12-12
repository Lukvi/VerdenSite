/* ==========================================================
   CLAVE — A REDE · camada de dados
   Dois "motores" com a MESMA interface:
     • demo  → guarda tudo no navegador (localStorage). Serve para ver o site funcionando.
     • real  → usa o Supabase (login Discord, banco e imagens compartilhados).
   O motor é escolhido pelo config.js: se SUPABASE_URL estiver vazio, é demo.
   ========================================================== */
(function () {
    'use strict';

    const CFG = window.CLAVE_CONFIG || {};
    const REAL = !!(CFG.SUPABASE_URL && CFG.SUPABASE_ANON_KEY);
    const agora = () => new Date().toISOString();
    const uid = () => (window.crypto && crypto.randomUUID) ? crypto.randomUUID()
        : 'id-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10);

    /* ---------- Imagem: redimensiona antes de enviar ---------- */
    function redimensionar(arquivo, max, qualidade) {
        return new Promise((resolve, reject) => {
            if (!arquivo || !/^image\//.test(arquivo.type)) return reject(new Error('Escolha um arquivo de imagem.'));
            const url = URL.createObjectURL(arquivo);
            const img = new Image();
            img.onload = () => {
                let { width: w, height: h } = img;
                const f = Math.min(1, max / Math.max(w, h));
                w = Math.max(1, Math.round(w * f)); h = Math.max(1, Math.round(h * f));
                const c = document.createElement('canvas');
                c.width = w; c.height = h;
                const x = c.getContext('2d');
                x.fillStyle = '#fff'; x.fillRect(0, 0, w, h);
                x.drawImage(img, 0, 0, w, h);
                URL.revokeObjectURL(url);
                c.toBlob(b => b ? resolve(b) : reject(new Error('Não foi possível processar a imagem.')), 'image/jpeg', qualidade || 0.82);
            };
            img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Imagem inválida.')); };
            img.src = url;
        });
    }
    const blobParaDataURL = b => new Promise((res, rej) => {
        const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(b);
    });
    const dataURLparaBlob = d => {
        const [cab, b64] = d.split(',');
        const tipo = (cab.match(/:(.*?);/) || [])[1] || 'image/jpeg';
        const bin = atob(b64); const u8 = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
        return new Blob([u8], { type: tipo });
    };

    /* =====================================================
       MOTOR DEMO
       ===================================================== */
    const LS = 'verden_rede_demo_v7';

    function capaSVG(c1, c2, glifo) {
        const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 420" preserveAspectRatio="xMidYMid slice">
<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient>
<radialGradient id="v" cx=".5" cy=".5" r=".75"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".55"/></radialGradient></defs>
<rect width="1200" height="420" fill="url(#g)"/>
<g stroke="#fff" stroke-opacity=".06" stroke-width="2">${Array.from({ length: 22 }, (_, i) => `<line x1="${i * 60 - 200}" y1="0" x2="${i * 60 + 200}" y2="420"/>`).join('')}</g>
<circle cx="600" cy="210" r="150" fill="none" stroke="#e9dcbf" stroke-opacity=".35" stroke-width="3"/>
<circle cx="600" cy="210" r="128" fill="none" stroke="#e9dcbf" stroke-opacity=".2" stroke-width="1.5"/>
<text x="600" y="276" text-anchor="middle" font-size="190" fill="#e9dcbf" fill-opacity=".85" font-family="serif">${glifo}</text>
<rect width="1200" height="420" fill="url(#v)"/></svg>`;
        return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    }

    function semear() {
        const t = n => new Date(Date.now() - n * 3600e3).toISOString();
        const U = {
            mestre: { id: 'u-mestre', nome: 'Valerius Voss', avatar: null, bio: 'Inquisidor-Chefe do Tribunal de Controle Arcano. Narra a campanha e guarda os segredos de Verden.', titulo: 'Mestre do Tribunal', papel: 'mestre', aprovado: true, criado: t(900) },
            cicero: { id: 'u-cicero', nome: 'Cícero', avatar: null, bio: 'Jogador. Acha que toda fechadura é um convite.', titulo: 'Registrando', papel: 'jogador', aprovado: true, criado: t(800) },
            liah: { id: 'u-liah', nome: 'Liah', avatar: null, bio: 'Jogadora. Anota tudo, inclusive o que não devia.', titulo: 'Registranda', papel: 'jogador', aprovado: true, criado: t(700) },
            novo: { id: 'u-novo', nome: 'Viajante Anônimo', avatar: null, bio: '', titulo: '', papel: 'jogador', aprovado: false, criado: t(2) }
        };
        const P = {
            cicero: { id: 'p-cicero', dono_id: U.cicero.id, nome: 'Cícero Vane', publico: true, criado: t(300), atualizado: t(300), avatar: null, dados: { Nome: 'Cícero', Sobrenome: 'Vane', Pronuncia: 'Sí-ce-ro', Idade: '34', Signo: 'Escorpião', Altura: '1.82m', Genero: 'Masculino', Raca: 'Humano', Olhos: 'Castanhos', Cabelo: 'Grisalho', Pele: 'Pálida', Marcas: 'Uma cicatriz fina cruza a sobrancelha esquerda.', Medos: 'Ficar preso em lugares sem saída.', Ambicoes: 'Descobrir quem vende registros falsos à Clave.', Gostos: 'Vinho barato, telhados à noite.', Desgostos: 'Inquisidores de bom humor.', Hobbies: 'Abrir fechaduras', Pericia1: 'Furtividade', Pericia2: 'Agilidade', Pericia3: 'Iniciativa', Classe: 'Ladino', Subclasse: 'Ladino Mercenário', Faccao: 'Nenhuma (ainda)', Titulo: 'Registrando', Apelido: 'Sombra de Aluguel', StatusInquisitorial: 'VIGIADO', InquisidorAssinatura: 'Cícero Vane' } },
            liah: { id: 'p-liah', dono_id: U.liah.id, nome: 'Liah McClair', publico: true, criado: t(250), atualizado: t(250), avatar: null, dados: { Nome: 'Liah', Sobrenome: 'McClair', Pronuncia: 'Lí-a', Idade: '212', Signo: 'Peixes', Altura: '1.40m', Genero: 'Feminino', Raca: 'Fada', Olhos: 'Violeta', Cabelo: 'Prateado', Pele: 'Luminosa', Marcas: 'Asas com bordas queimadas.', Medos: 'Ser catalogada como espécime.', Ambicoes: 'Provar que há magia que a Clave não entende.', Gostos: 'Chuva, livros proibidos.', Desgostos: 'Gaiolas de ferro.', Hobbies: 'Colecionar runas', Pericia1: 'Intuição', Pericia2: 'Percepção', Pericia3: 'Sensibilidade à Magia', Classe: 'Mago', Subclasse: 'Mago Arcano', Faccao: 'Academia do Norte', Titulo: 'Registranda', Apelido: 'Centelha', StatusInquisitorial: 'SUSPEITO', InquisidorAssinatura: 'Morana Cross' } }
        };
        const txt = t => ({ id: uid(), tipo: 'texto', texto: t });
        const posts = [
            { id: 'po-1', autor_id: U.mestre.id, tipo: 'decreto', titulo: 'Edito de Registro Obrigatório', capa: capaSVG('#5a1414', '#1a0808', '⚜'), tags: ['clave', 'regras'], visibilidade: 'todos', para: [], fixado: true, rascunho: false, meta: {}, criado: t(120), editado: null,
                blocos: [
                    txt('Por ordem do **Tribunal de Controle Arcano**, todo viajante que cruzar as fronteiras de Verden deve apresentar o seu *Registro Inquisitorial* antes da próxima lua cheia.\n\n- Registros incompletos serão devolvidos.\n- Registros falsos serão **expurgados**.\n- A Clave não pune a curiosidade, apenas a que se esconde.'),
                    { id: uid(), tipo: 'citacao', texto: 'Não deve existir magia fora da Clave.', autor: 'Lema do Tribunal' },
                    { id: uid(), tipo: 'divisor' },
                    txt('Crie o seu personagem na aba **Registros** e poste a ficha no Mural. O Mestre dará o carimbo.')
                ] },
            { id: 'po-2', autor_id: U.mestre.id, tipo: 'missao', titulo: 'O Sumiço na Biblioteca do Norte', capa: capaSVG('#1b3a4b', '#0b141a', '☾'), tags: ['missão', 'montainézz'], visibilidade: 'todos', para: [], fixado: false, rascunho: false, meta: { status: 'aberta' }, criado: t(60), editado: null,
                blocos: [
                    txt('Três volumes da **Biblioteca da Academia do Norte de Montainézz** desapareceram durante a noite. Os guardas juram que as portas não foram abertas.\n\nA Clave oferece recompensa a quem trouxer os livros, ou o culpado, intactos.'),
                    { id: uid(), tipo: 'documento', titulo: 'Aviso de recompensa', texto: 'Procura-se informação sobre o desaparecimento dos tomos de catalogação arcana. Discrição será paga em dobro.', assinatura: 'Valerius Voss', selo: 'Selado pela Clave' },
                    { id: uid(), tipo: 'segredo', sid: 's-demo-1', dica: 'Algo que só um olhar atento notaria' }
                ] },
            { id: 'po-3', autor_id: U.mestre.id, tipo: 'relato', titulo: 'Sessão 3 — A Noite dos Sinos', capa: capaSVG('#3b2a14', '#120c06', '✎'), tags: ['sessão', 'diário'], visibilidade: 'todos', para: [], fixado: false, rascunho: false, meta: { sessao: 3, data: new Date(Date.now() - 3 * 86400e3).toISOString().slice(0, 10), participantes: [U.mestre.id, U.cicero.id, U.liah.id], pendencias: ['Descobrir quem tocou os sinos fora de hora', 'Devolver os tomos desaparecidos à Biblioteca'] }, criado: t(30), editado: null,
                blocos: [
                    txt('Os sinos de [[Montainézz]] tocaram fora de hora e todo o grupo foi acordado pela guarda.\n\n## O que aconteceu\n- Cícero escapou por um telhado e foi visto, claro.\n- Liah sentiu uma **onda de magia** vinda da [[Academia do Norte|biblioteca]]. Ela suspeita do [[Sino de Cera]].\n- Ninguém ficou ferido. Dessa vez.'),
                    { id: uid(), tipo: 'video', url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ', legenda: 'Trilha que tocou durante a perseguição (exemplo de vídeo por link)' }
                ] },
            { id: 'po-4', autor_id: U.cicero.id, tipo: 'ficha', titulo: 'Registro de Cícero Vane', capa: null, tags: ['ficha', 'ladino'], visibilidade: 'todos', para: [], fixado: false, rascunho: false, meta: {}, criado: t(20), editado: null,
                blocos: [
                    txt('Cheguei a Montainézz com pouco dinheiro e menos escrúpulos. Aqui está o meu registro, como exigido. Não me perguntem o que tem *nas entrelinhas*.'),
                    { id: uid(), tipo: 'ficha', personagem_id: P.cicero.id }
                ] },
            { id: 'po-5', autor_id: U.liah.id, tipo: 'sistema', titulo: 'Sinergia de perícias: como calcular', capa: capaSVG('#2a2a4a', '#0d0d1a', '⚙'), tags: ['sistema', 'regra'], visibilidade: 'todos', para: [], fixado: false, rascunho: false, meta: { versao: '1.0', situacao: 'oficial' }, criado: t(10), editado: null,
                blocos: [
                    txt('Resumo para quem está começando: se **duas ou mais perícias** do personagem usam a mesma Habilidade-Chave, role **2d20, use o maior e some 2**.\n\n> Exemplo: Furtividade, Agilidade e Iniciativa dependem de Destreza.')
                ] },
            { id: 'po-6', autor_id: U.mestre.id, tipo: 'lore', titulo: 'Segredos do Tribunal', capa: null, tags: ['segredo'], visibilidade: 'mestre', para: [], fixado: false, rascunho: false, meta: {}, criado: t(5), editado: null,
                blocos: [txt('Este post só o Mestre vê. Jogadores não recebem nem o título.')] }
        ];
        const segredos = [{ id: 's-demo-1', post_id: 'po-2', conteudo: 'Há **pegadas de cera** no parapeito da janela mais alta, e a janela está trancada por dentro.', para: [U.liah.id], revelado: false }];
        const comentarios = [
            { id: uid(), post_id: 'po-1', autor_id: U.cicero.id, pai_id: null, texto: 'Registro entregue. Podem parar de me olhar assim.', criado: t(100) },
            { id: uid(), post_id: 'po-1', autor_id: U.mestre.id, pai_id: null, texto: 'Ninguém está olhando, Cícero. O Tribunal apenas **vê**.', criado: t(98) },
            { id: uid(), post_id: 'po-3', autor_id: U.liah.id, pai_id: null, texto: 'Aquela magia não era da Clave. Eu juro.', criado: t(25) }
        ];
        const reacoes = [
            { post_id: 'po-1', user_id: U.cicero.id, selo: 'selado' }, { post_id: 'po-1', user_id: U.liah.id, selo: 'selado' },
            { post_id: 'po-3', user_id: U.cicero.id, selo: 'epico' }, { post_id: 'po-3', user_id: U.liah.id, selo: 'sombrio' },
            { post_id: 'po-4', user_id: U.mestre.id, selo: 'belo' }
        ];
        U.mestre.banner = capaSVG('#3b1a1a', '#0e0807', '⚔');
        U.cicero.banner = capaSVG('#1b3a4b', '#0b141a', '☾');
        U.liah.banner = capaSVG('#2a2a4a', '#0d0d1a', '✦');
        posts.push({ id: 'po-7', autor_id: U.mestre.id, tipo: 'enquete', titulo: 'Qual o melhor dia para a próxima sessão?', capa: null, tags: ['sessão', 'enquete'], visibilidade: 'todos', para: [], fixado: false, rascunho: false, meta: {}, criado: t(3), editado: null,
            blocos: [txt('Vote para fecharmos a data. Quem não puder, comente.'),
                { id: 'bl-enq-1', tipo: 'enquete', pergunta: 'Dia da sessão', opcoes: [{ id: 'o1', texto: 'Sexta à noite' }, { id: 'o2', texto: 'Sábado à tarde' }, { id: 'o3', texto: 'Domingo à noite' }] }] });
        const ve = (id, titulo, categoria, resumo, campos, capa, texto, autor, h) => ({ id, autor_id: autor, tipo: 'verbete', titulo, capa, tags: ['verbete', categoria], visibilidade: 'todos', para: [], fixado: false, rascunho: false, meta: { categoria, resumo, campos }, criado: t(h), editado: null, blocos: [txt(texto)] });
        posts.push(
            ve('ve-1', 'Montainézz', 'local', 'Cidade universitária do norte, sede da Academia e dos sinos que nunca param.', { 'Região': 'Norte', 'Governante': 'Conselho da Academia', 'População': 'Cerca de 40 mil', 'Clima': 'Frio e úmido' }, capaSVG('#1b3a4b', '#0b141a', '⌂'),
                'Montainézz cresceu em volta da [[Academia do Norte]] e vive de livros, de estudantes e de segredos. A [[Clave]] mantém um posto de vigilância na praça central.\n\n## Curiosidades\n- Os sinos tocam a cada hora, menos na noite de Lua Nova.\n- A [[Madre Ilvane]] diz ter visto o [[Sino de Cera]] ali.', U.mestre.id, 50),
            ve('ve-2', 'Academia do Norte', 'faccao', 'Escola de magia e catalogação arcana de Montainézz.', { 'Líder': 'Madre Ilvane', 'Sede': 'Montainézz', 'Objetivo': 'Estudar e catalogar a magia' }, capaSVG('#2a2a4a', '#0d0d1a', '⚑'),
                'Fundada para guardar o saber arcano, a Academia tem a maior biblioteca de [[Montainézz]]. Mantém uma relação tensa com a [[Clave]].', U.liah.id, 45),
            ve('ve-3', 'Madre Ilvane', 'npc', 'Diretora da Academia, guardiã dos tomos de catalogação.', { 'Raça': 'Humana', 'Idade': '71', 'Afiliação': 'Academia do Norte', 'Ocupação': 'Diretora', 'Situação': 'Viva' }, null,
                'Ilvane dirige a [[Academia do Norte]] há três décadas. Não gosta de inquisidores, mas respeita quem lê.', U.mestre.id, 40),
            ve('ve-4', 'Clave', 'faccao', 'Organização que registra e controla toda magia em Verden.', { 'Líder': 'Valerius Voss', 'Sede': 'Tribunal de Controle Arcano', 'Objetivo': 'Nenhuma magia fora da Clave' }, capaSVG('#5a1414', '#1a0808', '⚜'),
                'A Clave exige o Registro Inquisitorial de todo viajante. Vê a [[Academia do Norte]] como aliada e como risco.', U.mestre.id, 38),
            ve('ve-5', 'Sino de Cera', 'item', 'Sino sem badalo que, dizem, toca sozinho perto de magia proibida.', { 'Tipo': 'Artefato', 'Raridade': 'Único', 'Origem': 'Desconhecida', 'Portador atual': 'Ninguém sabe' }, null,
                'Há pegadas de cera onde ele aparece. A [[Madre Ilvane]] nega que exista.', U.liah.id, 12)
        );
        posts.push({ id: 'po-8', autor_id: U.mestre.id, tipo: 'relato', titulo: 'Sessão 2 — Chegada a Montainézz', capa: null, tags: ['sessão'], visibilidade: 'todos', para: [], fixado: false, rascunho: false,
            meta: { sessao: 2, data: new Date(Date.now() - 10 * 86400e3).toISOString().slice(0, 10), participantes: [U.mestre.id, U.cicero.id, U.liah.id], pendencias: ['Registrar-se no posto da Clave'] }, criado: t(70), editado: null,
            blocos: [txt('O grupo chegou a [[Montainézz]] sob chuva e foi parado pela [[Clave]] na entrada. Cícero ficou nervoso, Liah ficou curiosa.')] });
        posts.push({ id: 'po-9', autor_id: U.mestre.id, tipo: 'missao', titulo: 'Contrato: escoltar a carga de cera', capa: null, tags: ['contrato'], visibilidade: 'todos', para: [], fixado: false, rascunho: false,
            meta: { status: 'aberta', contrato: { ativo: true, tipo: 'contrato', monters: 150, xp: 60, vagas: 2, prazo: '', entrega: false } }, criado: t(30), editado: null,
            blocos: [txt('A [[Clave]] precisa levar caixas seladas até o posto de [[Montainézz]]. Sem perguntas sobre o conteúdo.')] });
        posts.push({ id: 'po-10', autor_id: U.mestre.id, tipo: 'missao', titulo: 'Desafio da semana: uma lenda do Sino de Cera', capa: null, tags: ['desafio'], visibilidade: 'todos', para: [], fixado: false, rascunho: false,
            meta: { status: 'aberta', contrato: { ativo: true, tipo: 'desafio', monters: 80, xp: 40, vagas: 0, prazo: new Date(Date.now() + 6 * 86400e3).toISOString().slice(0, 10), entrega: true } }, criado: t(10), editado: null,
            blocos: [txt('Escreva (como você ou como seu personagem) uma lenda sobre o [[Sino de Cera]]. Publique e entregue aqui o link do seu post.')] });
        posts.push({ id: 'ar-1', autor_id: U.liah.id, tipo: 'arte', titulo: 'Liah, antes da fuga', capa: capaSVG('#3b2a5a', '#120c1f', '✦'), tags: ['arte', 'retrato'], visibilidade: 'todos', para: [], fixado: false, rascunho: false, meta: {}, criado: t(20), editado: null,
            blocos: [{ id: uid(), tipo: 'imagem', url: capaSVG('#5a2a3b', '#1f0c14', '☾'), legenda: 'Rascunho do retrato' }] });
        posts.push({ id: 'ar-2', autor_id: U.cicero.id, tipo: 'arte', titulo: 'Corvo nos telhados', capa: capaSVG('#1b3a4b', '#0b141a', '♜'), tags: ['arte'], visibilidade: 'todos', para: [], fixado: false, rascunho: false, meta: {}, criado: t(15), editado: null, blocos: [] });
        const hoje = new Date();
        const dia = n => { const x = new Date(hoje); x.setDate(x.getDate() - n); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); };
        return {
            users: Object.values(U), posts, segredos, comentarios, reacoes, personagens: Object.values(P), sessao: null,
            follows: [{ follower_id: U.cicero.id, followed_id: U.mestre.id }, { follower_id: U.liah.id, followed_id: U.mestre.id }, { follower_id: U.liah.id, followed_id: U.cicero.id }, { follower_id: U.mestre.id, followed_id: U.liah.id }],
            notificacoes: [
                { id: uid(), user_id: U.mestre.id, de_id: U.cicero.id, tipo: 'comentario', post_id: 'po-1', texto: 'comentou no seu post', lida: false, criado: t(100) },
                { id: uid(), user_id: U.mestre.id, de_id: U.liah.id, tipo: 'seguiu', post_id: null, texto: 'começou a seguir você', lida: false, criado: t(50) }
            ],
            recados: [{ id: uid(), perfil_id: U.mestre.id, autor_id: U.cicero.id, texto: 'Mestre, a sessão passada foi incrível!', criado: t(40) },
                { id: uid(), perfil_id: U.liah.id, autor_id: U.mestre.id, texto: 'Boa pesquisa na biblioteca, Liah.', criado: t(20) }],
            salvos: [], votos: [{ post_id: 'po-7', bloco_id: 'bl-enq-1', user_id: U.cicero.id, opcao: 'o1' }, { post_id: 'po-7', bloco_id: 'bl-enq-1', user_id: U.liah.id, opcao: 'o1' }],
            bot: {
                'u-cicero': { atualizado: t(0.05), publico: { nivel: 4, xp: 310, xp_prox: 1000 , pct: 31, id_jogador: '#0007', status: 'ONLINE', hp_atual: 14, hp_total: 25, reputacao: { total: 40, titulo: 'Conhecido', emoji: '🗣️', min: 0, prox: { min: 50, titulo: 'Respeitado', emoji: '🛡️' } }, honra: { total: 12, titulo: 'Honesto', emoji: '🤝', min: 1, prox: { min: 25, titulo: 'Honrado', emoji: '🏅' } }, pericias: { lista: ['Furtividade', 'Agilidade'], chaves: { Furtividade: 'Destreza', Agilidade: 'Destreza' }, vantagem: ['Destreza'] }, guilda: { nome: 'Sombras de Aluguel', tag: 'SDA', cargo: 'Líder', membros: 4 }, magias: ['Invisibilidade', 'Hipnose'], profissao: { nome: '🏹 Caçador', nivel: 3 } },
                    privado: { monters: 820, itens: [{ nome: 'Adaga', qtd: 1, descricao: '💥 Dano: 1d8', preco: 5 }, { nome: 'Poção de Cura Pequena', qtd: 3, descricao: '❤️ Recupera 10 de HP imediatamente', preco: 8 }, { nome: 'Corda', qtd: 2, descricao: 'Boa para telhados.', preco: 2 }, { nome: 'Gazua', qtd: 1 }], profissoes: [{ chave: 'cacador', nome: '🏹 Caçador', nivel: 3, max: 15, xp: 40, xp_prox: 76, ativa: true }, { chave: 'pescador', nome: '🎣 Pescador', nivel: 1, xp: 5, xp_prox: 52, ativa: false }] } },
                'u-liah': { atualizado: t(0.1), publico: { nivel: 5, xp: 90, xp_prox: 1750, pct: 5.1, id_jogador: '#0012', status: 'OFFLINE', hp_atual: 20, hp_total: 20, reputacao: { total: 55, titulo: 'Conhecido', emoji: '🗣️' }, honra: { total: 6, titulo: 'Honrado', emoji: '🏅' }, guilda: null, magias: ['Pirocinese', 'Teletransporte', 'Cura'], profissao: { nome: '⚗️ Alquimista', nivel: 6 } },
                    privado: { monters: 1500, itens: [{ nome: 'Cajado', qtd: 1, descricao: '🔮 Foco arcano', preco: 12 }, { nome: 'Erva Lunar', qtd: 7, descricao: 'Ingrediente alquímico.', preco: 3 }], profissoes: [{ chave: 'alquimista', nome: '⚗️ Alquimista', nivel: 6, xp: 20, xp_prox: 112, ativa: true }] } }
            },
            bot_pjs: [
                { id: 'u-cicero:corvo', discord_id: 'u-cicero', nome: 'Corvo', avatar: null, msgs: 128, ultimo: t(2), ficha: { aparencia: 'Magro, capuz sempre erguido, uma cicatriz fina na sobrancelha.', personalidade: 'Sarcástico e cauteloso. Odeia dever favores.', historia: 'Cresceu nos telhados de Montainézz, vendendo informação a quem pagasse.', objetivo: 'Descobrir quem vende registros falsos à Clave.' }, diario: 'Hoje os sinos tocaram fora de hora. Subi ao telhado antes que a guarda chegasse, mas alguém me viu. Não gosto de ser visto.', diario_em: t(5) },
                { id: 'u-cicero:sombra', discord_id: 'u-cicero', nome: 'Sombra de Aluguel', avatar: null, msgs: 14, ultimo: t(90), ficha: {}, diario: null },
                { id: 'u-liah:liah mcclair', discord_id: 'u-liah', nome: 'Liah McClair', avatar: null, msgs: 203, ultimo: t(1), ficha: { aparencia: 'Fada de asas queimadas nas bordas, cabelos prateados.', historia: 'Fugiu da Academia com um livro que não devia ter lido.' }, diario: null }
            ],
            aceites: [{ post_id: 'po-9', user_id: U.cicero.id, entrega_post_id: null, nota: '', estado: 'aceito', criado: t(5) }],
            loja: [{ id: 'lj-1', nome: 'Poção de Cura Pequena', descricao: 'Recupera 10 de HP imediatamente.', preco: 8, imagem: null, estoque: null, ativo: true, criado: t(200) },
                { id: 'lj-2', nome: 'Corda', descricao: 'Dez metros de corda resistente.', preco: 2, imagem: null, estoque: null, ativo: true, criado: t(200) },
                { id: 'lj-3', nome: 'Mapa Velho', descricao: 'Mostra uma passagem esquecida sob Montainézz.', preco: 40, imagem: null, estoque: 3, ativo: true, criado: t(100) }],
            classif: [{ id: 'cl-1', autor_id: U.liah.id, titulo: 'Troco Erva Lunar por Corda', descricao: 'Tenho 7 Erva Lunar sobrando. Procuro 2 Corda.', preco: 'troca', status: 'aberto', criado: t(12) }],
            caderno: [{ id: 'cd-1', user_id: U.cicero.id, personagem: 'Corvo', tipo: 'npc', titulo: 'Madre Ilvane', texto: 'Nega as pegadas de cera. Mentiu duas vezes.', criado: t(30) }],
            pedidos: [], livro: [],
            checkins: [{ user_id: U.mestre.id, dia: dia(0) }, { user_id: U.mestre.id, dia: dia(1) }, { user_id: U.mestre.id, dia: dia(2) }, { user_id: U.liah.id, dia: dia(1) }, { user_id: U.cicero.id, dia: dia(3) }]
        };
    }

    function lerDB() {
        try {
            const d = JSON.parse(localStorage.getItem(LS));
            if (d && d.users) { ['follows', 'notificacoes', 'recados', 'salvos', 'votos', 'checkins', 'aceites', 'loja', 'classif', 'caderno', 'pedidos', 'livro', 'sessoes', 'rsvp', 'favoritos', 'avisosfila', 'forja'].forEach(k => { if (!d[k]) d[k] = []; }); return d; }
        } catch (e) { }
        const d = semear(); gravarDB(d); return d;
    }
    function gravarDB(d) {
        try { localStorage.setItem(LS, JSON.stringify(d)); }
        catch (e) { throw new Error('O navegador ficou sem espaço (modo demonstração). Use imagens menores ou reinicie a demonstração.'); }
    }

    const Demo = {
        modo: 'demo',
        async init() {
            const d = lerDB();
            const me = d.users.find(u => u.id === d.sessao) || null;
            return { modo: 'demo', me, usuariosDemo: d.users };
        },
        async entrar(id) { const d = lerDB(); d.sessao = id; gravarDB(d); return d.users.find(u => u.id === id); },
        async sair() { const d = lerDB(); d.sessao = null; gravarDB(d); },
        reiniciar() { localStorage.removeItem(LS); },
        _me(d) { return d.users.find(u => u.id === d.sessao); },
        _vePost(p, me) {
            if (!me || !me.aprovado) return false;
            if (p.rascunho && p.autor_id !== me.id) return false;
            return p.visibilidade === 'todos' || p.autor_id === me.id || me.papel === 'mestre' || (p.para || []).includes(me.id);
        },
        async perfis() { return lerDB().users; },
        async atualizarPerfil(patch) {
            const d = lerDB(); const me = this._me(d); Object.assign(me, patch); gravarDB(d); return me;
        },
        async gerenciarMembro(id, patch) {
            const d = lerDB(); const me = this._me(d);
            if (me.papel !== 'mestre') throw new Error('Só o Mestre pode fazer isso.');
            Object.assign(d.users.find(u => u.id === id), patch); gravarDB(d);
        },
        async posts() {
            const d = lerDB(); const me = this._me(d);
            return d.posts.filter(p => this._vePost(p, me))
                .sort((a, b) => (b.fixado - a.fixado) || (b.criado.localeCompare(a.criado)));
        },
        async post(id) {
            const d = lerDB(); const p = d.posts.find(x => x.id === id);
            return p && this._vePost(p, this._me(d)) ? p : null;
        },
        async salvarPost(p, segs, novo) {
            const d = lerDB(); const me = this._me(d);
            if (['decreto', 'missao'].includes(p.tipo) && me.papel !== 'mestre') throw new Error('Só o Mestre publica este tipo de post.');
            if (p.fixado && me.papel !== 'mestre') p.fixado = false;
            if (novo) { p.id = p.id || uid(); p.autor_id = me.id; p.criado = agora(); p.editado = null; d.posts.push(p); }
            else {
                const i = d.posts.findIndex(x => x.id === p.id);
                if (i < 0) throw new Error('Post não encontrado.');
                if (d.posts[i].autor_id !== me.id && me.papel !== 'mestre') throw new Error('Sem permissão.');
                const o = d.posts[i]; if (o.titulo !== p.titulo || JSON.stringify(o.blocos) !== JSON.stringify(p.blocos)) (d.versoes = d.versoes || []).push({ id: uid(), post_id: o.id, titulo: o.titulo, blocos: o.blocos, autor_id: me.id, criado: agora() });
                p.autor_id = d.posts[i].autor_id; p.criado = d.posts[i].criado; p.editado = agora(); d.posts[i] = p;
            }
            const ids = new Set(segs.map(s => s.id));
            d.segredos = d.segredos.filter(s => s.post_id !== p.id || ids.has(s.id));
            segs.forEach(s => {
                const i = d.segredos.findIndex(x => x.id === s.id);
                const linha = { id: s.id, post_id: p.id, conteudo: s.conteudo, para: s.para || [], revelado: !!s.revelado };
                if (i >= 0) d.segredos[i] = linha; else d.segredos.push(linha);
            });
            gravarDB(d); return p;
        },
        async apagarPost(id) {
            const d = lerDB();
            d.posts = d.posts.filter(p => p.id !== id);
            d.segredos = d.segredos.filter(s => s.post_id !== id);
            d.comentarios = d.comentarios.filter(c => c.post_id !== id);
            d.reacoes = d.reacoes.filter(r => r.post_id !== id);
            d.votos = d.votos.filter(v => v.post_id !== id);
            d.salvos = d.salvos.filter(s => s.post_id !== id);
            d.notificacoes = d.notificacoes.filter(n => n.post_id !== id);
            gravarDB(d);
        },
        async fixar(id, valor) {
            const d = lerDB(); const p = d.posts.find(x => x.id === id); p.fixado = !!valor; gravarDB(d);
        },
        async segredos(postId) {
            const d = lerDB(); const me = this._me(d); const p = d.posts.find(x => x.id === postId);
            return d.segredos.filter(s => s.post_id === postId &&
                (s.revelado || (s.para || []).includes(me.id) || me.papel === 'mestre' || (p && p.autor_id === me.id)));
        },
        async revelarSegredo(id, valor) {
            const d = lerDB(); const s = d.segredos.find(x => x.id === id); s.revelado = !!valor; gravarDB(d);
        },
        async comentarios(postId) {
            return lerDB().comentarios.filter(c => c.post_id === postId).sort((a, b) => a.criado.localeCompare(b.criado));
        },
        async todosComentarios() { return lerDB().comentarios; },
        async comentar(postId, texto, paiId) {
            const d = lerDB(); const me = this._me(d);
            const c = { id: uid(), post_id: postId, autor_id: me.id, pai_id: paiId || null, texto, criado: agora() };
            d.comentarios.push(c); gravarDB(d); return c;
        },
        async apagarComentario(id) {
            const d = lerDB();
            const filhos = d.comentarios.filter(c => c.pai_id === id).map(c => c.id);
            d.comentarios = d.comentarios.filter(c => c.id !== id && !filhos.includes(c.id)); gravarDB(d);
        },
        async reacoes() { return lerDB().reacoes; },
        async alternarReacao(postId, selo) {
            const d = lerDB(); const me = this._me(d);
            const i = d.reacoes.findIndex(r => r.post_id === postId && r.user_id === me.id && r.selo === selo);
            if (i >= 0) d.reacoes.splice(i, 1); else d.reacoes.push({ post_id: postId, user_id: me.id, selo });
            gravarDB(d);
        },
        async personagens() {
            const d = lerDB(); const me = this._me(d);
            return d.personagens.filter(p => p.publico || p.dono_id === me.id || me.papel === 'mestre')
                .sort((a, b) => (b.atualizado || b.criado).localeCompare(a.atualizado || a.criado));
        },
        async personagem(id) { return (await this.personagens()).find(p => p.id === id) || null; },
        async salvarPersonagem(p, novo) {
            const d = lerDB(); const me = this._me(d);
            if (novo) { p.id = p.id || uid(); p.dono_id = me.id; p.criado = agora(); p.atualizado = agora(); d.personagens.push(p); }
            else {
                const i = d.personagens.findIndex(x => x.id === p.id);
                const o = d.personagens[i];
                if (o.dono_id !== me.id && me.papel !== 'mestre') throw new Error('Sem permissão.');
                p.dono_id = o.dono_id; p.criado = o.criado; p.atualizado = agora(); d.personagens[i] = p;
            }
            gravarDB(d); return p;
        },
        async apagarPersonagem(id) { const d = lerDB(); d.personagens = d.personagens.filter(p => p.id !== id); gravarDB(d); },
        async seguidores() { return lerDB().follows; },
        async alternarSeguir(id) {
            const d = lerDB(); const me = this._me(d);
            const i = d.follows.findIndex(f => f.follower_id === me.id && f.followed_id === id);
            if (i >= 0) d.follows.splice(i, 1); else d.follows.push({ follower_id: me.id, followed_id: id });
            gravarDB(d); return i < 0;
        },
        async notificacoes() {
            const d = lerDB(); const me = this._me(d);
            return d.notificacoes.filter(n => n.user_id === me.id).sort((a, b) => b.criado.localeCompare(a.criado));
        },
        async notificar(n) {
            const d = lerDB(); const me = this._me(d);
            if (!n.user_id || n.user_id === me.id) return;
            d.notificacoes.push({ id: uid(), user_id: n.user_id, de_id: me.id, tipo: n.tipo, post_id: n.post_id || null, texto: n.texto || '', lida: false, criado: agora() });
            gravarDB(d);
        },
        async marcarLidas() {
            const d = lerDB(); const me = this._me(d);
            d.notificacoes.forEach(n => { if (n.user_id === me.id) n.lida = true; }); gravarDB(d);
        },
        async recados(perfilId) { return lerDB().recados.filter(r => r.perfil_id === perfilId).sort((a, b) => b.criado.localeCompare(a.criado)); },
        async enviarRecado(perfilId, texto) {
            const d = lerDB(); const me = this._me(d);
            d.recados.push({ id: uid(), perfil_id: perfilId, autor_id: me.id, texto, criado: agora() }); gravarDB(d);
        },
        async apagarRecado(id) { const d = lerDB(); d.recados = d.recados.filter(r => r.id !== id); gravarDB(d); },
        async salvos() { const d = lerDB(); const me = this._me(d); return d.salvos.filter(s => s.user_id === me.id).map(s => s.post_id); },
        async alternarSalvo(postId) {
            const d = lerDB(); const me = this._me(d);
            const i = d.salvos.findIndex(s => s.user_id === me.id && s.post_id === postId);
            if (i >= 0) d.salvos.splice(i, 1); else d.salvos.push({ user_id: me.id, post_id: postId, criado: agora() });
            gravarDB(d); return i < 0;
        },
        async votos(postId) { return lerDB().votos.filter(v => v.post_id === postId); },
        async votar(postId, blocoId, opcao) {
            const d = lerDB(); const me = this._me(d);
            if (d.votos.some(v => v.post_id === postId && v.bloco_id === blocoId && v.user_id === me.id)) throw new Error('Você já votou nesta enquete.');
            d.votos.push({ post_id: postId, bloco_id: blocoId, user_id: me.id, opcao }); gravarDB(d);
        },
        ouvirBot() { },
        /* ----- rodada social: contratos, loja, classificados, caderno ----- */
        async aceites() { return lerDB().aceites; },
        async aceitarContrato(postId) {
            const d = lerDB(), me = this._me(d), p = d.posts.find(x => x.id === postId), c = p && p.meta && p.meta.contrato;
            if (!c || !c.ativo) throw new Error('Este contrato não existe mais.');
            if (d.aceites.some(x => x.post_id === postId && x.user_id === me.id)) return;
            if (c.vagas && d.aceites.filter(x => x.post_id === postId && x.estado !== 'recusado').length >= c.vagas) throw new Error('As vagas deste contrato acabaram.');
            d.aceites.push({ post_id: postId, user_id: me.id, entrega_post_id: null, nota: '', estado: 'aceito', criado: agora() }); gravarDB(d);
        },
        async sairContrato(postId, userId) {
            const d = lerDB(), me = this._me(d), uid2 = userId || me.id;
            if (uid2 !== me.id && me.papel !== 'mestre') throw new Error('Você não tem permissão para fazer isso.');
            d.aceites = d.aceites.filter(x => !(x.post_id === postId && x.user_id === uid2 && x.estado !== 'pago')); gravarDB(d);
        },
        async entregarContrato(postId, entregaId, nota) {
            const d = lerDB(), me = this._me(d), x = d.aceites.find(y => y.post_id === postId && y.user_id === me.id);
            if (!x) throw new Error('Aceite o contrato primeiro.');
            if (x.estado === 'pago') throw new Error('Este contrato já foi pago.');
            x.entrega_post_id = entregaId || null; x.nota = String(nota || '').slice(0, 400); x.estado = 'entregue'; gravarDB(d);
        },
        async recusarAceite(postId, userId) {
            const d = lerDB(), me = this._me(d); if (me.papel !== 'mestre') throw new Error('Só o Mestre faz isso.');
            const x = d.aceites.find(y => y.post_id === postId && y.user_id === userId); if (x && x.estado !== 'pago') x.estado = 'recusado'; gravarDB(d);
        },
        async pagarContrato(postId, userId) {      // no site de verdade quem paga é o bot; aqui a demonstração imita
            const d = lerDB(), me = this._me(d); if (me.papel !== 'mestre') throw new Error('Só o Mestre faz isso.');
            const p = d.posts.find(x => x.id === postId), c = p && p.meta && p.meta.contrato, x = d.aceites.find(y => y.post_id === postId && y.user_id === userId);
            if (!c || !x) throw new Error('Contrato ou aceite não encontrado.');
            if (x.estado === 'pago') throw new Error('Já foi pago.');
            const reg = (d.bot || {})[userId]; if (!reg) throw new Error('O jogador ainda não tem dados no bot.');
            reg.privado.monters = (reg.privado.monters || 0) + (+c.monters || 0);
            let xp = (reg.publico.xp || 0) + (+c.xp || 0);
            while (xp >= reg.publico.xp_prox) { xp -= reg.publico.xp_prox; reg.publico.nivel++; reg.publico.xp_prox = 50 * reg.publico.nivel ** 2 + 100 * reg.publico.nivel; }
            reg.publico.xp = xp; reg.publico.pct = Math.round(xp / reg.publico.xp_prox * 1000) / 10;
            x.estado = 'pago';
            d.livro.push({ chave: 'contrato:' + postId + ':' + userId, discord_id: userId, tipo: 'contrato', monters: +c.monters || 0, xp: +c.xp || 0, descricao: 'Contrato: ' + p.titulo, criado: agora() });
            gravarDB(d);
        },
        async loja() { return lerDB().loja.slice().sort((a, b) => a.preco - b.preco); },
        async catalogoBot() {
            return [['Itens', 'Espada Longa', 'Dano: 1d14', 5], ['Itens', 'Escudo', 'Se o bloqueio falhar, reduz 1d10 do dano', 5], ['Itens', 'Arco Curto', 'Alcance médio', 6],
                ['Cura', 'Poção de Cura Pequena', 'Recupera 10 de HP', 8], ['Cura', 'Poção de Cura Média', 'Recupera 20 de HP', 15], ['Cura', 'Erva Lunar', 'Erva de cura suave', 3],
                ['Vestes', 'Manto de Viajante', 'Protege do frio', 12], ['Vestes', 'Botas Reforçadas', 'Passos firmes', 10]]
                .map(x => Object.assign({ categoria: x[0], nome: x[1], descricao: x[2], preco: x[3] }, (lerDB().catEdit || {})[x[1]] || {}))
                .concat((lerDB().forja || []).filter(f => f.tipo !== 'magia').map(f => ({ categoria: (f.dados && f.dados.categoria) || 'Itens', nome: f.nome, descricao: f.dados.descricaoFinal || '', preco: +f.dados.preco || 0, forja: true })));
        },
        async usar(nome) {
            const d = lerDB(), me = this._me(d), reg = (d.bot || {})[me.id];
            const falha = m => { d.pedidos.push({ id: uid(), tipo: 'usar', solicitante: me.id, discord_id: me.id, dados: { nome }, status: 'erro', resultado: m, criado: agora(), processado: agora() }); gravarDB(d); throw new Error(m); };
            if (!reg) return falha('O bot ainda não tem dados seus.');
            const it = reg.privado.itens.find(x => x.nome === nome), pub = reg.publico, cura = +((/(\d+)\s*de HP/.exec((it && it.descricao) || '') || [])[1] || 0);
            if (!it || it.qtd < 1) return falha('Você não possui esse item no inventário.');
            const fj = (d.forja || []).find(f => f.nome === nome && f.dados.uso_ativo);
            if (fj) {
                if (fj.dados.uso_consome) { it.qtd -= 1; reg.privado.itens = reg.privado.itens.filter(x => x.qtd > 0); }
                const ped = { id: uid(), tipo: 'usar', solicitante: me.id, discord_id: me.id, dados: { nome }, status: 'ok', resultado: `Você usou ${nome}. A mensagem apareceu no chat do Discord (demonstração).`, criado: agora(), processado: agora() };
                d.pedidos.push(ped); gravarDB(d); return ped;
            }
            if (!cura) return falha(`${nome} não pode ser usado para curar.`);
            if (pub.hp_atual >= pub.hp_total) return falha('Seu HP já está cheio.');
            const novo = Math.min(pub.hp_atual + cura, pub.hp_total), ganho = novo - pub.hp_atual; pub.hp_atual = novo; it.qtd -= 1; reg.privado.itens = reg.privado.itens.filter(x => x.qtd > 0);
            const ped = { id: uid(), tipo: 'usar', solicitante: me.id, discord_id: me.id, dados: { nome }, status: 'ok', resultado: `Você usou ${nome} e recuperou ${ganho} de HP (${novo}/${pub.hp_total}).`, criado: agora(), processado: agora() };
            d.pedidos.push(ped); gravarDB(d); return ped;
        },
        _vd(d, pid) { d.virtudes = d.virtudes || {}; return d.virtudes[pid] = Object.assign({ atributos: {}, iniciais: RANK_PONTOS_INICIAIS, gastos_livres: 0 }, d.virtudes[pid] || {}); },
        async virtudesDe(pid, dono) {
            const d = lerDB(), v = this._vd(d, pid), reg = ((d.bot || {})[dono && dono.id] || {}).publico;
            return { atributos: Object.assign({}, v.atributos), iniciais: v.iniciais, livres: +((reg && reg.rank && reg.rank.livres) || 0) };
        },
        async aplicarRank(pid, lote) {
            const d = lerDB(), me = this._me(d), c = d.personagens.find(x => x.id === pid);
            if (!c || c.dono_id !== me.id) throw new Error('Você só pode distribuir pontos nos seus personagens.');
            const v = this._vd(d, pid), novo = Object.assign(rankPadrao().atributos, v.atributos); let gasto = 0;
            for (const [k, q] of Object.entries(lote || {})) { const n = Math.floor(+q || 0); if (!RANK_ATRIBUTOS.find(x => x.k === k)) throw new Error('Virtude inválida.'); if (n < 0) throw new Error('Depois do início, pontos não podem ser retirados. Só o narrador remove.'); novo[k] += n; gasto += n; }
            if (gasto < 1) throw new Error('Escolha quantos pontos aplicar.');
            const ini = v.iniciais > 0, lim = ini ? RANK_MAX_INICIAL : RANK_MAX_JOGADOR, reg = (d.bot || {})[me.id];
            const rkp = reg ? (reg.publico.rank = Object.assign({ livres: 0 }, reg.publico.rank || {})) : null, saldo = ini ? v.iniciais : (rkp ? rkp.livres : 0);
            if (gasto > saldo) throw new Error(ini ? `Gaste primeiro os ${v.iniciais} ponto(s) iniciais deste personagem.` : `Você só tem ${saldo} ponto(s) livre(s).`);
            for (const k in novo) if (novo[k] > lim) throw new Error(`${RANK_ATRIBUTOS.find(x => x.k === k).nome} passaria de ${lim}.${ini ? ' Na distribuição inicial o limite é 4.' : ' O 10 só o narrador libera.'}`);
            if (rankSoma(novo) > RANK_SOMA_MAX) throw new Error('A soma não pode passar de 70.');
            if (ini) v.iniciais -= gasto; else { rkp.livres -= gasto; v.gastos_livres += gasto; }
            v.atributos = novo;
            const txt = `${c.nome}: ${gasto} ponto(s) aplicado(s). Rank ${rankCalc(novo).rank}.`;
            Object.values(d.users || {}).filter(p => p.papel === 'mestre' && p.id !== me.id).forEach(m => d.notificacoes.push({ id: uid(), user_id: m.id, de_id: me.id, tipo: 'virtudes:' + pid, post_id: null, texto: 'distribuiu virtudes. ' + txt, lida: false, criado: agora() }));
            gravarDB(d);
            return { resultado: txt + ' O narrador foi avisado.' };
        },
        async darPontosRank(userId, qtd) {
            const d = lerDB(); if (this._me(d).papel !== 'mestre') throw new Error('Só o Mestre faz isso.');
            const reg = (d.bot || {})[userId]; if (!reg) throw new Error('Este jogador ainda não tem dados no bot.');
            qtd = Math.floor(+qtd || 0); if (qtd < 1 || qtd > 200) throw new Error('Quantidade inválida.');
            const rk = reg.publico.rank = Object.assign({ livres: 0 }, reg.publico.rank || {}); rk.livres += qtd; gravarDB(d);
            return { resultado: `+${qtd} ponto(s) de virtude.` };
        },
        async editarRank(pid, donoId, atributos, livres) {
            const d = lerDB(); if (this._me(d).papel !== 'mestre') throw new Error('Só o Mestre faz isso.');
            const v = this._vd(d, pid), novo = Object.assign(rankPadrao().atributos, v.atributos);
            for (const [k, q] of Object.entries(atributos || {})) { const n = Math.floor(+q); if (!RANK_ATRIBUTOS.find(x => x.k === k) || !(n >= 0 && n <= RANK_MAX_MESTRE)) throw new Error('Valor inválido (0 a 10).'); novo[k] = n; }
            if (rankSoma(novo) > RANK_SOMA_MAX) throw new Error('A soma não pode passar de 70.');
            v.atributos = novo;
            const reg = (d.bot || {})[donoId];
            if (reg && livres !== undefined && livres !== null && livres !== '') { const rk = reg.publico.rank = Object.assign({ livres: 0 }, reg.publico.rank || {}); rk.livres = Math.max(0, Math.min(200, Math.floor(+livres) || 0)); }
            gravarDB(d);
            return { resultado: `Virtudes atualizadas: Rank ${rankCalc(novo).rank}.` };
        },
        async resetarRank(pid, donoId) {
            const d = lerDB(); if (this._me(d).papel !== 'mestre') throw new Error('Só o Mestre faz isso.');
            const v = this._vd(d, pid), reg = (d.bot || {})[donoId];
            if (reg && v.gastos_livres) { const rk = reg.publico.rank = Object.assign({ livres: 0 }, reg.publico.rank || {}); rk.livres += v.gastos_livres; }
            d.virtudes[pid] = { atributos: {}, iniciais: RANK_PONTOS_INICIAIS, gastos_livres: 0 }; gravarDB(d);
            return { resultado: `Virtudes resetadas: ${RANK_PONTOS_INICIAIS} pontos iniciais devolvidos.` };
        },
        async descartar(nome, qtd) {
            const d = lerDB(), me = this._me(d), reg = (d.bot || {})[me.id], n = Math.max(1, Math.floor(+qtd || 1));
            const falha = m => { d.pedidos.push({ id: uid(), tipo: 'descartar', solicitante: me.id, discord_id: me.id, dados: { nome, qtd: n }, status: 'erro', resultado: m, criado: agora(), processado: agora() }); gravarDB(d); throw new Error(m); };
            if (!reg) return falha('O bot ainda não tem dados seus.');
            const it = reg.privado.itens.find(x => x.nome === nome);
            if (!it || it.qtd < n) return falha('Você não tem essa quantidade desse item.');
            it.qtd -= n; reg.privado.itens = reg.privado.itens.filter(x => x.qtd > 0);
            const ped = { id: uid(), tipo: 'descartar', solicitante: me.id, discord_id: me.id, dados: { nome, qtd: n }, status: 'ok', resultado: `Você descartou ${n}× ${nome}.`, criado: agora(), processado: agora() };
            d.pedidos.push(ped); gravarDB(d); return ped;
        },
        async presenca(estado) {
            const d = lerDB(), me = this._me(d), reg = (d.bot || {})[me.id];
            const falha = m => { throw new Error(m); };
            if (!reg || !reg.publico.id_jogador) return falha('Registre um ID de jogador no Discord primeiro (use /id).');
            const off = reg.publico.status === 'OFFLINE';
            if (estado === 'off' && off) return falha('Você já está OFFLINE e protegido.');
            if (estado === 'on' && !off) return falha('Você já está ONLINE.');
            reg.publico.status = estado === 'off' ? 'OFFLINE' : 'ONLINE';
            const ped = { id: uid(), tipo: 'presenca', solicitante: me.id, discord_id: me.id, dados: { estado }, status: 'ok', resultado: estado === 'off' ? 'Você está OFFLINE: seu personagem fica protegido.' : 'Você voltou ao RPG: proteção encerrada.', criado: agora(), processado: agora() };
            d.pedidos.push(ped); gravarDB(d); return ped;
        },
        async vender(nome, qtd) {
            qtd = Math.max(1, Math.min(99, Math.floor(+qtd || 1)));
            const d = lerDB(), me = this._me(d), reg = (d.bot || {})[me.id];
            const falha = m => { d.pedidos.push({ id: uid(), tipo: 'vender', solicitante: me.id, discord_id: me.id, dados: { nome, qtd }, status: 'erro', resultado: m, criado: agora(), processado: agora() }); gravarDB(d); throw new Error(m); };
            if (!reg) return falha('O bot ainda não tem dados seus. Use um comando no Discord primeiro.');
            const it = reg.privado.itens.find(x => x.nome === nome);
            if (!it || it.qtd < qtd) return falha(`Você não tem ${qtd}× ${nome} no inventário.`);
            if (!it.preco) return falha('Esse item não existe no banco de itens do bot, então não dá para vender.');
            const total = it.preco * qtd; it.qtd -= qtd; reg.privado.itens = reg.privado.itens.filter(x => x.qtd > 0); reg.privado.monters += total;
            const ped = { id: uid(), tipo: 'vender', solicitante: me.id, discord_id: me.id, dados: { nome, qtd }, status: 'ok', resultado: `Vendeu ${qtd}× ${nome} por ${total} Mønters.`, criado: agora(), processado: agora() };
            d.pedidos.push(ped); d.livro.push({ chave: 'venda:' + ped.id, discord_id: me.id, tipo: 'venda', monters: total, xp: 0, descricao: `Venda: ${qtd}× ${nome}`, criado: agora() });
            gravarDB(d); return ped;
        },
        async pagarJogador(userId, valor) {
            valor = Math.floor(+valor || 0);
            const d = lerDB(), me = this._me(d), reg = (d.bot || {})[me.id], dest = (d.bot || {})[userId], alvo = d.users.find(u => u.id === userId);
            const falha = m => { d.pedidos.push({ id: uid(), tipo: 'pagar_jogador', solicitante: me.id, discord_id: me.id, dados: { user_id: userId, valor }, status: 'erro', resultado: m, criado: agora(), processado: agora() }); gravarDB(d); throw new Error(m); };
            if (!reg || !dest || !alvo) return falha('As duas pessoas precisam ter conta no bot.');
            if (userId === me.id) return falha('Você não pode pagar a si mesmo.');
            if (valor <= 0) return falha('Valor inválido.');
            if (reg.privado.monters < valor) return falha(`Saldo insuficiente: você tem ${reg.privado.monters}.`);
            reg.privado.monters -= valor; dest.privado.monters += valor;
            const ped = { id: uid(), tipo: 'pagar_jogador', solicitante: me.id, discord_id: me.id, dados: { user_id: userId, valor }, status: 'ok', resultado: `Pagou ${valor} Mønters para ${alvo.nome}.`, criado: agora(), processado: agora() };
            d.pedidos.push(ped); d.livro.push({ chave: 'pagto:' + ped.id + ':de', discord_id: me.id, tipo: 'pagamento', monters: -valor, xp: 0, descricao: 'Pagamento para ' + alvo.nome, criado: agora() });
            gravarDB(d); return ped;
        },
        async grimorio() {
            return [['Iniciais', '🔥', 'Pirocinese', 'Controle do fogo. Dano: 1d12.', 300, ''], ['Iniciais', '✨', 'Teletransporte', 'Teleporta 3x por hora, até 3 locais/chats distantes.', 500, ''],
                ['Médios', '🌀', 'Hipnose', 'Controla o alvo por 5 turnos.', 700, ''], ['Médios', '🫥', 'Invisibilidade', 'Fica invisível por até 5 minutos, usos ilimitados.', 800, ''], ['Médios', '🛡️', 'Defesa Nível 1', 'Barreira azul. Resiste a 10 golpes.', 400, ''],
                ['Avançados', '❤️', 'Cura', 'Cura HP e doenças não terminais.', 1200, ''], ['Avançados', '🐉', "Thu'um", 'Fogo, gelo e voo.', 0, 'Requer coração de dragão e missão especial.']]
                .map(x => ({ categoria: x[0], emoji: x[1], nome: x[2], descricao: x[3], preco: x[4], nota: x[5] }))
                .concat((lerDB().forja || []).filter(f => f.tipo === 'magia').map(f => ({ categoria: f.dados.categoria || 'Outras', emoji: f.dados.emoji || '✦', nome: f.nome, descricao: f.dados.descricaoFinal || '', preco: +f.dados.preco || 0, nota: f.dados.nota || '' })));
        },
        async comprarMagia(nome) {
            const d = lerDB(), me = this._me(d), reg = (d.bot || {})[me.id], h = (await this.grimorio()).find(x => x.nome === nome);
            const falha = m => { d.pedidos.push({ id: uid(), tipo: 'comprar_magia', solicitante: me.id, discord_id: me.id, dados: { nome }, status: 'erro', resultado: m, criado: agora(), processado: agora() }); gravarDB(d); throw new Error(m); };
            if (!h) return falha('Habilidade não encontrada no grimório.');
            if (!h.preco) return falha('Essa habilidade não pode ser comprada. Consulte um Mestre.');
            if (!reg) return falha('O bot ainda não tem dados seus. Use um comando no Discord primeiro.');
            reg.publico.magias = reg.publico.magias || [];
            if (reg.publico.magias.includes(nome)) return falha('Você já possui essa habilidade!');
            if ((reg.privado.monters || 0) < h.preco) return falha(`Mønters insuficientes: você tem ${reg.privado.monters || 0} e a habilidade custa ${h.preco}.`);
            reg.privado.monters -= h.preco; reg.publico.magias.push(nome);
            const ped = { id: uid(), tipo: 'comprar_magia', solicitante: me.id, discord_id: me.id, dados: { nome }, status: 'ok', resultado: `Você aprendeu ${nome} por ${h.preco} Mønters.`, criado: agora(), processado: agora() };
            d.pedidos.push(ped); d.livro.push({ chave: 'magia:' + ped.id, discord_id: me.id, tipo: 'compra', monters: -h.preco, xp: 0, descricao: 'Grimório: ' + nome, criado: agora() });
            gravarDB(d); return ped;
        },
        async salvarItemLoja(it) {
            const d = lerDB(); if (this._me(d).papel !== 'mestre') throw new Error('Só o Mestre mexe na loja.');
            const l = { categoria: String(it.categoria || '').slice(0, 40), nome: String(it.nome).slice(0, 80), descricao: String(it.descricao || '').slice(0, 300), preco: Math.max(0, Math.floor(+it.preco || 0)), imagem: it.imagem || null, estoque: it.estoque === '' || it.estoque == null ? null : Math.max(0, Math.floor(+it.estoque)), ativo: it.ativo !== false };
            if (it.id) Object.assign(d.loja.find(x => x.id === it.id) || {}, l); else d.loja.push(Object.assign({ id: uid(), criado: agora() }, l));
            gravarDB(d);
        },
        async apagarItemLoja(id) { const d = lerDB(); d.loja = d.loja.filter(x => x.id !== id); gravarDB(d); },
        async comprar(itemId, qtd) {                // a demonstração imita o que o bot faz
            qtd = Math.max(1, Math.min(99, Math.floor(+qtd || 1)));
            const d = lerDB(), me = this._me(d), it = d.loja.find(x => x.id === itemId), reg = (d.bot || {})[me.id];
            const falha = m => { d.pedidos.push({ id: uid(), tipo: 'comprar', solicitante: me.id, discord_id: me.id, dados: { item_id: itemId, nome: it && it.nome, qtd }, status: 'erro', resultado: m, criado: agora(), processado: agora() }); gravarDB(d); throw new Error(m); };
            if (!it || !it.ativo) return falha('Este item não está mais à venda.');
            if (!reg) return falha('O bot ainda não tem dados seus. Use um comando no Discord primeiro.');
            if (it.estoque != null && it.estoque < qtd) return falha(it.estoque <= 0 ? 'Item esgotado.' : `Só restam ${it.estoque} em estoque.`);
            const total = it.preco * qtd;
            if ((reg.privado.monters || 0) < total) return falha(`Mønters insuficientes: você tem ${reg.privado.monters || 0} e a compra custa ${total}.`);
            reg.privado.monters -= total;
            const ex = reg.privado.itens.find(x => x.nome === it.nome); if (ex) ex.qtd += qtd; else reg.privado.itens.push({ nome: it.nome, qtd, descricao: it.descricao, preco: it.preco });
            if (it.estoque != null) it.estoque -= qtd;
            const ped = { id: uid(), tipo: 'comprar', solicitante: me.id, discord_id: me.id, dados: { item_id: itemId, nome: it.nome, qtd }, status: 'ok', resultado: `Comprou ${qtd}× ${it.nome} por ${total} Mønters.`, criado: agora(), processado: agora() };
            d.pedidos.push(ped);
            d.livro.push({ chave: 'compra:' + ped.id, discord_id: me.id, tipo: 'compra', monters: -total, xp: 0, descricao: `Loja: ${qtd}× ${it.nome}`, criado: agora() });
            gravarDB(d); return ped;
        },
        async esperarPedido(ped) { return ped; },
        async pedidos() { const d = lerDB(), me = this._me(d); return d.pedidos.filter(p => me.papel === 'mestre' || p.solicitante === me.id).sort((a, b) => b.criado.localeCompare(a.criado)).slice(0, 40); },
        async livro(did) {
            const d = lerDB(), me = this._me(d); if (did !== me.id && me.papel !== 'mestre') return [];
            return d.livro.filter(x => x.discord_id === did).sort((a, b) => b.criado.localeCompare(a.criado)).slice(0, 60);
        },
        async classificados() { return lerDB().classif.slice().sort((a, b) => b.criado.localeCompare(a.criado)); },
        async salvarClassificado(c) {
            const d = lerDB(), me = this._me(d);
            d.classif.push({ id: uid(), autor_id: me.id, titulo: String(c.titulo).slice(0, 100), descricao: String(c.descricao || '').slice(0, 500), preco: String(c.preco || '').slice(0, 60), status: 'aberto', criado: agora() }); gravarDB(d);
        },
        async mudarClassificado(id, status) {
            const d = lerDB(), me = this._me(d), x = d.classif.find(y => y.id === id);
            if (!x || (x.autor_id !== me.id && me.papel !== 'mestre')) throw new Error('Você não tem permissão para fazer isso.'); x.status = status; gravarDB(d);
        },
        async apagarClassificado(id) {
            const d = lerDB(), me = this._me(d), x = d.classif.find(y => y.id === id);
            if (!x || (x.autor_id !== me.id && me.papel !== 'mestre')) throw new Error('Você não tem permissão para fazer isso.'); d.classif = d.classif.filter(y => y.id !== id); gravarDB(d);
        },
        async caderno(userId) {
            const d = lerDB(), me = this._me(d); if (userId !== me.id && me.papel !== 'mestre') return [];
            return d.caderno.filter(x => x.user_id === userId).sort((a, b) => b.criado.localeCompare(a.criado));
        },
        async salvarCaderno(e) {
            const d = lerDB(), me = this._me(d);
            d.caderno.push({ id: uid(), user_id: me.id, personagem: String(e.personagem || '').slice(0, 60), tipo: e.tipo || 'nota', titulo: String(e.titulo || '').slice(0, 100), texto: String(e.texto || '').slice(0, 2000), criado: agora() }); gravarDB(d);
        },
        async apagarCaderno(id) { const d = lerDB(), me = this._me(d); d.caderno = d.caderno.filter(x => !(x.id === id && x.user_id === me.id)); gravarDB(d); },
        async forja() { return lerDB().forja.slice().sort((a, b) => a.nome.localeCompare(b.nome)); },
        async forjar(f) {
            const d = lerDB(), me = this._me(d); if (me.papel !== 'mestre') throw new Error('Só o Mestre usa a Forja.');
            const nome = String(f.nome || '').trim().slice(0, 80); if (!nome) throw new Error('Dê um nome.');
            const i = d.forja.findIndex(x => x.nome.toLowerCase() === nome.toLowerCase()), reg = { nome, tipo: f.tipo, dados: f, atualizado: agora() };
            if (i >= 0) d.forja[i] = reg; else d.forja.push(reg);
            if (f.tipo !== 'magia' && f.publicar) {
                const l = { categoria: f.categoria || '', nome, descricao: f.descricaoFinal || '', preco: +f.preco || 0, imagem: f.imagem || null, estoque: f.estoque === '' || f.estoque == null ? null : +f.estoque, ativo: true };
                const j = d.loja.findIndex(x => x.nome.toLowerCase() === nome.toLowerCase()); if (j >= 0) Object.assign(d.loja[j], l); else d.loja.push(Object.assign({ id: uid(), criado: agora() }, l));
            }
            gravarDB(d); return { resultado: `${nome} ${i >= 0 ? 'atualizado' : 'criado'} (demonstração: no site real o bot grava no jogo).` };
        },
        async apagarForja(nome) { const d = lerDB(); d.forja = d.forja.filter(x => x.nome !== nome); d.loja = d.loja.filter(x => x.nome !== nome); gravarDB(d); return { resultado: nome + ' removido.' }; },
        async darItem(userId, nome, qtd) {
            const d = lerDB(), reg = (d.bot || {})[userId]; if (!reg) throw new Error('Este jogador ainda não tem dados no bot.');
            const f = d.forja.find(x => x.nome === nome), ex = reg.privado.itens.find(x => x.nome === nome);
            if (ex) ex.qtd += qtd; else reg.privado.itens.push({ nome, qtd, descricao: f ? f.dados.descricaoFinal : '', preco: f ? +f.dados.preco || 0 : 0 });
            gravarDB(d); return { resultado: `Entregue ${qtd}× ${nome}.` };
        },
        async ajustarHp(userId, delta) {
            const d = lerDB(); if (this._me(d).papel !== 'mestre') throw new Error('Só o Mestre mexe no HP.');
            const reg = (d.bot || {})[userId]; if (!reg || !reg.publico.hp_total) throw new Error('Esse jogador ainda não tem HP registrado no bot.');
            const p = reg.publico, antes = p.hp_atual; p.hp_atual = Math.max(0, Math.min(p.hp_total, antes + Math.trunc(+delta || 0))); gravarDB(d);
            return { resultado: `HP ${antes} → ${p.hp_atual}/${p.hp_total}` };
        },
        async darMonters(userId, valor) {
            const d = lerDB(); if (this._me(d).papel !== 'mestre') throw new Error('Só o Mestre faz isso.');
            const reg = (d.bot || {})[userId]; if (!reg) throw new Error('Este jogador ainda não tem dados no bot.');
            valor = Math.trunc(+valor || 0); if (!valor) throw new Error('Valor inválido.');
            if (reg.privado.monters + valor < 0) throw new Error('O jogador não tem Mønters suficientes.');
            reg.privado.monters += valor; gravarDB(d); return { resultado: `${valor > 0 ? '+' : ''}${valor} Mønters (agora ${reg.privado.monters}).` };
        },
        async darXp(userId, valor) {
            const d = lerDB(); if (this._me(d).papel !== 'mestre') throw new Error('Só o Mestre faz isso.');
            const reg = (d.bot || {})[userId]; if (!reg) throw new Error('Este jogador ainda não tem dados no bot.');
            valor = Math.trunc(+valor || 0); if (valor < 1) throw new Error('Valor inválido.');
            const p = reg.publico; p.xp += valor; while (p.xp >= p.xp_prox) { p.xp -= p.xp_prox; p.nivel += 1; } p.pct = Math.round(p.xp / p.xp_prox * 1000) / 10; gravarDB(d);
            return { resultado: `+${valor} XP (nível ${p.nivel}).` };
        },
        async darReputacao(userId, valor, motivo) {
            const d = lerDB(); if (this._me(d).papel !== 'mestre') throw new Error('Só o Mestre faz isso.');
            const reg = (d.bot || {})[userId]; if (!reg) throw new Error('Este jogador ainda não tem dados no bot.');
            valor = Math.trunc(+valor || 0); if (!valor || Math.abs(valor) > 1000) throw new Error('O valor precisa estar entre 1 e 1000.');
            const r = reg.publico.reputacao = reg.publico.reputacao || { total: 0, titulo: 'Desconhecido' }; r.total = Math.max(0, r.total + valor); gravarDB(d); return { resultado: `${valor > 0 ? '+' : ''}${valor} de reputação (total ${r.total}).` };
        },
        async darHonra(userId, valor, motivo) {
            const d = lerDB(); if (this._me(d).papel !== 'mestre') throw new Error('Só o Mestre faz isso.');
            const reg = (d.bot || {})[userId]; if (!reg) throw new Error('Este jogador ainda não tem dados no bot.');
            valor = Math.trunc(+valor || 0); if (!valor || Math.abs(valor) > 500) throw new Error('O valor precisa estar entre 1 e 500.');
            const h = reg.publico.honra = reg.publico.honra || { total: 0, titulo: 'Anônimo' }, antes = h.total; h.total = Math.max(0, h.total + valor); gravarDB(d); return { resultado: `${h.total - antes > 0 ? '+' : ''}${h.total - antes} de honra (total ${h.total}).` };
        },
        async bestiario() { const d = lerDB(); if (this._me(d).papel !== 'mestre') return []; return (d.bestiario || []).slice().sort((a, b) => a.nome.localeCompare(b.nome)); },
        async salvarCriatura(c) {
            const d = lerDB(); if (this._me(d).papel !== 'mestre') throw new Error('Só o Mestre mexe no bestiário.');
            d.bestiario = d.bestiario || []; const i = c.id ? d.bestiario.findIndex(x => x.id === c.id) : -1;
            const reg = { id: c.id || uid(), nome: c.nome, dados: c.dados }; if (i >= 0) d.bestiario[i] = reg; else d.bestiario.push(reg); gravarDB(d); return reg;
        },
        async apagarCriatura(id) { const d = lerDB(); d.bestiario = (d.bestiario || []).filter(x => x.id !== id); gravarDB(d); },
        async editarItem(f) {
            const d = lerDB(); if (this._me(d).papel !== 'mestre') throw new Error('Só o Mestre edita itens.');
            if (d.forja.some(x => x.nome === f.nome)) throw new Error('Este item foi criado na Forja. Edite-o por lá.');
            d.catEdit = d.catEdit || {}; d.catEdit[f.nome] = { descricao: String(f.descricao || '').slice(0, 300), preco: Math.max(0, Math.floor(+f.preco || 0)) }; if (f.imagem !== undefined && (f.imagem === '' || /^https:\/\//.test(f.imagem))) d.catEdit[f.nome].imagem = f.imagem;
            d.loja.forEach(x => { if (x.nome === f.nome) Object.assign(x, d.catEdit[f.nome]); }); gravarDB(d); return { resultado: `${f.nome} atualizado: ${d.catEdit[f.nome].preco} Mønters.` };
        },
        /* ----- jogatina: combate, agenda, favoritos, avisos, guilda, histórico ----- */
        async combate() { const d = lerDB(); return d.combate || { ativo: false, turno: 0, rodada: 1, lista: [] }; },
        async salvarCombate(e) { const d = lerDB(); if (this._me(d).papel !== 'mestre') throw new Error('Só o Mestre mexe no combate.'); d.combate = e; gravarDB(d); },
        async sessoes() { return lerDB().sessoes.slice().sort((a, b) => a.quando.localeCompare(b.quando)); },
        async rsvps() { return lerDB().rsvp; },
        async salvarSessao(x) {
            const d = lerDB(), me = this._me(d); if (me.papel !== 'mestre') throw new Error('Só o Mestre marca sessões.');
            const l = { titulo: String(x.titulo).slice(0, 100), quando: x.quando, local: String(x.local || 'Discord').slice(0, 80), descricao: String(x.descricao || '').slice(0, 400) };
            if (x.id) Object.assign(d.sessoes.find(y => y.id === x.id) || {}, l); else d.sessoes.push(Object.assign({ id: uid(), criado_por: me.id, criado: agora() }, l));
            gravarDB(d);
        },
        async apagarSessao(id) { const d = lerDB(); d.sessoes = d.sessoes.filter(x => x.id !== id); d.rsvp = d.rsvp.filter(x => x.sessao_id !== id); gravarDB(d); },
        async responderSessao(sessaoId, resposta) {
            const d = lerDB(), me = this._me(d); d.rsvp = d.rsvp.filter(x => !(x.sessao_id === sessaoId && x.user_id === me.id));
            d.rsvp.push({ sessao_id: sessaoId, user_id: me.id, resposta, atualizado: agora() }); gravarDB(d);
        },
        async favoritos() { const d = lerDB(), me = this._me(d); return d.favoritos.filter(x => x.user_id === me.id).sort((a, b) => b.criado.localeCompare(a.criado)); },
        async alternarFavorito(f) {
            const d = lerDB(), me = this._me(d), i = d.favoritos.findIndex(x => x.user_id === me.id && x.tipo === f.tipo && x.ref === f.ref);
            if (i >= 0) { d.favoritos.splice(i, 1); gravarDB(d); return false; }
            d.favoritos.push({ user_id: me.id, tipo: f.tipo, ref: f.ref, titulo: String(f.titulo).slice(0, 120), link: f.link, criado: agora() }); gravarDB(d); return true;
        },
        /* ---- Diário de sessão, NPCs, push (Demo) ---- */
        async salvarResumoSessao(id, texto) { const d = lerDB(); if (this._me(d).papel !== 'mestre') throw new Error('Só o Mestre escreve o resumo.'); const s = d.sessoes.find(x => x.id === id); if (!s) throw new Error('Sessão não encontrada.'); s.resumo = String(texto || '').slice(0, 4000); gravarDB(d); },
        async fixarPrecoLoja(id, fixo) { const d = lerDB(); if (this._me(d).papel !== 'mestre') throw new Error('Só o Mestre fixa preços.'); const i = d.loja.find(x => x.id === id); if (i) i.preco_fixo = !!fixo; gravarDB(d); },
        async versoesPost(id) { const d = lerDB(); return (d.versoes || []).filter(v => v.post_id === id).sort((x, y) => y.criado.localeCompare(x.criado)); },
        async restaurarVersao(vid) { const d = lerDB(), v = (d.versoes || []).find(x => x.id === vid); if (!v) throw new Error('Versão não encontrada.'); const p = d.posts.find(x => x.id === v.post_id); const me = this._me(d);
            if (!p || (p.autor_id !== me.id && me.papel !== 'mestre')) throw new Error('Sem permissão.'); d.versoes.push({ id: uid(), post_id: p.id, titulo: p.titulo, blocos: p.blocos, autor_id: me.id, criado: agora() }); p.titulo = v.titulo; p.blocos = v.blocos; p.editado = agora(); gravarDB(d); },
        async prefsAvisos() { const d = lerDB(); return (d.prefs || {})[d.sessao] || { tipos_off: [], sil_ini: null, sil_fim: null, tz_min: 0 }; },
        async salvarPrefsAvisos(x) { const d = lerDB(); d.prefs = d.prefs || {}; d.prefs[d.sessao] = x; gravarDB(d); },
        async estacao() { const d = lerDB(); return (d.mundo || {}).estacao || 'auto'; },
        async salvarEstacao(c) { const d = lerDB(); if (this._me(d).papel !== 'mestre') throw new Error('Só o Mestre muda a estação.'); d.mundo = d.mundo || {}; d.mundo.estacao = c; gravarDB(d); },
        async clima() { const d = lerDB(); return (d.mundo || {}).clima || 'nenhum'; },
        async salvarClima(c) { const d = lerDB(); if (this._me(d).papel !== 'mestre') throw new Error('Só o Mestre muda o clima.'); d.mundo = d.mundo || {}; d.mundo.clima = c; gravarDB(d); },
        async selosDe(uid) { const d = lerDB(); return (d.selos || []).filter(s => s.user_id === uid).sort((x, y) => x.criado.localeCompare(y.criado)); },
        async darSelo(x) { const d = lerDB(), me = this._me(d); if (me.papel !== 'mestre') throw new Error('Só o Mestre entrega selos.'); d.selos = d.selos || [];
            const s = { id: uid(), user_id: x.user_id, nome: String(x.nome).slice(0, 40), icone: String(x.icone || '🏅').slice(0, 4), cor: x.cor || 'ouro', descricao: String(x.descricao || '').slice(0, 200), dado_por: me.id, criado: agora() }; d.selos.push(s); gravarDB(d); return s; },
        async tirarSelo(id) { const d = lerDB(); if (this._me(d).papel !== 'mestre') throw new Error('Só o Mestre remove selos.'); d.selos = (d.selos || []).filter(s => s.id !== id); gravarDB(d); },
        async npcs() { const d = lerDB(), m = this._me(d).papel === 'mestre'; d.npcs = d.npcs || []; return d.npcs.filter(n => m || n.visivel).sort((a, b) => a.nome.localeCompare(b.nome)); },
        async npcCompleto(id) { const d = lerDB(), m = this._me(d).papel === 'mestre'; const n = (d.npcs || []).find(x => x.id === id); if (!n || (!m && !n.visivel)) return null; return { npc: n, blocos: (d.npc_blocos || []).filter(b => b.npc_id === id && (m || b.revelado)).sort((a, b) => a.ordem - b.ordem) }; },
        async salvarNpc(x) { const d = lerDB(); if (this._me(d).papel !== 'mestre') throw new Error('Só o Mestre mexe nos NPCs.'); d.npcs = d.npcs || []; const l = { nome: String(x.nome).slice(0, 60), retrato: String(x.retrato || ''), resumo: String(x.resumo || '').slice(0, 400), visivel: !!x.visivel }; let r;
            if (x.id) { r = d.npcs.find(y => y.id === x.id); Object.assign(r, l); } else { r = Object.assign({ id: uid(), criado: agora() }, l); d.npcs.push(r); } gravarDB(d); return r; },
        async apagarNpc(id) { const d = lerDB(); if (this._me(d).papel !== 'mestre') throw new Error('Só o Mestre mexe nos NPCs.'); d.npcs = (d.npcs || []).filter(x => x.id !== id); d.npc_blocos = (d.npc_blocos || []).filter(b => b.npc_id !== id); gravarDB(d); },
        async salvarBloco(x) { const d = lerDB(); if (this._me(d).papel !== 'mestre') throw new Error('Só o Mestre mexe nos NPCs.'); d.npc_blocos = d.npc_blocos || []; const l = { titulo: String(x.titulo).slice(0, 80), texto: String(x.texto || '').slice(0, 2000), revelado: !!x.revelado };
            if (x.id) Object.assign(d.npc_blocos.find(b => b.id === x.id) || {}, l); else d.npc_blocos.push(Object.assign({ id: uid(), npc_id: x.npc_id, ordem: d.npc_blocos.filter(b => b.npc_id === x.npc_id).length }, l)); gravarDB(d); },
        async apagarBloco(id) { const d = lerDB(); if (this._me(d).papel !== 'mestre') throw new Error('Só o Mestre mexe nos NPCs.'); d.npc_blocos = (d.npc_blocos || []).filter(b => b.id !== id); gravarDB(d); },
        async salvarPush() { return true; }, async removerPush() { return true; },
        async relacoes() { const d = lerDB(); return d.relacoes || { nos: [], arestas: [] }; },
        async salvarRelacoes(v) { const d = lerDB(), me = this._me(d); if (me.papel !== 'mestre') throw new Error('Só o Mestre edita as relações.'); d.relacoes = v; gravarDB(d); return v; },
        async faixas() { const d = lerDB(); return d.faixas || {}; },
        async salvarFaixa(area, f) {
            const d = lerDB(), me = this._me(d); if (me.papel !== 'mestre') throw new Error('Só o Mestre muda as faixas.');
            d.faixas = d.faixas || {}; d.faixas[area] = { imagem: f.imagem || '', titulo: String(f.titulo || '').slice(0, 80), texto: String(f.texto || '').slice(0, 400), ate: f.ate || null }; gravarDB(d); return d.faixas;
        },
        async limparFaixa(area) { const d = lerDB(), me = this._me(d); if (me.papel !== 'mestre') throw new Error('Só o Mestre muda as faixas.'); d.faixas = d.faixas || {}; delete d.faixas[area]; gravarDB(d); return d.faixas; },
        async anunciar(a) {
            const d = lerDB(), me = this._me(d); if (me.papel !== 'mestre') throw new Error('Só o Mestre anuncia no Discord.');
            d.avisosfila.push({ id: uid(), tipo: a.tipo || 'aviso', titulo: String(a.titulo).slice(0, 120), texto: String(a.texto || '').slice(0, 600), link: a.link || null, criado: agora(), enviado: false }); gravarDB(d);
        },
        /* ---- Guildas e profissões (Demo: espelha as regras do bot) ---- */
        _gx(d) {
            if (!d.guildasx) {
                d.guildasx = {};
                Object.entries(d.bot || {}).forEach(([id, r]) => {
                    const g = r.publico.guilda; if (!g) return;
                    const G = d.guildasx[g.nome] = d.guildasx[g.nome] || { nome: g.nome, tag: g.tag || '', descricao: 'Guilda de demonstração, com dados de exemplo.', lema: 'Juntos, mais longe.', cor: '#8E44AD', lider: '', cofre: 640, membros: [], historico: [{ ts: agora(), quem: 'Alguém da guilda', tipo: 'deposito', valor: 100 }] };
                    G.membros.push({ tipo: 'jogador', id, nome: (d.users.find(u => u.id === id) || {}).nome || 'Jogador', cargo: g.cargo || 'Membro' });
                    if (g.cargo === 'Líder') G.lider = id;
                });
                Object.values(d.guildasx).forEach(G => { if (!G.lider && G.membros[0]) { G.lider = G.membros[0].id; G.membros[0].cargo = 'Líder'; } });
            }
            d.convitesx = d.convitesx || [];
            return d.guildasx;
        },
        _gsync(d) {
            Object.values(d.bot || {}).forEach(r => { delete r.publico.guilda; });
            Object.values(d.guildasx).forEach(G => G.membros.filter(m => m.tipo === 'jogador').forEach(m => { const r = d.bot[m.id]; if (r) r.publico.guilda = { nome: G.nome, tag: G.tag, cargo: m.cargo, membros: G.membros.length }; }));
            Object.entries(d.bot || {}).forEach(([id, r]) => { r.publico.convites = d.convitesx.filter(c => c.alvo === id).map(c => ({ id: c.id, guilda: c.guilda, expira: c.expira })); });
        },
        async guilda(nome) {
            const d = lerDB(), G = this._gx(d)[nome]; if (!G) return null;
            return Object.assign({}, G, { nivel: 2, xp: 120 + G.membros.length * 35, xp_prox: 600, limite: 30,
                missoes: [{ id: 'dep', tipo: 'diaria', texto: 'Depositar Mønters no cofre', meta: 200, atual: 120, xp: 50, cofre: 0, concluida: false }, { id: 'enc', tipo: 'semanal', texto: 'Entregar encomendas da semana', meta: 3, atual: 3, xp: 80, cofre: 120, concluida: true }], atualizado: agora() });
        },
        async guildasTodas() { const d = lerDB(); return Object.values(this._gx(d)).map(G => ({ nome: G.nome, tag: G.tag, n: G.membros.length })); },
        async guildaPriv(nome) {
            const d = lerDB(), me = this._me(d), G = this._gx(d)[nome]; if (!G) return null;
            if (me.papel !== 'mestre' && !G.membros.some(m => m.id === me.id)) return null;
            return { membros: G.membros.filter(m => m.tipo === 'jogador').map(m => { const r = d.bot[m.id] || { publico: {}, privado: {} }, p = r.publico; return { id: m.id, hp: p.hp_atual, hp_max: p.hp_total, monters: (r.privado || {}).monters, nivel: p.nivel, profissao: p.profissao, status: p.status, reputacao: (p.reputacao || {}).titulo, honra: (p.honra || {}).titulo }; }) };
        },
        async meusConvites() { const d = lerDB(), me = this._me(d); this._gx(d); return d.convitesx.filter(c => c.alvo === me.id); },
        async pedidoGuilda(tipo, x) {
            const d = lerDB(), me = this._me(d), gx = this._gx(d), E = m => { throw new Error(m); };
            const minha = Object.values(gx).find(G => G.membros.some(m => m.id === me.id));
            const staff = me.papel === 'mestre' && x.guilda, G = staff ? gx[x.guilda] : minha;
            const cargo = G && ((G.membros.find(m => m.id === me.id) || {}).cargo), lider = staff || cargo === 'Líder', gerente = lider || cargo === 'Oficial';
            const reg = d.bot[me.id], aviso = (alvo, texto) => d.notificacoes.push({ id: uid(), user_id: alvo, de_id: me.id, tipo: 'guilda', post_id: null, texto, lida: false, criado: agora() });
            let msg = 'Feito.';
            if (tipo === 'profissao_trocar') { const nomes = { ferreiro: '⚒️ Ferreiro', minerador: '⛏️ Minerador', lenhador: '🪓 Lenhador', alquimista: '⚗️ Alquimista', cacador: '🏹 Caçador', pescador: '🎣 Pescador', cozinheiro: '🍲 Cozinheiro', joalheiro: '💍 Joalheiro', herborista: '🌿 Herborista', escriba: '✒️ Escriba' }; if (!nomes[x.profissao]) E('Profissão desconhecida.'); const L = reg.privado.profissoes = reg.privado.profissoes || []; L.forEach(q => q.ativa = false); let q = L.find(z => z.chave === x.profissao); if (!q) { q = { chave: x.profissao, nome: nomes[x.profissao], nivel: 1, xp: 0, xp_prox: 12, max: 15 }; L.push(q); } q.ativa = true; reg.publico.profissao = { nome: nomes[x.profissao], nivel: q.nivel }; msg = `Agora você é ${nomes[x.profissao]}.`; }
            else if (tipo === 'profissao_sair') { delete reg.publico.profissao; (reg.privado.profissoes || []).forEach(q => q.ativa = false); msg = 'Você saiu da profissão. Seus níveis ficam guardados.'; }
            else if (tipo === 'guilda_criar') {
                if (minha) E('Você já está em uma guilda.'); const nome = String(x.nome || '').trim(); if (nome.length < 3) E('O nome deve ter de 3 a 30 caracteres.'); if (!/^[A-Za-z0-9]{2,5}$/.test(String(x.tag || ''))) E('A tag deve ter de 2 a 5 letras ou números.'); if (gx[nome]) E('Já existe uma guilda com esse nome ou essa tag.');
                gx[nome] = { nome, tag: String(x.tag).toUpperCase(), descricao: String(x.descricao || '').slice(0, 300) || 'Sem descrição ainda.', lema: String(x.lema || '').slice(0, 80), cor: '#8E44AD', lider: me.id, cofre: 0, membros: [{ tipo: 'jogador', id: me.id, nome: me.nome, cargo: 'Líder' }], historico: [] }; msg = `Guilda ${nome} criada. Você é o Líder.`;
            } else if (tipo === 'guilda_aceitar') {
                const c = d.convitesx.find(k => k.id === x.convite_id && k.alvo === me.id); if (!c) E('Esse convite não existe mais.'); if (minha) E('Você já está em uma guilda.');
                gx[c.guilda].membros.push({ tipo: 'jogador', id: me.id, nome: me.nome, cargo: 'Membro' }); d.convitesx = d.convitesx.filter(k => k.alvo !== me.id); msg = `Você entrou na guilda ${c.guilda}.`;
            } else if (tipo === 'guilda_recusar') { d.convitesx = d.convitesx.filter(k => k.id !== x.convite_id); msg = 'Convite recusado.'; }
            else {
                if (!G) E('Você não está em uma guilda.');
                const alvoC = x.alvo && (G.membros.find(m => m.id === x.alvo) || {}).cargo;
                if (tipo === 'guilda_editar') { if (!lider) E('Só o Líder edita a guilda.'); const nome = String(x.nome || G.nome).trim(); if (nome.length < 3) E('O nome deve ter de 3 a 30 caracteres.'); if (nome !== G.nome && gx[nome]) E('Já existe outra guilda com esse nome ou tag.'); delete gx[G.nome]; Object.assign(G, { nome, tag: String(x.tag || G.tag).toUpperCase(), descricao: String(x.descricao || '').slice(0, 300) || 'Sem descrição ainda.', lema: String(x.lema || '').slice(0, 80), cor: x.cor || G.cor }); ['icone_url', 'banner_url'].forEach(c => { if (c in x) { const v = String(x[c] || '').trim(); if (v && !/^https:\/\/\S{1,490}$/.test(v)) E('O link da imagem precisa começar com https:// e não ter espaços.'); G[c] = v; } }); gx[nome] = G; msg = 'Guilda atualizada.'; }
                else if (tipo === 'guilda_dissolver') { if (!lider) E('Só o Líder dissolve a guilda.'); delete gx[G.nome]; msg = `A guilda ${G.nome} foi dissolvida.`; }
                else if (tipo === 'guilda_convidar') { if (!gerente) E('Só o Líder e os Oficiais convidam.'); if (Object.values(gx).some(k => k.membros.some(m => m.id === x.alvo))) E('Essa pessoa já está em uma guilda.'); if (d.convitesx.some(c => c.alvo === x.alvo && c.guilda === G.nome)) E('Essa pessoa já tem um convite pendente da sua guilda.'); d.convitesx.push({ id: uid(), guilda: G.nome, alvo: x.alvo, expira: new Date(Date.now() + 864e5).toISOString() }); aviso(x.alvo, `${me.nome} convidou você para a guilda ${G.nome}.`); msg = 'Convite enviado.'; }
                else if (tipo === 'guilda_sair') { if (cargo === 'Líder') E('O Líder não pode sair: passe a liderança ou dissolva a guilda.'); G.membros = G.membros.filter(m => m.id !== me.id); msg = `Você saiu da guilda ${G.nome}.`; }
                else if (tipo === 'guilda_expulsar') { if (!alvoC) E('Essa pessoa não está na guilda.'); if (x.alvo === G.lider) E('O Líder não pode ser expulso.'); if (!(lider || (cargo === 'Oficial' && alvoC === 'Membro'))) E('Oficiais só expulsam Membros.'); G.membros = G.membros.filter(m => m.id !== x.alvo); aviso(x.alvo, `Você foi removido da guilda ${G.nome}.`); msg = 'Membro removido da guilda.'; }
                else if (tipo === 'guilda_cargo') { if (!lider) E('Só o Líder faz isso.'); if (!alvoC || x.alvo === G.lider || !['Oficial', 'Membro'].includes(x.cargo)) E('Cargo inválido.'); G.membros.find(m => m.id === x.alvo).cargo = x.cargo; msg = `Cargo alterado para ${x.cargo}.`; }
                else if (tipo === 'guilda_lider') { if (!lider) E('Só o Líder faz isso.'); if (!alvoC) E('Essa pessoa não está na guilda.'); G.membros.forEach(m => { if (m.id === G.lider) m.cargo = 'Oficial'; if (m.id === x.alvo) m.cargo = 'Líder'; }); G.lider = x.alvo; msg = 'Liderança transferida.'; }
                else if (tipo === 'guilda_depositar') { const v = Math.floor(+x.valor); if (!(v > 0)) E('Valor inválido.'); if ((reg.privado.monters || 0) < v) E('Saldo insuficiente.'); reg.privado.monters -= v; G.cofre += v; G.historico.push({ ts: agora(), quem: me.nome, tipo: 'deposito', valor: v }); msg = `${v} Mønters depositados no cofre.`; }
                else if (tipo === 'guilda_sacar') { if (!gerente) E('Só o Líder e os Oficiais sacam do cofre.'); const v = Math.floor(+x.valor); if (!(v > 0)) E('Valor inválido.'); if (!lider && v > 500) E('Oficiais podem sacar no máximo 500 Mønters por vez.'); if (G.cofre < v) E('O cofre não tem esse valor.'); G.cofre -= v; reg.privado.monters = (reg.privado.monters || 0) + v; G.historico.push({ ts: agora(), quem: me.nome, tipo: 'saque', valor: v }); msg = `${v} Mønters sacados do cofre.`; }
                else E('Tipo de pedido desconhecido.');
            }
            this._gsync(d); gravarDB(d); return { resultado: msg };
        },
        async historico(did) {
            const d = lerDB(), me = this._me(d); if (did !== me.id && me.papel !== 'mestre') return [];
            const ev = d.livro.filter(x => x.discord_id === did).map(x => ({ tipo: x.tipo, texto: x.descricao + (x.monters ? ` (${x.monters > 0 ? '+' : ''}${x.monters} Mønters)` : ''), criado: x.criado }));
            ev.push({ tipo: 'nivel', texto: 'Subiu para o nível 3', criado: new Date(Date.now() - 864e5 * 3).toISOString() }, { tipo: 'magia', texto: 'Aprendeu Pirocinese', criado: new Date(Date.now() - 864e5 * 5).toISOString() });
            return ev.sort((a, b) => b.criado.localeCompare(a.criado)).slice(0, 80);
        },
        async botTodos() { const d = lerDB(); return Object.entries(d.bot || {}).map(([id, r]) => ({ perfil_id: id, discord_id: id, dados: r.publico })); },
        async botJogador(perfil) {
            const d = lerDB(), me = this._me(d), reg = (d.bot || {})[perfil.id];
            if (!reg) return null;
            const pv = (perfil.id === me.id || me.papel === 'mestre') ? Object.assign({}, reg.privado, { itens: reg.privado.itens.map(i => Object.assign({}, i, (/\d+ de HP/.test(i.descricao || '') || (d.forja || []).some(f => f.nome === i.nome && f.dados.uso_ativo)) ? { usavel: true } : {})) }) : null;
            return { publico: reg.publico, privado: pv, atualizado: reg.atualizado };
        },
        async diagnosticoBot() {
            const d = lerDB(), me = this._me(d), n = Object.keys(d.bot || {}).length;
            return { discord: me.id, tabelas: true, sincronizados: n, ultimo: new Date().toISOString(), meu: !!(d.bot || {})[me.id],
                membros: me.papel === 'mestre' ? d.users.filter(u => u.aprovado).map(u => ({ nome: u.nome, discord_id: u.id, tem_dados: !!(d.bot || {})[u.id] })) : null };
        },
        async botPersonagens() { return { lista: (lerDB().bot_pjs || []).map(x => ({ id: x.id, discord_id: x.discord_id, nome: x.nome, avatar: x.avatar, msgs: x.msgs, ultimo: x.ultimo })) }; },
        /* ---- Leilão (Demo) ---- */
        async leiloes() {
            const d = lerDB(); d.leiloes = d.leiloes || [];
            d.leiloes.forEach(a => { if (a.estado === 'aberto' && new Date(a.termina) <= new Date()) { a.estado = a.lance_atual ? 'vendido' : 'sem_lance'; } });
            gravarDB(d); return d.leiloes.slice().sort((x, y) => new Date(y.criado) - new Date(x.criado));
        },
        async pedidoLeilao(tipo, x) {
            const d = lerDB(), me = this._me(d), E = m => { throw new Error(m); }; d.leiloes = d.leiloes || []; const reg = d.bot[me.id]; if (!reg) E('Seu personagem do bot não existe na demonstração.');
            let msg = 'Feito.';
            if (tipo === 'leilao_criar') {
                const q = Math.floor(+x.qtd || 1), p = Math.floor(+x.preco), h = +x.horas || 24; if (!x.item || !(p >= 1) || ![1, 6, 12, 24, 48].includes(h)) E('Confira os dados do leilão.');
                const it = (reg.privado.itens || []).find(i => i.nome === x.item); if (!it || it.qtd < q) E(`Você não tem ${q}× ${x.item} no inventário.`);
                it.qtd -= q; reg.privado.itens = reg.privado.itens.filter(i => i.qtd > 0);
                d.leiloes.push({ id: uid(), vendedor_id: me.id, vendedor_did: me.id, vendedor_nome: me.nome, item: x.item, qtd: q, preco_inicial: p, lance_atual: 0, lance_id: null, lance_did: null, lance_nome: null, termina: new Date(Date.now() + h * 36e5).toISOString(), estado: 'aberto', criado: agora() });
                msg = `Leilão aberto: ${q}× ${x.item}, lance inicial ${p} Mønters, por ${h}h.`;
            } else {
                const a = d.leiloes.find(z => z.id === x.id); if (!a || a.estado !== 'aberto') E('Esse leilão já acabou.');
                if (tipo === 'leilao_cancelar') { if (a.vendedor_id !== me.id && me.papel !== 'mestre') E('Só quem criou (ou o Mestre) cancela.'); if (a.lance_atual && me.papel !== 'mestre') E('Já existe lance: não dá mais para cancelar.'); a.estado = 'cancelado'; const dono = d.bot[a.vendedor_id]; const it = dono.privado.itens.find(i => i.nome === a.item); if (it) it.qtd += a.qtd; else dono.privado.itens.push({ nome: a.item, qtd: a.qtd }); msg = 'Leilão cancelado. O item voltou para o inventário.'; }
                else {
                    if (a.vendedor_id === me.id) E('Você não pode dar lance no seu próprio leilão.'); if (a.lance_id === me.id) E('O maior lance já é seu.');
                    const v = Math.floor(+x.valor), min = a.lance_atual ? a.lance_atual + Math.max(1, Math.floor(a.lance_atual / 20)) : a.preco_inicial;
                    if (!(v >= min)) E(`O lance mínimo agora é ${min} Mønters.`); if ((reg.privado.monters || 0) < v) E('Saldo insuficiente.');
                    reg.privado.monters -= v; if (a.lance_id && d.bot[a.lance_id]) d.bot[a.lance_id].privado.monters += a.lance_atual;
                    a.lance_atual = v; a.lance_id = me.id; a.lance_did = me.id; a.lance_nome = me.nome; msg = `Lance de ${v} Mønters aceito em ${a.qtd}× ${a.item}.`;
                }
            }
            gravarDB(d); return { resultado: msg };
        },
        async editarPersonagem(id, v) {
            const d = lerDB(), me = this._me(d), x = (d.bot_pjs || []).find(y => y.id === id);
            if (!x) throw new Error('Personagem não encontrado.'); if (x.discord_id !== me.id && me.papel !== 'mestre') throw new Error('Só o dono do personagem (ou o Mestre) edita a ficha.');
            x.ficha = { aparencia: v.aparencia || '', personalidade: v.personalidade || '', historia: v.historia || '', objetivo: v.objetivo || '' };
            if ('diario' in v) { x.diario = v.diario || null; x.diario_em = v.diario ? agora() : null; }
            gravarDB(d); return { resultado: 'Ficha atualizada.' };
        },
        async botPersonagemPriv(id) {
            const d = lerDB(), me = this._me(d), x = (d.bot_pjs || []).find(y => y.id === id);
            if (!x || (x.discord_id !== me.id && me.papel !== 'mestre')) return null;
            return { ficha: x.ficha || {}, diario: x.diario, diario_em: x.diario_em };
        },
        async checkins() { return lerDB().checkins; },
        async fazerCheckin(dia) {
            const d = lerDB(); const me = this._me(d);
            if (!d.checkins.some(c => c.user_id === me.id && c.dia === dia)) d.checkins.push({ user_id: me.id, dia }); gravarDB(d);
        },
        async enviarImagem(arquivo, max) {
            const b = await redimensionar(arquivo, max || 1400, 0.8);
            return blobParaDataURL(b);
        }
    };

    /* =====================================================
       MOTOR REAL (Supabase)
       ===================================================== */
    const Real = {
        modo: 'real', sb: null, _me: null,
        async _carregarLib() {
            if (window.supabase) return;
            await new Promise((ok, falha) => {
                const s = document.createElement('script');
                s.src = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.112.3';
                s.onload = ok; s.onerror = () => falha(new Error('Não foi possível carregar o Supabase. Verifique a internet.'));
                document.head.appendChild(s);
            });
        },
        _ok(r) { if (r.error) throw new Error(traduzir(r.error)); return r.data; },
        async init() {
            await this._carregarLib();
            this.sb = window.supabase.createClient(CFG.SUPABASE_URL, CFG.SUPABASE_ANON_KEY, {
                auth: { flowType: 'pkce', detectSessionInUrl: true, persistSession: true, autoRefreshToken: true }
            });
            const { data } = await this.sb.auth.getSession();
            if (new URLSearchParams(location.search).has('code') || location.search.includes('error')) {
                history.replaceState(null, '', location.pathname + location.hash);
            }
            if (!data.session) return { modo: 'real', me: null };
            for (let t = 0; ; t++) {      // internet instável não deve derrubar o login salvo
                try { this._me = await this._buscarPerfil(data.session.user.id); break; }
                catch (e) { if (t >= 2) throw e; await new Promise(r => setTimeout(r, 1200 * (t + 1))); }
            }
            return { modo: 'real', me: this._me };
        },
        async _buscarPerfil(id) {
            let ultimoErro = null;
            for (let i = 0; i < 6; i++) {
                const { data, error } = await this.sb.from('profiles').select('*').eq('id', id).maybeSingle();
                if (data) return data;
                ultimoErro = error;
                if (error) break;
                await new Promise(r => setTimeout(r, 500));
            }
            if (ultimoErro) throw new Error('Não consegui ler o seu perfil: ' + (ultimoErro.message || ultimoErro.code) + ' (código ' + (ultimoErro.code || '?') + ').');
            throw new Error('Seu perfil ainda não foi criado. Confira se o arquivo supabase.sql foi executado por inteiro.');
        },
        async entrar() {
            const { error } = await this.sb.auth.signInWithOAuth({
                provider: 'discord',
                options: { redirectTo: location.origin + location.pathname, scopes: 'identify' }
            });
            if (error) throw new Error(traduzir(error));
        },
        async sair() { await this.sb.auth.signOut(); this._me = null; },
        async perfis() { return this._ok(await this.sb.from('profiles').select('*').order('criado')); },
        async atualizarPerfil(patch) {
            const r = await this.sb.from('profiles').update(patch).eq('id', this._me.id).select().single();
            this._me = this._ok(r); return this._me;
        },
        async gerenciarMembro(id, patch) { this._ok(await this.sb.from('profiles').update(patch).eq('id', id)); },
        async posts() {
            return this._ok(await this.sb.from('posts').select('*').order('fixado', { ascending: false })
                .order('criado', { ascending: false }).limit(300));
        },
        async post(id) { return this._ok(await this.sb.from('posts').select('*').eq('id', id).maybeSingle()); },
        async salvarPost(p, segs, novo) {
            const linha = {
                tipo: p.tipo, titulo: p.titulo, capa: p.capa || null, tags: p.tags || [],
                visibilidade: p.visibilidade, para: p.para || [], blocos: p.blocos, meta: p.meta || {},
                fixado: !!p.fixado, rascunho: !!p.rascunho
            };
            let id = p.id;
            if (novo) {
                id = id || uid();
                this._ok(await this.sb.from('posts').insert(Object.assign({ id, autor_id: this._me.id }, linha)));
            } else {
                this._ok(await this.sb.from('posts').update(Object.assign({ editado: agora() }, linha)).eq('id', id));
            }
            const atuais = this._ok(await this.sb.from('segredos').select('id').eq('post_id', id)).map(s => s.id);
            const manter = new Set(segs.map(s => s.id));
            const apagar = atuais.filter(x => !manter.has(x));
            if (apagar.length) this._ok(await this.sb.from('segredos').delete().in('id', apagar));
            for (const s of segs) {
                const l = { post_id: id, conteudo: s.conteudo, para: s.para || [], revelado: !!s.revelado };
                if (atuais.includes(s.id)) this._ok(await this.sb.from('segredos').update(l).eq('id', s.id));
                else this._ok(await this.sb.from('segredos').insert(Object.assign({ id: s.id }, l)));
            }
            return Object.assign({}, p, { id });
        },
        async apagarPost(id) { this._ok(await this.sb.from('posts').delete().eq('id', id)); },
        async fixar(id, v) { this._ok(await this.sb.from('posts').update({ fixado: !!v }).eq('id', id)); },
        async segredos(postId) { return this._ok(await this.sb.from('segredos').select('*').eq('post_id', postId)); },
        async revelarSegredo(id, v) { this._ok(await this.sb.from('segredos').update({ revelado: !!v }).eq('id', id)); },
        async comentarios(postId) {
            return this._ok(await this.sb.from('comentarios').select('*').eq('post_id', postId).order('criado'));
        },
        async todosComentarios() { return this._ok(await this.sb.from('comentarios').select('id,post_id,autor_id')); },
        async comentar(postId, texto, paiId) {
            return this._ok(await this.sb.from('comentarios')
                .insert({ post_id: postId, autor_id: this._me.id, texto, pai_id: paiId || null }).select().single());
        },
        async apagarComentario(id) { this._ok(await this.sb.from('comentarios').delete().eq('id', id)); },
        async reacoes() { return this._ok(await this.sb.from('reacoes').select('*')); },
        async alternarReacao(postId, selo) {
            const q = { post_id: postId, user_id: this._me.id, selo };
            const { data } = await this.sb.from('reacoes').select('post_id').match(q);
            if (data && data.length) this._ok(await this.sb.from('reacoes').delete().match(q));
            else this._ok(await this.sb.from('reacoes').insert(q));
        },
        async personagens() {
            return this._ok(await this.sb.from('personagens').select('*').order('criado', { ascending: false }));
        },
        async personagem(id) { return this._ok(await this.sb.from('personagens').select('*').eq('id', id).maybeSingle()); },
        async salvarPersonagem(p, novo) {
            if (p.avatar && p.avatar.startsWith('data:')) p.avatar = await this._enviarBlob(dataURLparaBlob(p.avatar));
            const linha = { nome: p.nome, dados: p.dados, avatar: p.avatar || null, publico: !!p.publico };
            if (novo) {
                const id = p.id || uid();
                this._ok(await this.sb.from('personagens').insert(Object.assign({ id, dono_id: this._me.id }, linha)));
                return Object.assign({}, p, { id });
            }
            this._ok(await this.sb.from('personagens').update(Object.assign({ atualizado: agora() }, linha)).eq('id', p.id));
            return p;
        },
        async apagarPersonagem(id) { this._ok(await this.sb.from('personagens').delete().eq('id', id)); },
        async seguidores() { return this._ok(await this.sb.from('follows').select('follower_id,followed_id')); },
        async alternarSeguir(id) {
            const q = { follower_id: this._me.id, followed_id: id };
            const { data } = await this.sb.from('follows').select('followed_id').match(q);
            if (data && data.length) { this._ok(await this.sb.from('follows').delete().match(q)); return false; }
            this._ok(await this.sb.from('follows').insert(q)); return true;
        },
        async notificacoes() {
            return this._ok(await this.sb.from('notificacoes').select('*').eq('user_id', this._me.id).order('criado', { ascending: false }).limit(80));
        },
        async notificar(n) {
            if (!n.user_id || n.user_id === this._me.id) return;
            try { await this.sb.from('notificacoes').insert({ user_id: n.user_id, de_id: this._me.id, tipo: n.tipo, post_id: n.post_id || null, texto: n.texto || '' }); } catch (e) { }
        },
        async marcarLidas() { this._ok(await this.sb.from('notificacoes').update({ lida: true }).eq('user_id', this._me.id).eq('lida', false)); },
        async recados(perfilId) { return this._ok(await this.sb.from('recados').select('*').eq('perfil_id', perfilId).order('criado', { ascending: false }).limit(100)); },
        async enviarRecado(perfilId, texto) { this._ok(await this.sb.from('recados').insert({ perfil_id: perfilId, autor_id: this._me.id, texto })); },
        async apagarRecado(id) { this._ok(await this.sb.from('recados').delete().eq('id', id)); },
        async salvos() { return this._ok(await this.sb.from('salvos').select('post_id').eq('user_id', this._me.id)).map(s => s.post_id); },
        async alternarSalvo(postId) {
            const q = { user_id: this._me.id, post_id: postId };
            const { data } = await this.sb.from('salvos').select('post_id').match(q);
            if (data && data.length) { this._ok(await this.sb.from('salvos').delete().match(q)); return false; }
            this._ok(await this.sb.from('salvos').insert(q)); return true;
        },
        async votos(postId) { return this._ok(await this.sb.from('votos').select('*').eq('post_id', postId)); },
        async votar(postId, blocoId, opcao) {
            const r = await this.sb.from('votos').insert({ post_id: postId, bloco_id: blocoId, user_id: this._me.id, opcao });
            if (r.error) throw new Error(/duplicate|unique/i.test(r.error.message) ? 'Você já votou nesta enquete.' : traduzir(r.error));
        },
        async botJogador(perfil) {
            if (!perfil.discord_id) return { semDiscord: true };
            const [a, b] = await Promise.all([
                this.sb.from('bot_publico').select('dados,atualizado').eq('discord_id', perfil.discord_id).maybeSingle(),
                this.sb.from('bot_privado').select('dados').eq('discord_id', perfil.discord_id).maybeSingle()]);
            if (a.error) { if (/does not exist|schema cache|relation/i.test(a.error.message)) return { semTabelas: true }; throw new Error(traduzir(a.error)); }
            if (!a.data) return null;
            return { publico: a.data.dados, privado: b.data ? b.data.dados : null, atualizado: a.data.atualizado };
        },
        async diagnosticoBot() {
            const me = this._me, r = { discord: me.discord_id || null, tabelas: true, sincronizados: 0, ultimo: null, meu: false, membros: null };
            const a = await this.sb.from('bot_publico').select('discord_id,atualizado');
            if (a.error) { r.tabelas = false; return r; }
            r.sincronizados = a.data.length;
            r.ultimo = a.data.reduce((m, x) => (x.atualizado && (!m || x.atualizado > m)) ? x.atualizado : m, null);
            r.meu = !!(me.discord_id && a.data.some(x => x.discord_id === me.discord_id));
            if (me.papel === 'mestre') {
                const ps = await this.perfis(), com = new Set(a.data.map(x => x.discord_id));
                r.membros = ps.filter(p => p.aprovado).map(p => ({ nome: p.nome, discord_id: p.discord_id || null, tem_dados: !!(p.discord_id && com.has(p.discord_id)) }));
            }
            return r;
        },
        /* ----- rodada social: contratos, loja, classificados, caderno ----- */
        _tab(r) { if (r.error) { if (/does not exist|schema cache|relation/i.test(r.error.message)) throw new Error('Falta rodar o supabase-social.sql no Supabase.'); throw new Error(traduzir(r.error)); } return r.data; },
        async aceites() { return this._tab(await this.sb.from('contrato_aceites').select('*')); },
        async aceitarContrato(postId) {
            const r = await this.sb.from('contrato_aceites').insert({ post_id: postId, user_id: this._me.id, estado: 'aceito' });
            if (r.error && !/duplicate|unique/i.test(r.error.message)) this._tab(r);
        },
        async sairContrato(postId, userId) { this._tab(await this.sb.from('contrato_aceites').delete().match({ post_id: postId, user_id: userId || this._me.id }).neq('estado', 'pago')); },
        async entregarContrato(postId, entregaId, nota) {
            this._tab(await this.sb.from('contrato_aceites').update({ entrega_post_id: entregaId || null, nota: String(nota || '').slice(0, 400), estado: 'entregue' }).match({ post_id: postId, user_id: this._me.id }).neq('estado', 'pago'));
        },
        async recusarAceite(postId, userId) { this._tab(await this.sb.from('contrato_aceites').update({ estado: 'recusado' }).match({ post_id: postId, user_id: userId }).neq('estado', 'pago')); },
        async pagarContrato(postId, userId) {
            const alvo = (await this.perfis()).find(p => p.id === userId);
            if (!alvo || !alvo.discord_id) throw new Error('Este jogador não tem Discord ligado.');
            const r = this._ped(await this.sb.from('bot_pedidos').insert({ tipo: 'pagar_contrato', discord_id: alvo.discord_id, dados: { post_id: postId, user_id: userId } }).select().single());
            return this.esperarPedido(r);
        },
        async loja() { return this._tab(await this.sb.from('loja_itens').select('*').order('preco')); },
        async catalogoBot() { const r = await this.sb.from('bot_catalogo').select('*').order('categoria').order('nome'); return r.error ? [] : r.data; },
        async usar(nome) {
            const me = this._me; if (!me.discord_id) throw new Error('Seu perfil não tem Discord ligado.');
            const r = this._ped(await this.sb.from('bot_pedidos').insert({ tipo: 'usar', discord_id: me.discord_id, dados: { nome: String(nome).slice(0, 80) } }).select().single());
            return this.esperarPedido(r);
        },
        async virtudesDe(pid, dono) {
            const q = await this.sb.from('personagem_virtudes').select('atributos,iniciais').eq('personagem_id', pid).maybeSingle();
            if (q.error && !/does not exist|schema cache|relation/i.test(q.error.message)) throw new Error(traduzir(q.error));
            let livres = 0; try { const b = dono && dono.discord_id ? await this.botJogador(dono) : null; livres = +((b && b.publico && b.publico.rank && b.publico.rank.livres) || 0); } catch (e) { }
            const row = q.data;
            return { atributos: (row && row.atributos) || {}, iniciais: row ? row.iniciais : RANK_PONTOS_INICIAIS, livres };
        },
        async aplicarRank(pid, lote) {
            const me = this._me; if (!me.discord_id) throw new Error('Seu perfil não tem Discord ligado.');
            const r = this._ped(await this.sb.from('bot_pedidos').insert({ tipo: 'aplicar_rank', discord_id: me.discord_id, dados: { personagem_id: pid, lote } }).select().single());
            return this.esperarPedido(r);
        },
        async darPontosRank(userId, qtd) { return this._pedidoMestre('dar_pontos_rank', { user_id: userId, qtd }); },
        async editarRank(pid, donoId, atributos, livres) { return this._pedidoMestre('editar_rank', { personagem_id: pid, atributos, livres }); },
        async resetarRank(pid, donoId) { return this._pedidoMestre('resetar_rank', { personagem_id: pid }); },
        async descartar(nome, qtd) {
            const me = this._me; if (!me.discord_id) throw new Error('Seu perfil não tem Discord ligado.');
            const r = this._ped(await this.sb.from('bot_pedidos').insert({ tipo: 'descartar', discord_id: me.discord_id, dados: { nome: String(nome).slice(0, 80), qtd: Math.max(1, Math.min(999, Math.floor(+qtd || 1))) } }).select().single());
            return this.esperarPedido(r);
        },
        async presenca(estado) {
            const me = this._me; if (!me.discord_id) throw new Error('Seu perfil não tem Discord ligado.');
            const r = this._ped(await this.sb.from('bot_pedidos').insert({ tipo: 'presenca', discord_id: me.discord_id, dados: { estado: estado === 'off' ? 'off' : 'on' } }).select().single());
            return this.esperarPedido(r);
        },
        async vender(nome, qtd) {
            const me = this._me; if (!me.discord_id) throw new Error('Seu perfil não tem Discord ligado.');
            qtd = Math.max(1, Math.min(99, Math.floor(+qtd || 1)));
            const r = this._ped(await this.sb.from('bot_pedidos').insert({ tipo: 'vender', discord_id: me.discord_id, dados: { nome: String(nome).slice(0, 80), qtd } }).select().single());
            return this.esperarPedido(r);
        },
        async pagarJogador(userId, valor) {
            const me = this._me; if (!me.discord_id) throw new Error('Seu perfil não tem Discord ligado.');
            const r = this._ped(await this.sb.from('bot_pedidos').insert({ tipo: 'pagar_jogador', discord_id: me.discord_id, dados: { user_id: userId, valor: Math.floor(+valor || 0) } }).select().single());
            return this.esperarPedido(r);
        },
        async grimorio() { const r = await this.sb.from('bot_grimorio').select('*').order('preco').order('nome'); return r.error ? [] : r.data; },
        async comprarMagia(nome) {
            const me = this._me; if (!me.discord_id) throw new Error('Seu perfil não tem Discord ligado.');
            const r = this._ped(await this.sb.from('bot_pedidos').insert({ tipo: 'comprar_magia', discord_id: me.discord_id, dados: { nome: String(nome).slice(0, 80) } }).select().single());
            return this.esperarPedido(r);
        },
        async salvarItemLoja(it) {
            const l = { categoria: String(it.categoria || '').slice(0, 40), nome: String(it.nome).slice(0, 80), descricao: String(it.descricao || '').slice(0, 300), preco: Math.max(0, Math.floor(+it.preco || 0)), imagem: it.imagem || null, estoque: it.estoque === '' || it.estoque == null ? null : Math.max(0, Math.floor(+it.estoque)), ativo: it.ativo !== false };
            if (it.id) this._tab(await this.sb.from('loja_itens').update(l).eq('id', it.id)); else this._tab(await this.sb.from('loja_itens').insert(l));
        },
        async apagarItemLoja(id) { this._tab(await this.sb.from('loja_itens').delete().eq('id', id)); },
        async comprar(itemId, qtd) {
            const me = this._me; if (!me.discord_id) throw new Error('Seu perfil não tem Discord ligado.');
            qtd = Math.max(1, Math.min(99, Math.floor(+qtd || 1)));
            const r = this._ped(await this.sb.from('bot_pedidos').insert({ tipo: 'comprar', discord_id: me.discord_id, dados: { item_id: itemId, qtd } }).select().single());
            return this.esperarPedido(r);
        },
        async esperarPedido(ped) {                 // o bot processa em poucos segundos
            for (let i = 0; i < 14; i++) {
                await new Promise(ok => setTimeout(ok, 1500));
                const r = await this.sb.from('bot_pedidos').select('*').eq('id', ped.id).maybeSingle();
                if (r.data && r.data.status !== 'pendente') {
                    if (r.data.status === 'erro') throw new Error(r.data.resultado || 'O bot recusou o pedido.');
                    return r.data;
                }
            }
            throw new Error('O bot não respondeu a tempo. Confira se ele está ligado; o pedido continua na fila e será processado quando ele voltar.');
        },
        async pedidos() { return this._tab(await this.sb.from('bot_pedidos').select('*').order('criado', { ascending: false }).limit(40)); },
        async livro(did) { const r = await this.sb.from('bot_livro').select('*').eq('discord_id', did).order('criado', { ascending: false }).limit(60); return r.error ? [] : r.data; },
        async classificados() { return this._tab(await this.sb.from('classificados').select('*').order('criado', { ascending: false })); },
        async salvarClassificado(c) { this._tab(await this.sb.from('classificados').insert({ autor_id: this._me.id, titulo: String(c.titulo).slice(0, 100), descricao: String(c.descricao || '').slice(0, 500), preco: String(c.preco || '').slice(0, 60) })); },
        async mudarClassificado(id, status) { this._tab(await this.sb.from('classificados').update({ status }).eq('id', id)); },
        async apagarClassificado(id) { this._tab(await this.sb.from('classificados').delete().eq('id', id)); },
        async caderno(userId) { return this._tab(await this.sb.from('caderno').select('*').eq('user_id', userId).order('criado', { ascending: false })); },
        async salvarCaderno(e) { this._tab(await this.sb.from('caderno').insert({ user_id: this._me.id, personagem: String(e.personagem || '').slice(0, 60), tipo: e.tipo || 'nota', titulo: String(e.titulo || '').slice(0, 100), texto: String(e.texto || '').slice(0, 2000) })); },
        async apagarCaderno(id) { this._tab(await this.sb.from('caderno').delete().eq('id', id)); },
        async forja() { const r = await this.sb.from('bot_forja').select('*').order('nome'); return r.error ? [] : r.data; },
        _ped(r) {
            if (r.error && /row-level security|violates row-level|check constraint|permission denied/i.test(r.error.message || ''))
                throw new Error('O Supabase ainda não liberou este tipo de pedido. Rode o arquivo supabase-pedidos.sql no SQL Editor (e confira se seu perfil é Mestre e aprovado).');
            return this._tab(r);
        },
        async _pedidoMestre(tipo, dados) {
            const me = this._me; const r = this._ped(await this.sb.from('bot_pedidos').insert({ tipo, discord_id: me.discord_id || '0', dados }).select().single());
            return this.esperarPedido(r);
        },
        async forjar(f) { return this._pedidoMestre('forjar', f); },
        async apagarForja(nome) { return this._pedidoMestre('forjar_apagar', { nome }); },
        async darItem(userId, nome, qtd) { return this._pedidoMestre('dar_item', { user_id: userId, nome, qtd }); },
        async darMonters(userId, valor) { return this._pedidoMestre('dar_moneters', { user_id: userId, valor }); },
        async darXp(userId, valor) { return this._pedidoMestre('dar_xp', { user_id: userId, valor }); },
        async darReputacao(userId, valor, motivo) { return this._pedidoMestre('dar_reputacao', { user_id: userId, valor, motivo }); },
        async darHonra(userId, valor, motivo) { return this._pedidoMestre('dar_honra', { user_id: userId, valor, motivo }); },
        async bestiario() { const r = await this.sb.from('bestiario').select('*').order('nome'); return r.error ? [] : r.data; },
        async salvarCriatura(c) {
            const row = { nome: c.nome, dados: c.dados };
            if (c.id) return this._tab(await this.sb.from('bestiario').update(row).eq('id', c.id).select().single());
            return this._tab(await this.sb.from('bestiario').insert(row).select().single());
        },
        async apagarCriatura(id) { this._tab(await this.sb.from('bestiario').delete().eq('id', id)); },
        async editarItem(f) { return this._pedidoMestre('editar_item', f); },
        async ajustarHp(userId, delta) { return this._pedidoMestre('ajustar_hp', { user_id: userId, delta }); },
        /* ----- jogatina: combate, agenda, favoritos, avisos, guilda, histórico ----- */
        _jog(r) { if (r.error) { if (/does not exist|schema cache|relation/i.test(r.error.message)) throw new Error('Falta rodar o supabase-jogatina.sql no Supabase.'); throw new Error(traduzir(r.error)); } return r.data; },
        async combate() { const r = await this.sb.from('combate').select('estado').eq('id', 'mesa').maybeSingle(); if (r.error) return { ativo: false, turno: 0, rodada: 1, lista: [], semTabela: true }; return (r.data && r.data.estado) || { ativo: false, turno: 0, rodada: 1, lista: [] }; },
        async salvarCombate(e) { this._jog(await this.sb.from('combate').upsert({ id: 'mesa', estado: e, atualizado: agora(), por: this._me.id })); },
        async sessoes() { const r = await this.sb.from('sessoes').select('*').order('quando'); if (r.error) { if (/does not exist|schema cache|relation/i.test(r.error.message)) return []; throw new Error(traduzir(r.error)); } return r.data; },
        async rsvps() { const r = await this.sb.from('sessoes_rsvp').select('*'); return r.error ? [] : r.data; },
        async salvarSessao(x) {
            const l = { titulo: String(x.titulo).slice(0, 100), quando: x.quando, local: String(x.local || 'Discord').slice(0, 80), descricao: String(x.descricao || '').slice(0, 400) };
            if (x.id) this._jog(await this.sb.from('sessoes').update(l).eq('id', x.id)); else this._jog(await this.sb.from('sessoes').insert(l));
        },
        async apagarSessao(id) { this._jog(await this.sb.from('sessoes').delete().eq('id', id)); },
        async responderSessao(sessaoId, resposta) { this._jog(await this.sb.from('sessoes_rsvp').upsert({ sessao_id: sessaoId, user_id: this._me.id, resposta, atualizado: agora() })); },
        async favoritos() { const r = await this.sb.from('favoritos').select('*').eq('user_id', this._me.id).order('criado', { ascending: false }); return r.error ? [] : r.data; },
        async alternarFavorito(f) {
            const q = { user_id: this._me.id, tipo: f.tipo, ref: f.ref };
            const { data } = await this.sb.from('favoritos').select('ref').match(q);
            if (data && data.length) { this._jog(await this.sb.from('favoritos').delete().match(q)); return false; }
            this._jog(await this.sb.from('favoritos').insert(Object.assign({ titulo: String(f.titulo).slice(0, 120), link: f.link }, q))); return true;
        },
        async salvarResumoSessao(id, texto) { this._jog(await this.sb.from('sessoes').update({ resumo: String(texto || '').slice(0, 4000) }).eq('id', id)); },
        async fixarPrecoLoja(id, fixo) { const r = await this.sb.from('loja_itens').update({ preco_fixo: !!fixo }).eq('id', id); if (r.error) { if (/preco_fixo|schema cache/i.test(r.error.message)) throw new Error('Falta rodar o supabase-mercado.sql no Supabase.'); throw new Error(traduzir(r.error)); } },
        async versoesPost(id) { const r = await this.sb.from('posts_versoes').select('*').eq('post_id', id).order('criado', { ascending: false }); return r.error ? [] : r.data; },
        async restaurarVersao(vid) { const v = await this.sb.from('posts_versoes').select('*').eq('id', vid).maybeSingle(); if (v.error || !v.data) throw new Error('Versão não encontrada.');
            const r = await this.sb.from('posts').update({ titulo: v.data.titulo, blocos: v.data.blocos, editado: agora() }).eq('id', v.data.post_id); if (r.error) throw new Error(traduzir(r.error)); },
        async prefsAvisos() { const r = await this.sb.from('notif_prefs').select('*').eq('user_id', this._me.id).maybeSingle(); return (r && r.data) || { tipos_off: [], sil_ini: null, sil_fim: null, tz_min: 0 }; },
        async salvarPrefsAvisos(x) { const r = await this.sb.from('notif_prefs').upsert({ user_id: this._me.id, tipos_off: x.tipos_off, sil_ini: x.sil_ini, sil_fim: x.sil_fim, tz_min: x.tz_min }); if (r.error) { if (/schema cache|relation/i.test(r.error.message)) throw new Error('Falta rodar o supabase-sistemas.sql no Supabase.'); throw new Error(traduzir(r.error)); } },
        async estacao() { const r = await this.sb.from('mundo_config').select('valor').eq('chave', 'estacao').maybeSingle(); return (r && r.data && r.data.valor && r.data.valor.estacao) || 'auto'; },
        async salvarEstacao(c) { const r = await this.sb.from('mundo_config').upsert({ chave: 'estacao', valor: { estacao: c }, atualizado: agora() }); if (r.error) throw new Error(r.error.message); },
        async clima() { const r = await this.sb.from('mundo_config').select('valor').eq('chave', 'clima').maybeSingle(); return (r && r.data && r.data.valor && r.data.valor.clima) || 'nenhum'; },
        async salvarClima(c) { const r = await this.sb.from('mundo_config').upsert({ chave: 'clima', valor: { clima: c }, atualizado: agora() }); if (r.error) { if (/schema cache|relation/i.test(r.error.message)) throw new Error('Falta rodar o supabase-visual.sql no Supabase.'); throw new Error(traduzir(r.error)); } },
        async selosDe(uid) { const r = await this.sb.from('selos_perso').select('*').eq('user_id', uid).order('criado'); return r.error ? [] : r.data; },
        async darSelo(x) { const r = await this.sb.from('selos_perso').insert({ user_id: x.user_id, nome: String(x.nome).slice(0, 40), icone: String(x.icone || '🏅').slice(0, 4), cor: x.cor || 'ouro', descricao: String(x.descricao || '').slice(0, 200) }).select().single(); if (r.error) { if (/does not exist|schema cache|relation/i.test(r.error.message)) throw new Error('Falta rodar o supabase-selos.sql no Supabase.'); throw new Error(traduzir(r.error)); } return r.data; },
        async tirarSelo(id) { const r = await this.sb.from('selos_perso').delete().eq('id', id); if (r.error) throw new Error(traduzir(r.error)); },
        async npcs() { const r = await this.sb.from('npcs').select('*').order('nome'); return r.error ? [] : r.data; },
        async npcCompleto(id) { const n = await this.sb.from('npcs').select('*').eq('id', id).maybeSingle(); if (n.error || !n.data) return null; const b = await this.sb.from('npc_blocos').select('*').eq('npc_id', id).order('ordem'); return { npc: n.data, blocos: b.error ? [] : b.data }; },
        async salvarNpc(x) { const l = { nome: String(x.nome).slice(0, 60), retrato: String(x.retrato || ''), resumo: String(x.resumo || '').slice(0, 400), visivel: !!x.visivel };
            const r = x.id ? await this.sb.from('npcs').update(l).eq('id', x.id).select().single() : await this.sb.from('npcs').insert(l).select().single(); if (r.error) throw new Error(traduzir(r.error)); return r.data; },
        async apagarNpc(id) { const r = await this.sb.from('npcs').delete().eq('id', id); if (r.error) throw new Error(traduzir(r.error)); },
        async salvarBloco(x) { const l = { titulo: String(x.titulo).slice(0, 80), texto: String(x.texto || '').slice(0, 2000), revelado: !!x.revelado };
            const r = x.id ? await this.sb.from('npc_blocos').update(l).eq('id', x.id) : await this.sb.from('npc_blocos').insert(Object.assign({ npc_id: x.npc_id, ordem: x.ordem || 0 }, l)); if (r.error) throw new Error(traduzir(r.error)); },
        async apagarBloco(id) { const r = await this.sb.from('npc_blocos').delete().eq('id', id); if (r.error) throw new Error(traduzir(r.error)); },
        async salvarPush(sub) { const r = await this.sb.from('push_subs').upsert({ endpoint: sub.endpoint, dados: sub }); if (r.error) throw new Error(traduzir(r.error)); return true; },
        async removerPush(endpoint) { await this.sb.from('push_subs').delete().eq('endpoint', endpoint); return true; },
        async relacoes() { const r = await this.sb.from('site_relacoes').select('dados').eq('id', 'mesa').maybeSingle(); return (!r.error && r.data && r.data.dados) || { nos: [], arestas: [] }; },
        async salvarRelacoes(v) { this._ok(await this.sb.from('site_relacoes').upsert({ id: 'mesa', dados: v, atualizado: new Date().toISOString() })); return v; },
        async faixas() { const r = await this.sb.from('site_faixas').select('area,imagem,titulo,texto,ate'); const o = {}; if (!r.error) (r.data || []).forEach(x => { o[x.area] = x; }); return o; },
        async salvarFaixa(area, f) {
            this._ok(await this.sb.from('site_faixas').upsert({ area, imagem: f.imagem || '', titulo: String(f.titulo || '').slice(0, 80), texto: String(f.texto || '').slice(0, 400), ate: f.ate || null, atualizado: new Date().toISOString() }));
            return this.faixas();
        },
        async limparFaixa(area) { this._ok(await this.sb.from('site_faixas').delete().eq('area', area)); return this.faixas(); },
        async anunciar(a) { this._jog(await this.sb.from('site_avisos').insert({ tipo: a.tipo || 'aviso', titulo: String(a.titulo).slice(0, 120), texto: String(a.texto || '').slice(0, 600), link: a.link || null })); },
        async guilda(nome) { const r = await this.sb.from('bot_guildas').select('dados,atualizado').eq('nome', nome).maybeSingle(); if (r.error || !r.data) return null; return Object.assign({}, r.data.dados, { atualizado: r.data.atualizado }); },
        async guildasTodas() { const r = await this.sb.from('bot_guildas').select('nome,dados'); return r.error ? [] : r.data.map(x => ({ nome: x.nome, tag: x.dados.tag, n: (x.dados.membros || []).length })); },
        async guildaPriv(nome) { const r = await this.sb.from('bot_guildas_priv').select('dados').eq('nome', nome).maybeSingle(); return r.error || !r.data ? null : r.data.dados; },
        async meusConvites() { const me = this._me; if (!me.discord_id) return []; const r = await this.botJogador(me); return ((r && r.publico && r.publico.convites) || []).map(c => Object.assign({ alvo: me.discord_id }, c)); },
        async pedidoGuilda(tipo, dados) {
            const me = this._me; if (!me.discord_id) throw new Error('Seu perfil não tem Discord ligado.');
            const r = this._ped(await this.sb.from('bot_pedidos').insert({ tipo, discord_id: me.discord_id, dados }).select().single());
            return this.esperarPedido(r);
        },
        async historico(did) { const r = await this.sb.from('bot_historico').select('tipo,texto,criado').eq('discord_id', did).order('criado', { ascending: false }).limit(80); return r.error ? [] : r.data; },
        async botTodos() {
            const [a, b] = await Promise.all([this.sb.from('bot_publico').select('discord_id,dados'), this.sb.from('profiles').select('id,discord_id')]);
            if (a.error) return [];
            const m = new Map((b.data || []).map(p => [p.discord_id, p.id]));
            return (a.data || []).map(x => ({ perfil_id: m.get(x.discord_id) || null, discord_id: x.discord_id, dados: x.dados })).filter(x => x.perfil_id);
        },
        ouvirBot(cb) {
            if (this._canalBot) return;
            const ch = this.sb.channel('bot-ao-vivo');
            ['bot_publico', 'bot_privado', 'bot_personagens', 'bot_personagens_priv'].forEach(t =>
                ch.on('postgres_changes', { event: '*', schema: 'public', table: t }, () => cb()));
            ch.subscribe();
            try {      // tabelas da rodada social (se ainda não existirem, só este canal falha)
                const c2 = this.sb.channel('social-ao-vivo');
                ['bot_pedidos', 'bot_livro', 'contrato_aceites', 'loja_itens'].forEach(t => c2.on('postgres_changes', { event: '*', schema: 'public', table: t }, () => cb()));
                c2.subscribe();
            } catch (e) { }
            try {      // tabelas da jogatina, em canal separado: se faltar o SQL, só este canal falha
                const c3 = this.sb.channel('jogatina-ao-vivo');
                ['combate', 'sessoes', 'sessoes_rsvp', 'bot_guildas', 'bot_historico', 'bot_forja'].forEach(t => c3.on('postgres_changes', { event: '*', schema: 'public', table: t }, () => cb()));
                c3.subscribe();
            } catch (e) { }
            this._canalBot = ch;
        },
        async botPersonagens() {
            const r = await this.sb.from('bot_personagens').select('*').order('ultimo', { ascending: false, nullsFirst: false });
            if (r.error) { if (/does not exist|schema cache|relation/i.test(r.error.message)) return { semTabelas: true, lista: [] }; throw new Error(traduzir(r.error)); }
            return { lista: r.data || [] };
        },
        async leiloes() { const r = await this.sb.from('leilao').select('*').order('criado', { ascending: false }).limit(200); return r.error ? [] : r.data; },
        async pedidoLeilao(tipo, dados) {
            const me = this._me; if (!me.discord_id) throw new Error('Seu perfil não tem Discord ligado.');
            const r = this._ped(await this.sb.from('bot_pedidos').insert({ tipo, discord_id: me.discord_id, dados }).select().single());
            return this.esperarPedido(r);
        },
        async editarPersonagem(id, v) {
            const me = this._me; if (!me.discord_id) throw new Error('Seu perfil não tem Discord ligado.');
            const r = this._ped(await this.sb.from('bot_pedidos').insert({ tipo: 'personagem_editar', discord_id: me.discord_id, dados: Object.assign({ personagem_id: id }, v) }).select().single());
            return this.esperarPedido(r);
        },
        async botPersonagemPriv(id) {
            const r = await this.sb.from('bot_personagens_priv').select('ficha,diario,diario_em').eq('id', id).maybeSingle();
            if (r.error) return null;
            return r.data;
        },
        async checkins() { return this._ok(await this.sb.from('checkins').select('user_id,dia')); },
        async fazerCheckin(dia) {
            const r = await this.sb.from('checkins').insert({ user_id: this._me.id, dia });
            if (r.error && !/duplicate|unique/i.test(r.error.message)) throw new Error(traduzir(r.error));
        },
        async _enviarBlob(blob) {
            const caminho = `${this._me.id}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.jpg`;
            this._ok(await this.sb.storage.from('midia').upload(caminho, blob, { contentType: 'image/jpeg', cacheControl: '31536000' }));
            return this.sb.storage.from('midia').getPublicUrl(caminho).data.publicUrl;
        },
        async enviarImagem(arquivo, max) {
            const b = await redimensionar(arquivo, max || 1400, 0.82);
            return this._enviarBlob(b);
        }
    };

    function traduzir(e) {
        const m = (e && e.message) || String(e);
        if (/row-level security|violates row-level/i.test(m)) return 'Você não tem permissão para fazer isso.';
        if (/JWT|expired/i.test(m)) return 'Sua sessão expirou. Entre de novo.';
        if (/Failed to fetch|NetworkError/i.test(m)) return 'Sem conexão com o servidor. Verifique a internet.';
        if (/Bucket not found/i.test(m)) return 'O armazenamento de imagens não foi criado. Rode o supabase.sql de novo.';
        return m;
    }

    window.API = REAL ? Real : Demo;
    window.API.redimensionar = redimensionar;
    window.API.uid = uid;
})();
