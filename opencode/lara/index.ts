/*! Lara · by SeuMestreBR · https://github.com/SeuMestreBR/lara-motor · Uso livre, com crédito obrigatório: veja LICENSE */
// LARA no OpenCode, parte de servidor. Aqui mora a conversa com o Google e tudo o que ela faz no OpenCode; a janela (init.js) empresta o microfone, a caixa de som e a tela.
// Também serve uma página só deste computador (127.0.0.1), para os ajustes e para quem prefere conversar pelo navegador (pagina.html).
// A chave do Google fica aqui: a página recebe só uma chave temporária. Precisa de lara.js e orbe.js nesta mesma pasta. Guia: INTEGRAR.md, parte F.
import { Plugin } from "@opencode/plugin"
import { createServer } from "node:http"
import { spawn } from "node:child_process"
import { readFileSync } from "node:fs"
import { randomBytes, timingSafeEqual } from "node:crypto"
import { fileURLToPath } from "node:url"
import { dirname, join } from "node:path"
import { createRequire } from "node:module"

const exige = createRequire(import.meta.url), comum = exige("./pedidos.js"), { corta, conversa } = comum
const AQUI = dirname(fileURLToPath(import.meta.url)), PORTA = 47821
const ARQUIVOS: Record<string, string> = { "/": "text/html", "/lara.js": "text/javascript", "/orbe.js": "text/javascript", "/conversa.js": "text/javascript" }
const CSP = "default-src 'none'; script-src 'self' 'unsafe-inline' blob:; worker-src blob:; style-src 'unsafe-inline'; connect-src 'self' wss://generativelanguage.googleapis.com; base-uri 'none'; form-action 'none'; frame-ancestors 'none'"

// O OpenCode liga o plugin uma vez por projeto; a página e a porta são uma só para todos.
type Casa = { projetos: Map<string, any>; senha: string; porta: number; servidor?: any; ligando?: Promise<number>; tratar?: (q: any, r: any) => void; avisos: Map<string, (d: any) => void>; dona: string; ordens: any[]; acorda?: () => void; sumiu?: any; tela: any; janela: string; motor?: any }
const casa: Casa = ((globalThis as any)[Symbol.for("lara-motor.opencode")] ??= { projetos: new Map(), senha: randomBytes(24).toString("hex"), porta: 0, avisos: new Map(), dona: "", ordens: [], janela: "", tela: { estado: "parada" } })

const google = () => process.env.LARA_TESTE || "https://generativelanguage.googleapis.com"

