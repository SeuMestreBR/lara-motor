/*! Lara · by SeuMestreBR · https://github.com/SeuMestreBR/lara-motor · Uso livre, com crédito obrigatório: veja LICENSE */
// JANELA: a Lara dentro do Kore. O index.js instalado é a soma de lara.js + orbe.js + conversa.js + pedidos.js + texto.js + este arquivo (monte com ./pacote.sh).
// O Kore entrega ao plugin: fetch, localStorage e kore. A Lara fala com o chat pelas mesmas rotas que a janela usa (/api/session…).
(() => {
  'use strict';
  const fr = laraIdioma.t; // fr`…`: a frase no idioma escolhido
  /** Monta tudo. Trocou o idioma: desmonta e monta de novo. */
  const montar = (recado = '') => {
  const { Lara, LaraOrbe, montarConversa, laraPedidos } = window, { PEDIDOS } = laraPedidos, T = window.laraTexto;
  const VERSAO = '__VERSAO__', REPO = '__REPO__', ENDERECO = `${REPO}/releases/latest/download/lara-motor.zip`; // ./pacote.sh põe aqui o que está no kore.json
  window.laraNoKore?.sair(); // versão nova por cima da antiga: a antiga desliga
  const GOOGLE = 'https://generativelanguage.googleapis.com';
  const TAMANHOS = { pequeno: 100, medio: 140, grande: 200 };
  const LIGA = { legenda: 'sim', transcrever: 'nao', avisar: 'sim', avisarVoz: 'sim' }; // como cada opção vem de fábrica
  const ler = (k) => { try { return localStorage.getItem(`lara.${k}`) || ''; } catch { return ''; } }, por = (k, v) => { try { v ? localStorage.setItem(`lara.${k}`, v) : localStorage.removeItem(`lara.${k}`); } catch { /* sem espaço: vale só até fechar */ } };
  // idioma: o escolhido nos ajustes; vazio, o mesmo do Kore. Quem já usava antes de haver inglês continua em português
  const anterior = ler('versao'), doKore = () => laraIdioma.perto(document.documentElement.lang); if (!ler('idioma') && (anterior ? T.maior('1.5.0', anterior) : ler('chave'))) por('idioma', 'pt');
  laraIdioma.usar(ler('idioma') || doKore()); const trocarIdioma = (qual, recado = 'Idioma trocado. Clique no orbe para conversar.') => { por('idioma', qual); sair(); montar(recado); };
  const seguirKore = new MutationObserver(() => { if (!ler('idioma') && doKore() !== laraIdioma.atual) { sair(); montar(); } }); seguirKore.observe(document.documentElement, { attributeFilter: ['lang'] });
  /** Como ela se chama: o nome escolhido nos ajustes; vazio, Lara. */
  const ela = () => montarConversa.nome(ler('nomeDela')) || 'Lara';

  const ligado = (k) => (ler(k) || LIGA[k]) === 'sim';

  /** Instalado por repositório, o Kore troca o id do plugin pelo nome do repositório: o certo está no aviso que ele põe antes do nosso estilo. */
  const folha = document.getElementById('kore-plugins-style'), abrirAjustes = () => kore.openHub(folha?.textContent.split('.lara-k')[0].match(/\/\* plugin:([\w-]+) \*\//g)?.at(-1).slice(10, -3));

  // ---- o chat do Kore ----
  // O endereço dele muda a cada vez que abre; a própria janela o usa o tempo todo, então basta ver com quem ela fala.
  const portas = new Set(); let porta = '';
  const notar = (es) => { for (const { name } of es) { let u; try { u = new URL(name); } catch { continue; } if (/^(127\.0\.0\.1|localhost)$/.test(u.hostname) && u.port !== '41990' && u.pathname.startsWith('/api/')) { portas.delete(u.origin); portas.add(u.origin); } } };
  notar(performance.getEntriesByType('resource')); const vigia = new PerformanceObserver((l) => notar(l.getEntries())); vigia.observe({ type: 'resource' });
  const achar = async () => {
    for (const p of [...portas].reverse()) if (await fetch(`${p}/api/info`, { signal: AbortSignal.timeout(4000) }).then((r) => r.ok, () => false)) return (porta = p);
    throw new Error(fr`Não achei o chat do Kore. Espere ele terminar de abrir e tente de novo.`);
  };
  const api = async (metodo, caminho, corpo) => {
    const vai = async () => fetch((porta || await achar()) + caminho, { method: metodo, signal: AbortSignal.timeout(20000), ...(corpo ? { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corpo) } : {}) });
    let r; try { r = await vai(); } catch (e) { if (!porta || e.name === 'TimeoutError') throw e.name === 'TimeoutError' ? new Error(fr`O Kore demorou demais para responder.`) : e; porta = ''; if (metodo !== 'GET') { await achar(); throw new Error(fr`O chat do Kore reiniciou agora. Peça de novo.`); } r = await vai(); } // pedido não é repetido sozinho: poderia executar duas vezes
    if (r.status === 204) return null; const d = await r.json().catch(() => null); if (!r.ok) throw new Error(d?.message || d?.data?.message || fr`O Kore recusou (${r.status}).`); return d;
  };
  const s = (id, resto = '') => `/api/session/${encodeURIComponent(id)}${resto}`;
  const recentes = (directory, limit) => api('GET', `/api/session?${new URLSearchParams({ parentID: 'null', order: 'desc', limit, ...(directory ? { directory } : {}) })}`);
  /** O mesmo formato que o OpenCode entrega aos plugins dele, para pedidos.js servir aos dois. */
  const chat = (directory) => ({
    location: { directory },
    permission: { list: async ({ sessionID }) => (await api('GET', s(sessionID, '/permission'))).data },
    session: {
      list: ({ limit, parentID }) => (parentID ? api('GET', `/api/session?${new URLSearchParams({ parentID, limit })}`) : recentes(directory, limit)),
      get: async ({ sessionID }) => (await api('GET', s(sessionID))).data,
      context: async ({ sessionID }) => (await api('GET', s(sessionID, '/context'))).data,
      prompt: ({ sessionID, text }) => api('POST', s(sessionID, '/prompt'), { text }),
      interrupt: ({ sessionID }) => api('POST', s(sessionID, '/interrupt?resume=false')),
      switchAgent: ({ sessionID, agent }) => api('POST', s(sessionID, '/agent'), { agent }),
      /** Conversa nova usa o mesmo modelo de IA da atual: o Kore não conta aos plugins qual está escolhido na tela. */
      create: async ({ title }) => {
        const atual = c && await chat(directory).session.get({ sessionID: c.eu.conversa }).catch(() => null), { model } = [atual, ...(await recentes('', 20)).data].find((x) => x?.model) || {};
        return (await api('POST', '/api/session', { title, ...(directory ? { location: { directory } } : {}), ...(model ? { model } : {}) })).data;
      },
      form: { list: async ({ sessionID }) => (await api('GET', s(sessionID, '/form'))).data, reply: ({ sessionID, formID, answer }) => api('POST', s(sessionID, `/form/${encodeURIComponent(formID)}/reply`), { answer }) },
    },
  });

  // ---- a conversa que está na tela ----
  let servidor = btoa('sidecar').replace(/=+$/, ''); // como o Kore chama o chat deste computador
  /** O id da conversa aberta; RASCUNHO, se é uma nova em que nada foi enviado ainda (o Kore só cria a conversa no primeiro pedido); '' em outras telas. */
  const RASCUNHO = 'rascunho', naTela = () => {
    const a = document.querySelector('[data-titlebar-tab-link][aria-current="page"], [data-titlebar-tab][data-active="true"] [data-titlebar-tab-link]'), onde = a?.getAttribute('href') || document.querySelector('[data-slot="navigation-row"][data-active="true"]')?.dataset.row || '';
    const m = onde.match(/\/server\/([^/]+)\/session\/([^/?#]+)/); if (m) { servidor = m[1]; return decodeURIComponent(m[2]); } return /draft/.test(onde) ? RASCUNHO : '';
  };
  const levar = (id) => {
    if (naTela() !== id) irPara(`/server/${servidor}/session/${encodeURIComponent(id)}`);
  };
  const irPara = (href) => {
    const a = document.createElement('a'); a.href = href; a.hidden = true;
    const segura = (e) => { if (e.target === a) e.preventDefault(); }; window.addEventListener('click', segura); document.body.append(a); a.click(); a.remove(); window.removeEventListener('click', segura); // se o Kore não tratar o link, a janela não sai do lugar
  };

  // ---- relógio que não dorme com a janela minimizada ----
  const esperas = []; let batida; try { const u = URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),300)'], { type: 'text/javascript' })); batida = new Worker(u); URL.revokeObjectURL(u); } catch { batida = null; }
  const tique = () => { for (let k = esperas.length; k--;) if (Date.now() >= esperas[k][0]) esperas.splice(k, 1)[0][1](); seguir(); escutar(); }, solto = batida ? (batida.onmessage = tique, 0) : setInterval(tique, 300);

  // ---- a conversa por voz ----
  let c = null, abrindo = false, vista = '', saiu = false; const ativa = () => !!c && c.lara.estado !== 'parada';
  const pedir = async (nome, b = {}) => {
    if (nome === 'chave') return { chave: ler('chave') };
    if (nome === 'guardar-ajustes') { if (b.narrar) por('narrar', b.narrar); painel?.narrar(b.narrar); return {}; }
    if (naTela() === RASCUNHO && c) { if (nome === 'nova' && !String(b.pedido || '').trim()) return { aviso: fr`A tela já está numa conversa nova e vazia. Mande o pedido com enviar_pedido.` }; if (nome === 'enviar' || nome === 'nova') { if (seguindo) await new Promise((r) => esperas.push([Date.now() + 400, r])); seguindo = true; try { return await enviarNaNova(b.pedido); } finally { seguindo = false; } } /* seguindo: a troca de tela é minha, não da pessoa */ if (['andamento', 'modo', 'responder'].includes(nome) && b.conversa === c.eu.conversa && c.eu.vazia && !b.sozinha) throw new Error(fr`A conversa aberta na tela é nova e está vazia. Mande o primeiro pedido com enviar_pedido, ou use abrir_conversa para voltar à anterior.`); }
    const r = await PEDIDOS[nome](chat(b.pasta), b); if ((nome === 'enviar' || (nome === 'nova' && b.pedido)) && !r.erro) chegou(); // isto quem escreve é o programa, não ela
    return nome === 'enviar' && !naTela() ? { ...r, tela: fr`Essa conversa não está na tela agora. Diga em qual conversa mandou e ofereça voltar para ela.` } : r;
  };
  const ate = async (f, ms) => { const fim = Date.now() + ms; for (;;) { const v = await f(); if (v || Date.now() > fim) return v; await new Promise((r) => esperas.push([Date.now() + 100, r])); } };
  /** Conversa nova: o primeiro pedido vai pela caixa do Kore, como se a pessoa digitasse, para valer o projeto e o modelo escolhidos na tela. */
  const enviarNaNova = async (pedido) => {
    const texto = String(pedido || '').trim(), caixa = T.caixaDoChat(); if (!texto) throw new Error(fr`O pedido veio vazio.`);
    if (!caixa) throw new Error(fr`A conversa nova ainda está abrindo. Tente de novo.`); if (caixa.innerText.trim()) throw new Error(fr`A pessoa já tem um texto escrito na caixa da conversa nova. Peça para ela enviar ou apagar.`);
    T.escrever(texto); const enviar = await ate(() => { const b = [...document.querySelectorAll('[data-action="composer-submit"]')].find((x) => x.getClientRects().length); return b && !b.disabled && b; }, 3000);
    if (!enviar) throw new Error(fr`Escrevi o pedido na caixa, mas o Kore não deixou enviar. Peça para a pessoa conferir o modelo escolhido e enviar.`); enviar.click();
    const id = await ate(() => { const x = naTela(); return x && x !== RASCUNHO && x; }, 12000); if (!id) throw new Error(fr`Escrevi o pedido na conversa nova, mas ela não começou. Peça para a pessoa olhar a tela.`);
    if (!await ate(() => chat('').session.context({ sessionID: id }).then((ms) => ms.some((m) => m.type === 'user'), () => false), 8000)) throw new Error(fr`A conversa nova abriu, mas o pedido não chegou nela. Peça para a pessoa olhar a tela.`);
    chegou();
    vista = id; const x = await chat('').session.get({ sessionID: id }); c.eu.vazia = false; c.trocar({ conversa: id, titulo: x.title, pasta: x.location.directory }, 'calada'); return { ok: true, aviso: fr`Enviado na conversa nova. O resultado chega sozinho quando terminar: não invente nem espere calada.` };
  };
  /** Ela trabalha na conversa que está na tela: trocou de aba, ela troca junto. */
  let seguindo = false; const seguir = async () => {
    if (!ativa() || seguindo) return; const id = naTela(); if (!id || id === vista) return; vista = id;
    if (id === RASCUNHO) { c.eu.vazia = true; c.lara.informar(fr`A pessoa abriu uma conversa nova, ainda vazia. O próximo pedido vai para ela. Não conte mais os passos da anterior.`); return; }
    const voltou = c.eu.vazia; c.eu.vazia = false; if (id === c.eu.conversa) { if (voltou) c.lara.informar(fr`A pessoa voltou para a conversa "${c.eu.titulo}". Os próximos pedidos vão para ela.`); return; }
    seguindo = true; try { const x = await chat('').session.get({ sessionID: id }); if (ativa() && !x.parentID && naTela() === id) c.trocar({ conversa: id, titulo: x.title, pasta: x.location.directory }, true); } catch { vista = ''; } finally { seguindo = false; }
  };
  /** Dez segundos ouvindo e não chegou som nenhum: diz qual microfone está em uso, uma vez por conversa. */
  let surdez = {}; const escutar = () => {
    if (!ativa() || c.lara.estado !== 'ouvindo' || c.lara.mudo || ditado) { surdez.desde = 0; return; } const agora = Date.now(); surdez.desde ||= agora; surdez.maior = Math.max(surdez.maior, c.lara.nivelMic);
    if (surdez.avisou || surdez.maior > 0.01 || agora - surdez.desde < 10000) return; surdez.avisou = true; falar(fr`Não chega som do microfone${c.lara.fluxo ? ` "${c.lara.fluxo.getAudioTracks()[0].label}"` : ''}. Se você está falando, escolha outro em ⋯, Microfone.`, 15000);
  };
  const TROCA = [[/microfone foi bloqueado/, fr`O microfone está bloqueado. No Windows: Configurações → Privacidade → Microfone, e libere para aplicativos da área de trabalho.`], [/Nenhum microfone/, fr`Não achei nenhum microfone ligado.`]];
  const conversar = async () => {
    if (abrindo || ativa()) return; if (!ler('chave')) return abrirAjustes();
    abrindo = true; mostrar(true); falar(fr`Conectando…`);
    try {
      c = null; let id = naTela(); const vazia = id === RASCUNHO; let x = id && !vazia && await chat('').session.get({ sessionID: id }); if (!x) x = (await recentes('', 1)).data[0] || await chat('').session.create({ title: ela() === 'Lara' ? fr`Conversa com a Lara` : fr`Conversa com ${ela()}` });
      if (saiu) return; vista = vazia ? '' : id; const quando = Date.now();
      const microfoneId = await T.microfoneCerto(ler('microfone')); if (saiu) return; surdez = { desde: 0, maior: 0, avisou: false };
      c = montarConversa({
        opcoes: { microfoneId }, Lara, pedir, mostrar: levar, espera: (ms) => new Promise((r) => esperas.push([Date.now() + ms, r])),
        inicio: { conversa: x.id, pasta: x.location.directory, titulo: x.title, opcoes: { voz: ler('voz'), modelo: ler('modelo'), narrar: ler('narrar'), nome: ler('nome'), nomeDela: ela(), regras: ler('regras') } },
        sobre: fr`Sobre a sua própria versão: a instalada é a ${VERSAO}, e você não sabe de cabeça se é a última. "Você está atualizada?", "tem versão nova?": use conferir_versao antes de responder. "Atualiza", "se atualiza", "atualiza a Lara": use atualizar_lara na hora, nunca enviar_pedido. Você tem permissão para isso e consegue: a loja abre preenchida e a pessoa só dá o último clique. Nunca diga que não tem permissão para se atualizar.
"Abre a aba plugins", "abre a loja", "abre as configurações", "volta para a conversa" e parecidos: use abrir_tela na hora, nunca enviar_pedido. Você tem acesso às telas do Kore: nunca diga que não tem. Você só abre a tela; instalar, ligar, remover e mudar o que está nela é com a pessoa.`,
        acoes: {
          abrir_tela: { descricao: fr`Abre na hora uma tela do Kore: a aba de plugins (loja), os plugins instalados, os seus ajustes, uma aba das configurações, ou volta para a conversa.`, parametros: { tela: { descricao: fr`Qual tela. "Aba plugins" sem mais detalhes é a loja_de_plugins`, opcoes: Object.keys(TELAS) } }, executar: async ({ tela }) => { if (!Object.hasOwn(TELAS, tela)) return { erro: fr`telas que existem: ${Object.keys(TELAS).join(', ')}` }; return await abrirTela(tela) ? { ok: true, aviso: fr`A tela está aberta. Confirme em poucas palavras.` } : { erro: fr`O Kore não abriu essa tela agora. Diga isso e sugira tentar de novo.` }; } },
          conferir_versao: { descricao: fr`Olha agora no GitHub se existe versão nova de você mesma, a Lara. Não instala nada.`, executar: async () => { if (!await conferir()) return { erro: SEM_REDE }; if (nova) por('contou', nova); return nova ? { instalada: VERSAO, nova, aviso: fr`Existe versão nova. Pergunte se a pessoa quer atualizar agora.` } : { instalada: VERSAO, aviso: fr`É a última versão.` }; } },
          atualizar_lara: { descricao: fr`Atualiza você mesma, a Lara, quando a pessoa pedir: abre a loja do Kore com a versão nova pronta, para a pessoa dar o último clique.`, executar: async () => { const olhou = await conferir(); if (nova) por('contou', nova); return nova ? { aviso: await atualizar() } : olhou ? { aviso: fr`Conferido agora: a instalada, ${VERSAO}, é a última versão.` } : { erro: SEM_REDE }; } },
        },
      });
      const { lara } = c; orbe.ligar(lara); if (!vazia) levar(x.id);
      lara.em('estado', (e) => { caixa.toggleAttribute('data-ativa', e !== 'parada'); desenhar(); if (e === 'conectando' && !lara.jaAbriu) falar(fr`Conectando…`); /* religar no meio da conversa é por baixo dos panos */ else if (e === 'ouvindo' && fala.textContent === fr`Conectando…`) falar(fr`Pode falar`, 3000); });
      for (const n of ['ouvido', 'falado']) lara.em(n, () => { const u = lara.conversa.at(-1); if (u && ligado('transcrever')) u.guarda = true; if (u && ligado('legenda') && !ditado) falar(`${Date.now() < selo ? `${CHEGOU} · ` : ''}${u.quem === 'lara' ? '' : fr`Você: `}${u.texto.trim().slice(-260)}`, 8000); });
      const guardar = () => { const falas = lara.conversa.filter((f) => f.guarda); if (ligado('transcrever') && falas.some((f) => f.quem === 'pessoa')) { T.anotar(ler, por, { quando, titulo: c?.eu.titulo || x.title, ela: ela(), falas: falas.map(({ quem, texto }) => ({ quem, texto })) }); papel?.encher(); } };
      lara.em('turno', guardar); lara.em('turno', contarVersao); lara.em('fim', ({ erro, motivo }) => { guardar(); lara.acabou = true; falar(TROCA.find(([r]) => r.test(erro))?.[1] || fr(erro) || (motivo === 'despedida' ? fr`Em espera, com o microfone desligado. Clique no orbe para voltar a conversar.` : ''), 9000); desenhar(); });
      await lara.abrir();
    } catch (e) { falar(e.message, 9000); } finally { abrindo = false; desenhar(); }
  };
  const encerrar = () => c?.lara.fechar();

  // ---- ditado: clica, fala, clica de novo; o texto aparece na caixa do Kore ----
  let ditado = null, sobrou = null, calada = false; // ditado: 'abrindo', a gravação, ou 'escrevendo'; sobrou: áudio que o Google não atendeu, para tentar de novo
  const devolver = () => { if (ativa()) c.lara.segurar(false); if (calada && ativa()) c.lara.silenciar(false); calada = false; ditado = null; desenhar(); };
  const ditar = async () => {
    if (ditado === 'abrindo' || ditado === 'escrevendo') return; if (!ler('chave')) return abrirAjustes();
    if (!ditado && !sobrou) {
      if (!T.caixaDoChat()) return falar(fr`Abra uma conversa do Kore: o ditado escreve na caixa de texto dela.`, 6000);
      ditado = 'abrindo'; if (ativa() && !c.lara.mudo) { c.lara.silenciar(true); calada = true; } if (ativa()) c.lara.segurar(true); desenhar(); // enquanto dita, a Lara não ouve
      try { const g = await T.gravar(ler('microfone'), () => ditado === g && ditar()); if (saiu || ditado !== 'abrindo') return g.cancelar(); ditado = g; falar(fr`Ditando… Clique no lápis de novo para terminar.`); desenhar(); }
      catch (e) { devolver(); falar(e.name === 'NotAllowedError' ? TROCA[0][1] : e.name === 'NotFoundError' ? TROCA[1][1] : e.message, 9000); }
      return;
    }
    const g = ditado; ditado = 'escrevendo'; desenhar(); falar(fr`Escrevendo…`);
    try {
      sobrou ||= await g.parar(); const texto = await T.transcrever(ler('chave'), sobrou, ler('ditado')); if (ditado !== 'escrevendo') return; sobrou = null;
      if (!texto) falar(fr`Não ouvi nenhuma fala.`, 5000); else if (T.escrever(texto)) falar(fr`Pronto. Confira e envie.`, 4000); else falar(await T.copiar(texto) ? fr`A caixa do chat fechou. O texto está copiado: é só colar.` : texto, 12000);
    } catch (e) { falar(sobrou ? fr`${e.message} O áudio está guardado: clique no lápis para tentar de novo, ou no X para descartar.` : e.message); } finally { if (ditado === 'escrevendo') devolver(); }
  };
  const largarDitado = () => { const g = ditado; sobrou = null; g?.cancelar?.(); devolver(); falar(fr`Ditado descartado.`, 3000); };

  // ---- transcrição: a conversa inteira, para reler, copiar e salvar ----
  let papel = null; const fecharPapel = () => { papel?.e.remove(); papel = null; };
  const abrirPapel = () => {
    if (papel) return fecharPapel();
    const qual = novo('select', { 'aria-label': fr`Conversa` }), corpo = novo('div', { className: 'lara-k-falas', tabIndex: 0 }), aviso = novo('span', { role: 'status' }), escolhida = () => T.lerTudo(ler).find((x) => String(x.quando) === qual.value); let certeza = false;
    const b = (nome, onclick) => novo('button', { type: 'button', textContent: nome, onclick }), dizer = (t) => { aviso.textContent = t; };
    const apagar = b(fr`Apagar tudo`, () => { if (!certeza) { certeza = true; apagar.textContent = fr`Apagar mesmo?`; return; } por('transcricao', ''); certeza = false; apagar.textContent = fr`Apagar tudo`; encher(); dizer(fr`Apagado.`); });
    const acoes = novo('div', { className: 'lara-k-linha' }, b(fr`Copiar`, async () => dizer(await T.copiar(T.emTexto(escolhida())) ? fr`Copiado.` : fr`O Kore não deixou copiar. Use Salvar.`)), b(fr`Salvar`, () => { const x = escolhida(); T.salvar(`Lara ${new Date(x.quando).toLocaleString('sv').slice(0, 16).replace(':', 'h')}.txt`, T.emTexto(x)); }), apagar);
    const mostrarFalas = () => { const x = escolhida(), noFim = corpo.scrollHeight - corpo.scrollTop - corpo.clientHeight < 40; corpo.replaceChildren(...(x ? x.falas.map((f) => novo('p', { 'data-quem': f.quem }, novo('b', { textContent: f.quem === 'lara' ? x.ela || 'Lara' : fr`Você` }), f.texto.trim())) : [novo('p', { textContent: fr`Nada ainda. Converse com a Lara e a transcrição aparece aqui.` })])); if (noFim) corpo.scrollTop = corpo.scrollHeight; };
    const encher = () => { const era = qual.value, naUltima = !qual.options.length || qual.selectedIndex === 0, todas = T.lerTudo(ler).reverse(); qual.replaceChildren(...todas.map((x) => novo('option', { value: String(x.quando), textContent: `${T.data(x.quando)} · ${x.titulo || fr`Conversa`}` }))); if (!naUltima && todas.some((x) => String(x.quando) === era)) qual.value = era; qual.hidden = acoes.hidden = !todas.length; mostrarFalas(); };
    qual.onchange = () => { corpo.scrollTop = 0; mostrarFalas(); dizer(''); };
    const e = novo('section', { className: 'lara-k-papel', role: 'dialog', 'aria-label': fr`Transcrição da Lara` }, novo('header', {}, novo('strong', { textContent: fr`Transcrição` }), botao('fim', fr`Fechar a transcrição`, fecharPapel)), qual, corpo, acoes, aviso);
    e.addEventListener('keydown', (t) => { if (t.key === 'Escape') { t.stopPropagation(); fecharPapel(); } }); papel = { e, encher }; document.body.append(e); encher(); corpo.scrollTop = corpo.scrollHeight; corpo.focus();
  };

  // ---- versão nova no repositório ----
  let nova = ''; const procurarVersao = async () => { nova = await T.versaoNova(REPO, VERSAO); por('olhou', String(Date.now())); por(fr`nova`, nova); desenhar(); return nova; };
  const SEM_REDE = fr`Não consegui olhar no GitHub agora. Não diga que está atualizada: diga que não deu para conferir e que pode tentar de novo daqui a pouco.`, conferir = () => procurarVersao().then(() => true, () => false);
  /** Fala da versão nova uma vez, só se já houver conversa: nunca liga o microfone sozinha. */
  let contando = false; const contarVersao = async () => {
    if (contando || !nova || !ligado('avisar') || !ligado('avisarVoz') || ler('contou') === nova || !ativa()) return; contando = true; const { lara } = c, v = nova;
    try { const foi = await lara.contar(fr`Saiu a versão ${v} da Lara, que é você; a instalada é a ${VERSAO}. Avise em uma frase curta e pergunte se a pessoa quer atualizar agora. Se ela quiser, use atualizar_lara. Se não quiser, não insista.`, { chave: 'versao' }); if (foi && ativa() && c.lara === lara) por('contou', v); } finally { contando = false; }
  };
  // ---- telas do Kore que ela abre quando a pessoa pede; mexer no que está nelas é com a pessoa ----
  const TELAS = { loja_de_plugins: 'plugins', plugins_instalados: '', ajustes_da_lara: '', voltar_para_a_conversa: '', configuracoes_gerais: 'general', aparencia: 'appearance', ajustes_do_kore: 'kore', skills: 'skills', notificacoes: 'notifications', atalhos_do_teclado: 'shortcuts', provedores_de_ia: 'providers', modelos_de_ia: 'models', extensoes_e_mcp: 'extensions', projetos: 'projects', servidores: 'servers', sobre_o_kore: 'about' };
  const central = () => document.querySelector('.kore-hub-modal'), fecharCentral = async () => { if (!central()) return; window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); await ate(() => !central(), 1500); }; // ela ficaria por cima
  const abrirAba = (aba) => irPara(`/settings?tab=${aba}`);
  const abrirTela = async (tela) => {
    if (tela === 'ajustes_da_lara') { abrirAjustes(); return !!await ate(() => painel, 5000); }
    if (tela === 'plugins_instalados') { kore.openHub(); return !!await ate(central, 5000); }
    await fecharCentral(); if (tela === 'voltar_para_a_conversa') { if (!c?.eu.conversa) return false; const vazia = c.eu.vazia && document.querySelector('[data-titlebar-tab-link][href*="draft"]'); if (vazia) vazia.click(); else levar(c.eu.conversa); // nova e ainda sem nada: só existe na aba dela
      return !!await ate(() => !document.querySelector('.settings-screen') && naTela() === (vazia ? RASCUNHO : c?.eu.conversa), 6000); }
    abrirAba(TELAS[tela]); return !!await ate(() => document.querySelector(`.settings-screen [role=tab][aria-selected=true][data-value="${TELAS[tela]}"]`), 6000);
  };
  /** Abre a loja do Kore, põe o endereço e chega até a confirmação dele. O clique que instala é sempre da pessoa. */
  const atualizar = async () => {
    const botaoDe = (t, onde = document) => [...onde.querySelectorAll('button')].find((b) => b.textContent.trim() === t && b.offsetParent && !b.disabled), CONFIRMA = 'Verifiquei, instalar', NAO = fr`Não consegui abrir a loja sozinha.`;
    const naMao = async () => { const copiou = await T.copiar(ENDERECO); const t = fr`${NAO} ${copiou ? fr`O endereço está copiado` : fr`O endereço é ${ENDERECO}`}: cole em Configurações, Loja de plugins, Instalar via repositório.`; falar(t, 20000); return t; };
    const campoDe = () => [...document.querySelectorAll('input[placeholder="https://github.com/autor/plugin"]')].find((x) => x.offsetParent);
    await fecharCentral();
    if (!campoDe()) abrirAba('plugins'); // o "+ Loja" da Central não chega à loja no Kore 1.0.23
    const campo = await ate(campoDe, 8000); if (!campo) return naMao();
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(campo, ENDERECO); campo.dispatchEvent(new Event('input', { bubbles: true }));
    // com o serviço do Kore parado ou ainda ligando, "Instalar" fica apagado: liga pelo botão da própria loja e espera
    let pediu = Date.now() - 1500; const instalar = await ate(() => { for (let e = campo.parentElement, n = 0; e && n < 6; e = e.parentElement, n++) { const b = botaoDe('Instalar', e); if (b) return b; } const liga = botaoDe('Conectar serviço'); if (liga && Date.now() - pediu > 3000) { pediu = Date.now(); falar(fr`Ligando o serviço do Kore…`, 9000); liga.click(); } return null; }, 18000);
    if (!instalar) { const t = fr`A loja está aberta e o endereço já está no campo, mas o serviço do Kore não respondeu, e sem ele nada instala. Clique em "Conectar serviço" e depois em "Instalar". Se não ligar, feche e abra o Kore.`; falar(t, 30000); return t; }
    instalar.click(); if (!await ate(() => botaoDe(CONFIRMA), 5000)) return naMao();
    falar(fr`Falta um clique seu: "${CONFIRMA}".`, 20000); return fr`A loja está aberta com a versão ${nova} pronta. Diga para a pessoa clicar em "${CONFIRMA}". Quando ela clicar, a versão nova entra e esta conversa termina; depois é só clicar no orbe de novo.`;
  };

  // ---- o orbe por cima da janela ----
  const novo = (tipo, dados = {}, ...dentro) => { const e = document.createElement(tipo); for (const [k, v] of Object.entries(dados)) k.startsWith('on') || k in e ? (e[k] = v) : e.setAttribute(k, v); e.append(...dentro); return e; };
  const ICONE = { mic: '<path d="M12 3a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3zM5 11a7 7 0 0 0 14 0M12 18v3"/>', mudo: '<path d="M9 6a3 3 0 0 1 6 0v5M9 9v2a3 3 0 0 0 4 2.8M5 11a7 7 0 0 0 11 5.7M19 11a7 7 0 0 1-.6 2.8M12 18v3M4 3l16 18"/>', mais: '<path d="M5 12h.01M12 12h.01M19 12h.01" stroke-width="3"/>', fim: '<path d="M6 6l12 12M18 6L6 18"/>', lapis: '<path d="M4 20l1-4L16 5l3 3L8 19zM13 20h7"/>', papel: '<path d="M6 3h9l4 4v14H6zM9 11h7M9 15h7"/>' };
  const caixa = novo('div', { className: 'lara-k' }), fala = novo('div', { className: 'lara-k-fala', role: 'status', hidden: true }), botoes = novo('div', { className: 'lara-k-botoes' });
  const botao = (icone, titulo, onclick) => { const b = novo('button', { type: 'button', title: titulo, 'aria-label': titulo, onclick }); b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONE[icone]}</svg>`; return b; };
  const bMudo = botao('mic', fr`Desligar o microfone`, () => { c?.lara.silenciar(); desenhar(); }), bMais = botao('mais', fr`Ajustes da Lara`, abrirAjustes), bFim = botao('fim', fr`Encerrar a conversa`, () => (ditado || sobrou ? largarDitado() : encerrar())), bDitar = botao('lapis', fr`Ditar`, ditar), bPapel = botao('papel', fr`Transcrição`, abrirPapel);
  botoes.append(bMudo, bDitar, bPapel, bMais, bFim); caixa.append(fala); document.body.append(caixa);
  const orbe = new LaraOrbe(caixa, null, { tema: ler('tema') || 'seda', tamanho: TAMANHOS[ler('tamanho')] || TAMANHOS.medio, clicar: false }); caixa.append(botoes); orbe.botao.style.cursor = 'pointer'; const batizar = () => { orbe.o.rotulo = ela() === 'Lara' ? fr`Falar com a Lara` : fr`Falar com ${ela()}`; orbe.botao.title = fr`${ela() === 'Lara' ? '' : `${ela()} · `}Lara, by SeuMestreBR. Clique para conversar. Arraste para mudar de lugar`; orbe.dizer(); }; batizar();
  let some; const falar = (t = '', ms = 0) => { clearTimeout(some); fala.textContent = t; fala.hidden = !t; if (ms) some = setTimeout(() => falar(), ms); };
  /** Prova de que o pedido entrou no chat. A legenda da fala dela, que vem logo atrás, não pode apagar. */
  const CHEGOU = fr`✓ Pedido enviado ao Kore`, chegou = () => { selo = Date.now() + 5000; falar(CHEGOU, 5000); }; let selo = 0;
  const nomear = (b, t) => { b.title = t; b.setAttribute('aria-label', t); };
  const desenhar = () => { const on = ativa(), mudo = on && c.lara.mudo, dita = !!(ditado || sobrou); bMudo.hidden = !on || dita; bFim.hidden = !on && !dita; nomear(bFim, dita ? fr`Descartar o ditado` : fr`Encerrar a conversa`);
    bDitar.hidden = ler('ditado') === 'nao'; bDitar.setAttribute('aria-pressed', !!ditado); nomear(bDitar, ditado ? fr`Terminar o ditado` : sobrou ? fr`Tentar o ditado de novo` : fr`Ditar`); bPapel.hidden = !ligado('transcrever'); caixa.toggleAttribute('data-dita', dita);
    const tem = nova && ligado('avisar'); bMais.toggleAttribute('data-novo', !!tem); nomear(bMais, tem ? fr`Ajustes da Lara (saiu a versão ${nova})` : fr`Ajustes da Lara`);
    bMudo.setAttribute('aria-pressed', mudo); bMudo.title = mudo ? fr`Ligar o microfone` : fr`Desligar o microfone`; bMudo.setAttribute('aria-label', bMudo.title); bMudo.firstChild.innerHTML = ICONE[mudo ? 'mudo' : 'mic']; };
  const mostrar = (sim) => { caixa.hidden = !sim; caixa.style.display = sim ? '' : 'none'; por('escondida', sim ? '' : '1'); painel?.escondida(); };
  /** Distância até o canto de baixo, à direita: assim ela não some quando a janela muda de tamanho. */
  let lugar = { x: 18, y: 84 }; try { const l = JSON.parse(ler('lugar')); if (Number.isFinite(l.x) && Number.isFinite(l.y)) lugar = l; } catch { /* primeira vez */ }
  const situar = () => { const L = orbe.o.tamanho, sobra = Math.max(0, (166 - L) / 2), x = Math.min(Math.max(lugar.x, sobra), Math.max(sobra, innerWidth - L - sobra)), y = Math.min(Math.max(lugar.y, 0), Math.max(0, innerHeight - L - 16)); caixa.style.right = `${x}px`; caixa.style.bottom = `${y}px`; caixa.toggleAttribute('data-esquerda', innerWidth - x - L / 2 < innerWidth / 2); caixa.toggleAttribute('data-alto', innerHeight - y - L < 130); };
  const crescer = (t) => { por('tamanho', t); orbe.o.tamanho = TAMANHOS[t] || TAMANHOS.medio; orbe.botao.style.width = orbe.botao.style.height = `${orbe.o.tamanho}px`; situar(); };
  let pega = null, arrastou = false; const o = orbe.botao;
  o.addEventListener('pointerdown', (e) => { if (e.button) return; pega = { px: e.clientX, py: e.clientY, x: parseFloat(caixa.style.right), y: parseFloat(caixa.style.bottom) }; arrastou = false; o.setPointerCapture(e.pointerId); });
  o.addEventListener('pointermove', (e) => { if (!pega) return; const dx = e.clientX - pega.px, dy = e.clientY - pega.py; if (Math.hypot(dx, dy) > 5) arrastou = true; if (arrastou) { lugar = { x: pega.x - dx, y: pega.y - dy }; situar(); } });
  const solta = () => { if (pega && arrastou) { lugar = { x: parseFloat(caixa.style.right), y: parseFloat(caixa.style.bottom) }; por('lugar', JSON.stringify(lugar)); } pega = null; }; o.addEventListener('pointerup', solta); o.addEventListener('pointercancel', solta);
  o.onclick = () => { if (arrastou) { arrastou = false; return; } if (ditado) return; if (!ativa()) conversar(); else if (c.lara.falando) { c.lara.calar(true); c.lara.situar(); } else encerrar(); };
  addEventListener('resize', situar); situar(); if (T.maior(ler(fr`nova`), VERSAO)) nova = ler(fr`nova`); desenhar(); if (ler('escondida')) mostrar(false);
  if (ler('versao') && T.maior('1.2.0', ler('versao')) && ler('narrar') === 'final') por('narrar', 'passos'); // até a 1.1.7, um "fica quieta" dito uma vez ficava gravado
  if (ler('versao') && T.maior(VERSAO, ler('versao'))) falar(fr`Lara atualizada para a versão ${VERSAO}.`, 12000); por('versao', VERSAO);
  const olharVersao = () => { if (ligado('avisar') && Date.now() - (+ler('olhou') || 0) > 12 * 3600000) procurarVersao().then(contarVersao).catch(() => {}); }, relogioVersao = setInterval(olharVersao, 3600000); olharVersao();

  // ---- a tela de ajustes, na Central de Plugins do Kore ----
  const modelos = async (chave) => {
    const r = await fetch(`${GOOGLE}/v1beta/models?pageSize=1000`, { signal: AbortSignal.timeout(10000), headers: { 'x-goog-api-key': chave } }).catch(() => { throw new Error(fr`Não consegui falar com o Google. Confira a internet.`); });
    if (r.status === 429 || r.status >= 500) throw new Error(fr`O Google está ocupado. Tente de novo daqui a pouco.`); if (!r.ok) throw new Error(fr`O Google não aceitou a chave. Confira se copiou inteira, em aistudio.google.com.`);
    return ((await r.json()).models || []).filter((m) => m.supportedGenerationMethods?.includes('bidiGenerateContent')).map((m) => ({ id: String(m.name).replace(/^models\//, ''), nome: String(m.displayName || m.name) }));
  };
  const PADRAO = new Lara().o; let painel = null;
  const ajustes = (lugarDele) => {
    const opcao = (id, nome) => novo('option', { value: id, textContent: nome }), lista = (os, valor) => { const e = novo('select', {}, ...os.map(([id, nome]) => opcao(id, nome))); e.value = valor; return e; }, linha = (nome, campo) => novo('label', {}, nome, campo);
    const nome = novo('input', { type: 'text', autocomplete: 'off', maxLength: 40, placeholder: fr`Seu nome ou apelido`, value: ler('nome') }), nomeDela = novo('input', { type: 'text', autocomplete: 'off', maxLength: 40, placeholder: 'Lara', value: ler('nomeDela') }), regras = novo('textarea', { rows: 4, maxLength: 1500, placeholder: fr`Exemplo: seja bem-humorada e direta. Me chame de chefe. Antes de mandar um pedido grande, repita em uma frase o que entendeu.`, value: ler('regras') }), chave = novo('input', { type: 'password', autocomplete: 'off', spellcheck: false }), aviso = novo('div', { role: 'status' }), modelo = novo('select'), narrar = lista([['passos', fr`Ela conversa sem parar`], ['calma', fr`Ela conta de vez em quando (gasta menos)`], ['final', fr`Ela fica quieta e avisa quando terminar`]], ler('narrar') || 'passos'), tamanho = lista([['pequeno', fr`Pequeno`], ['medio', fr`Médio`], ['grande', fr`Grande`]], ler('tamanho') || 'medio');
    const voz = novo('select', {}, ...Object.entries(montarConversa.VOZES).map(([grupo, l]) => novo('optgroup', { label: fr(grupo) }, ...l.split(' ').map((v) => opcao(v, v))))); voz.value = ler('voz') || PADRAO.voz;
    const encher = (ms) => { const quer = ler('modelo') || PADRAO.modelo; modelo.replaceChildren(...(ms.some((m) => m.id === quer) ? [] : [opcao(quer, quer)]), ...ms.map((m) => opcao(m.id, m.nome === m.id ? m.id : `${m.nome} (${m.id})`))); modelo.value = quer; };
    const lModelo = linha(fr`Modelo Gemini Live`, modelo), apagar = novo('button', { type: 'button', textContent: fr`Apagar a chave`, onclick: () => { encerrar(); por('chave', ''); arruma(); aviso.textContent = fr`Chave apagada.`; } }), ver = novo('button', { type: 'button', onclick: () => mostrar(caixa.hidden) });
    const arruma = () => { const tem = !!ler('chave'); chave.placeholder = tem ? fr`Já guardada. Cole outra para trocar` : fr`Cole a chave aqui`; apagar.hidden = lModelo.hidden = !tem; ver.textContent = caixa.hidden ? fr`Mostrar o orbe` : fr`Esconder o orbe`; };
    const temas = novo('div', { className: 'lara-k-linha' }, ...LaraOrbe.temas.map((t) => novo('button', { type: 'button', textContent: fr(t.nome), 'data-tema': t.id, onclick: () => { por('tema', t.id); orbe.tema(t.id); marcar(); } }))), marcar = () => { for (const b of temas.children) b.setAttribute('aria-pressed', b.dataset.tema === orbe.o.tema); }; marcar();
    tamanho.onchange = () => crescer(tamanho.value);
    const marca = (k, nome, dica, depois = desenhar) => { const i = novo('input', { type: 'checkbox', checked: ligado(k), onchange: () => { por(k, i.checked ? 'sim' : 'nao'); depois(); } }); return novo('label', { className: 'lara-k-marca' }, i, novo('span', {}, nome, novo('small', { textContent: dica }))); };
    const ditados = lista([['exato', fr`Ligado: palavra por palavra`], ['arrumado', fr`Ligado: arruma o texto (tira repetição e "é…")`], ['nao', fr`Desligado`]], ler('ditado') || 'exato'); ditados.onchange = () => { if (ditado || sobrou) largarDitado(); por('ditado', ditados.value); desenhar(); };
    const passos = novo('small'), atualiza = novo('button', { type: 'button', className: 'lara-k-forte', textContent: fr`Atualizar agora`, onclick: async () => { atualiza.disabled = true; try { await atualizar(); } finally { atualiza.disabled = false; } } }), copia = novo('button', { type: 'button', textContent: fr`Copiar o endereço`, onclick: async () => { copia.textContent = await T.copiar(ENDERECO) ? fr`Copiado` : ENDERECO; } }), procura = novo('button', { type: 'button', textContent: fr`Procurar versão nova`, onclick: async () => { procura.disabled = true; passos.textContent = fr`Procurando…`; try { await procurarVersao(); dizerVersao(fr`Você já tem a última versão.`); } catch { passos.textContent = fr`Não consegui olhar agora. Confira a internet e tente de novo.`; } finally { procura.disabled = false; } } });
    const dizerVersao = (senao) => { copia.hidden = atualiza.hidden = !nova; passos.textContent = nova ? fr`Saiu a versão ${nova}. Clique em "Atualizar agora": a loja abre com tudo preenchido e falta só o seu clique em "Verifiquei, instalar". Sua chave, seus ajustes e as transcrições continuam.` : senao; };
    const versao = novo('fieldset', {}, novo('legend', { textContent: fr`Versão ${VERSAO}` }), passos, novo('div', { className: 'lara-k-linha' }, atualiza, copia, procura, novo('a', { href: `${REPO}/blob/main/NOVIDADES.md`, target: '_blank', rel: 'noreferrer', textContent: fr`O que mudou` }), novo('a', { href: REPO, target: '_blank', rel: 'noreferrer', className: 'lara-k-estrela', textContent: fr`★ Dar estrela`, title: fr`Abre o repositório no GitHub. Lá é só clicar em Star, no alto da página.` })), marca('avisar', fr`Avisar quando sair versão nova`, fr`Olha o GitHub até duas vezes por dia. Nunca instala sozinha.`), marca('avisarVoz', fr`Avisar também por voz`, fr`Ela conta uma vez, quando vocês estiverem conversando. Nunca liga o microfone sozinha.`)); dizerVersao('');
    const textos = novo('fieldset', {}, novo('legend', { textContent: fr`Texto` }), marca('legenda', fr`Legenda em cima do orbe`, fr`O que você e ela falam, na hora.`, () => falar()), marca('transcrever', fr`Guardar a transcrição das conversas`, fr`Vale a partir de agora e fica só neste computador. Aparece um botão embaixo do orbe para ler, copiar, salvar ou apagar.`, () => { if (!ligado('transcrever')) fecharPapel(); desenhar(); }), linha(fr`Ditado: sua fala vira texto na caixa do Kore`, ditados), novo('small', { textContent: fr`Estas opções valem na hora. O áudio do ditado vai para o Google, na sua chave.` }));
    // microfone: escolher e testar
    let teste = null; const mic = novo('select'), nivel = novo('div', { className: 'lara-k-nivel', hidden: true }, novo('i')), dica = novo('small'), testar = novo('button', { type: 'button', textContent: fr`Testar o microfone` });
    const listarMics = async () => { const ms = await T.microfones().catch(() => []), quer = ler('microfone'); mic.replaceChildren(opcao('', fr`O padrão do computador`), ...ms.map((m, i) => opcao(m.deviceId, m.label || fr`Microfone ${i + 1}`))); mic.value = ms.some((m) => m.deviceId === quer) ? quer : ''; };
    const pararTeste = () => { teste?.parar?.(); teste = null; nivel.hidden = true; testar.textContent = fr`Testar o microfone`; };
    const comecarTeste = async () => {
      pararTeste(); const eu = teste = {}; let maior = 0, desde = Date.now(); testar.textContent = fr`Parar o teste`; dica.textContent = fr`Fale alguma coisa…`;
      try {
        const m = await T.medir(mic.value, (n) => { if (teste !== m) return; nivel.firstChild.style.width = `${Math.round(n * 100)}%`; maior = Math.max(maior, n); if (maior > 0.08) dica.textContent = fr`Estou ouvindo pelo microfone "${m.nome}".`; else if (Date.now() - desde > 5000) dica.textContent = fr`Quase não chega som do microfone "${m.nome}". Escolha outro na lista, ou aumente o volume dele no Windows: Configurações → Sistema → Som → Entrada.`; });
        if (teste !== eu) return m.parar(); teste = m; nivel.hidden = false; listarMics();
      } catch (e) { if (teste === eu) { pararTeste(); dica.textContent = e.name === 'NotAllowedError' ? TROCA[0][1] : e.name === 'NotFoundError' ? TROCA[1][1] : e.message; } }
    };
    testar.onclick = () => { if (teste) { pararTeste(); dica.textContent = ''; } else comecarTeste(); }; mic.onchange = () => { por('microfone', mic.value); if (teste) comecarTeste(); else dica.textContent = ativa() ? fr`Vale a partir da próxima conversa.` : ''; }; listarMics();
    const somDele = novo('fieldset', {}, novo('legend', { textContent: fr`Microfone` }), linha(fr`Qual usar`, mic), nivel, dica, novo('div', { className: 'lara-k-linha' }, testar));
    // doação voluntária: só aqui, sem aviso, sem voz e sem mudar nada no uso; sem kore/pix.js, nem aparece
    const pix = window.laraPix, copiaPix = novo('button', { type: 'button', className: 'lara-k-forte', textContent: fr`Copiar o código Pix`, onclick: async () => { const foi = await T.copiar(pix.codigo); copiaPix.textContent = foi ? fr`Copiado. Cole no Pix do seu banco` : fr`O Kore não deixou copiar. Use o QR Code`; setTimeout(() => { copiaPix.textContent = fr`Copiar o código Pix`; }, 6000); } });
    const doar = pix && novo('fieldset', { className: 'lara-k-doar' }, novo('legend', { textContent: fr`Ajude a melhorar a Lara Live` }), novo('span', { textContent: fr`A Lara é de graça e continua assim. Se ela ajuda você, contribua com quanto quiser. É voluntário: nada muda no uso.` }), novo('div', { className: 'lara-k-pix', innerHTML: `<svg viewBox="-4 -4 ${pix.lado + 8} ${pix.lado + 8}" role="img" aria-label="QR Code do Pix" shape-rendering="crispEdges"><path fill="#fff" d="M-4-4h${pix.lado + 8}v${pix.lado + 8}h-${pix.lado + 8}z"/><path fill="#000" d="${pix.d}"/></svg>` }), novo('small', { textContent: fr`Aponte a câmera do aplicativo do seu banco e digite o valor. O Pix vai para ${pix.nome}; o banco mostra o nome do titular da conta.` }), novo('div', { className: 'lara-k-linha' }, copiaPix, ...(pix.paypal ? [novo('a', { href: pix.paypal, target: '_blank', rel: 'noreferrer', textContent: fr`De fora do Brasil: PayPal` })] : [])));
    const idioma = lista([['', fr`Automático, o mesmo do Kore`], ...laraIdioma.lista], ler('idioma')); idioma.className = 'lara-k-idioma'; idioma.onchange = () => trocarIdioma(idioma.value); // vale na hora
    const guardar = novo('button', { type: 'submit', className: 'lara-k-forte', textContent: fr`Guardar` });
    const f = novo('form', { className: 'lara-k-ajustes' }, linha(laraIdioma.atual === 'en' ? 'Language' : `${fr`Idioma`} (Language)`, idioma), linha(fr`Chave do Gemini`, chave), novo('small', {}, fr`Crie em `, novo('a', { href: 'https://aistudio.google.com/apikey', target: '_blank', rel: 'noreferrer', textContent: 'aistudio.google.com' }), fr`. Ela fica guardada só neste computador, junto dos dados do Kore. Quem cobra pela conversa é o Google.`),
      lModelo, linha(fr`Nome dela (ou dele)`, nomeDela), novo('small', {}, fr`Lara, Ricardo, o que você quiser. Para um nome de homem, escolha também uma voz masculina e, se quiser, o visual Mercúrio homem.`), linha(fr`Como ela chama você`, nome), linha(fr`Como ela deve se comportar`, regras), novo('small', {}, fr`Escreva do seu jeito: tom de voz, manias, o que fazer e o que evitar. Vazio = jeito padrão. Autorizar o Kore continua sendo só com você.`), linha(fr`Voz`, voz), linha(fr`Enquanto o Kore trabalha`, narrar), linha(fr`Tamanho do orbe`, tamanho), novo('label', {}, fr`Visual`), temas, novo('div', { className: 'lara-k-linha' }, guardar, ver, apagar), aviso, somDele, textos, versao, ...(doar ? [doar] : []), novo('p', { className: 'lara-k-autor' }, 'Lara, by ', novo('a', { href: REPO, target: '_blank', rel: 'noreferrer', textContent: 'SeuMestreBR' })));
    f.onsubmit = async (e) => {
      e.preventDefault(); const k = chave.value.trim(), nova = !!k; guardar.disabled = true; aviso.textContent = fr`Conferindo…`;
      try {
        if (nova) { if (k.length < 20 || /\s/.test(k)) throw new Error(fr`Cole a chave inteira, sem espaços.`); const ms = await modelos(k); por('chave', k); chave.value = ''; encher(ms); } else if (!ler('chave')) throw new Error(fr`Cole a chave do Gemini.`);
        const chamar = montarConversa.nome(nome.value); if (chamar !== ler('nome') && ativa()) c.lara.informar(chamar ? fr`A pessoa quer ser chamada de: ${chamar}, a partir de agora.` : fr`A pessoa não quer mais ser chamada pelo nome.`); por('nome', chamar); nome.value = chamar; const era = ela(), dela = montarConversa.nome(nomeDela.value); por('nomeDela', dela); nomeDela.value = dela; if (ela() !== era) { batizar(); if (ativa()) c.lara.informar(fr`A pessoa trocou o seu nome. A partir de agora: ${montarConversa.chamada(ela(), c.lara.o.voz)}`); } const jeito = regras.value.trim(); if (jeito !== ler('regras') && ativa()) c.lara.informar(jeito ? montarConversa.regras(jeito) : fr`A pessoa apagou as regras de comportamento. Volte ao seu jeito padrão.`); por('regras', jeito); regras.value = jeito; por('voz', voz.value); por('narrar', narrar.value); if (modelo.value) por('modelo', modelo.value); if (c) c.eu.narrar = narrar.value; arruma(); aviso.textContent = ativa() ? fr`Guardado. A voz e o modelo valem a partir da próxima conversa.` : fr`Guardado. Feche esta tela e clique no orbe para conversar.`;
      } catch (x) { aviso.textContent = x.message; } finally { guardar.disabled = false; }
    };
    encher([]); arruma(); lugarDele.append(f); if (!ler('chave')) { aviso.textContent = fr`Cole a chave do Gemini e clique em Guardar.`; chave.focus(); } if (ler('chave')) modelos(ler('chave')).then(encher).catch((e) => { aviso.textContent = e.message; });
    painel = { narrar: (v) => { if (v) narrar.value = v; }, escondida: arruma }; return () => { painel = null; pararTeste(); f.remove(); };
  };
  kore.registerPanel({ id: 'lara', title: 'Lara', subtitle: fr`Assistente de voz que comanda o chat · by SeuMestreBR`, badge: fr`voz`, render: ajustes });

  // ---- desativada ou removida na Central: some da janela na hora ----
  const sair = () => { if (saiu) return; saiu = true; seguirKore.disconnect(); ditado?.cancelar?.(); ditado = null; fecharPapel(); clearInterval(relogioVersao); encerrar(); vigia.disconnect(); olho.disconnect(); batida?.terminate(); clearInterval(solto); clearTimeout(some); removeEventListener('resize', situar); orbe.destruir(); caixa.remove(); if (window.laraNoKore?.sair === sair) delete window.laraNoKore; };
  const olho = new MutationObserver(() => { if (!folha.textContent.includes('.lara-k')) sair(); }); if (folha) olho.observe(folha, { childList: true, characterData: true, subtree: true });
  window.laraNoKore = { sair, versao: VERSAO, idioma: trocarIdioma }; if (recado) falar(fr(recado), 9000);
  };
  montar();
})();
