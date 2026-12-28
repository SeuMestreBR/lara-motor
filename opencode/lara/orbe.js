/*! Lara · by SeuMestreBR · https://github.com/SeuMestreBR/lara-motor · Uso livre, com crédito obrigatório: veja LICENSE */
/*
 * ORBE DA LARA — o visual do motor de voz. Um arquivo, sem dependências, sem imagens. Desenha na placa de vídeo (WebGL).
 *
 *   const lara = new Lara({ chave: '…' });
 *   new LaraOrbe('#lugar', lara);                    // clicou, conversa; clicou de novo, encerra
 *   LaraOrbe.flutuar(lara);                          // ou: orbe no canto da tela, com legenda
 *
 * Opções: { tema: 'seda' | 'oceano' | 'brasa' | 'cristal', tamanho: 220, cores: ['#7c5cff', '#ff5ca8', '#38d6ff'], rotulo: 'Falar com a Lara' }
 * Sem placa de vídeo, vira um círculo colorido animado: nunca some da tela. Guia: LEIA-ME.md
 */
(() => {
  'use strict';
  const TEMAS = {
    seda: { nome: 'Seda', cores: ['#6a4dff', '#ff4f9a', '#37d0ff'], glsl: `
      vec3 tema(vec3 n, float t){ // fitas de luz dobrando dentro do vidro
        vec2 q=n.xy*(1.45-.55*n.z); q*=giro(.35*sin(t*.13)); vec3 c=A*.10+C*.05; float s=0.;
        for(int i=0;i<6;i++){ float f=float(i); float y=q.y*1.25+sin(q.x*1.9+t*.55+f*1.15)*.42+sin(q.x*3.4-t*.38+f*2.1)*.16+(f-2.5)*.15;
          float l=exp(-abs(y)*(7.5-3.*V))+.32*smoothstep(.34,0.,y)*smoothstep(-.02,.05,y); vec3 k=mix(mix(A,B,.5+.5*sin(f*1.1+q.x*1.4+t*.3)),C,.5+.5*sin(f*1.9-t*.24+q.y*1.6)); c+=k*l*(.42+.5*V); s+=l; }
        return c+vec3(1.)*pow(min(s*.28,1.),5.)*.35; }` },
    oceano: { nome: 'Oceano', cores: ['#0a6cff', '#12e0c0', '#c8fff4'], glsl: `
      vec3 tema(vec3 n, float t){ // água com luz do sol passando e bolhas subindo
        vec2 q=n.xy*(1.35-.4*n.z); float m=.10*sin(q.x*3.2+t*1.1)+.05*sin(q.x*6.3-t*1.6)+V*.10*sin(q.x*9.-t*5.); float agua=smoothstep(.40,.36,q.y-m-.06);
        vec2 u=q*2.3; for(int i=0;i<4;i++){ float f=float(i)+1.; u+=vec2(sin(u.y*1.3+t*.42*f),cos(u.x*1.2-t*.36*f))*.42; } float k=pow(.5+.5*sin(u.x*1.7+u.y*1.9),5.);
        vec3 c=mix(A*.22,mix(A,B,.62),smoothstep(-1.,.55,q.y))+C*k*(.38+.7*V)*(.55+.45*q.y); c+=C*exp(-abs(q.y-m-.42)*34.)*.7;
        for(int i=0;i<7;i++){ float f=float(i), h=acaso(f*7.3), y=fract(h+t*(.07+.07*acaso(f*3.1))*(1.+V)); vec2 b=vec2((acaso(f*1.7)-.5)*1.3+.05*sin(t*2.+f),y*1.5-1.05); float r=.026+.03*h, d=length(q-b); c+=C*(smoothstep(r,r*.72,d)*.16+exp(-abs(d-r)*150.)*.6)*smoothstep(.36,.2,b.y); }
        return mix(A*.09+B*.07*(1.-q.y),c,agua); }` },
    brasa: { nome: 'Brasa', cores: ['#ff3d14', '#ffb02e', '#ffe9b8'], glsl: `
      vec3 tema(vec3 n, float t){ // casca escura rachando com luz por dentro
        vec3 s=n; s.xz*=giro(t*.13); s.xy*=giro(.3); float a=nuvem(s*2.1+vec3(0.,-t*.07,0.)), r=1.-abs(2.*nuvem(s*2.7+a*1.5+t*.035)-1.); float f=pow(r,9.-4.*V), g=pow(r,3.2);
        vec3 c=vec3(.045,.02,.03)+A*.13*a; c+=A*g*(.34+.6*V); c+=B*f*(.95+.9*V); c+=C*pow(r,26.)*(.8+V); return c*(.82+.18*sin(t*1.7+a*8.)); }` },
    cristal: { nome: 'Cristal', cores: ['#1f8bff', '#a03bff', '#ff5fb8'], glsl: `
      vec3 tema(vec3 n, float t){ // pedra lapidada: cada face reflete uma cor
        vec3 s=n; s.xz*=giro(t*.16+V*.25); s.yz*=giro(.4+.12*sin(t*.2)); vec3 u=s*1.75, b=floor(u), f=fract(u); float d1=9., d2=9.; vec3 id=vec3(0.);
        for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)for(int z=-1;z<=1;z++){ vec3 g=vec3(float(x),float(y),float(z)), o=vec3(acaso3(b+g),acaso3(b+g+7.1),acaso3(b+g+13.7)); float d=length(g+o-f); if(d<d1){ d2=d1; d1=d; id=b+g+o; } else if(d<d2) d2=d; }
        vec3 fn=normalize(n+(vec3(acaso3(id),acaso3(id+3.),acaso3(id+5.))-.5)*1.1); float br=max(dot(fn,normalize(vec3(-.45,.65,.6))),0.), h=acaso3(id+9.);
        vec3 k=mix(mix(A,B,smoothstep(.1,.6,h)),C,smoothstep(.55,.95,h)); vec3 c=k*(.12+.95*br*br)+mix(k,vec3(1.),.75)*pow(br,14.)*.9; float e=exp(-(d2-d1)*34.); c+=mix(k,vec3(1.),.35)*e*(.16+.8*V);
        c+=k*(.10+.35*V)*pow(.5+.5*sin(h*40.+t*1.3),6.); return c; }` },
  };
  const ANTES = `precision highp float; uniform vec2 tela; uniform float T,V,uOuve,uFala,uPensa,uLiga,uErro,uVivo; uniform vec3 A,B,C;
    float acaso(float x){ return fract(sin(x*127.1+3.7)*43758.5453); }
    float acaso3(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.x+p.y)*p.z); }
    mat2 giro(float a){ float c=cos(a),s=sin(a); return mat2(c,-s,s,c); }
    float ruido(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); vec2 e=vec2(0.,1.);
      return mix(mix(mix(acaso3(i),acaso3(i+e.yxx),f.x),mix(acaso3(i+e.xyx),acaso3(i+e.yyx),f.x),f.y),mix(mix(acaso3(i+e.xxy),acaso3(i+e.yxy),f.x),mix(acaso3(i+e.xyy),acaso3(i+e.yyy),f.x),f.y),f.z); }
    float nuvem(vec3 p){ float v=0.,a=.5; for(int i=0;i<4;i++){ v+=a*ruido(p); p=p*2.03+4.7; a*=.5; } return v/.9375; }`;
  const DEPOIS = `
    void main(){
      vec2 p=(gl_FragCoord.xy-.5*tela)/(.5*min(tela.x,tela.y)); float r=length(p), g=atan(p.y,p.x); vec2 d=vec2(cos(g),sin(g));
      float R=.575+.010*sin(T*1.1)+.045*uFala*V, onda=ruido(vec3(d*1.9,T*1.6))-.5; R+=onda*(.012+.10*V*(uFala+.45*uOuve)); // o corpo respira e se deforma com a voz
      float px=2.5/min(tela.x,tela.y), corpo=smoothstep(R+px,R-px,r); vec2 q=p/R; float z=sqrt(max(0.,1.-dot(q,q))); vec3 n=vec3(q,z), c=vec3(0.);
      if(corpo>0.){ c=tema(n,T); float borda=pow(1.-z,2.6); c*=mix(1.,.5,smoothstep(.2,-1.,q.y)*.7); c+=mix(A,C,.5+.5*q.y)*borda*(.55+.5*V);
        c+=vec3(1.)*(pow(max(dot(n,normalize(vec3(-.42,.60,.68))),0.),46.)*.62+smoothstep(.30,.0,length((q-vec2(-.30,.56))*vec2(1.,2.1)))*.13); c+=B*pow(max(dot(n,normalize(vec3(.5,-.72,.45))),0.),9.)*.26; }
      vec3 fora=vec3(0.); float x=max(r-R,0.), some=smoothstep(1.,.80,r); vec3 mista=mix(A,B,.5+.5*sin(g+T*.4));
      fora+=mista*exp(-x*(10.-4.*V))*(.30+.55*V)*some; // luz em volta
      if(uOuve>.01){ float k=floor((g+3.14159)/6.28318*72.), a=abs(fract((g+3.14159)/6.28318*72.)-.5), m=ruido(vec3(cos(k*.0873)*5.,sin(k*.0873)*5.,T*3.4)), h=.018+.25*V*m*m*1.7; // ouvindo: coroa de raios que acompanha quem fala
        fora+=mix(B,C,V)*smoothstep(.30,.16,a)*smoothstep(.028,.036,x)*smoothstep(.036+h,.024+h,x)*(.45+.55*V)*uOuve*some; }
      if(uFala>.01) for(int i=0;i<3;i++){ float f=fract(T*.42+float(i)/3.); fora+=mix(A,C,f)*exp(-pow((r-R-f*.40)*30.,2.))*(1.-f)*(.08+1.05*V)*uFala*some; } // falando: ondas saindo
      if(uPensa>.01) for(int i=0;i<2;i++){ float s=float(i)*3.14159, w=mod(T*2.1+s-g,6.28318); fora+=mix(B,C,float(i))*exp(-w*1.5)*exp(-pow((r-R-.085)*46.,2.))*1.5*uPensa; } // pensando: dois cometas
      if(uLiga>.01){ float w=.5+.5*sin(g*3.+T*4.); fora+=mix(A,C,w)*pow(w,3.)*exp(-pow((r-R-.07)*60.,2.))*uLiga; }
      c=mix(c,vec3(dot(c,vec3(.33)))*vec3(1.35,.30,.26)+vec3(.12,0.,0.),uErro*.85); fora=mix(fora,vec3(1.,.16,.12)*exp(-x*9.)*.5*some,uErro);
      c*=.62+.38*uVivo; fora*=.45+.55*uVivo; c=1.-exp(-c*1.55); fora=1.-exp(-fora*1.3);
      float luz=max(fora.r,max(fora.g,fora.b)); gl_FragColor=vec4(c*corpo+fora*(1.-corpo),corpo+luz*(1.-corpo)); // cor já multiplicada pela transparência
    }`;
  const rgb = (h) => { const t = String(h).replace('#', ''), n = parseInt(t.length === 3 ? t.replace(/./g, '$&$&') : t, 16); return [n >> 16 & 255, n >> 8 & 255, n & 255].map((v) => v / 255); };
  const DIZ = { parada: 'Clique para falar', conectando: 'Conectando…', ouvindo: 'Ouvindo', pensando: 'Pensando…', falando: 'Falando' };

  class LaraOrbe {
    /** lugar: elemento ou seletor. lara: o motor (new Lara). Sem lara, serve de enfeite: use mostrar(estado, nivel). */
    constructor(lugar, lara = null, opcoes = {}) {
      this.o = { tema: 'seda', tamanho: 220, cores: null, rotulo: 'Falar com a Lara', clicar: true, ...opcoes };
      const casa = typeof lugar === 'string' ? document.querySelector(lugar) : lugar; if (!casa) throw new Error(`Orbe: não achei o lugar "${lugar}" na página.`);
      const b = this.botao = document.createElement('button'), t = `${this.o.tamanho}px`; b.type = 'button'; b.className = 'lara-orbe'; b.title = 'Lara, by SeuMestreBR';
      Object.assign(b.style, { width: t, height: t, maxWidth: '100%', aspectRatio: '1', padding: '0', border: '0', margin: '0', background: 'none', borderRadius: '50%', cursor: this.o.clicar ? 'pointer' : 'default', display: 'inline-block', position: 'relative', WebkitTapHighlightColor: 'transparent' });
      b.onclick = () => { if (this.o.clicar && this.lara) this.lara.estado === 'parada' ? this.lara.abrir() : this.lara.fechar(); }; casa.append(b);
      this.peso = { ouve: 0, fala: 0, pensa: 0, liga: 0, erro: 0, vivo: 0 }; this.nivel = 0; this.tempo = Math.random() * 40; this.demo = null; this.calmo = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      this.ligar(lara);
      this.tema(this.o.tema); this.vive = true; const roda = () => { if (!this.vive) return; this.quadro(); this.pedir(roda); }; this.pedir(roda);
    }
    /** Troca o motor que este orbe acompanha. */
    ligar(lara) {
      for (const [k, f] of Object.entries(this.ouvintes || {})) this.lara.removeEventListener(k, f); this.lara = lara; this.ouvintes = null;
      if (lara) { this.ouvintes = { estado: () => this.dizer(), fim: (e) => { if (e.detail.erro) this.erroAte = Date.now() + 5000; this.dizer(); } }; for (const [k, f] of Object.entries(this.ouvintes)) lara.addEventListener(k, f); } this.dizer(); return this;
    }
    dizer() { const e = this.lara?.estado || 'parada'; this.botao.setAttribute('aria-label', e === 'parada' ? this.o.rotulo : `${DIZ[e]}. Clique para encerrar`); this.botao.setAttribute('aria-pressed', String(e !== 'parada')); this.botao.dataset.estado = e; }
    /** A janela onde o orbe está manda no ritmo: a página de trás pode estar escondida. Parado, desenha mais devagar para poupar o aparelho. */
    pedir(f) { const j = this.botao.ownerDocument.defaultView || window, lento = this.calmo || (!this.demo && (this.lara?.estado || 'parada') === 'parada' && this.peso.vivo < 0.02); if (lento) setTimeout(() => j.requestAnimationFrame(f), 25); else j.requestAnimationFrame(f); }

    /** Troca o visual na hora. */
    tema(id) { if (!Object.hasOwn(TEMAS, id)) id = 'seda'; this.o.tema = id; this.pintar(this.o.cores); return this.montar(); }
    /** Três cores: corpo, meio e brilho. null = as do tema. */
    pintar(cores) { this.o.cores = cores || null; this.cor = (cores?.length === 3 ? cores : TEMAS[this.o.tema].cores).map(rgb); if (this.simples) this.enfeitar(); return this; }
    /** Mostra um estado sem conversa, para escolher o visual. mostrar(null) volta ao normal. */
    mostrar(estado, nivel = 0.5) { this.demo = estado ? { estado, nivel } : null; return this; }

    montar() {
      this.tela?.remove(); this.gl?.getExtension('WEBGL_lose_context')?.loseContext(); this.simples = false;
      const c = this.tela = document.createElement('canvas'); Object.assign(c.style, { width: '100%', height: '100%', display: 'block', pointerEvents: 'none' }); this.botao.append(c);
      const g = this.gl = c.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, powerPreference: 'low-power' });
      try {
        if (!g) throw new Error('sem WebGL'); const p = g.createProgram();
        for (const [tipo, fonte] of [[g.VERTEX_SHADER, 'attribute vec2 a; void main(){ gl_Position=vec4(a,0.,1.); }'], [g.FRAGMENT_SHADER, ANTES + TEMAS[this.o.tema].glsl + DEPOIS]]) { const s = g.createShader(tipo); g.shaderSource(s, fonte); g.compileShader(s); if (!g.getShaderParameter(s, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(s) || 'desenho recusado'); g.attachShader(p, s); }
        g.linkProgram(p); if (!g.getProgramParameter(p, g.LINK_STATUS)) throw new Error(g.getProgramInfoLog(p) || 'desenho recusado'); g.useProgram(p);
        g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); const a = g.getAttribLocation(p, 'a'); g.enableVertexAttribArray(a); g.vertexAttribPointer(a, 2, g.FLOAT, false, 0, 0);
        this.u = Object.fromEntries(['tela', 'T', 'V', 'uOuve', 'uFala', 'uPensa', 'uLiga', 'uErro', 'uVivo', 'A', 'B', 'C'].map((n) => [n, g.getUniformLocation(p, n)]));
        c.addEventListener('webglcontextlost', (e) => { e.preventDefault(); if (this.tela === c) this.perdeu = true; }); c.addEventListener('webglcontextrestored', () => { if (this.tela === c && this.vive) { this.perdeu = false; this.montar(); } });
      } catch (e) { console.warn('Orbe sem placa de vídeo, usando o simples:', e.message); c.remove(); this.tela = this.gl = null; this.simples = true; this.enfeitar(); }
      return this;
    }
    enfeitar() { const [a, b, c] = this.cor.map((k) => `rgb(${k.map((v) => Math.round(v * 255)).join(',')})`); this.botao.style.background = `radial-gradient(circle at 34% 28%, #fff, ${c} 12%, ${b} 42%, ${a} 72%, #0b0b1a)`; }

    quadro() {
      const agora = performance.now(), dt = Math.min(0.1, (agora - (this.antes || agora)) / 1000); this.antes = agora;
      const L = this.lara, e = this.demo?.estado || L?.estado || 'parada', alvo = this.demo ? this.demo.nivel * (0.62 + 0.38 * Math.sin(agora / 130) * Math.sin(agora / 410)) : !L ? 0 : e === 'falando' ? L.nivelVoz : e === 'ouvindo' ? L.nivelMic * 1.6 : 0;
      this.nivel += (Math.min(1, Math.sqrt(Math.max(0, alvo))) - this.nivel) * (1 - Math.exp(-dt * (alvo > this.nivel * this.nivel ? 20 : 6))); // sobe depressa, desce devagar
      const quer = { ouve: e === 'ouvindo', fala: e === 'falando', pensa: e === 'pensando', liga: e === 'conectando', vivo: e !== 'parada', erro: e === 'erro' || (e === 'parada' && Date.now() < (this.erroAte || 0)) };
      for (const k of Object.keys(this.peso)) this.peso[k] += ((quer[k] ? 1 : 0) - this.peso[k]) * (1 - Math.exp(-dt * 7));
      this.tempo += dt * (this.calmo ? 0.25 : 0.55 + 0.45 * this.peso.vivo + 0.9 * this.nivel);
      if (this.simples) { this.botao.style.transform = `scale(${(0.8 + this.nivel * 0.2).toFixed(3)})`; this.botao.style.filter = this.peso.erro > 0.3 ? 'hue-rotate(120deg)' : ''; return; }
      const g = this.gl, c = this.tela; if (!g || this.perdeu) return; const dpr = Math.min(2, (this.botao.ownerDocument.defaultView || window).devicePixelRatio || 1), w = Math.round(c.clientWidth * dpr), h = Math.round(c.clientHeight * dpr); if (!w || !h) return;
      if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } g.viewport(0, 0, w, h);
      const u = this.u, P = this.peso; g.uniform2f(u.tela, w, h); g.uniform1f(u.T, this.tempo); g.uniform1f(u.V, this.nivel);
      for (const [k, v] of [['uOuve', P.ouve], ['uFala', P.fala], ['uPensa', P.pensa], ['uLiga', P.liga], ['uErro', P.erro], ['uVivo', P.vivo]]) g.uniform1f(u[k], v); ['A', 'B', 'C'].forEach((k, i) => g.uniform3fv(u[k], this.cor[i]));
      g.drawArrays(g.TRIANGLES, 0, 3);
    }

    /** O orbe numa janelinha que fica por cima de tudo (Chrome e Edge no computador). Chame dentro de um clique. false = este navegador não tem. */
    async janela(lado = 240) {
      const D = window.documentPictureInPicture; if (!D) return false; if (this.solta) { this.solta.close(); return true; }
      const j = this.solta = await D.requestWindow({ width: lado, height: lado }), casa = this.botao.parentNode, vaga = document.createComment('orbe'); casa.insertBefore(vaga, this.botao);
      Object.assign(j.document.body.style, { margin: '0', height: '100vh', display: 'grid', placeItems: 'center', background: '#0b0b14', overflow: 'hidden' }); j.document.title = 'Lara'; const era = this.botao.style.width; Object.assign(this.botao.style, { width: 'min(100vw,100vh)', height: 'min(100vw,100vh)' });
      j.document.body.append(this.botao); this.montar(); j.addEventListener('pagehide', () => { this.solta = null; if (!this.vive) return vaga.remove(); Object.assign(this.botao.style, { width: era, height: era }); vaga.replaceWith(this.botao); this.montar(); this.reviver(); }); return true;
    }
    reviver() { const roda = () => { if (!this.vive || this.vez !== roda) return; this.quadro(); this.pedir(roda); }; this.vez = roda; this.pedir(roda); }
    destruir() { this.vive = false; this.solta?.close(); for (const [k, f] of Object.entries(this.ouvintes || {})) this.lara.removeEventListener(k, f); this.gl?.getExtension('WEBGL_lose_context')?.loseContext(); this.botao.remove(); }

    /** Orbe pronto no canto da tela, com a legenda do que está sendo dito. opcoes: as do orbe + { lado: 'direita' | 'esquerda', legenda: true } */
    static flutuar(lara, opcoes = {}) {
      const o = { tamanho: 112, lado: 'direita', legenda: true, ...opcoes }, cx = document.createElement('div'), fala = document.createElement('div');
      Object.assign(cx.style, { position: 'fixed', bottom: '18px', [o.lado === 'esquerda' ? 'left' : 'right']: '18px', zIndex: '2147483000', display: 'flex', flexDirection: 'column', alignItems: o.lado === 'esquerda' ? 'flex-start' : 'flex-end', gap: '8px', pointerEvents: 'none' });
      Object.assign(fala.style, { maxWidth: 'min(320px, calc(100vw - 36px))', background: 'rgba(14,14,26,.92)', color: '#f3f1ff', font: '14px/1.45 system-ui, sans-serif', padding: '9px 13px', borderRadius: '14px', boxShadow: '0 6px 24px rgba(0,0,0,.35)', display: 'none', overflowWrap: 'anywhere' }); fala.setAttribute('role', 'status');
      cx.append(fala); document.body.append(cx); const orbe = new LaraOrbe(cx, lara, o); orbe.botao.style.pointerEvents = 'auto'; let some; const diz = (t, ms = 0) => { clearTimeout(some); fala.textContent = t; fala.style.display = t && o.legenda ? 'block' : 'none'; if (ms) some = setTimeout(() => diz(''), ms); };
      const ultima = () => { const u = lara.conversa.at(-1); if (u) diz(`${u.quem === 'lara' ? '' : 'Você: '}${u.texto.trim().slice(-220)}`, 7000); }, fs = { ouvido: ultima, falado: ultima, estado: (e) => { if (e.detail === 'conectando') diz(DIZ.conectando); else if (e.detail === 'ouvindo' && fala.textContent === DIZ.conectando) diz('Pode falar', 3000); }, fim: (e) => diz(e.detail.erro || '', 8000) };
      for (const [k, f] of Object.entries(fs)) lara.addEventListener(k, f); const fim = orbe.destruir.bind(orbe); orbe.destruir = () => { clearTimeout(some); for (const [k, f] of Object.entries(fs)) lara.removeEventListener(k, f); fim(); cx.remove(); }; return orbe;
    }
  }
  LaraOrbe.temas = Object.entries(TEMAS).map(([id, t]) => ({ id, nome: t.nome, cores: t.cores }));
  if (typeof module === 'object' && module.exports) module.exports = LaraOrbe;
  if (typeof window === 'object') window.LaraOrbe = LaraOrbe;
})();
