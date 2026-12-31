/*! Lara · by SeuMestreBR · https://github.com/SeuMestreBR/lara-motor · Uso livre, com crédito obrigatório: veja LICENSE */
// PEDIDOS: como cada pedido da Lara vira ação no OpenCode. Usado pelo plugin do OpenCode (index.ts) e pelo do KORE (kore/janela.js).
(() => {
  'use strict';
  /** A frase no idioma escolhido (idiomas/idioma.js); sem ele, em português. */
  const fr = (s, ...v) => (globalThis.laraIdioma ? laraIdioma.t(s, ...v) : typeof s === 'string' ? s : s.reduce((a, x, i) => a + v[i - 1] + x));
  const corta = (t, n) => { const s = String(t ?? "").trim(); return s.length > n ? fr`${s.slice(0, n)}… (cortado)` : s }
  const trabalhando = (s) => (s?.time?.busy || 0) > (s?.time?.idle || 0)
  const doProjeto = async (ctx, limit = 12) => ((await ctx.session.list({ directory: ctx.location.directory, limit })).data).filter((s) => !s.parentID && !s.time?.archived).sort((a, b) => (b.time?.updated || 0) - (a.time?.updated || 0))
  /** A conversa pedida; senão, a mais recente deste projeto; senão, uma nova. */
  async function conversa(ctx, id) {
    if (id) { const s = await ctx.session.get({ sessionID: id }).catch(() => null); if (s) return s }
    return (await doProjeto(ctx))[0] || ctx.session.create({ title: fr`Conversa com a Lara` })
  }
  /** Ajudantes que esta conversa chamou e ainda estão trabalhando. Enquanto isso a conversa principal aparece parada, mas o trabalho não acabou. */
  const ajudantes = async (ctx, id) => ((await ctx.session.list({ parentID: id, limit: 20 }).catch(() => null))?.data || []).filter((s) => s.parentID === id && trabalhando(s)).sort((a, b) => (a.time?.created || 0) - (b.time?.created || 0))
  /** Os trechos de resposta desde o último pedido da pessoa. */
  async function doPedido(ctx, sessionID) {
    const ms = await ctx.session.context({ sessionID }), donos = ms.filter((m) => m.type === "user")
    return { pedido: donos.at(-1)?.text, partes: ms.slice(ms.lastIndexOf(donos.at(-1)) + 1).filter((m) => m.type === "assistant").flatMap((m) => (m.content || []).map((p, i) => ({ ...p, chave: `${m.id}:${i}` }))) }
  }
  const FEITO = [[/^(read|list|ls)/, "leu"], [/^(edit|write|patch|apply|multiedit)/, "alterou"], [/^(bash|shell|exec|pty)/, "rodou no terminal"], [/^(grep|glob|search|codesearch)/, "procurou no projeto"], [/^web/, "consultou na internet"], [/^(task|agent|subagent)/, "chamou um ajudante para"], [/^todo/, "organizou a lista de tarefas"], [/^question/, "fez uma pergunta"]]
  /** Cada passo em uma linha que dá para contar em voz alta. */
  const passo = (p) => {
    if (p.type === "text") return p.text?.trim() ? fr`disse: ${corta(p.text, 300)}` : ""
    if (p.type !== "tool") return ""
    const nome = String(p.name || ""), e = p.state?.input && typeof p.state.input === "object" ? p.state.input : {}, arquivo = e.filePath || e.path || e.file
    const alvo = corta(e.description || (arquivo ? String(arquivo).split(/[\\/]/).pop() : "") || e.pattern || e.query || e.url || e.command || "", 120)
    return `${fr(FEITO.find(([r]) => r.test(nome))?.[1] || '') || fr`usou ${nome}`}${alvo ? ` ${alvo}` : ""}${p.state?.status === "error" ? fr` (deu erro)` : p.state?.status === "running" ? fr` (ainda fazendo)` : ""}`
  }, passos = (partes) => partes.map(passo).filter(Boolean)

  // ---- perguntas que o OpenCode faz no meio do trabalho ----
  const igual = (t) => String(t ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim()
  const vale = (f, r) => !f.hidden && (f.when || []).every((w) => (w.op === "neq") !== (Array.isArray(r[w.key]) ? r[w.key].includes(w.value) : r[w.key] === w.value))
  const perguntas = async (ctx, sessionID) => ((await ctx.session.form.list({ sessionID }).catch(() => [])))
  const contar = (f) => ({ id: f.id, assunto: f.title, perguntas: f.fields.filter((c) => !c.hidden).map((c) => ({ pergunta: corta(c.description || c.title || c.key, 500), ...(c.type === "external" ? { como: fr`só na tela do OpenCode` } : c.type === "boolean" ? { como: fr`sim ou não` } : c.options?.length ? { opcoes: c.options.map((o) => corta(o.description ? `${o.label}: ${o.description}` : o.label, 200)), ...(c.type === "multiselect" ? { pode_mais_de_uma: true } : {}) } : {}), ...(c.required ? {} : { opcional: true }) })) })
  function valor(c, dito) {
    if (c.type === "boolean") { const t = igual(dito); if (/^(sim|s|yes|yeah|yep|sure|ok|pode|quero|claro|verdadeiro|true)\b/.test(t)) return true; if (/^(nao|n|no|nope|false|falso)\b/.test(t)) return false; throw new Error(fr`Em "${c.title || c.key}" responda sim ou não.`) }
    if (c.type === "number" || c.type === "integer") { const n = Number(dito.replace(",", ".")); if (!Number.isFinite(n)) throw new Error(fr`Em "${c.title || c.key}" responda com um número.`); return n }
    const uma = (t) => { const q = igual(t), os = c.options || [], o = os.find((x) => igual(x.label) === q || igual(x.value) === q) || (q.length > 2 ? os.filter((x) => igual(x.label).startsWith(q) || q.startsWith(igual(x.label))) : []).find((_, __, l) => l.length === 1); if (o) return o.value; if (os.length && c.custom === false) throw new Error(fr`"${t}" não é uma das opções: ${os.map((x) => x.label).join("; ")}.`); return t }
    return c.type === "multiselect" ? dito.split(";").map((t) => t.trim()).filter(Boolean).map(uma) : uma(dito)
  }

  async function resumo(ctx, s) {
    const { pedido, partes } = await doPedido(ctx, s.id), texto = partes.filter((p) => p.type === "text" && p.text?.trim()).map((p) => p.text.trim()), feitos = passos(partes.filter((p) => p.type === "tool"))
    const esperando = [...(await ctx.permission.list({ sessionID: s.id }).catch(() => []))], ps = await perguntas(ctx, s.id), com = await ajudantes(ctx, s.id)
    for (const x of com) esperando.push(...(await ctx.permission.list({ sessionID: x.id }).catch(() => [])))
    return { conversa: s.title, trabalhando: trabalhando(s) || com.length > 0, ...(com.length ? { ajudantes_trabalhando: com.map((x) => x.title) } : {}), ultimo_pedido: corta(pedido, 600), resposta: corta(texto.at(-1), 5000) || fr`(ainda sem resposta)`, ...(feitos.length ? { passos_feitos: feitos.length, ultimos_passos: feitos.slice(-6) } : {}), ...(ps.length ? { perguntas_esperando_resposta: ps.map(contar).map(({ id, ...p }) => p) } : {}), ...(esperando.length ? { esperando_autorizacao: fr`O OpenCode está esperando a pessoa autorizar na tela dele.` } : {}), ...(s.outcome && s.outcome !== "succeeded" && !trabalhando(s) && !com.length ? { terminou_com: s.outcome } : {}) }
  }

  /** Cada pedido recebe ctx (session, permission e location.directory, como o OpenCode entrega aos plugins) e os dados. */
  const PEDIDOS = {
    async situacao(ctx, b) { const s = await ctx.session.get({ sessionID: b.conversa }), com = await ajudantes(ctx, s.id), p = (await Promise.all([s, ...com].map((x) => ctx.permission.list({ sessionID: x.id }).catch(() => [])))).flat(); return { titulo: s.title, trabalhando: trabalhando(s) || com.length > 0, fim: s.time?.idle || 0, autorizacoes: p.length, perguntas: (await perguntas(ctx, s.id)).map(contar) } },
    /** Cada passo com uma chave que não muda, os dos ajudantes também: contar pela quantidade falha quando a lista encolhe (pedido novo no meio, conversa resumida). */
    async passos(ctx, b) {
      const de = async (id, quem = "") => (await doPedido(ctx, id)).partes.map((p) => ({ chave: p.chave, texto: passo(p) })).filter((x) => x.texto).map((x) => ({ ...x, texto: quem + x.texto }))
      const com = await ajudantes(ctx, b.conversa); return { passos: [await de(b.conversa), ...(await Promise.all(com.map((x) => de(x.id, fr`o ajudante de "${corta(x.title, 60)}" `).catch(() => []))))].flat() }
    },
    async enviar(ctx, b) { const t = String(b.pedido || "").trim(); if (!t) throw new Error(fr`O pedido veio vazio.`); await ctx.session.prompt({ sessionID: b.conversa, text: t.slice(0, 20000) }); return { ok: true, aviso: fr`Enviado. O resultado chega sozinho quando ele terminar: não invente nem espere calada.` } },
    async andamento(ctx, b) { return resumo(ctx, await ctx.session.get({ sessionID: b.conversa })) },
    /** A resposta é da pessoa; a Lara só entrega. Autorizações (permission) não passam por aqui, de propósito. */
    async responder(ctx, b) {
      const f = (await perguntas(ctx, b.conversa))[0]; if (!f) throw new Error(fr`O OpenCode não está esperando resposta. Se a pessoa quer mudar algo, use enviar_pedido.`)
      if (f.fields.some((c) => c.type === "external" && !c.hidden)) throw new Error(fr`Esta pergunta só pode ser respondida na tela do OpenCode.`)
      const ditas = String(b.respostas || "").split("\n").map((t) => t.replace(/^\s*(\d+[.)]|-)\s+/, "").trim()).filter(Boolean), answer = {}, visiveis = f.fields.filter((c) => !c.hidden)
      for (const c of visiveis) { if (!vale(c, answer)) continue; const d = ditas.shift(); if (d) answer[c.key] = valor(c, d); else if (c.required) throw new Error(fr`Falta responder: ${c.description || c.title || c.key}`) }
      await ctx.session.form.reply({ sessionID: b.conversa, formID: f.id, answer }); return { ok: true, aviso: fr`Respondido. O OpenCode continua o trabalho.` }
    },
    async modo(ctx, b) { const agent = ({ planejar: "plan", executar: "build" })[b.modo]; if (!agent) throw new Error(fr`Use planejar ou executar.`); await ctx.session.switchAgent({ sessionID: b.conversa, agent }); return { ok: true, vale: fr`a partir do próximo pedido` } },
    async parar(ctx, b) { const r = await ctx.session.interrupt({ sessionID: b.conversa, resume: false }); return { parou: r?.interrupted !== false } },
    async conversas(ctx) { return { conversas: (await doProjeto(ctx)).map((s, i) => ({ numero: i + 1, id: s.id, titulo: s.title, trabalhando: trabalhando(s) })) } },
    /** Com pedido, abre e já manda, de uma vez. Se só o envio falhar, a conversa aberta é informada, para ninguém abrir outra. */
    async nova(ctx, b) {
      const t = String(b.pedido || "").trim(), s = await ctx.session.create({ title: corta(b.titulo || t.split("\n")[0].slice(0, 60) || fr`Conversa com a Lara`, 80) }), r = { conversa: s.id, titulo: s.title }
      if (!t) return r
      try { return { ...r, ...(await PEDIDOS.enviar(ctx, { conversa: s.id, pedido: t })) } } catch (e) { return { ...r, erro: fr`A conversa nova abriu, mas o pedido não foi (${e.message}). Mande de novo com enviar_pedido, sem abrir outra.` } }
    },
  };
  const tudo = { corta, conversa, trabalhando, PEDIDOS };
  if (typeof module === 'object' && module.exports) module.exports = tudo;
  if (typeof window === 'object') window.laraPedidos = tudo;
})();
