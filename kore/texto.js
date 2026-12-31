/*! Lara · by SeuMestreBR · https://github.com/SeuMestreBR/lara-motor · Uso livre, com crédito obrigatório: veja LICENSE */
// TEXTO: o que a Lara escreve. Ditado (a fala vira texto na caixa do Kore), transcrição guardada e aviso de versão nova. Usado por janela.js.
(() => {
  'use strict';
  /** A frase no idioma escolhido (idiomas/idioma.js); sem ele, em português. */
  const fr = (s, ...v) => (globalThis.laraIdioma ? laraIdioma.t(s, ...v) : typeof s === 'string' ? s : s.reduce((a, x, i) => a + v[i - 1] + x));
  const GOOGLE = 'https://generativelanguage.googleapis.com', MAXIMO = 10 * 60000, GUARDA = 300000; // ditado de até 10 min; transcrições somam até 300 mil letras

  // ---- microfone ----
  const microfones = async () => (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === 'audioinput' && d.deviceId && !['default', 'communications'].includes(d.deviceId));
  /** O escolhido, se ainda está ligado no computador; senão, '' (o padrão do sistema). */
  const microfoneCerto = async (id) => (id && (await microfones().catch(() => [])).some((d) => d.deviceId === id) ? id : '');
  const abrirMic = async (id) => { const certo = await microfoneCerto(id); return navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true, ...(certo ? { deviceId: { exact: certo } } : {}) } }); };
  /** Mede o microfone até parar(). aoMedir(nível de 0 a 1), umas 12 vezes por segundo. */
  const medir = async (id, aoMedir) => {
    const fluxo = await abrirMic(id), ctx = new AudioContext(), a = ctx.createAnalyser(), v = new Float32Array(a.fftSize); ctx.resume().catch(() => {}); ctx.createMediaStreamSource(fluxo).connect(a);
    const r = setInterval(() => { a.getFloatTimeDomainData(v); let s = 0; for (const x of v) s += x * x; aoMedir(Math.min(1, Math.sqrt(s / v.length) * 5)); }, 80);
    return { nome: fluxo.getAudioTracks()[0].label, parar: () => { clearInterval(r); for (const t of fluxo.getTracks()) t.stop(); ctx.close(); } };
  };

  // ---- ditado ----
  /** Grava até parar() e devolve WAV mono de 16 kHz; cancelar() joga fora. */
  const gravar = async (id, aoEncher) => {
    const fluxo = await abrirMic(id);
    const g = new MediaRecorder(fluxo), partes = []; g.ondataavailable = (e) => partes.push(e.data); const parou = new Promise((ok) => { g.onstop = ok; }); g.start(1000);
    const cheio = setTimeout(aoEncher, MAXIMO), desligar = () => { clearTimeout(cheio); if (g.state !== 'inactive') g.stop(); for (const t of fluxo.getTracks()) t.stop(); };
    return { cancelar: desligar, parar: async () => {
      if (g.state !== 'inactive') { g.stop(); } await parou; desligar();
      const ctx = new AudioContext({ sampleRate: 16000 }); try { return wav((await ctx.decodeAudioData(await new Blob(partes, { type: g.mimeType }).arrayBuffer())).getChannelData(0)); } catch { throw new Error(fr`A gravação saiu vazia. Tente de novo e fale por mais tempo.`); } finally { ctx.close(); }
    } };
  };
  const wav = (som) => {
    const b = new ArrayBuffer(44 + som.length * 2), v = new DataView(b), t = (o, x) => { for (let i = 0; i < 4; i++) v.setUint8(o + i, x.charCodeAt(i)); };
    t(0, 'RIFF'); v.setUint32(4, 36 + som.length * 2, true); t(8, 'WAVE'); t(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, 16000, true); v.setUint32(28, 32000, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); t(36, 'data'); v.setUint32(40, som.length * 2, true);
    for (let i = 0; i < som.length; i++) v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, som[i])) * 32767, true);
    return new Blob([b], { type: 'audio/wav' });
  };
  const base64 = (blob) => new Promise((ok, ruim) => { const f = new FileReader(); f.onload = () => ok(f.result.slice(f.result.indexOf(',') + 1)); f.onerror = () => ruim(f.error); f.readAsDataURL(blob); });
  /** modo: "exato" (palavra por palavra) ou "arrumado" (sem "é…", repetição e correção no meio). store: false pede ao Google para não guardar. */
  const transcrever = async (chave, som, modo) => {
    const r = await fetch(`${GOOGLE}/v1beta/interactions`, { method: 'POST', signal: AbortSignal.timeout(120000), headers: { 'Content-Type': 'application/json', 'x-goog-api-key': chave }, body: JSON.stringify({ model: 'gemini-transcribe-1', store: false, input: [{ type: 'audio', data: await base64(som), mime_type: 'audio/wav' }], ...(modo === 'arrumado' ? { generation_config: { transcription_config: { mode: 'smart' } } } : {}) }) })
      .catch(() => { throw new Error(fr`Não consegui falar com o Google.`); });
    if (!r.ok) throw new Error(r.status === 429 ? fr`O limite da sua chave no Google acabou por agora.` : r.status >= 500 ? fr`O Google está ocupado.` : fr`O Google recusou o ditado (${r.status}).`);
    const d = await r.json(), blocos = d.steps ? d.steps.filter((s) => s.type === 'model_output').flatMap((s) => s.content || []) : d.outputs || [];
    return blocos.map((b) => b.text || '').join('').trim();
  };
  const caixaDoChat = () => [...document.querySelectorAll('[data-component="composer-editor"][contenteditable=true]')].find((e) => e.getClientRects().length);
  /** Põe no fim do que já está escrito na caixa. Não envia: quem envia é a pessoa. */
  const escrever = (texto) => {
    const e = caixaDoChat(); if (!e) return false; e.focus({ preventScroll: true });
    const r = document.createRange(), s = getSelection(); r.selectNodeContents(e); r.collapse(false); s.removeAllRanges(); s.addRange(r);
    return document.execCommand('insertText', false, (e.innerText.trim() ? ' ' : '') + texto);
  };

  // ---- transcrição ----
  const lerTudo = (ler) => { try { const x = JSON.parse(ler('transcricao')); return Array.isArray(x) ? x : []; } catch { return []; } };
  /** Guarda (ou atualiza) uma conversa. As mais antigas saem quando passa do limite. */
  const anotar = (ler, por, nova) => { const todas = lerTudo(ler).filter((x) => x.quando !== nova.quando); todas.push(nova); let t; while ((t = JSON.stringify(todas)).length > GUARDA && todas.length > 1) todas.shift(); por('transcricao', t); };
  const data = (n) => new Date(n).toLocaleString(globalThis.laraIdioma?.local || 'pt-BR', { dateStyle: 'short', timeStyle: 'short' });
  const emTexto = (x) => `${x.titulo || fr`Conversa`} — ${data(x.quando)}\n\n${x.falas.map((f) => `${f.quem === 'lara' ? x.ela || 'Lara' : fr`Você`}: ${f.texto.trim()}`).join('\n')}\n`;
  const copiar = async (texto) => {
    try { await navigator.clipboard.writeText(texto); return true; } catch { /* o Kore pode não deixar: vai do jeito antigo */ }
    const t = document.createElement('textarea'); t.value = texto; t.style.cssText = 'position:fixed;opacity:0'; document.body.append(t); t.select(); const ok = document.execCommand('copy'); t.remove(); return ok;
  };
  const salvar = (nome, texto) => { const a = document.createElement('a'), u = URL.createObjectURL(new Blob(['\ufeff' + texto], { type: 'text/plain' })); a.href = u; a.download = nome; a.click(); setTimeout(() => URL.revokeObjectURL(u), 60000); };

  // ---- versão ----
  const maior = (a, b) => { const [x, y] = [a, b].map((v) => String(v).split('.').map(Number)); for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); return false; };
  /** Olha o kore.json do repositório. Devolve a versão nova, ou '' se já é a última. Só avisa: quem instala é a pessoa, na Loja do Kore. */
  const versaoNova = async (repo, atual) => {
    // dois endereços: a Release sabe da versão nova em 1 minuto, mas tem limite por hora; o arquivo não tem limite, mas atrasa até 5 minutos
    const ver = async (url, qual) => { const r = await fetch(url, { cache: 'no-store', signal: AbortSignal.timeout(8000) }); if (!r.ok) throw new Error('sem resposta'); const v = String(qual(await r.json())); if (!/^\d+\.\d+\.\d+$/.test(v)) throw new Error('versão estranha'); return v; };
    const vs = (await Promise.allSettled([ver(`${repo.replace('github.com', 'api.github.com/repos')}/releases/latest`, (x) => String(x.tag_name).replace(/^v/, '')), ver(`${repo.replace('github.com', 'raw.githubusercontent.com')}/main/kore.json`, (x) => x.version)])).filter((x) => x.value).map((x) => x.value);
    if (!vs.length) throw new Error('sem resposta'); const v = vs.reduce((a, b) => (maior(b, a) ? b : a)); return maior(v, atual) ? v : '';
  };
  window.laraTexto = { microfones, microfoneCerto, medir, gravar, transcrever, caixaDoChat, escrever, lerTudo, anotar, emTexto, data, copiar, salvar, maior, versaoNova };
})();
