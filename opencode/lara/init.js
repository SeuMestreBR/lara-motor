/*! Lara · by SeuMestreBR · https://github.com/SeuMestreBR/lara-motor · Uso livre, com crédito obrigatório: veja LICENSE */
// Parte de janela (OpenCode Desktop): o orbe que flutua por cima do OpenCode, o microfone e a caixa de som. A conversa com o Google e as ações moram em index.ts.
// Clicar no orbe começa a conversa, cala a Lara enquanto ela fala ou encerra; arrastar muda de lugar.
const plugin = require("@opencode/plugin"), ui = require("@opencode/ui")

const VISUAIS = [["seda", "Seda", "#6a4dff", "#ff4f9a", "#37d0ff"], ["oceano", "Oceano", "#0a6cff", "#12e0c0", "#c8fff4"], ["brasa", "Brasa", "#ff3d14", "#ffb02e", "#ffe9b8"], ["cristal", "Cristal", "#1f8bff", "#a03bff", "#ff5fb8"]]
const TAMANHOS = { pequeno: 130, medio: 190, grande: 270 }, DIZ = { parada: "", conectando: "Conectando…", ouvindo: "Pode falar", pensando: "Pensando…", falando: "" }
const cor = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255), limita = (v, a, b) => Math.max(a, Math.min(Math.max(a, b), v))

