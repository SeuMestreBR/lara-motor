// JANELA: a Lara dentro do Kore. O index.js instalado é a soma de lara.js + orbe.js + conversa.js + pedidos.js + este arquivo (monte com ./pacote.sh).
// O Kore entrega ao plugin: fetch, localStorage e kore. A Lara fala com o chat pelas mesmas rotas que a janela usa (/api/session…).
(() => {
  'use strict';
  const { Lara, LaraOrbe, montarConversa, laraPedidos } = window, { PEDIDOS } = laraPedidos;
  window.laraNoKore?.sair(); // versão nova por cima da antiga: a antiga desliga
  const GOOGLE = 'https://generativelanguage.googleapis.com';
  const TAMANHOS = { pequeno: 100, medio: 140, grande: 200 };
  const ler = (k) => { try { return localStorage.getItem(`lara.${k}`) || ''; } catch { return ''; } }, por = (k, v) => { try { v ? localStorage.setItem(`lara.${k}`, v) : localStorage.removeItem(`lara.${k}`); } catch { /* sem espaço: vale só até fechar */ } };

  /** Instalado por repositório, o Kore troca o id do plugin pelo nome do repositório: o certo está no aviso que ele põe antes do nosso estilo. */
  const folha = document.getElementById('kore-plugins-style'), abrirAjustes = () => kore.openHub(folha?.textContent.split('.lara-k')[0].match(/\/\* plugin:([\w-]+) \*\//g)?.at(-1).slice(10, -3));

  // ---- o chat do Kore ----
  // O endereço dele muda a cada vez que abre; a própria janela o usa o tempo todo, então basta ver com quem ela fala.
  const portas = new Set(); let porta = '';
  const notar = (es) => { for (const { name } of es) { let u; try { u = new URL(name); } catch { continue; } if (/^(127\.0\.0\.1|localhost)$/.test(u.hostname) && u.port !== '41990' && u.pathname.startsWith('/api/')) { portas.delete(u.origin); portas.add(u.origin); } } };
  notar(performance.getEntriesByType('resource')); const vigia = new PerformanceObserver((l) => notar(l.getEntries())); vigia.observe({ type: 'resource' });
  const achar = async () => {
    for (const p of [...portas].reverse()) if (await fetch(`${p}/api/info`, { signal: AbortSignal.timeout(4000) }).then((r) => r.ok, () => false)) return (porta = p);
    throw new Error('Não achei o chat do Kore. Espere ele terminar de abrir e tente de novo.');
  };
  const api = async (metodo, caminho, corpo) => {
    const vai = async () => fetch((porta || await achar()) + caminho, { method: metodo, signal: AbortSignal.timeout(20000), ...(corpo ? { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corpo) } : {}) });
    let r; try { r = await vai(); } catch (e) { if (!porta || e.name === 'TimeoutError') throw e.name === 'TimeoutError' ? new Error('O Kore demorou demais para responder.') : e; porta = ''; if (metodo !== 'GET') { await achar(); throw new Error('O chat do Kore reiniciou agora. Peça de novo.'); } r = await vai(); } // pedido não é repetido sozinho: poderia executar duas vezes
    if (r.status === 204) return null; const d = await r.json().catch(() => null); if (!r.ok) throw new Error(d?.message || d?.data?.message || `O Kore recusou (${r.status}).`); return d;
  };
  const s = (id, resto = '') => `/api/session/${encodeURIComponent(id)}${resto}`;
  const recentes = (directory, limit) => api('GET', `/api/session?${new URLSearchParams({ parentID: 'null', order: 'desc', limit, ...(directory ? { directory } : {}) })}`);
  /** O mesmo formato que o OpenCode entrega aos plugins dele, para pedidos.js servir aos dois. */
  const chat = (directory) => ({
    location: { directory },
    permission: { list: async ({ sessionID }) => (await api('GET', s(sessionID, '/permission'))).data },
    session: {
      list: ({ limit }) => recentes(directory, limit),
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
  const naTela = () => { const m = (document.querySelector('[data-titlebar-tab-link][aria-current="page"]')?.getAttribute('href') || '').match(/^\/server\/([^/]+)\/session\/([^/?#]+)/); if (m) servidor = m[1]; return m ? decodeURIComponent(m[2]) : ''; };
  const levar = (id) => {
    if (naTela() === id) return; const a = document.createElement('a'); a.href = `/server/${servidor}/session/${encodeURIComponent(id)}`; a.hidden = true;
    const segura = (e) => { if (e.target === a) e.preventDefault(); }; window.addEventListener('click', segura); document.body.append(a); a.click(); a.remove(); window.removeEventListener('click', segura); // se o Kore não tratar o link, a janela não sai do lugar
  };

  // ---- relógio que não dorme com a janela minimizada ----
  const esperas = []; let batida; try { const u = URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),300)'], { type: 'text/javascript' })); batida = new Worker(u); URL.revokeObjectURL(u); } catch { batida = null; }
  const tique = () => { for (let k = esperas.length; k--;) if (Date.now() >= esperas[k][0]) esperas.splice(k, 1)[0][1](); seguir(); }, solto = batida ? (batida.onmessage = tique, 0) : setInterval(tique, 300);

  // ---- a conversa por voz ----
  let c = null, abrindo = false, vista = '', saiu = false; const ativa = () => !!c && c.lara.estado !== 'parada';
  const pedir = async (nome, b = {}) => {
    if (nome === 'chave') return { chave: ler('chave') };
    if (nome === 'guardar-ajustes') { if (b.narrar) por('narrar', b.narrar); painel?.narrar(b.narrar); return {}; }
    return PEDIDOS[nome](chat(b.pasta), b);
  };
  /** Ela trabalha na conversa que está na tela: trocou de aba, ela troca junto. */
  let seguindo = false; const seguir = async () => {
    if (!ativa() || seguindo) return; const id = naTela(); if (!id || id === vista) return; vista = id; if (id === c.eu.conversa) return;
    seguindo = true; try { const x = await chat('').session.get({ sessionID: id }); if (ativa() && !x.parentID && naTela() === id) c.trocar({ conversa: id, titulo: x.title, pasta: x.location.directory }, true); } catch { vista = ''; } finally { seguindo = false; }
  };
  const TROCA = [[/microfone foi bloqueado/, 'O microfone está bloqueado. No Windows: Configurações → Privacidade → Microfone, e libere para aplicativos da área de trabalho.'], [/Nenhum microfone/, 'Não achei nenhum microfone ligado.']];
  const conversar = async () => {
    if (abrindo || ativa()) return; if (!ler('chave')) return abrirAjustes();
    abrindo = true; mostrar(true); falar('Conectando…');
    try {
      c = null; let id = naTela(), x = id && await chat('').session.get({ sessionID: id }); if (!x) x = (await recentes('', 1)).data[0] || await chat('').session.create({ title: 'Conversa com a Lara' });
      if (saiu) return; vista = id;
      c = montarConversa({
        Lara, pedir, mostrar: levar, espera: (ms) => new Promise((r) => esperas.push([Date.now() + ms, r])),
        inicio: { conversa: x.id, pasta: x.location.directory, titulo: x.title, opcoes: { voz: ler('voz'), modelo: ler('modelo'), narrar: ler('narrar') } },
      });
      const { lara } = c; orbe.ligar(lara); levar(x.id);
      lara.em('estado', (e) => { caixa.toggleAttribute('data-ativa', e !== 'parada'); desenhar(); if (e === 'conectando') falar('Conectando…'); else if (e === 'ouvindo' && fala.textContent === 'Conectando…') falar('Pode falar', 3000); });
      for (const n of ['ouvido', 'falado']) lara.em(n, () => { const u = lara.conversa.at(-1); if (u) falar(`${u.quem === 'lara' ? '' : 'Você: '}${u.texto.trim().slice(-260)}`, 8000); });
      lara.em('fim', ({ erro }) => { lara.acabou = true; falar(TROCA.find(([r]) => r.test(erro))?.[1] || erro, 9000); desenhar(); });
      await lara.abrir();
    } catch (e) { falar(e.message, 9000); } finally { abrindo = false; desenhar(); }
  };
  const encerrar = () => c?.lara.fechar();

  // ---- o orbe por cima da janela ----
  const novo = (tipo, dados = {}, ...dentro) => { const e = document.createElement(tipo); for (const [k, v] of Object.entries(dados)) k.startsWith('on') || k in e ? (e[k] = v) : e.setAttribute(k, v); e.append(...dentro); return e; };
  const ICONE = { mic: '<path d="M12 3a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3zM5 11a7 7 0 0 0 14 0M12 18v3"/>', mudo: '<path d="M9 6a3 3 0 0 1 6 0v5M9 9v2a3 3 0 0 0 4 2.8M5 11a7 7 0 0 0 11 5.7M19 11a7 7 0 0 1-.6 2.8M12 18v3M4 3l16 18"/>', mais: '<path d="M5 12h.01M12 12h.01M19 12h.01" stroke-width="3"/>', fim: '<path d="M6 6l12 12M18 6L6 18"/>' };
  const caixa = novo('div', { className: 'lara-k' }), fala = novo('div', { className: 'lara-k-fala', role: 'status', hidden: true }), botoes = novo('div', { className: 'lara-k-botoes' });
  const botao = (icone, titulo, onclick) => { const b = novo('button', { type: 'button', title: titulo, 'aria-label': titulo, onclick }); b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONE[icone]}</svg>`; return b; };
  const bMudo = botao('mic', 'Desligar o microfone', () => { c?.lara.silenciar(); desenhar(); }), bMais = botao('mais', 'Ajustes da Lara', abrirAjustes), bFim = botao('fim', 'Encerrar a conversa', () => encerrar());
  botoes.append(bMudo, bMais, bFim); caixa.append(fala); document.body.append(caixa);
  const orbe = new LaraOrbe(caixa, null, { tema: ler('tema') || 'seda', tamanho: TAMANHOS[ler('tamanho')] || TAMANHOS.medio, clicar: false }); caixa.append(botoes); orbe.botao.style.cursor = 'pointer'; orbe.botao.title = 'Clique para conversar. Arraste para mudar de lugar';
  let some; const falar = (t = '', ms = 0) => { clearTimeout(some); fala.textContent = t; fala.hidden = !t; if (ms) some = setTimeout(() => falar(), ms); };
  const desenhar = () => { const on = ativa(), mudo = on && c.lara.mudo; bMudo.hidden = bFim.hidden = !on; bMudo.setAttribute('aria-pressed', mudo); bMudo.title = mudo ? 'Ligar o microfone' : 'Desligar o microfone'; bMudo.setAttribute('aria-label', bMudo.title); bMudo.firstChild.innerHTML = ICONE[mudo ? 'mudo' : 'mic']; };
  const mostrar = (sim) => { caixa.hidden = !sim; caixa.style.display = sim ? '' : 'none'; por('escondida', sim ? '' : '1'); painel?.escondida(); };
  /** Distância até o canto de baixo, à direita: assim ela não some quando a janela muda de tamanho. */
  let lugar = { x: 18, y: 84 }; try { const l = JSON.parse(ler('lugar')); if (Number.isFinite(l.x) && Number.isFinite(l.y)) lugar = l; } catch { /* primeira vez */ }
  const situar = () => { const L = orbe.o.tamanho, x = Math.min(Math.max(lugar.x, 0), Math.max(0, innerWidth - L)), y = Math.min(Math.max(lugar.y, 0), Math.max(0, innerHeight - L - 16)); caixa.style.right = `${x}px`; caixa.style.bottom = `${y}px`; caixa.toggleAttribute('data-esquerda', innerWidth - x - L / 2 < innerWidth / 2); caixa.toggleAttribute('data-alto', innerHeight - y - L < 130); };
  const crescer = (t) => { por('tamanho', t); orbe.o.tamanho = TAMANHOS[t] || TAMANHOS.medio; orbe.botao.style.width = orbe.botao.style.height = `${orbe.o.tamanho}px`; situar(); };
  let pega = null, arrastou = false; const o = orbe.botao;
  o.addEventListener('pointerdown', (e) => { if (e.button) return; pega = { px: e.clientX, py: e.clientY, x: parseFloat(caixa.style.right), y: parseFloat(caixa.style.bottom) }; arrastou = false; o.setPointerCapture(e.pointerId); });
  o.addEventListener('pointermove', (e) => { if (!pega) return; const dx = e.clientX - pega.px, dy = e.clientY - pega.py; if (Math.hypot(dx, dy) > 5) arrastou = true; if (arrastou) { lugar = { x: pega.x - dx, y: pega.y - dy }; situar(); } });
  const solta = () => { if (pega && arrastou) { lugar = { x: parseFloat(caixa.style.right), y: parseFloat(caixa.style.bottom) }; por('lugar', JSON.stringify(lugar)); } pega = null; }; o.addEventListener('pointerup', solta); o.addEventListener('pointercancel', solta);
  o.onclick = () => { if (arrastou) { arrastou = false; return; } if (!ativa()) conversar(); else if (c.lara.falando) { c.lara.calar(true); c.lara.situar(); } else encerrar(); };
  addEventListener('resize', situar); situar(); desenhar(); if (ler('escondida')) mostrar(false);

  // ---- a tela de ajustes, na Central de Plugins do Kore ----
  const modelos = async (chave) => {
    const r = await fetch(`${GOOGLE}/v1beta/models?pageSize=1000`, { signal: AbortSignal.timeout(10000), headers: { 'x-goog-api-key': chave } }).catch(() => { throw new Error('Não consegui falar com o Google. Confira a internet.'); });
    if (r.status === 429 || r.status >= 500) throw new Error('O Google está ocupado. Tente de novo daqui a pouco.'); if (!r.ok) throw new Error('O Google não aceitou a chave. Confira se copiou inteira, em aistudio.google.com.');
    return ((await r.json()).models || []).filter((m) => m.supportedGenerationMethods?.includes('bidiGenerateContent')).map((m) => ({ id: String(m.name).replace(/^models\//, ''), nome: String(m.displayName || m.name) }));
  };
  const PADRAO = new Lara().o; let painel = null;
  const ajustes = (lugarDele) => {
    const opcao = (id, nome) => novo('option', { value: id, textContent: nome }), lista = (os, valor) => { const e = novo('select', {}, ...os.map(([id, nome]) => opcao(id, nome))); e.value = valor; return e; }, linha = (nome, campo) => novo('label', {}, nome, campo);
    const chave = novo('input', { type: 'password', autocomplete: 'off', spellcheck: false }), aviso = novo('div', { role: 'status' }), modelo = novo('select'), narrar = lista([['passos', 'Ela vai contando os passos'], ['final', 'Ela fica quieta e avisa quando terminar']], ler('narrar') || 'passos'), tamanho = lista([['pequeno', 'Pequeno'], ['medio', 'Médio'], ['grande', 'Grande']], ler('tamanho') || 'medio');
    const voz = novo('select', {}, ...Object.entries(montarConversa.VOZES).map(([grupo, l]) => novo('optgroup', { label: grupo }, ...l.split(' ').map((v) => opcao(v, v))))); voz.value = ler('voz') || PADRAO.voz;
    const encher = (ms) => { const quer = ler('modelo') || PADRAO.modelo; modelo.replaceChildren(...(ms.some((m) => m.id === quer) ? [] : [opcao(quer, quer)]), ...ms.map((m) => opcao(m.id, m.nome === m.id ? m.id : `${m.nome} (${m.id})`))); modelo.value = quer; };
    const lModelo = linha('Modelo Gemini Live', modelo), apagar = novo('button', { type: 'button', textContent: 'Apagar a chave', onclick: () => { encerrar(); por('chave', ''); arruma(); aviso.textContent = 'Chave apagada.'; } }), ver = novo('button', { type: 'button', onclick: () => mostrar(caixa.hidden) });
    const arruma = () => { const tem = !!ler('chave'); chave.placeholder = tem ? 'Já guardada. Cole outra para trocar' : 'Cole a chave aqui'; apagar.hidden = lModelo.hidden = !tem; ver.textContent = caixa.hidden ? 'Mostrar o orbe' : 'Esconder o orbe'; };
    const temas = novo('div', { className: 'lara-k-linha' }, ...LaraOrbe.temas.map((t) => novo('button', { type: 'button', textContent: t.nome, 'data-tema': t.id, onclick: () => { por('tema', t.id); orbe.tema(t.id); marcar(); } }))), marcar = () => { for (const b of temas.children) b.setAttribute('aria-pressed', b.dataset.tema === orbe.o.tema); }; marcar();
    tamanho.onchange = () => crescer(tamanho.value);
    const guardar = novo('button', { type: 'submit', className: 'lara-k-forte', textContent: 'Guardar' });
    const f = novo('form', { className: 'lara-k-ajustes' }, linha('Chave do Gemini', chave), novo('small', {}, 'Crie em ', novo('a', { href: 'https://aistudio.google.com/apikey', target: '_blank', rel: 'noreferrer', textContent: 'aistudio.google.com' }), '. Ela fica guardada só neste computador, junto dos dados do Kore. Quem cobra pela conversa é o Google.'),
      lModelo, linha('Voz', voz), linha('Enquanto o Kore trabalha', narrar), linha('Tamanho do orbe', tamanho), novo('label', {}, 'Visual'), temas, novo('div', { className: 'lara-k-linha' }, guardar, ver, apagar), aviso);
    f.onsubmit = async (e) => {
      e.preventDefault(); const k = chave.value.trim(), nova = !!k; guardar.disabled = true; aviso.textContent = 'Conferindo…';
      try {
        if (nova) { if (k.length < 20 || /\s/.test(k)) throw new Error('Cole a chave inteira, sem espaços.'); const ms = await modelos(k); por('chave', k); chave.value = ''; encher(ms); } else if (!ler('chave')) throw new Error('Cole a chave do Gemini.');
        por('voz', voz.value); por('narrar', narrar.value); if (modelo.value) por('modelo', modelo.value); if (c) c.eu.narrar = narrar.value; arruma(); aviso.textContent = ativa() ? 'Guardado. A voz e o modelo valem a partir da próxima conversa.' : 'Guardado. Feche esta tela e clique no orbe para conversar.';
      } catch (x) { aviso.textContent = x.message; } finally { guardar.disabled = false; }
    };
    encher([]); arruma(); lugarDele.append(f); if (!ler('chave')) { aviso.textContent = 'Cole a chave do Gemini e clique em Guardar.'; chave.focus(); } if (ler('chave')) modelos(ler('chave')).then(encher).catch((e) => { aviso.textContent = e.message; });
    painel = { narrar: (v) => { if (v) narrar.value = v; }, escondida: arruma }; return () => { painel = null; f.remove(); };
  };
  kore.registerPanel({ id: 'lara', title: 'Lara', subtitle: 'Assistente de voz que comanda o chat', badge: 'voz', render: ajustes });

  // ---- desativada ou removida na Central: some da janela na hora ----
  const sair = () => { if (saiu) return; saiu = true; encerrar(); vigia.disconnect(); olho.disconnect(); batida?.terminate(); clearInterval(solto); clearTimeout(some); removeEventListener('resize', situar); orbe.destruir(); caixa.remove(); if (window.laraNoKore?.sair === sair) delete window.laraNoKore; };
  const olho = new MutationObserver(() => { if (!folha.textContent.includes('.lara-k')) sair(); }); if (folha) olho.observe(folha, { childList: true, characterData: true, subtree: true });
  window.laraNoKore = { sair, versao: '1.0.0' };
})();