async function chaveTemporaria(chave: string) {
  const ate = (min: number) => new Date(Date.now() + min * 60000).toISOString()
  const r = await fetch(`${google()}/v1alpha/auth_tokens`, { method: "POST", signal: AbortSignal.timeout(15000), headers: { "Content-Type": "application/json", "x-goog-api-key": chave }, body: JSON.stringify({ uses: 1, newSessionExpireTime: ate(2), expireTime: ate(30) }) })
  const d: any = await r.json().catch(() => ({})); if (!d.name) throw new Error("O Google não aceitou a chave. Confira se copiou inteira, em aistudio.google.com."); return d.name as string
}
/** Os modelos de voz ao vivo que esta chave alcança, direto do Google. Sem resposta, fica o padrão do lara.js. */
async function modelos(chave: string) {
  try {
    const r = await fetch(`${google()}/v1beta/models?pageSize=1000`, { signal: AbortSignal.timeout(10000), headers: { "x-goog-api-key": chave } }), d: any = await r.json()
    return (d.models || []).filter((m: any) => m.supportedGenerationMethods?.includes("bidiGenerateContent")).map((m: any) => ({ id: String(m.name).replace(/^models\//, ""), nome: String(m.displayName || m.name) }))
  } catch { return [] }
}
/** Ajustes: o que a pessoa escolheu na tela vale mais que o opencode.jsonc. */
const AJUSTES = ["modelo", "voz", "tema", "narrar"] as const
async function ajustes(ctx: any) { const o: any = {}; for (const k of AJUSTES) { const v = (await ctx.storage.get(k)) || ctx.options?.[k]; if (typeof v === "string" && v) o[k] = v } return o }

// ---- o orbe na janela do OpenCode espelha a página, e o clique nele chega nela ----
/** Conta às janelas o que a Lara está fazendo. */
function mostrar(d: any) { casa.tela = { ...casa.tela, ...d }; avisar(casa.tela) }
function avisar(d: any) { casa.avisos.values().next().value?.(d) } // um projeto basta: a janela ouve todos
/** Leva a tela do OpenCode até uma conversa: só na janela de onde a pessoa chamou a Lara. */
const irPara = (conversa: string, pasta: string) => avisar({ ir: conversa, pasta, janela: casa.janela })
function mandar(ordem: any) { casa.ordens.push(ordem); casa.acorda?.() }
/** A página da conversa sumiu (aba fechada, navegador fechado): o orbe não pode ficar "ouvindo" para sempre. */
function vigiar() { clearTimeout(casa.sumiu); casa.sumiu = setTimeout(() => { casa.dona = ""; if (casa.tela.estado !== "parada") mostrar({ estado: "parada", nivel: 0, erro: "" }) }, 6000); casa.sumiu.unref?.() }
const chaveDe = async (ctx: any) => String(ctx.options?.chave || process.env.GEMINI_API_KEY || (await ctx.storage.get("chave")) || "")

/** Tudo o que a Lara e a página podem pedir. */
const PEDIDOS: Record<string, (ctx: any, b: any) => Promise<any>> = {
  ...comum.PEDIDOS, // o trabalho nas conversas: pedidos.js
  async inicio(ctx, b) { const s = await conversa(ctx, b.conversa); return { tem_chave: !!(await chaveDe(ctx)), conversa: s.id, titulo: s.title, pasta: ctx.location.directory, opcoes: { ...(await ajustes(ctx)), persona: ctx.options?.persona } } },
  async "guardar-chave"(ctx, b) { const k = String(b.chave || "").trim(); if (k.length < 20) throw new Error("Cole a chave inteira."); await chaveTemporaria(k); await ctx.storage.set("chave", k); return { ok: true } },
  async "apagar-chave"(ctx) { await ctx.storage.remove("chave"); return { ok: true } },
  async modelos(ctx) { const k = await chaveDe(ctx); return { modelos: k ? await modelos(k) : [] } },
  async "guardar-ajustes"(ctx, b) { for (const k of AJUSTES) if (typeof b[k] === "string") { const v = b[k].trim(); if (v && !/^[\w.-]{1,80}$/.test(v)) throw new Error("Ajuste inválido."); v ? await ctx.storage.set(k, v) : await ctx.storage.remove(k) } const a = await ajustes(ctx); mostrar({ tema: a.tema || "seda" }); if (b.narrar && casa.motor) casa.motor.c.eu.narrar = b.narrar; return a },
  async ir(_, b) { irPara(String(b.conversa), String(b.pasta)); return { ok: true } },
  /** Uma Lara por vez: quem começa a conversar assume, e a outra página se cala. */
  async assumir(_, b) { casa.motor?.c.lara.fechar("A conversa continuou em outra página."); casa.dona = String(b.pagina); casa.ordens = []; casa.acorda?.(); vigiar(); return { ok: true } },
  async aviso(_, b) { if (b.pagina !== casa.dona && !b.precisa) return { ok: false }; const d: any = { pagina: String(b.pagina) }; for (const k of ["estado", "texto", "quem", "erro", "precisa"]) if (typeof b[k] === "string") d[k] = b[k].slice(0, 400); if (typeof b.nivel === "number") d.nivel = Math.min(1, Math.max(0, b.nivel)); if (typeof b.mudo === "boolean") d.mudo = b.mudo; d.precisa ? avisar({ precisa: d.precisa }) : mostrar(d); return { ok: true } },
  /** A página espera aqui o que for clicado no orbe. */
  async ordens(_, b) {
    if (b.pagina !== casa.dona) return { ordens: ["sair"] }
    clearTimeout(casa.sumiu); casa.acorda?.()
    if (!casa.ordens.length) await new Promise<void>((ok) => { const t = setTimeout(ok, 20000); casa.acorda = () => { clearTimeout(t); ok() } })
    if (b.pagina !== casa.dona) return { ordens: ["sair"] }
    vigiar(); return { ordens: casa.ordens.splice(0) }
  },
  async chave(ctx) { const k = await chaveDe(ctx); if (!k) throw new Error("Falta a chave do Google."); return { chave: await chaveTemporaria(k) } },
}

// ---- a conversa por voz dentro do OpenCode: o lara.js roda aqui; o microfone e a caixa de som são da janela ----
async function conversar(ctx: any, janela: string, id?: string) {
  const inicio = await PEDIDOS.inicio(ctx, { conversa: id }); if (!inicio.tem_chave) return { precisa: "chave", conversa: inicio.conversa }
  casa.motor?.c.lara.fechar(); casa.dona = ""; casa.acorda?.(); clearTimeout(casa.sumiu); casa.janela = janela
  const m: any = { janela, fila: [] as Buffer[], tocando: false, entregues: 0, calar: false, fim: false, completa: true, contou: true, visto: Date.now() }, acorda = () => { const f = m.acorda; m.acorda = undefined; f?.() }
  m.c = exige("./conversa.js")({
    Lara: exige("./lara.js"), inicio, mostrar: irPara,
    pedir: async (nome: string, b: any) => { const c = casa.projetos.get(b.pasta); if (!c) throw new Error("Este projeto não está mais aberto no OpenCode."); return PEDIDOS[nome](c, b) },
    opcoes: { ...(process.env.LARA_TESTE ? { servidor: google().replace(/^http/, "ws") } : {}), som: { tocar: (b: ArrayBuffer) => { if (m.chega) return; m.completa = false; m.fila.push(Buffer.from(b)); acorda() }, calar: () => { m.fila = []; m.tocando = false; m.calar = true; acorda() }, tocando: () => m.tocando || m.fila.length > 0 } },
  })
  const { lara } = m.c; casa.motor = m; m.acordar = acorda
  const cuida = setInterval(() => { if (Date.now() - m.visto > 20000) lara.fechar() }, 5000); cuida.unref?.() // a janela fechou: não fica ligada gastando
  lara.em("estado", (estado: string) => { if (casa.motor === m && estado !== "parada") mostrar({ estado, mudo: lara.mudo, precisa: "", erro: "" }) })
  for (const n of ["ouvido", "falado"]) lara.em(n, () => { const u = lara.conversa.at(-1); if (u && casa.motor === m) mostrar({ quem: u.quem, texto: u.texto.trim().slice(-260) }) })
  lara.em("fim", ({ erro }: any) => { lara.acabou = m.fim = true; clearInterval(cuida); acorda(); if (casa.motor === m) { casa.motor = undefined; mostrar({ estado: "parada", nivel: 0, texto: "", erro: erro || "" }) } })
  for (const n of ["turno", "interrompida"]) lara.em(n, () => { m.chega = false; m.completa = true; acorda() })
  mostrar({ texto: "", quem: "", nivel: 0 }); lara.abrir(); return { conversa: inicio.conversa }
}
/** O que a janela ouviu. calada = acabou de tocar tudo o que recebeu. */
function ouvir(i: any) {
  const m = casa.motor; if (!m || m.janela !== i.janela) return {}; m.visto = Date.now()
  if (i.calada === m.entregues && !m.fila.length) { m.tocando = false; m.c.lara.atividade = Date.now(); m.c.lara.situar() }
  if (i.calar) { m.chega = m.c.lara.falouNoTurno; m.c.lara.calar(); m.c.lara.situar() } // o resto desta fala é jogado fora
  if (i.inicio || i.fim || i.audio) { const b = Buffer.from(i.audio || "", "base64"); m.c.lara.ouvir(new Int16Array(new Uint8Array(b).buffer, 0, b.length >> 1), { inicio: !!i.inicio, fim: !!i.fim }) }
  return {}
}
/** A janela espera aqui a voz da Lara (PCM16, 24 kHz). */
async function escutar(i: any) {
  const m = casa.motor; if (!m || m.janela !== i.janela) return { fim: true }; m.visto = Date.now()
  if (!m.fila.length && !m.calar && !m.fim && m.completa === m.contou) await new Promise<void>((ok) => { const t = setTimeout(ok, 8000); m.acordar(); m.acorda = () => { clearTimeout(t); ok() } })
  if (m.fila.length) await new Promise((ok) => setTimeout(ok, 40)) // junta o que está chegando junto
  m.visto = Date.now(); const calar = m.calar, b = Buffer.concat(m.fila.splice(0)); m.calar = false; if (b.length) { m.tocando = true; m.entregues++ }
  m.contou = m.completa; return { ...(calar ? { calar } : {}), completa: m.completa, ...(m.fim ? { fim: true } : {}), ...(b.length ? { audio: b.toString("base64"), numero: m.entregues } : {}) }
}

function tratar(q: any, r: any) {
  const fim = (n: number, tipo: string, corpo: any) => { r.writeHead(n, { "Content-Type": `${tipo}; charset=utf-8`, "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff", "Referrer-Policy": "no-referrer", "Content-Security-Policy": CSP }); r.end(corpo) }, json = (n: number, o: any) => fim(n, "application/json", JSON.stringify(o))
  const eu = `127.0.0.1:${casa.porta}`; if (q.headers.host !== eu) return fim(403, "text/plain", "Endereço errado.") // outro site não consegue se passar por esta página
  const caminho = String(q.url).split("?")[0]
  if (q.method === "GET" && ARQUIVOS[caminho]) { const nome = caminho === "/" ? "pagina.html" : caminho.slice(1); try { return fim(200, ARQUIVOS[caminho], readFileSync(join(AQUI, nome))) } catch { /* faltou copiar */ } return fim(500, "text/plain", `Falta o arquivo ${nome} na pasta do plugin.`) }
  if (q.method !== "POST" || caminho !== "/lara") return fim(404, "text/plain", "Não existe.")
  const senha = Buffer.from(String(q.headers["x-lara"] || "")), certa = Buffer.from(casa.senha)
  if ((q.headers.origin && q.headers.origin !== `http://${eu}`) || senha.length !== certa.length || !timingSafeEqual(senha, certa)) return json(403, { erro: "Esta página ficou velha. Abra de novo pelo botão Lara do OpenCode." })
  let t = "", grande = false; q.setEncoding("utf8"); q.on("data", (d: string) => { if ((t += d).length > 100_000) { grande = true; q.destroy() } })
  q.on("end", async () => {
    if (grande) return
    try { const b = JSON.parse(t), ctx = casa.projetos.get(String(b.pasta)), f = Object.hasOwn(PEDIDOS, b.pedir) && PEDIDOS[b.pedir]; if (!ctx) return json(410, { erro: "Este projeto não está mais aberto no OpenCode." }); if (!f) return json(404, { erro: "Pedido desconhecido." }); json(200, await f(ctx, b)) }
    catch (e: any) { json(400, { erro: corta(e?.message || e, 300) }) }
  })
}

/** Liga a página na primeira vez que for usada. Porta fixa: o navegador lembra a permissão do microfone. */
function ligar() {
  return (casa.ligando ??= new Promise<number>((ok, falha) => {
    let p = PORTA; const s = (casa.servidor = createServer((q: any, r: any) => casa.tratar!(q, r))); s.on("error", (e: any) => { if (e.code === "EADDRINUSE" && p < PORTA + 10) s.listen(++p, "127.0.0.1"); else { casa.ligando = undefined; falha(e) } })
    s.listen(p, "127.0.0.1", () => { casa.porta = p; s.unref?.(); ok(p) })
  }))
}
/** A senha vai depois do "#": o navegador não a envia a ninguém. */
async function endereco(pasta: string, conversa?: string, mais: Record<string, string> = {}) { await ligar(); return `http://127.0.0.1:${casa.porta}/?n=${randomBytes(4).toString("hex")}#${new URLSearchParams({ senha: casa.senha, pasta, ...(conversa ? { conversa } : {}), ...mais })}` }
function noNavegador(url: string) {
  const [c, a] = process.platform === "win32" ? ["rundll32", ["url.dll,FileProtocolHandler", url]] : process.platform === "darwin" ? ["open", [url]] : ["xdg-open", [url]]
  spawn(c as string, a as string[], { detached: true, stdio: "ignore" }).on("error", () => console.error("Lara: não consegui abrir o navegador.")).unref()
}

export default Plugin.define({
  id: "lara",
  async setup(ctx: any) {
    const pasta = ctx.location.directory; casa.projetos.set(pasta, ctx); casa.tratar = tratar
    const texto = { type: "string" }, sim = { type: "boolean" }, numero = { type: "number" }, objeto = (properties: any) => ({ type: "object", properties })
    const tela = objeto({ estado: texto, texto, quem: texto, erro: texto, precisa: texto, tema: texto, pagina: texto, nivel: numero, mudo: sim, ir: texto, pasta: texto, janela: texto })
    const rpc = await ctx.rpc.register(
      {
        id: "lara",
        methods: {
          conversar: { input: objeto({ janela: texto, conversa: texto }), output: objeto({ conversa: texto, precisa: texto }) },
          ouvir: { input: objeto({ janela: texto, audio: texto, inicio: sim, fim: sim, calar: sim, calada: numero }), output: objeto({}) },
          escutar: { input: objeto({ janela: texto }), output: objeto({ audio: texto, numero, calar: sim, fim: sim, completa: sim }) },
          abrir: { input: objeto({ conversa: texto, janela: texto, ajustes: sim }), output: { ...objeto({ url: texto, conversa: texto }), required: ["url"] } },
          mandar: { input: objeto({ ordem: texto, conversa: texto }), output: tela },
        },
        events: { aviso: { schema: tela } },
      },
      {
        conversar: (i: any) => conversar(ctx, String(i.janela), i.conversa), ouvir: async (i: any) => ouvir(i), escutar,
        // ajustes = uma aba do próprio OpenCode só com a tela de ajustes; senão, a conversa pelo navegador do computador
        abrir: async (i: any) => { const s = await conversa(ctx, i?.conversa); if (!i?.ajustes) casa.janela = String(i?.janela || ""); return { url: await endereco(pasta, s.id, i?.ajustes ? { ajustes: "1" } : {}), conversa: s.id } },
        mandar: async (i: any) => {
          const m = casa.motor
          if (i?.ordem === "encerrar") m ? m.c.lara.fechar() : mandar("encerrar")
          else if (i?.ordem === "mudo") { if (m) { m.c.lara.silenciar(); mostrar({ mudo: m.c.lara.mudo }) } else mandar("mudo") }
          else if (i?.ordem === "ver" && i.conversa && (m || casa.dona)) { const s = await ctx.session.get({ sessionID: i.conversa }).catch(() => null), d = s && !s.parentID && { conversa: s.id, titulo: s.title, pasta }; if (d) m ? m.c.trocar(d, true) : mandar({ ver: d }) } // ela segue a tela
          return { ...casa.tela, tema: (await ajustes(ctx)).tema || "seda" }
        },
      },
    )
    casa.avisos.set(pasta, (d) => { rpc.events.emit("aviso", d).catch(() => {}) })
    await ctx.command.transform((e: any) => e.add({ name: "lara", description: "Conversar por voz com a Lara", execute: async ({ sessionID }: any) => noNavegador(await endereco(pasta, sessionID)) }))
    return () => { if (casa.projetos.get(pasta) === ctx) { casa.projetos.delete(pasta); casa.avisos.delete(pasta) } setTimeout(() => { if (!casa.projetos.size) { casa.motor?.c.lara.fechar(); casa.servidor?.close(); casa.servidor = casa.ligando = undefined } }, 3000).unref?.() } // recarregou: a página aberta continua valendo
  },
})