module.exports = plugin.defineWindow((ctx) => {
  const { Server, System, App, Toast, Store, Shaders, Contracts, Tabs, Menu, Audio } = ctx.services
  const tela = Store.Memory("tela", { estado: "parada" }), balao = Store.Memory("balao", ""), arrasto = Store.Memory("arrasto", null) // só nesta sessão
  const lugar = Store.Value("lugar", { x: 26, y: 120 }), tamanho = Store.Value("tamanho", "medio"), some = Store.Value("escondido", false) // lembrados: distância da direita e de baixo
  const desenho = Shaders.Load("orbe.wgsl"), medidas = Shaders.Uniforms([])

  // ---- desenho: a cada quadro, leva o orbe na direção do estado atual ----
  const peso = { ouvindo: 0, falando: 0, pensando: 0, conectando: 0, erro: 0, vivo: 0 }; let voz = 0, tempo = Math.random() * 40, vivo = true, visivel = true, erroAte = 0
  const quadro = (dt) => {
    const t = tela.Get(), agora = System.Now(), e = t.estado === "parada" && agora < erroAte ? "erro" : t.estado || "parada", alvo = Math.sqrt(limita(t.nivel || 0, 0, 1))
    voz += (alvo - voz) * (1 - Math.exp(-dt * (alvo > voz ? 20 : 6))); for (const k in peso) peso[k] += (((k === "vivo" ? e !== "parada" : e === k) ? 1 : 0) - peso[k]) * (1 - Math.exp(-dt * 7))
    tempo += dt * (App.ReducedMotion() ? 0.2 : 0.55 + 0.45 * peso.vivo + 0.9 * voz)
    const v = VISUAIS.findIndex((x) => x[0] === t.tema), i = v < 0 ? 0 : v, c = VISUAIS[i].slice(2).flatMap(cor)
    Shaders.SetUniforms(medidas, [tempo, voz, peso.ouvindo, peso.falando, peso.pensando, peso.conectando, peso.erro, peso.vivo, ...c, i])
  }
  // Conversando: liso. Parada: devagar, para não gastar o computador. Escondida: não desenha.
  task.spawn(async () => { let antes = System.Now(); while (vivo) { const ativa = tela.Get().estado !== "parada" || peso.vivo > 0.02 || peso.erro > 0.02; await task.wait(some.Get() || !visivel ? 0.5 : ativa ? 0.016 : 0.08); const agora = System.Now(); if (vivo && !some.Get() && visivel) quadro(Math.min(0.1, (agora - antes) / 1000)); antes = agora } })
  App.VisibilityChanged.Connect((v) => { visivel = v }); ctx.Disposing.Connect(() => { vivo = false; fecharAba() })

  // ---- conversa ----
  const EU = `${Math.random()}`.slice(2), PCM = 32000 // bytes por segundo do microfone (16 kHz, 16 bits)
  let aba = null, limpar = 0, ligada = false
  const agora = () => System.Now() / 1000
  const falar = (texto, seg) => { balao.Set(texto); const vez = ++limpar; if (seg) task.delay(seg, () => { if (vez === limpar) balao.Set("") }) }
  const pedir = async (metodo, dados, pasta) => { const d = pasta || (App.Route() || {}).directory, r = await Server.RpcAsync("lara", metodo, dados, { timeout: 40, ...(d ? { directory: d } : {}) }); if (r && r.ok && r.json) return r.json.output || r.json; throw new Error((r && r.error) || "sem resposta") }
  const nivel = (v) => { tela.Set({ ...tela.Get(), nivel: v }) }

  // -- voz dela: chega em PCM e toca em trechos cortados nas pausas, para a emenda não aparecer --
  const caixa = { fila: [], tam: 0, tocando: false, desde: 0, numero: 0, vez: 0, calada: false }
  const forca = (b, de, ate) => { let s = 0, n = 0; for (let i = de & ~1; i + 1 < ate; i += 16) { let v = b[i] | (b[i + 1] << 8); if (v > 32767) v -= 65536; s += v * v; n++ } return n ? Math.sqrt(s / n) / 32768 : 0 }
  const calar = () => { caixa.vez++; caixa.fila = []; caixa.tam = 0; if (caixa.tocando) Audio.Stop(); caixa.tocando = false }
  const juntar = () => { const b = new Uint8Array(caixa.tam); let k = 0; for (const p of caixa.fila) { b.set(p, k); k += p.length } return b }
  const tocar = async () => {
    if (caixa.tocando) return; const vez = caixa.vez; caixa.tocando = true
    while (vez === caixa.vez && caixa.tam) {
      while (caixa.tam < 48000 && agora() - caixa.desde < 0.45 && vez === caixa.vez) await task.wait(0.05) // junta 1 s antes de começar
      if (vez !== caixa.vez) return
      const tudo = juntar(); let corte = tudo.length
      if (!caixa.completa) for (let i = tudo.length - 2400; i > Math.max(24000, tudo.length - 144000); i -= 2400) if (forca(tudo, i, i + 2400) < 0.01) { corte = i + 1200; break } // ainda vem mais: para numa pausa dela
      corte &= ~1; const parte = tudo.slice(0, corte), resto = tudo.slice(corte); caixa.fila = resto.length ? [resto] : []; caixa.tam = resto.length; caixa.desde = agora()
      const comeco = agora() + 0.1; let acabou = false
      task.spawn(async () => { while (!acabou && vez === caixa.vez) { const i = Math.floor((agora() - comeco) * 48000) & ~1; nivel(i < 0 || i >= parte.length ? 0 : Math.min(1, forca(parte, i, i + 3840) * 3.5)); await task.wait(0.06) } nivel(0) })
      const ok = await Audio.PlayBytesAsync(parte, "audio/pcm;rate=24000"); acabou = true
      if (!ok && vez === caixa.vez && agora() - comeco < 0.3 && ++caixa.falhas > 2) { calar(); receber({ erro: "", texto: "" }); falar("O computador não tocou a voz da Lara. Confira a caixa de som.", 9); break }
      if (ok) caixa.falhas = 0
    }
    if (vez === caixa.vez) { caixa.tocando = false; ouvido.limpar = true; pedir("ouvir", { janela: EU, calada: caixa.numero }).catch(() => {}) }
  }
  const escutar = async () => { // recebe a voz dela até a conversa acabar
    let falhas = 0
    while (ligada) {
      let r; try { r = await pedir("escutar", { janela: EU }, casa); falhas = 0 } catch (e) { if (++falhas > 3) { desligar(); receber({ estado: "parada", nivel: 0, erro: "O OpenCode parou de responder." }); return } await task.wait(0.5); continue }
      if (r.fim) { desligar(); return } if (r.calar) { calar(); caixa.surda = false } caixa.completa = !!r.completa
      if (r.audio && !caixa.surda && !ouvido.fala) { const p = Uint8Array.fromBase64(r.audio); caixa.numero = r.numero; if (!caixa.tam) caixa.desde = agora(); caixa.fila.push(p); caixa.tam += p.length; task.spawn(tocar) } else if (r.audio) caixa.numero = r.numero
    }
  }

  // -- ouvido: grava, percebe onde a pessoa começa e termina de falar e manda só a fala --
  const ouvido = { cap: null, desde: 0, piso: 0.004, eco: 0, ecoAte: 0, altos: 0, fala: false, ultima: 0, limpar: false, ocupado: false }, SILENCIO = 1.1, PAUSA = 0.35
  const gravar = async () => { const c = await Audio.StartCaptureAsync({ sampleRate: 16000, channels: 1, format: "pcm16", maxSeconds: 120 }); if (!c) return false; if (!ligada) { c.Cancel(); return false } ouvido.cap = c; ouvido.desde = agora(); c.Level.Connect((l) => { if (ouvido.cap === c) escutou(l) }); return true }
  const soltar = () => { const c = ouvido.cap; ouvido.cap = null; if (c) c.Cancel() }
  const recomecar = async () => { if (ouvido.ocupado) return; ouvido.ocupado = true; try { soltar(); await gravar() } finally { ouvido.ocupado = false } }
  /** Fecha o pedaço gravado, já volta a gravar e manda o que ouviu. Acontece nas pausas da fala, para não perder nada. */
  const cortar = async (fim) => {
    if (ouvido.ocupado) return; ouvido.ocupado = true; const c = ouvido.cap, de = ouvido.inicio; ouvido.cap = null; ouvido.inicio = 0
    try {
      const fimEm = agora(), b = c ? await c.StopAsync() : null; await gravar(); if (fim) ouvido.fala = false
      const guarda = de ? Math.min(b ? b.length : 0, Math.ceil((fimEm - de + 0.5) * PCM) & ~1) : b ? b.length : 0, som = b ? b.slice(b.length - guarda) : null
      await pedir("ouvir", { janela: EU, ...(som && som.length ? { audio: som.toBase64() } : {}), ...(fim ? { fim: true } : {}) }, casa)
    } catch (e) { console.warn("Lara:", String(e)); if (!ouvido.cap && ligada) await gravar().catch(() => {}) } finally { ouvido.ocupado = false }
  }
  /** Chega umas 20 vezes por segundo com a altura do som no microfone. Só vale como fala o que dura: estalo de teclado não. */
  const escutou = (l) => {
    if (!ligada) return; const t = agora(), o = ouvido, dela = caixa.tocando
    if (tela.Get().mudo) { soltar(); return }
    let limite = Math.max(0.01, o.piso * 3)
    if (dela) { if (!o.ecoAte) o.ecoAte = t + 1.2; limite = Math.max(0.03, limite * 1.5, o.eco * 1.7); if (t < o.ecoAte || l < limite) { if (!o.fala) o.eco = Math.max(o.eco * 0.998, l) } } // aprende quanto da voz dela volta pelo microfone
    else if (o.limpar && !o.fala) { o.limpar = false; o.altos = 0; o.mudaAte = t + 0.25; task.spawn(recomecar); return } // joga fora o que gravou enquanto ela falava
    if (t < (o.mudaAte || 0)) return
    const alto = l > limite && !(dela && t < o.ecoAte)
    if (!o.fala) {
      if (!alto) { o.altos = 0; if (!dela) { o.piso += (l - o.piso) * (l < o.piso ? 0.3 : 0.02); if (t - o.desde > 60) task.spawn(recomecar) } }
      else if (!o.altos) o.altos = t; else if (t - o.altos >= (dela ? 0.28 : 0.1)) { o.fala = true; o.altos = 0; o.ultima = o.inicio = t; o.inicio -= dela ? 0.4 : 0.2; o.mandou = true; if (dela) { calar(); caixa.surda = true } task.spawn(() => pedir("ouvir", { janela: EU, inicio: true }, casa).catch(() => {})) }
    } else {
      if (l > limite * 0.7) { o.ultima = t; o.mandou = false }
      const quieta = t - o.ultima; if (quieta > SILENCIO) task.spawn(() => cortar(true)); else if ((quieta > PAUSA && !o.mandou) || t - o.desde > 14) { if (!o.ocupado) { o.mandou = true; task.spawn(() => cortar(false)) } }
    }
    if (!dela && tela.Get().estado === "ouvindo") nivel(Math.min(1, l * 4))
  }

  let casa = "" // a pasta do projeto onde a conversa começou
  const desligar = () => { ligada = false; calar(); soltar(); ouvido.fala = false; ouvido.eco = ouvido.ecoAte = 0 }
  ctx.Disposing.Connect(() => { if (ligada) pedir("mandar", { ordem: "encerrar" }, casa).catch(() => {}); desligar() })

  const receber = (d) => {
    if (!d) return
    if (d.ir) { if (d.janela === EU) Tabs.Open({ sessionId: d.ir, ...(d.pasta ? { directory: d.pasta } : {}) }); return } // ela abriu outra conversa: a tela vai junto
    if (d.precisa) { if (d.precisa === "guardado" && aba) { fecharAba(); falar("Tudo guardado. Clique em mim para conversar.", 8) } return }
    const antes = tela.Get(), { nivel: n, ...resto } = d; tela.Set({ ...antes, ...resto, ...(ligada ? {} : { nivel: n || 0 }) })
    if (d.estado === "parada") { if (d.erro) { erroAte = System.Now() + 5000; falar(d.erro, 9) } else if (antes.estado !== "parada") falar("", 0) }
    else if (d.texto && d.texto !== antes.texto) falar(`${d.quem === "lara" ? "" : "Você: "}${d.texto}`, 8)
    else if (d.estado && d.estado !== antes.estado && DIZ[d.estado]) falar(DIZ[d.estado], d.estado === "ouvindo" ? 3 : 0)
    if (ligada && antes.mudo && d.mudo === false && !ouvido.cap) task.spawn(recomecar)
    if (d.mudo && ouvido.fala) { ouvido.fala = false; task.spawn(() => pedir("ouvir", { janela: EU, fim: true }, casa).catch(() => {})) }
  }
  Server.OnEvent("rpc.lara.aviso").Connect((e) => receber(e.data))
  task.spawn(async () => { receber(await pedir("mandar", { ordem: "" }).catch(() => null)) })
  App.RouteChanged.Connect((r) => { if (r && r.sessionId && tela.Get().estado !== "parada") pedir("mandar", { ordem: "ver", conversa: r.sessionId }, r.directory).catch(() => {}) }) // ela trabalha na conversa que está na tela

  /** Os ajustes abrem numa aba do próprio OpenCode; sem abas disponíveis, no navegador do computador. */
  const navegador = () => { try { return Contracts.Use("browser").Get() || null } catch { return null } }
  const fecharAba = () => { const a = aba; aba = null; try { if (a) navegador().experimental.close(a) } catch { /* a pessoa já fechou */ } }
  const irAte = async (conversa, pasta) => { if ((App.Route() || {}).sessionId === conversa) return; Tabs.Open({ sessionId: conversa, ...(pasta ? { directory: pasta } : {}) }); for (let i = 0; i < 40 && (App.Route() || {}).sessionId !== conversa; i++) await task.wait(0.1) }
  const ajustar = async () => {
    const onde = App.Route() || {}, b = navegador(), r = await pedir("abrir", { ajustes: true, janela: EU, ...(onde.sessionId ? { conversa: onde.sessionId } : {}) }); if (!b) { System.OpenExternal(r.url); return }
    fecharAba(); await irAte(r.conversa, onde.directory); const quem = { id: r.conversa }; for (let i = 0; i < 40 && !b.canOpen(quem); i++) await task.wait(0.1); aba = b.experimental.open(quem, r.url)
  }
  const tentar = async (f) => { try { await f() } catch (e) { console.warn("Lara:", String(e)); desligar(); receber({ estado: "parada", nivel: 0, erro: "" }); Toast.Show({ title: "Lara", description: "Não consegui. Abra um projeto e tente de novo; se continuar, reinicie o OpenCode." }) } }

  let abrindo = false
  const conversar = () => tentar(async () => {
    if (abrindo || ligada) return; abrindo = true
    try {
      const onde = App.Route() || {}; casa = onde.directory || ""; some.Set(false); fecharAba(); tela.Set({ ...tela.Get(), estado: "conectando", erro: "", texto: "", mudo: false }); falar("Conectando…", 0)
      ligada = true; Object.assign(ouvido, { fala: false, altos: 0, limpar: false, inicio: 0, mudaAte: 0 }); Object.assign(caixa, { numero: 0, surda: false, falhas: 0 })
      if (!(await gravar())) { desligar(); receber({ estado: "parada", nivel: 0, erro: "Não achei o microfone. Confira se está ligado e se o Windows libera o microfone para o OpenCode." }); return }
      const r = await pedir("conversar", { janela: EU, ...(onde.sessionId ? { conversa: onde.sessionId } : {}) }, casa)
      if (r.precisa) { desligar(); receber({ estado: "parada", nivel: 0, erro: "" }); falar("Cole a chave do Gemini na aba ao lado e clique em Guardar.", 14); await ajustar(); return }
      task.spawn(escutar); await irAte(r.conversa, onde.directory)
    } finally { abrindo = false }
  })
  const encerrar = () => tentar(async () => { falar("", 0); desligar(); await pedir("mandar", { ordem: "encerrar" }, casa || undefined); await task.wait(1.2); if (tela.Get().estado !== "parada") receber({ estado: "parada", nivel: 0, erro: "" }) })
  const falaDela = () => ligada && caixa.tocando
  const clicar = () => {
    if (tela.Get().estado === "parada") task.spawn(conversar)
    else if (falaDela()) { calar(); caixa.surda = true; ouvido.limpar = true; pedir("ouvir", { janela: EU, calar: true }, casa).catch(() => {}) }
    else task.spawn(encerrar)
  }
  const mudo = () => { task.spawn(() => tentar(() => pedir("mandar", { ordem: "mudo" }, casa || undefined))) }
  const fora = () => tentar(async () => { const onde = App.Route() || {}, r = await pedir("abrir", { janela: EU, ...(onde.sessionId ? { conversa: onde.sessionId } : {}) }); System.OpenExternal(r.url) })
  const menu = async () => {
    const q = await Menu.OpenAsync({ anchorKey: "lara-menu", label: "Lara", minWidth: 210, items: [
      { id: "ajustes", title: "Chave, modelo, voz e visual…" }, { title: "Tamanho do orbe", children: [["pequeno", "Pequeno"], ["medio", "Médio"], ["grande", "Grande"]].map(([id, title]) => ({ id: `t:${id}`, title, checked: tamanho.Get() === id })) },
      { id: "fora", title: "Conversar pelo navegador do computador" }, { id: "esconder", title: "Esconder o orbe" }] })
    if (q === "ajustes") await tentar(ajustar); else if (q === "fora") await fora(); else if (q === "esconder") { some.Set(true); Toast.Show({ title: "Lara", description: "Para o orbe voltar, clique em Lara no alto da janela." }) } else if (q && q.startsWith("t:")) tamanho.Set(q.slice(2))
  }

  // ---- o que aparece na janela ----
  let andou = false
  const arrastar = (ev, W, H, L) => {
    const a = arrasto.Get(), l = lugar.Get()
    if (ev.phase === "down") { andou = false; arrasto.Set({ x: l.x, y: l.y, dx: 0, dy: 0 }); return }
    if (!a) return; const dx = ev.phase === "move" ? a.dx + (ev.dx || 0) : a.dx, dy = ev.phase === "move" ? a.dy + (ev.dy || 0) : a.dy; if (Math.hypot(dx, dy) > 4) andou = true
    if (ev.phase === "up") { if (andou) lugar.Set({ x: limita(a.x - dx, -L * 0.2, W - L * 0.8), y: limita(a.y - dy, -L * 0.2, H - L * 0.8) }); arrasto.Set(null) } else arrasto.Set({ ...a, dx, dy })
  }
  const botao = (key, icon, help, onPress) => ui.box({ key, w: 28, h: 28, radius: 14, center: true, fill: ui.hex("#17172af2"), hover: ui.hex("#34345aff"), border: ui.hex("#ffffff26"), color: ui.hex("#eceaf8"), help, label: help, role: "button", cursor: "pointer", onPress }, [ui.icon(icon, { size: 14, color: ui.hex("#eceaf8") })])
  ctx.AddSlot({ id: "orbe", at: "window.overlay", render: (view, props) => {
    if (some.Get() || !props.width || !props.height) return null
    const W = props.width, H = props.height, L = Math.min(TAMANHOS[tamanho.Get()] || 190, W, H), a = arrasto.Get(), l = a ? { x: a.x - a.dx, y: a.y - a.dy } : lugar.Get(), x = limita(l.x, -L * 0.2, W - L * 0.8), y = limita(l.y, -L * 0.2, H - L * 0.8)
    const t = tela.Get(), ativa = t.estado !== "parada", corpo = Math.round(L * 0.62), borda = (L - corpo) / 2, fala = balao.Get(), larga = Math.min(fala.length * 7.2 + 34, 300, W - 16), acima = H - y - L > 110, direita = x + L / 2 < W / 2
    return ui.box({ w: W, h: H }, [
      desenho ? ui.box({ key: "desenho", pin: { right: x, bottom: y }, w: L, h: L }, [ui.shader({ shader: desenho, uniformId: medidas, w: L, h: L, pending: "hidden" }, [ui.box({ w: L, h: L, fill: ui.hex("#00000001") })])]) : null,
      ui.box({ key: "corpo", pin: { right: x + borda, bottom: y + borda }, w: corpo, h: corpo, radius: corpo / 2, ...(desenho ? {} : { fill: ui.hex("#6a4dff") }), role: "button", label: ativa ? "Calar a Lara ou encerrar a conversa" : "Conversar com a Lara", help: ativa ? "Clique enquanto ela fala para ela parar; em silêncio, encerra" : "Clique para conversar. Arraste para mudar de lugar", cursor: a ? "grabbing" : "pointer", onDrag: (ev) => arrastar(ev, W, H, L), onPress: () => { if (andou) { andou = false; return } clicar() } }),
      ui.row({ key: "botoes", pin: { right: x + L / 2 - (ativa ? 46 : 14), bottom: y + borda * 0.5 - 14 }, gap: 4 }, [ativa ? botao("lara-mudo", t.mudo ? "lara:mudo" : "lara:mic", t.mudo ? "Ligar o microfone" : "Desligar o microfone", mudo) : null, botao("lara-menu", "outline-dots", "Opções da Lara", () => { task.spawn(menu) }), ativa ? botao("lara-fim", "close", "Encerrar", () => { task.spawn(encerrar) }) : null].filter(Boolean)),
      fala ? ui.col({ key: "fala", pin: { ...(direita ? { right: Math.max(8, x + borda * 0.6) } : { left: Math.max(8, W - x - L + borda * 0.6) }), ...(acima ? { bottom: y + L - borda * 0.55 } : { top: H - y - borda * 0.4 + 16 }) }, w: larga, px: 13, py: 9, radius: 14, fill: ui.hex("#0e0e1af0"), border: ui.hex("#ffffff1f"), role: "status" }, [ui.text(fala, { size: 13, lineHeight: 18, color: ui.hex("#f3f1ff"), w: larga - 28, wrap: true, maxLines: 6 })]) : null,
    ].filter(Boolean))
  } })

  ctx.AddTitlebarItem({ id: "botao", alwaysInTitlebar: true, show: () => ({ label: "Lara", title: some.Get() ? "Mostrar a Lara" : "Esconder ou mostrar a Lara", icon: "lara:lara" }), run: () => { some.Set(!some.Get()) } })
  ctx.AddCommand({ id: "conversar", title: "Lara: conversar ou encerrar", keywords: "voz falar microfone", run: () => { task.spawn(tela.Get().estado === "parada" ? conversar : encerrar) } })
  ctx.AddCommand({ id: "ajustes", title: "Lara: chave, modelo, voz e visual", keywords: "gemini live configurar", run: () => { task.spawn(() => tentar(ajustar)) } })
  ctx.AddCommand({ id: "mostrar", title: "Lara: mostrar ou esconder o orbe", run: () => { some.Set(!some.Get()) } })
})
