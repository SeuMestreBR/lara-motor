/*! Lara · by SeuMestreBR · https://github.com/SeuMestreBR/lara-motor · Uso livre, com crédito obrigatório: veja LICENSE */
/*
 * LARA — motor de voz. Um arquivo, sem dependências. Roda em qualquer tela com navegador: site, sistema, Electron, WebView do Android/iPhone/Windows.
 *
 *   const lara = new Lara({ chave: 'SUA_CHAVE_DO_GOOGLE' });
 *   botao.onclick = () => lara.abrir();          // pede o microfone e começa a conversar
 *
 * Opções, ações, eventos e como proteger a chave: LEIA-ME.md
 */
(() => {
  'use strict';
  const GOOGLE = 'wss://generativelanguage.googleapis.com';
  const PADRAO = {
    chave: '',             // chave do Google. Só em programa seu: em site público use obterChave
    obterChave: null,      // async () => 'chave temporária' (pasta chave/)
    modelo: 'gemini-4-live',
    voz: 'Aoede',          // a voz da Lara. Outras: Zephyr, Kore, Leda, Charon, Puck, Fenrir…
    idioma: 'pt-BR',       // '' = acompanha quem fala
    persona: 'Você é a Lara, assistente de voz. Fale em português do Brasil, com simpatia e naturalidade, em frases curtas de conversa falada. Se não souber ou se algo falhar, diga com clareza; nunca invente dado, preço, prazo ou resultado.',
    contexto: '',          // o que ela deve saber agora: quem é a pessoa, em que tela está…
    saudacao: '',          // primeira frase; vazio = espera a pessoa falar
    acoes: {},             // o que ela pode consultar ou fazer no seu sistema
    confirmar: null,       // async (nome, argumentos, descricao) => true/false. Vazio = janela simples do navegador
    buscaGoogle: false,
    microfone: true,       // false = só texto e voz dela
    microfoneId: '',
    som: null,             // quando o microfone e a caixa de som não são os do navegador: { tocar(pcm 24 kHz), calar(), tocando() } e lara.ouvir()
    silencioSeg: 60,       // encerra sozinha depois desse silêncio (0 = nunca)
    maxMin: 20,            // duração máxima (0 = sem limite)
    servidor: GOOGLE,
  };
  const DEFINITIVO = /api.?key|permission|quota|billing|unauthenticated|token|not found|40[13]/i;
  const TIPOS = { texto: 'STRING', numero: 'NUMBER', inteiro: 'INTEGER', sim_nao: 'BOOLEAN' };

  // ---------- som (roda na linha de áudio do navegador) ----------
  const AUDIO = `
  class Mic extends AudioWorkletProcessor { // taxa do aparelho → 16 kHz, pedaços de 40 ms
    constructor() { super(); this.passo = sampleRate / 16000; this.pos = 0; this.soma = 0; this.n = 0; this.buf = new Float32Array(640); this.k = 0; }
    process(e) {
      const c = e[0] && e[0][0]; if (!c) return true;
      for (let i = 0; i < c.length; i++) {
        this.soma += c[i]; this.n++; this.pos++;
        if (this.pos >= this.passo) { this.pos -= this.passo; this.buf[this.k++] = this.soma / this.n; this.soma = 0; this.n = 0; if (this.k === 640) { this.port.postMessage(this.buf.slice(0)); this.k = 0; } }
      }
      return true;
    }
  }
  class Voz extends AudioWorkletProcessor { // 24 kHz → taxa do aparelho; junta 250 ms antes de tocar para não picotar
    constructor() {
      super(); this.fila = []; this.tam = 0; this.i = 0; this.frac = 0; this.passo = 24000 / sampleRate; this.pronto = false; this.desde = 0; this.blocos = 0; this.soma = 0;
      this.port.onmessage = (e) => {
        if (e.data === 'limpar') { this.limpezas = (this.limpezas || 0) + 1; this.fila = []; this.tam = 0; this.i = 0; this.soma = 0; this.blocos = 0; this.pronto = false; return; }
        const p = new Int16Array(e.data); if (!p.length) return; this.recebidas = (this.recebidas || 0) + p.length;
        if (!this.tam && !this.pronto) this.desde = currentTime;
        this.fila.push(p); this.tam += p.length;
      };
    }
    process(_e, s) {
      const o = s[0][0];
      if (!this.pronto && this.tam && (this.tam >= 6000 || currentTime - this.desde > 0.35)) this.pronto = true;
      for (let k = 0; k < o.length; k++) {
        if (!this.pronto || !this.tam) { o[k] = 0; continue; }
        const p = this.fila[0], a = p[this.i], b = this.i + 1 < p.length ? p[this.i + 1] : this.fila[1] ? this.fila[1][0] : a;
        o[k] = (a + (b - a) * this.frac) / 32768; this.soma += o[k] * o[k];
        this.frac += this.passo;
        while (this.frac >= 1 && this.tam) { this.frac--; this.tam--; if (++this.i >= this.fila[0].length) { this.fila.shift(); this.i = 0; } }
      }
      if (this.pronto && !this.tam) { this.pronto = false; this.desde = currentTime; }
      for (let c = 1; c < s[0].length; c++) s[0][c].set(o);
      if (++this.blocos >= 10) { this.port.postMessage({ nivel: Math.min(1, Math.sqrt(this.soma / (this.blocos * o.length)) * 2.73), fila: this.tam, recebidas: this.recebidas || 0, limpezas: this.limpezas || 0 }); this.blocos = 0; this.soma = 0; }
      return true;
    }
  }
  registerProcessor('lara-mic', Mic); registerProcessor('lara-voz', Voz);`;

  // Um quadro do microfone = 40 ms. eco: quanto da voz dela volta pelo microfone (aprende sozinho; com fone ou cancelamento de eco fica perto de zero).
  const escutaNova = () => ({ n: 0, piso: 0, menor: 1, minimos: [], alta: 0, eco: 0.5, razoes: Array(6).fill(0.5), atrasadas: [], altos: [], antes: [], quadros: 0, fortes: 0, calados: 0, cortou: false });

  const base64 = (pcm) => { const u = new Uint8Array(pcm.buffer); let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode.apply(null, u.subarray(i, i + 8192)); return btoa(s); };
  const deBase64 = (t) => { const b = atob(t), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u.buffer; };
  const explicar = (m) => {
    const t = String(m || '').replace(/AIza[\w-]+|auth_tokens\/[\w-]+/g, '[chave]').slice(0, 300);
    if (/api.?key|unauthenticated|token|401|403/i.test(t)) return 'A chave do Google não foi aceita.';
    if (/quota|billing|exhausted|429/i.test(t)) return 'A chave do Google está sem saldo ou sem cota para voz.';
    if (/not found|not supported for bidi/i.test(t)) return 'O modelo de voz não existe ou não está liberado para esta chave.';
    return t || 'O serviço de voz do Google não respondeu.';
  };
  /** { numero: 'Número do pedido' }  ou  { numero: { tipo: 'inteiro', descricao: '…', opcional: true, opcoes: […] } } */
  const parametrosDe = (acao) => Object.entries(acao.parametros || {}).map(([nome, p]) => ({ nome, ...(typeof p === 'string' ? { descricao: p } : p) }));

  class Lara extends EventTarget {
    constructor(opcoes = {}) {
      super(); this.o = { ...PADRAO, ...opcoes };
      for (const [n, a] of Object.entries(this.o.acoes)) if (!/^[a-z][a-z0-9_]{1,59}$/.test(n) || !a.descricao || typeof a.executar !== 'function') throw new Error(`Ação "${n}": nome só com letras minúsculas, números e _, e precisa de descricao e executar().`);
      this.estado = 'parada';          // parada | conectando | ouvindo | pensando | falando
      this.nivelMic = this.nivelVoz = 0; // 0 a 1, para desenhar o orbe
      this.mudo = this.pessoaFala = false; this.conversa = []; this.filaVoz = 0;
    }

    /** Eventos: estado, ouvido, falado, interrompida, turno, acao, fim. */
    em(nome, fn) { this.addEventListener(nome, (e) => fn(e.detail)); return this; }
    avisar(nome, d) { this.dispatchEvent(new CustomEvent(nome, { detail: d })); }
    mudar(e) { if (this.estado !== e) { this.estado = e; this.avisar('estado', e); } }
    situar() { if (this.pronta) this.mudar(this.falando ? 'falando' : this.ocupada ? 'pensando' : 'ouvindo'); }
    get falando() { return this.o.som ? !!this.o.som.tocando() : this.filaVoz > 0 || this.nivelVoz > 0.02; }

    /** Começa a conversa. Chame dentro de um clique: só assim o navegador libera som e microfone. */
    async abrir() {
      if (this.estado !== 'parada') return;
      const vez = this.vez = {}; this.mudar('conectando');
      Object.assign(this, { conversa: [], pendentes: [], retomar: '', quedas: 0, emAcao: 0, sessao: 0, jaAbriu: false, pronta: false, ocupada: false, pessoaFala: false, falouNoTurno: false, surda: false, despedida: false, inicio: Date.now(), atividade: Date.now(), fila: [], contando: null, respostaAte: 0, ultimaVoz: 0, respondeu: 0, entendeu: 0, falaDesde: 0, segurando: false, escuta: escutaNova() });
      try {
        if (!this.o.som) await this.ligarSom(vez);
        if (this.vez !== vez) return;
        this.relogio = setInterval(() => this.conferirTempo(), 1000); this.vazao = setInterval(() => this.escoar(), 200);
        await this.ligar(vez);
      } catch (e) {
        if (this.vez === vez) this.fechar(e.name === 'NotAllowedError' ? 'O microfone foi bloqueado. Libere no cadeado, ao lado do endereço.' : e.name === 'NotFoundError' ? 'Nenhum microfone encontrado.' : e.message);
      }
    }

    /** Conecta ao Google; se a chave ou o modelo recusar algum recurso, tenta sem ele. */
    async ligar(vez) {
      let erro = '';
      for (const simples of [false, false, true]) {
        const chave = this.o.obterChave ? await this.o.obterChave() : this.o.chave;
        if (this.vez !== vez) return;
        if (!chave) throw new Error('Falta a chave do Google.');
        try { await this.conectar(String(chave), simples, vez); return; }
        catch (e) { erro = e.message; if (this.vez !== vez) return; if (DEFINITIVO.test(erro) && !(this.o.buscaGoogle && !this.semBusca)) break; this.retomar = ''; if (/quota|billing|search/i.test(erro)) this.semBusca = true; }
      }
      throw new Error(explicar(erro));
    }

    conectar(chave, simples, vez) {
      const temporaria = chave.startsWith('auth_tokens/');
      const url = `${this.o.servidor}/ws/google.ai.generativelanguage.${temporaria ? 'v1alpha' : 'v1beta'}.GenerativeService.BidiGenerateContent${temporaria ? 'Constrained?access_token=' : '?key='}${encodeURIComponent(chave)}`;
      return new Promise((ok, falha) => {
        const ws = new WebSocket(url); ws.binaryType = 'arraybuffer'; this.ws = ws; let pronto = false;
        const prazo = setTimeout(() => { ws.close(); falha(new Error('O Google demorou demais para responder.')); }, 20000);
        ws.onopen = () => ws.send(JSON.stringify({ setup: this.montar(simples) }));
        ws.onmessage = (e) => {
          if (this.vez !== vez || this.ws !== ws) return ws.close();
          const m = JSON.parse(typeof e.data === 'string' ? e.data : new TextDecoder().decode(e.data));
          if (pronto) return this.receber(m);
          if (m.setupComplete) { pronto = true; clearTimeout(prazo); this.aoLigar(); ok(); } else if (m.error) { clearTimeout(prazo); ws.close(); falha(new Error(m.error.message)); }
        };
        ws.onclose = (e) => {
          clearTimeout(prazo);
          if (!pronto) return falha(new Error(e.reason || `conexão recusada (${e.code})`));
          if (this.vez === vez && this.ws === ws) this.religar(vez, e.reason);
        };
      });
    }

    montar(simples) {
      const o = this.o, geral = { responseModalities: ['AUDIO'], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: o.voz } } } };
      if (o.idioma) geral.speechConfig.languageCode = o.idioma;
      const texto = [o.persona, `Agora são ${new Date().toLocaleString('pt-BR', { dateStyle: 'full', timeStyle: 'short' })}.`, o.contexto && `Informações do sistema:\n${o.contexto}`,
        Object.keys(o.acoes).length && 'Para consultar ou mudar algo, use as ações. Só diga que fez depois que a ação responder que deu certo.',
        this.jaAbriu && !this.retomar && this.conversa.length && `A ligação caiu e voltou. Continue de onde parou, sem se apresentar de novo:\n${this.conversa.slice(-20).map((f) => `${f.quem}: ${f.texto}`).join('\n')}`].filter(Boolean).join('\n\n');
      const acoes = Object.entries(o.acoes).map(([name, a]) => {
        const ps = parametrosDe(a), obrig = ps.filter((p) => !p.opcional).map((p) => p.nome);
        return { name, description: a.descricao, parameters: { type: 'OBJECT', properties: Object.fromEntries(ps.map((p) => [p.nome, { type: TIPOS[p.tipo] || 'STRING', ...(p.descricao ? { description: p.descricao } : {}), ...(p.opcoes ? { enum: p.opcoes } : {}) }])), ...(obrig.length ? { required: obrig } : {}) } };
      });
      acoes.push({ name: 'encerrar_conversa', description: 'Encerra a conversa e deixa você em espera, com o microfone desligado. Use quando a pessoa se despedir, disser que é só isso, ou mandar VOCÊ entrar em modo de espera, ficar inativa, descansar, dormir ou se desligar. Nunca use por conta própria, por silêncio nem porque um trabalho terminou.', parameters: { type: 'OBJECT', properties: {} } });
      if (!this.retomar) this.sessao++;
      const s = { model: `models/${o.modelo.replace(/^models\//, '')}`, generationConfig: geral, systemInstruction: { parts: [{ text: texto }] }, tools: [{ functionDeclarations: acoes }], inputAudioTranscription: {}, outputAudioTranscription: {} };
      if (!simples) {
        s.sessionResumption = this.retomar ? { handle: this.retomar } : {}; s.contextWindowCompression = { slidingWindow: {} };
        s.realtimeInputConfig = { automaticActivityDetection: { endOfSpeechSensitivity: 'END_SENSITIVITY_LOW', silenceDurationMs: 800 } }; // espera a pessoa terminar de pensar
        if (o.buscaGoogle && !this.semBusca) s.tools.push({ googleSearch: {} });
      }
      if (o.som) s.realtimeInputConfig = { automaticActivityDetection: { disabled: true } }; // quem diz quando a pessoa fala é o programa, por ouvir()
      return s;
    }

    aoLigar() {
      const primeira = !this.jaAbriu; this.jaAbriu = this.pronta = true; this.atividade = Date.now(); this.situar();
      const guardados = this.pendentes.splice(0); if (this.pessoaFala && !guardados.some((m) => m.realtimeInput?.activityStart)) this.enviar({ realtimeInput: { activityStart: {} } }); // caiu no meio da fala dela
      for (const m of guardados) this.enviar(m);
      if (primeira && this.o.saudacao) this.ocupada = true, this.enviarTexto(`[início da conversa] Cumprimente a pessoa dizendo, com naturalidade: ${this.o.saudacao}`);
    }

    /** O Google limita o tempo de cada ligação: reabre de onde parou, sem a pessoa perceber. */
    async religar(vez, motivo) {
      this.pronta = false; this.ocupada = this.emAcao > 0; this.mudar('conectando');
      if (Date.now() - (this.ultimaQueda || 0) > 60000) this.quedas = 0;
      this.ultimaQueda = Date.now();
      try { if (++this.quedas > 3) throw new Error(explicar(motivo || 'A ligação caiu várias vezes.')); await this.ligar(vez); } catch (e) { if (this.vez === vez) this.fechar(e.message); }
    }

    /** Microfone e caixa de som do navegador. */
    async ligarSom(vez) {
      const ctx = this.ctx = new (window.AudioContext || window.webkitAudioContext)(); ctx.resume().catch(() => {});
      if (this.o.microfone) {
        if (!navigator.mediaDevices?.getUserMedia) throw new Error('O microfone só funciona em endereço https (ou localhost).');
        const fluxo = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true, ...(this.o.microfoneId ? { deviceId: { exact: this.o.microfoneId } } : {}) } });
        if (this.vez !== vez) return fluxo.getTracks().forEach((t) => t.stop());
        this.fluxo = fluxo; fluxo.getAudioTracks()[0].onended = () => this.fechar('O microfone foi desligado.');
      }
      const url = URL.createObjectURL(new Blob([AUDIO], { type: 'text/javascript' }));
      await ctx.audioWorklet.addModule(url).finally(() => URL.revokeObjectURL(url));
      if (this.vez !== vez) return;
      this.saida = new AudioWorkletNode(ctx, 'lara-voz', { numberOfInputs: 0, outputChannelCount: [2] });
      this.limpezas = this.mandadas = 0; this.saida.port.onmessage = (e) => { if (e.data.limpezas !== this.limpezas) return; /* medida de antes de ela ser calada */ this.nivelVoz = e.data.nivel; this.filaVoz = e.data.fila + this.mandadas - e.data.recebidas; /* conta também o que ainda está a caminho */ if (this.falando) this.atividade = Date.now(); this.situar(); };
      this.volume = ctx.createGain(); this.saida.connect(this.volume).connect(ctx.destination);
      if (this.fluxo) {
        const mic = new AudioWorkletNode(ctx, 'lara-mic'); mic.port.onmessage = (e) => this.som(e.data);
        ctx.createMediaStreamSource(this.fluxo).connect(mic); mic.connect(ctx.destination); // a saída do microfone é silêncio
      }
    }

    enviar(m) {
      if (this.pronta && this.ws?.readyState === 1) return this.ws.send(JSON.stringify(m));
      if (this.estado === 'parada') return;
      this.pendentes.push(m); if (this.pendentes.length > 250) this.pendentes.splice(Math.max(0, this.pendentes.findIndex((x) => x.realtimeInput)), 1);
    }
    enviarTexto(t, responder = true) { this.enviar({ clientContent: { turns: [{ role: 'user', parts: [{ text: String(t).slice(0, 8000) }] }], turnComplete: responder } }); }

    som(f) {
      let soma = 0; for (const x of f) soma += x * x;
      this.nivelMic = this.mudo ? 0 : Math.min(1, Math.sqrt(soma / f.length) * 2.73);
      const pcm = new Int16Array(f.length), manda = (p) => this.enviar({ realtimeInput: { audio: { mimeType: 'audio/pcm;rate=16000', data: base64(p) } } });
      if (!this.mudo) for (let i = 0; i < f.length; i++) pcm[i] = Math.max(-1, Math.min(1, f[i])) * 32767;
      const falava = this.pessoaFala, dela = this.falando; this.escutar(this.nivelMic);
      // Enquanto ela fala e a pessoa não, o Google recebe silêncio: senão ela ouve a si mesma e se corta. Se a pessoa entra, vai também o comecinho, que estava guardado.
      if (this.pessoaFala && !falava && dela) for (const p of this.escuta.antes) manda(p);
      this.escuta.antes.push(pcm); if (this.escuta.antes.length > 14) this.escuta.antes.shift();
      manda(this.falando && !this.pessoaFala ? new Int16Array(f.length) : pcm);
      if (this.escuta.n % 5 === 0) this.escoar(); // com a janela escondida os relógios do navegador atrasam; o microfone não
    }
    /** Percebe quando a pessoa começa e termina de falar, separando a voz dela do barulho da sala e da voz da Lara na caixa de som. */
    escutar(nivel) {
      const q = this.escuta; q.n++; if (this.mudo) { if (this.pessoaFala) this.pessoaParou(false); q.altos = []; return; }
      q.alta = Math.max(this.nivelVoz * (q.abafada ? 0.2 : 1), q.alta * 0.85); // a voz dela, com a sobra que fica no ar
      const limite = Math.max(0.035, q.piso * 3, q.alta * Math.min(0.5, q.eco) * 2) * (this.pessoaFala ? 0.7 : 1), alto = nivel > limite;
      q.altos.push(alto); if (q.altos.length > 8) q.altos.shift(); const cheios = q.altos.filter(Boolean).length;
      if (q.alta < 0.02) { q.menor = Math.min(q.menor, nivel); if (q.n % 12 === 0) { q.minimos.push(q.menor); q.menor = 1; if (q.minimos.length > 6) q.minimos.shift(); q.piso = Math.min(0.08, ...q.minimos); } } // barulho constante não é fala: fala tem pausas
      if (!this.pessoaFala && q.alta > 0.05) { // só aprende com meio segundo de atraso, para não confundir o começo da fala da pessoa com eco
        q.atrasadas.push(Math.min(0.6, nivel / q.alta)); if (q.atrasadas.length > 12) { q.razoes.push(q.atrasadas.shift()); if (q.razoes.length > 75) q.razoes.shift(); if (q.n % 5 === 0) q.eco = Math.max(0.03, [...q.razoes].sort((a, b) => a - b)[Math.floor(q.razoes.length * 0.7)]); }
      }
      if (!this.pessoaFala) {
        if (!alto || cheios < (this.falando ? 5 : 4)) return;
        this.pessoaFala = true; Object.assign(q, { quadros: 0, fortes: cheios, calados: 0, cortou: false, atrasadas: [], ultimos: [] }); this.falaDesde = Date.now(); if (this.falando) this.abafar(true); this.situar(); return;
      }
      q.quadros++; if (alto) { q.fortes++; q.calados = 0; this.atividade = this.ultimaVoz = Date.now(); } else q.calados++;
      if (this.falando && q.fortes >= 11 && cheios >= 5) { q.cortou = true; this.cortar(); } // meio segundo falando por cima: é com ela mesmo
      if (this.falando && !q.cortou && q.calados > 10) this.pessoaParou(false); // foi só um barulho: ela segue
      else if (q.calados > 27) this.pessoaParou(q.fortes >= 8);
      else { // teclado, goteira, relógio: estalos espaçados não são fala, que enche boa parte do tempo
        q.ultimos.push(alto); if (q.ultimos.length > 50) q.ultimos.shift();
        if (q.ultimos.length === 50 && q.ultimos.filter(Boolean).length < 15) this.pessoaParou(q.fortes >= q.quadros * 0.35);
      }
    }
    pessoaParou(espera) { this.pessoaFala = false; this.abafar(false); this.escuta.altos = []; if (espera && this.respondeu <= this.ultimaVoz) this.respostaAte = Math.max(this.respostaAte, Date.now() + 6000); this.situar(); } // se a resposta já chegou, não há o que esperar
    /** Ela abaixa a voz assim que percebe a pessoa, antes de ter certeza. */
    abafar(sim) { if (this.escuta) this.escuta.abafada = sim; if (this.volume && this.ctx) this.volume.gain.setTargetAtTime(sim ? 0.15 : 1, this.ctx.currentTime, 0.03); }
    /** A pessoa falou por cima: ela para, joga fora o resto da resposta e guarda o que ainda não tinha contado. */
    cortar() { this.recontar(); this.calar(true); this.avisar('interrompida'); this.situar(); }

    /** Só com a opção som: entrega o que foi ouvido (Int16Array, 16 kHz). Quem chama diz onde a fala da pessoa começa e onde termina. */
    ouvir(pcm, { inicio = false, fim = false } = {}) {
      if (this.estado === 'parada') return;
      const manda = (o) => this.enviar({ realtimeInput: o });
      if (inicio && !this.pessoaFala) { if (this.falando) this.recontar(); this.calar(); this.pessoaFala = true; manda({ activityStart: {} }); }
      if (pcm?.length && this.pessoaFala && !this.mudo) for (let i = 0; i < pcm.length; i += 8000) manda({ audio: { mimeType: 'audio/pcm;rate=16000', data: base64(pcm.slice(i, i + 8000)) } });
      if (fim && this.pessoaFala) { this.pessoaFala = false; this.ocupada = true; manda({ activityEnd: {} }); }
      this.atividade = Date.now(); this.situar();
    }

    receber(m) {
      const c = m.serverContent;
      if (c) {
        for (const p of c.modelTurn?.parts || []) if (p.inlineData?.data && !this.surda) { const b = deBase64(p.inlineData.data); this.falouNoTurno = true; this.ocupada = false; this.respondeu = Date.now(); if (this.contando) this.contando.comecou = true; if (this.o.som) { if (!this.pessoaFala) this.o.som.tocar(b); } else { this.filaVoz += b.byteLength >> 1; this.mandadas += b.byteLength >> 1; this.saida.port.postMessage(b, [b]); } }
        if (c.inputTranscription?.text) { this.entendeu = Date.now(); this.ultimaVoz = Date.now(); this.respostaAte = this.ultimaVoz + 12000; } if (c.inputTranscription?.text) this.anotar('pessoa', c.inputTranscription.text, 'ouvido');
        if (c.outputTranscription?.text) this.anotar('lara', c.outputTranscription.text, 'falado');
        if (c.interrupted) { this.surda = false; this.ocupada = this.emAcao > 0; this.recontar(); this.calar(); this.avisar('interrompida'); }
        if (c.turnComplete) { this.ocupada = this.falouNoTurno = this.surda = false; this.respostaAte = 0; const u = this.conversa.at(-1); if (u) u.fechada = true; this.avisar('turno'); }
        this.situar();
      }
      if (m.sessionResumptionUpdate?.resumable && m.sessionResumptionUpdate.newHandle) this.retomar = m.sessionResumptionUpdate.newHandle;
      if (m.toolCall?.functionCalls) this.executar(m.toolCall.functionCalls, this.vez);
      for (const id of m.toolCallCancellation?.ids || []) (this.canceladas ||= new Set()).add(id);
    }
    anotar(quem, texto, evento) {
      this.atividade = Date.now(); const u = this.conversa.at(-1);
      if (u && u.quem === quem && !u.fechada) u.texto += texto; else this.conversa.push({ quem, texto });
      this.avisar(evento, texto);
    }

    async executar(chamadas, vez) {
      this.ocupada = true; this.emAcao++; const sessao = this.sessao; this.situar();
      const respostas = await Promise.all(chamadas.map(async ({ id, name, args = {} }) => {
        let r; try { r = await this.umaAcao(id, name, args, vez); if (r === null && name === 'encerrar_conversa') return null; } // já se despediu: responder a faria repetir
        catch (e) { r = { erro: e.message || String(e) }; }
        return { id, name, response: r && typeof r === 'object' && !Array.isArray(r) ? r : { resultado: r ?? 'ok' } };
      }));
      if (this.vez !== vez) return;
      this.emAcao--; this.atividade = Date.now(); if (this.ocupada) this.ocupada = true; // a espera pela resposta começa agora
      const validas = respostas.filter((r) => r && !this.canceladas?.delete(r.id));
      if (!validas.length) return;
      if (sessao !== this.sessao) return this.enviarTexto(`[resultado do que você pediu antes de a ligação cair] ${JSON.stringify(validas.map((r) => ({ [r.name]: r.response })))}`); // ligação nova não conhece o pedido antigo
      this.enviar({ toolResponse: { functionResponses: validas } });
    }
    async umaAcao(id, nome, args, vez) {
      if (nome === 'encerrar_conversa') { this.despedida = Date.now(); if (this.falouNoTurno) return null; return { ok: true, instrucao: 'Confirme em uma frase bem curta, como "Certo, fico em espera" ou uma despedida. Não faça pergunta.' }; }
      const a = Object.hasOwn(this.o.acoes, nome) && this.o.acoes[nome]; if (!a) return { erro: 'essa ação não existe' };
      const falta = parametrosDe(a).filter((p) => !p.opcional && (args[p.nome] === undefined || args[p.nome] === '')).map((p) => p.nome);
      if (falta.length) return { erro: `faltou informar: ${falta.join(', ')}` };
      if (a.confirmar) { // quem trava é o programa: a IA não consegue pular
        const sim = await (this.o.confirmar ? this.o.confirmar(nome, args, a.descricao) : window.confirm(`Autoriza? ${a.descricao}\n\n${JSON.stringify(args, null, 2)}`));
        if (sim !== true) return { erro: 'a pessoa não autorizou; não foi feito' };
      }
      if (this.vez !== vez || this.canceladas?.has(id)) return { erro: 'cancelado; não foi feito' };
      this.avisar('acao', { nome, argumentos: args });
      return a.executar(args);
    }

    conferirTempo() {
      const agora = Date.now(), { silencioSeg, maxMin } = this.o;
      if (this.despedida && !this.falando && !this.emAcao && agora - Math.max(this.despedida, this.atividade) > 1200 && (!this.falouNoTurno || agora - this.despedida > 3000)) return this.fechar('', 'despedida');
      if (this.ocupada && !this.emAcao && agora - this.ocupadaDesde > 12000) { this.ocupada = false; this.situar(); } // era só barulho: não havia o que responder
      if (maxMin && agora - this.inicio > maxMin * 60000) return this.fechar('', 'tempo máximo');
      if (silencioSeg && !this.emAcao && agora - this.atividade > silencioSeg * 1000) this.fechar('', 'silêncio');
    }

    /** Corta a fala dela agora. calar(true) também joga fora o resto desta resposta, que ainda está chegando. */
    calar(resto = false) { if (resto) this.surda = !!this.falouNoTurno; this.o.som?.calar(); if (this.saida) { this.saida.port.postMessage('limpar'); this.limpezas++; } this.filaVoz = 0; this.nivelVoz = 0; this.abafar(false); }
    /** Escreve para ela em vez de falar. */
    texto(t) { for (const x of this.fila?.filter((y) => y.quieta) || []) { this.fila.splice(this.fila.indexOf(x), 1); this.enviarTexto(`[informação do sistema, não responda agora] ${x.t}`, false); x.ok(true); } // o que ela precisava saber chega antes
      this.calar(); this.ocupada = true; const u = this.conversa.at(-1); if (u) u.fechada = true; this.conversa.push({ quem: 'pessoa', texto: t, fechada: true }); this.atividade = Date.now(); this.situar(); this.enviarTexto(t); }
    /** Conta algo a ela sem que ela responda: "a pessoa abriu o pedido 9". */
    informar(t) { return this.guardar({ t, quieta: true }); }
    /** Uma novidade do sistema que ela deve falar: "o relatório ficou pronto". A pessoa vem primeiro: espera ela terminar de falar e ser atendida, e só então conta, junto com o que mais tiver chegado.
        t: o texto, ou uma função que o devolve na hora de contar ('' = não vale mais). chave: novidade nova com a mesma chave substitui a que ainda não foi contada. passageira: se for interrompida, não conta de novo.
        Devolve uma promessa: true quando foi contada, false se foi substituída, deixou de valer ou a conversa acabou. */
    contar(t, { chave = '', passageira = false } = {}) { this.atividade = Date.now(); return this.guardar({ t, chave, passageira }); }
    /** Desiste de uma novidade que ainda não foi contada. */
    esquecer(chave) { if (this.fila) this.fila = this.fila.filter((x) => x.chave !== chave || x.ok(false)); }
    /** Enquanto true, as novidades esperam: para quando a pessoa está gravando ou ditando em outro lugar. */
    segurar(sim) { this.segurando = !!sim; }
    guardar(x) {
      if (this.estado === 'parada') return Promise.resolve(false);
      if (x.chave) this.esquecer(x.chave); return new Promise((ok) => { this.fila.push({ ...x, ok: (v) => { ok(v); return false; } }); this.escoar(); });
    }
    // com relógio próprio: um Google que não responde não pode prender a fila de novidades
    get ocupada() { return !!this.esperando; }
    set ocupada(v) { this.esperando = !!v; if (v) this.ocupadaDesde = Date.now(); }
    get livre() {
      const agora = Date.now(); if (!this.pronta || this.despedida || this.falando || this.ocupada || this.emAcao || this.segurando || agora < this.respostaAte) return false;
      if (this.pessoaFala) return !this.o.som && agora - this.falaDesde > 45000 && this.entendeu < this.falaDesde; // tanto tempo de "fala" sem o Google entender uma palavra é música ou máquina ligada
      return agora - this.ultimaVoz > 700 && !this.escuta.altos.some(Boolean);
    }
    escoar() {
      if (this.estado === 'parada' || !this.livre) return; this.contando = null; if (!this.fila.length) return;
      const contar = []; for (const x of this.fila.splice(0)) { const t = typeof x.t === 'function' ? x.t() : x.t; if (!t) { x.ok(false); continue; } if (x.quieta) this.enviarTexto(`[informação do sistema, não responda agora] ${t}`, false); else contar.push({ ...x, texto: t }); x.ok(true); }
      if (!contar.length) return;
      this.contando = { itens: contar, comecou: false }; this.ocupada = true; this.atividade = Date.now();
      this.enviarTexto(`[novidade do sistema, a pessoa não disse isto; conte a ela agora] ${contar.length > 1 ? `São ${contar.length} novidades. Conte todas, em poucas palavras:\n\n` : ''}${contar.map((x) => x.texto).join('\n\n')}`); this.situar();
    }
    /** Foi interrompida antes de terminar de contar uma novidade: ela volta para a fila, uma vez só. */
    recontar() {
      const c = this.contando; this.contando = null; if (!c || (c.comecou && !this.falouNoTurno && !this.o.som && this.filaVoz < 24000)) return; // faltava menos de 1 s: já contou
      const voltam = c.itens.filter((x) => !x.passageira && !x.voltou).map((x) => ({ ...x, voltou: true, t: () => { const t = typeof x.t === 'function' ? x.t() : x.t; return t && `(você ia contar isto e a pessoa falou na hora; conte agora, sem repetir o que ela já ouviu) ${t}`; } }));
      this.fila.unshift(...voltam.filter((x) => !x.chave || !this.fila.some((y) => y.chave === x.chave)));
    }
    silenciar(v = !this.mudo) { this.mudo = !!v; if (this.mudo && this.pessoaFala && !this.o.som) this.pessoaParou(true); }
    fechar(erro = '', motivo = '') {
      if (this.estado === 'parada') return;
      this.vez = null; const ws = this.ws; this.ws = null; clearInterval(this.relogio); clearInterval(this.vazao); for (const x of this.fila.splice(0)) x.ok(false);
      if (ws) ws.close(); this.fluxo?.getTracks().forEach((t) => { t.onended = null; t.stop(); }); this.ctx?.close().catch(() => {});
      this.fluxo = this.ctx = this.saida = this.volume = null; this.pronta = this.ocupada = this.pessoaFala = false; this.nivelMic = this.nivelVoz = this.filaVoz = 0;
      this.mudar('parada'); this.avisar('fim', { erro, motivo, conversa: this.conversa.map(({ quem, texto }) => ({ quem, texto })) });
    }
  }
  if (typeof module === 'object' && module.exports) module.exports = Lara;
  if (typeof window === 'object') window.Lara = Lara;
})();
