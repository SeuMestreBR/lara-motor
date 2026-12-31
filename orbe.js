/*! Lara · by SeuMestreBR · https://github.com/SeuMestreBR/lara-motor · Uso livre, com crédito obrigatório: veja LICENSE */
/*
 * ORBE DA LARA — o visual do motor de voz. Um arquivo, sem dependências, sem imagens. Desenha na placa de vídeo (WebGL).
 *
 *   const lara = new Lara({ chave: '…' });
 *   new LaraOrbe('#lugar', lara);                    // clicou, conversa; clicou de novo, encerra
 *   LaraOrbe.flutuar(lara);                          // ou: orbe no canto da tela, com legenda
 *
 * Opções: { tema: 'seda' | 'oceano' | 'brasa' | 'cristal' | 'giroscopio' | 'mercuria' | 'mercurio', tamanho: 220, cores: ['#7c5cff', '#ff5ca8', '#38d6ff'], rotulo: 'Falar com a Lara' }
 * Sem placa de vídeo, vira um círculo colorido animado: nunca some da tela. Guia: LEIA-ME.md
 */
(() => {
  'use strict';
  /** A frase no idioma escolhido (idiomas/idioma.js); sem ele, em português. */
  const fr = (s, ...v) => (globalThis.laraIdioma ? laraIdioma.t(s, ...v) : typeof s === 'string' ? s : s.reduce((a, x, i) => a + v[i - 1] + x));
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
  // Os de cima da linha são cenas em 3D: cada ponto da tela segue um raio de luz até o objeto e o que ele reflete.
  const ESTUDIO = `
    #define CENA
    #define NORMAL(x,e) normalize(vec3(1.,-1.,-1.)*mapa(x+vec3(1.,-1.,-1.)*e)+vec3(-1.,-1.,1.)*mapa(x+vec3(-1.,-1.,1.)*e)+vec3(-1.,1.,-1.)*mapa(x+vec3(-1.,1.,-1.)*e)+vec3(1.)*mapa(x+vec3(1.)*e))
    vec3 halo=vec3(0.); float TT;
    float caixa(vec3 d, vec3 l, float a, float b){ vec3 u=normalize(cross(l,vec3(0.,1.,.01))), v=cross(u,l); float f=dot(d,l); vec2 q=abs(vec2(dot(d,u),dot(d,v)))/max(f,.001)-vec2(a,b); return f>0.?smoothstep(.10,-.06,max(q.x,q.y)):0.; }
    vec3 estudio(vec3 d){ // o que está em volta: caixas de luz de fotografia, chão escuro e duas luzes coloridas
      vec3 c=mix(vec3(.010,.012,.020),vec3(.085,.100,.150),smoothstep(-.25,1.,d.y)); c+=vec3(.16,.18,.24)*exp(-abs(d.y+.04)*9.);
      c+=vec3(1.,.97,.93)*3.4*caixa(d,normalize(vec3(-.55,.75,.55)),.42,.24); c+=vec3(.80,.90,1.)*1.7*caixa(d,normalize(vec3(.90,.25,.35)),.10,.75);
      c+=vec3(1.)*1.3*caixa(d,normalize(vec3(-.95,.02,-.1)),.07,.9); c+=A*2.1*caixa(d,normalize(vec3(.35,-.75,.45)),.65,.22); c+=C*1.1*caixa(d,normalize(vec3(-.6,-.35,.7)),.12,.35); c+=B*.9*caixa(d,normalize(vec3(.1,.35,-1.)),.9,.3);
      return c; }
    float esfera(vec3 o, vec3 d, float r){ float b=dot(o,d), c=dot(o,o)-r*r, h=b*b-c; return h<0.?-1.:-b-sqrt(h); }`;
  // Mercúrio: metal vivo, igual nos dois; só o rosto que ele forma ao falar é que muda.
  const METAL = (rosto) => ESTUDIO + `
      mat2 g0,g1,g2,g3; float wE,wP,wO; vec3 b1,b2; // metal vivo: uma superfície só, que vira gota, espinhos, pontas e, quando ela fala, um rosto
      float junta(float a, float b, float k){ float h=max(k-abs(a-b),0.)/k; return min(a,b)-h*h*k*.25; }
      float tira(float a, float b, float k){ return -junta(-a,b,k); }
      float elip(vec3 p, vec3 r){ float k=length(p/r), m=length(p/(r*r)); return k*(k-1.)/max(m,1e-4); }
      float cano(vec3 p, vec3 a, vec3 b, float r1, float r2){ vec3 u=p-a, v=b-a; float h=clamp(dot(u,v)/dot(v,v),0.,1.); return length(u-v*h)-mix(r1,r2,h); }
      vec4 ponto(vec3 p){ // o espinho mais perto, entre 110 espalhados por igual na esfera
        const float F=1.61803399, N=110.; float m=1.-1./N, fi=atan(p.y,p.x), ct=p.z, k=max(2.,floor(log(N*7.0248147*(1.-ct*ct)+1e-5)/log(F+1.))), fk=pow(F,k)/2.2360680; vec2 f=floor(vec2(fk,fk*F)+.5), ka=2.*f/N, kb=6.2831853*(fract((f+1.)*F)-(F-1.));
        vec2 c=floor(mat2(ka.y,-ka.x,kb.y,-kb.x)*vec2(fi,ct-m)/(ka.y*kb.x-ka.x*kb.y)); float d=8.; vec4 r=vec4(0.);
        for(int s=0;s<4;s++){ float sf=float(s); vec2 uv=vec2(mod(sf,2.),floor(sf*.5)); float i=dot(f,uv+c), a=6.2831853*fract(i*F), z=m-2.*i/N, st=sqrt(max(0.,1.-z*z)); vec3 q=vec3(cos(a)*st,sin(a)*st,z); float e=dot(q-p,q-p); if(e<d){ d=e; r=vec4(q,0.); } } r.w=sqrt(d); return r; }
      float forma(vec3 p){ float l=length(p); vec3 u=p/max(l,.05), w=p*1.5+vec3(0.,TT*.34,TT*.19); w+=.6*sin(w.yzx*1.25+TT*.5); float o=sin(w.x)*sin(w.y+1.)+.5*sin(w.z*1.7+2.)*sin(w.x*1.3), r=.70+.012*sin(TT*1.3)+.095*o*(1.-.45*wE);
        vec3 v=u; v.xy*=g2; v.yz*=g3; if(wE>.01){ vec4 q=ponto(v); float nasce=smoothstep(.22,.72,ruido(q.xyz*1.9+vec3(TT*.35,3.,-TT*.22))), h=pow(max(0.,1.-q.w/.215),1.9); r+=wE*h*(.10+.27*nasce)*(1.+.10*sin(TT*23.+q.x*40.+q.y*31.)+.55*V); }
        if(wP>.01){ vec3 a=abs(v); float c=max(dot(a,vec3(0.,.52573,.85065)),max(dot(a,vec3(.52573,.85065,0.)),dot(a,vec3(.85065,0.,.52573)))), g=acos(clamp(c,0.,1.)); r+=wP*pow(max(0.,1.-g/.56),2.1)*(.40+.05*sin(TT*3.+v.x*5.)+.25*V); }
        r+=wO*.055*sin(v.y*13.+atan(v.z,v.x)*3.-TT*3.6)*(1.+V); float d=l-r; if(wE+wP<1.3){ d=junta(d,length(p-b1)-.085,.18); d=junta(d,length(p-b2)-.060,.15); } return d; }
${rosto}
      float mapa(vec3 p){ float w=uForma; if(w<.004) return forma(p); w=clamp(w*1.5-.25+.25*sin(p.y*3.+p.x*2.+TT),0.,1.)*smoothstep(0.,.05,w); w=mix(w,1.,smoothstep(.90,1.,uForma)); if(w>.996) return rosto(p)+.0025*sin(p.y*21.-TT*5.)*smoothstep(.15,-.35,p.z); float m=w*(1.-w); return mix(forma(p),rosto(p),w*w*(3.-2.*w))+m*.10*sin(p.y*15.+p.x*7.-TT*7.); }
      vec4 cena(vec2 p, float t){ TT=t; g0=giro(.40*sin(t*.55)); g1=giro(.05+.09*sin(t*.8)+.05*V); g2=giro(t*.19); g3=giro(t*.13+1.); float ci=t*.42; wE=smoothstep(-.15,.65,sin(ci)); wP=smoothstep(.25,.85,sin(ci+2.5))*(1.-wE); wO=smoothstep(.2,.9,sin(ci*.7+4.))*(1.-.7*wE)+uPensa*.8; wE=max(wE,uOuve*smoothstep(.12,.45,V)*.8); float l=.74+.25*V; b1=vec3(cos(t*.61),.5*sin(t*.47),sin(t*.61))*(l+.20*sin(t*.73)); b2=vec3(sin(t*.83+2.)*.6,cos(t*.83+2.),.5*sin(t*.51))*(l+.20*sin(t*.91+1.));
        vec3 o=vec3(0.,0.,5.), d=normalize(vec3(p*1.56,-5.)); float s=3.72, h, passo=mix(mix(.62,.40,max(wE,wP)),.72,smoothstep(.95,1.,uForma)); bool bateu=false; if(length(cross(o,d))>1.24) s=9.; for(int i=0;i<100;i++){ if(s>6.1) break; h=mapa(o+d*s); if(h<.0016){ bateu=true; break; } s+=max(h*passo,.0012); }
        if(!bateu){ halo=mix(A,B,.5+.5*sin(atan(p.y,p.x)*2.+t*.5))*exp(-dot(p,p)*3.6)*(.24+.70*V); return vec4(0.); }
        vec3 x=o+d*s, n=NORMAL(x,.0020), r=reflect(d,n); float cs=max(dot(n,-d),0.), fr=pow(1.-cs,5.), ao=1., k=.03; for(int i=0;i<5;i++){ float z=mapa(x+n*k); ao-=max(k-z,0.)*1.9; k+=.045; } ao=clamp(ao,.10,1.);
        vec3 c=estudio(r); float dentro=clamp(mapa(x+r*.20)/.15,0.,1.); c=mix(estudio(reflect(r,normalize(-x+r*.5)))*.40,c,dentro); float filme=cs*2.1+.55*nuvem(x*1.6+vec3(0.,t*.12,t*.05)); vec3 cor=mix(mix(A,B,.5+.5*sin(filme*7.)),C,smoothstep(.1,1.,.5+.5*sin(filme*9.+1.))); float tom=mix(.58,.20,uForma);
        c=c*1.45*mix(vec3(.93,.95,1.),cor*1.7,tom)+vec3(.80,.86,.98)*(.035+.22*max(dot(n,normalize(vec3(-.45,.65,.6))),0.)+.05*(.5+.5*n.y))+cor*.34*pow(1.-cs,2.6)*(1.+1.4*V); c+=vec3(1.)*pow(max(dot(r,normalize(vec3(-.55,.75,.55))),0.),80.)*1.2; if(uForma>.9) c=mix(c,pele(c,cabeca(x),n),smoothstep(.9,1.,uForma)); return vec4(c*mix(.30,1.,ao),1.); }`;
  const HOMEM = `
      float boca(){ return .012+.105*V*(.75+.25*sin(TT*17.)); }
      vec3 cabeca(vec3 p){ p.y+=.045; p/=1.17; p.xz*=g0; p.yz*=g1; return p; }
      float rosto(vec3 p){ p=cabeca(p); vec3 q=p; q.x=sqrt(p.x*p.x+.00025); float ab=boca(), d;
        d=elip(q-vec3(0.,.24,-.13),vec3(.545,.575,.60)); d=junta(d,elip(q-vec3(0.,-.17,.075),vec3(.405,.545,.425)),.22); d=junta(d,length(q-vec3(.255,-.37-ab*.4,.11))-.140,.24); d=junta(d,elip(q-vec3(0.,-.590-ab*.9,.315),vec3(.165,.120,.135)),.27);
        d=junta(d,elip(q-vec3(.285,-.075,.335),vec3(.135,.085,.110)),.15); d=junta(d,elip(q-vec3(0.,-.36,.385),vec3(.205,.190,.130)),.17); d=junta(d,cano(q,vec3(.055,.205,.475),vec3(.335,.225,.335),.052,.040),.10);
        d=tira(d,elip(q-vec3(.185,.085,.560),vec3(.135,.085,.120)),.09); d=tira(d,elip(q-vec3(.395,-.27,.42),vec3(.075,.15,.080)),.22);
        float olho=length(q-vec3(.183,.075,.365))-.108, palp=max(length(q-vec3(.183,.075,.367))-.119,.088-q.y-.28*(q.x-.183)*(q.x-.183)*9.); palp=junta(palp,max(length(q-vec3(.183,.075,.366))-.115,q.y-.030),.008); d=junta(d,olho,.020); d=junta(d,palp,.022);
        d=junta(d,cano(q,vec3(0.,.185,.470),vec3(0.,-.080,.600),.034,.050),.085); d=junta(d,elip(q-vec3(0.,-.100,.598),vec3(.064,.050,.060)),.070); d=junta(d,elip(q-vec3(.058,-.122,.545),vec3(.040,.034,.050)),.050); d=tira(d,elip(q-vec3(.034,-.160,.590),vec3(.016,.012,.028)),.022);
        d=junta(d,cano(q,vec3(.030,-.298,.532),vec3(.165,-.326,.425),.021,.008),.034); d=junta(d,cano(q,vec3(0.,-.366-ab,.524),vec3(.145,-.334-ab*.35,.428),.029,.010),.036); d=tira(d,elip(q-vec3(0.,-.326-ab*.52,.500),vec3(.150,.0040+ab*.52,.170)),.012);
        d=junta(d,elip(q-vec3(.540,.03,-.10),vec3(.035,.120,.075)),.060); return d*1.17; }
      vec3 pele(vec3 c, vec3 q, vec3 n){ float ab=boca(); return c*(mix(1.,smoothstep(.75,1.05,length((q-vec3(0.,-.326-ab*.52,.44))/vec3(.150,.006+ab*.55,.12))),.92*step(.30,q.z))); }`;
  const MULHER = `
      float boca(){ return .006+.070*V*(.75+.25*sin(TT*17.)); }
      vec3 cabeca(vec3 p){ p.y-=.020; p/=1.18; p.xz*=g0; p.yz*=g1; return p; }
      float palpebra(vec3 e){ return .020-e.x*e.x*(e.x<0.?2.3:3.2)+.10*e.x-e.y; } // a borda da pálpebra de cima: olhar baixo, sereno
      float cabelo(vec3 p){ // repartido de lado, cai em ondas até o queixo e balança de leve
        float sx=p.x+.10>0.?1.:-1.; vec3 h=p; h.x=abs(p.x+.10*smoothstep(-.2,.6,p.y)); float solto=smoothstep(.25,-.55,p.y); h.x+=.022*sin(p.y*8.+TT*1.5+sx)*solto; h.z+=.018*sin(p.y*7.-TT*1.2)*solto;
        float d=elip(p-vec3(0.,.205,-.165),vec3(.550,.575,.570)); d=tira(d,elip(p-vec3(0.,-.160,.430),vec3(.385,.560,.440)),.08);
        float m=cano(h,vec3(.02,.680,.080),vec3(.320,.500,.235),.075,.095); m=junta(m,cano(h,vec3(.320,.500,.235),vec3(.450,.100,.170),.095,.090),.14); m=junta(m,cano(h,vec3(.450,.100,.170),vec3(.470,-.300,.100),.090,.115),.14); m=junta(m,cano(h,vec3(.470,-.300,.100),vec3(.340,-.640,.180),.115,.020),.14);
        d=junta(d,m,.16); if(d>.05) return d-.013; float cx=.47-.45*(h.y+.12)*(h.y+.12), a=atan(h.x-cx,h.z-.02), fio=a*13.+h.y*5.+.6*sin(h.y*6.+TT*.8); return d-.0070*sin(fio)-.0035*sin(fio*2.+h.y*9.+1.)-.0018*sin(a*47.+h.y*7.); }
      float rosto(vec3 p){ p=cabeca(p); float longe=length(p)-.95; if(longe>.12) return longe*1.18; vec3 q=p; q.x=sqrt(p.x*p.x+.00025); float ab=boca(), d; // longe da cabeça, nem calcula o rosto
        d=elip(q-vec3(0.,.20,-.10),vec3(.455,.500,.550)); d=junta(d,elip(q-vec3(0.,-.110,.090),vec3(.350,.450,.405)),.22); d=junta(d,length(q-vec3(.120,-.350-ab*.4,.200))-.110,.27); d=junta(d,elip(q-vec3(0.,-.505-ab*.9,.355),vec3(.070,.062,.080)),.22);
        d=junta(d,elip(q-vec3(.245,-.070,.320),vec3(.110,.080,.115)),.22); d=junta(d,elip(q-vec3(0.,-.300,.380),vec3(.140,.130,.100)),.20); d=junta(d,cano(q,vec3(.070,.195,.420),vec3(.300,.225,.315),.038,.028),.18);
        d=tira(d,elip(q-vec3(.180,.060,.560),vec3(.115,.072,.105)),.12);
        vec3 e=q-vec3(.180,.045,.342); float olho=length(e)-.115, cima=max(length(e)-.128,palpebra(e)), baixo=max(length(e)-.121,e.y+.058-e.x*e.x*2.6-.10*e.x); d=junta(d,olho,.010); d=junta(d,cima,.016); d=junta(d,baixo,.018);
        d=junta(d,cano(q,vec3(.078,.186,.468),vec3(.215,.238,.418),.011,.010),.030); d=junta(d,cano(q,vec3(.215,.238,.418),vec3(.325,.190,.318),.010,.003),.030);
        d=junta(d,cano(q,vec3(0.,.150,.446),vec3(0.,-.045,.545),.017,.021),.070); d=junta(d,elip(q-vec3(0.,-.060,.556),vec3(.030,.027,.034)),.045); d=junta(d,elip(q-vec3(.033,-.080,.508),vec3(.021,.019,.032)),.032); d=tira(d,elip(q-vec3(.019,-.104,.538),vec3(.010,.007,.020)),.012);
        d=junta(d,cano(q,vec3(.024,-.226,.512),vec3(.112,-.262,.436),.021,.005),.016); d=junta(d,elip(q-vec3(0.,-.304-ab,.496),vec3(.072,.030,.040)),.022); d=junta(d,cano(q,vec3(.040,-.300-ab,.488),vec3(.108,-.266-ab*.35,.436),.022,.006),.018); d=tira(d,elip(q-vec3(0.,-.262-ab*.52-q.x*q.x*-.9,.500),vec3(.112,.0030+ab*.52,.170)),.008);
        return min(d,cabelo(p))*1.18; }
      vec3 pele(vec3 c, vec3 q, vec3 n){ if(cabelo(q)<.012) return c*(.80+.35*C); // no cabelo, metal puro; no rosto, metal acetinado, com batom e cílios
        float ab=boca(), luz=.5+.5*dot(n,normalize(vec3(-.50,.62,.60))); q.x=abs(q.x); float my=q.y+.262-q.x*q.x*.9, sobe=.040*(1.-pow(q.x/.122,2.))+.012*smoothstep(.0,.030,q.x)*smoothstep(.075,.030,q.x)-.004, desce=.056*(1.-pow(q.x/.120,2.))+ab*1.05;
        float labio=smoothstep(.004,-.004,max(my-sobe,-my-desce)), dentro=1.-smoothstep(.75,1.05,length((q-vec3(0.,-.262-ab*.52+q.x*q.x*.9,.43))/vec3(.112,.0035+ab*.55,.12)));
        float frente=max(n.z,0.); vec3 f=mix(vec3(.055,.045,.12),vec3(.74,.75,.84),smoothstep(.25,1.,luz)*(.30+.70*frente))+(A*.30+B*.22)*pow(1.-frente,2.5); f+=B*.08*exp(-dot(q.xy-vec2(.245,-.09),q.xy-vec2(.245,-.09))*70.); f=mix(f,c,.52); f*=mix(vec3(1.),vec3(1.05,.40,.58),labio*.88);
        vec3 e=q-vec3(.180,.045,.342); float vem=step(0.,e.z), aba=palpebra(e), globo=smoothstep(.1235,.1185,length(e))*vem; f=mix(f,c*.55+A*.16+.10*luz,globo*.85);
        float fim=smoothstep(-.108,-.040,e.x), risco=(1.-smoothstep(.0035,.009,abs(aba+.003)-.0045*fim))*fim*smoothstep(.140,.130,length(e.xy))*vem, asa=1.-smoothstep(.004,.010,cano(q,vec3(.272,.040,.418),vec3(.318,.066,.372),.005,.0)), sombra=smoothstep(.0,.055,-aba)*smoothstep(.115,.03,-aba)*smoothstep(.150,.09,length(e.xy))*vem, sob=(1.-smoothstep(.0,.006,abs(q.y-.236+2.5*(q.x-.225)*(q.x-.225))-mix(.012,.003,smoothstep(.14,.32,q.x))))*smoothstep(.068,.095,q.x)*smoothstep(.335,.315,q.x);
        f*=mix(vec3(1.),A*.45+.45,sombra*.55); f*=(1.-.92*max(risco,asa))*(1.-.80*sob)*(1.-.92*dentro); return mix(c,f,step(.05,q.z)); }`;
  Object.assign(TEMAS, {
    giroscopio: { nome: 'Giroscópio', cores: ['#2f6bff', '#ffb35c', '#ffe9c9'], cena: true, glsl: ESTUDIO + `
      mat2 g0,g1,g2,g3; // anéis de titânio presos um no outro por eixos, como num giroscópio de verdade, com uma estrela no meio
      float anel(vec3 p, float R, float w, float h){ vec2 e=abs(vec2(length(p.xz)-R,p.y))-vec2(w,h); return length(max(e,0.))+min(max(e.x,e.y),0.)-.010; }
      float eixo(float ao, vec2 lado, float meio, float larg){ return max(length(lado)-.034,abs(abs(ao)-meio)-larg)-.004; }
      vec3 q1,q2,q3; float mapa(vec3 p){ p.xy*=g0; p.yz*=g1; q1=p; p.yz*=g2; q2=p; p.xy*=g3; q3=p;
        float d=min(anel(q1,.955,.026,.080),min(anel(q2,.790,.024,.066),anel(q3,.635,.022,.052))); return min(d,min(eixo(q1.x,q1.yz,.872,.060),eixo(q2.z,q2.xy,.712,.056))); }
      vec3 estrela(vec3 n, float t){ float a=nuvem(n*2.4+vec3(0.,t*.25,0.)), f=nuvem(n*4.6+a*3.2-t*.35), v=1.-abs(2.*f-1.); return B*B*(.35+1.3*a)+mix(B,C,.5)*pow(v,5.)*(1.5+2.2*V)+mix(C,vec3(1.),.5)*pow(v,18.)*(1.6+2.*V)+C*V*.7; }
      vec4 cena(vec2 p, float t){ TT=t; g0=giro(.42+.12*sin(t*.21)); g1=giro(1.05+.38*sin(t*.23)); g2=giro(t*.41+.9+uPensa*.4*sin(t*2.)); g3=giro(t*.57+.4);
        vec3 o=vec3(0.,0.,5.), d=normalize(vec3(p*1.60,-5.)); float s=3.7, h; bool bateu=false; float R=.335+.015*sin(t*1.7)+.075*V, nu=esfera(o,d,R);
        if(length(cross(o,d))>1.10) s=9.; for(int i=0;i<64;i++){ if(s>6.3) break; h=mapa(o+d*s); if(h<.0016){ bateu=true; break; } s+=h*.92; }
        float raio=length(cross(o,d)), fora=max(raio-R,0.); vec3 aura=mix(B,C,.22)*(exp(-fora*13.)*(.75+.9*V)+exp(-fora*3.6)*(.10+.34*V)); vec3 c=vec3(0.); float a=0.;
        if(nu>0.&&(!bateu||nu<s)){ vec3 n=normalize(o+d*nu); c=estrela(n,t)*(.62+.55*n.z)+mix(B,C,.4)*pow(1.-n.z,2.2)*(1.1+1.2*V); return vec4(c,1.); }
        if(bateu){ vec3 x=o+d*s; mapa(x); vec3 a1=q1,a2=q2,a3=q3; vec3 n=NORMAL(x,.0012);
          float d1=anel(a1,.955,.026,.080), d2=anel(a2,.790,.024,.066), d3=anel(a3,.635,.022,.052); vec3 k=a3; float Ra=.635, alt=.052, tr=72.; if(d1<d2&&d1<d3){ k=a1; Ra=.955; alt=.080; tr=120.; } else if(d2<d3){ k=a2; Ra=.790; alt=.066; tr=96.; }
          float peca=step(.004,min(d1,min(d2,d3))), g=atan(k.z,k.x), ra=length(k.xz), lado=step(.018,abs(ra-Ra)), risco=ruido(vec3(ra*260.,k.y*260.,g*5.))-.5; n=normalize(n+risco*.07*(1.-peca)*normalize(vec3(.3,1.,.2)));
          vec3 r=reflect(d,n); float fr=pow(1.-max(dot(n,-d),0.),5.), foge=clamp(dot(x,x)*1.05,0.25,1.); vec3 metal=mix(vec3(.62,.64,.69),vec3(.95,.80,.58),peca*.8+.18);
          c=estudio(r)*1.5*mix(metal,vec3(1.),fr)*foge+metal*(.045+.13*max(dot(n,normalize(vec3(-.4,.8,.5))),0.)); vec3 l=-normalize(x); float lon=dot(x,x); c+=metal*mix(B,C,.4)*max(dot(n,l),0.)*(.22+.6*V)/lon; float br=esfera(x+n*.004,r,R*1.05); if(br>0.) c+=metal*mix(B,C,.3)*(.95+1.1*V); // o metal espelha a estrela
          float f=abs(fract(g*tr/6.28318)-.5), grande=step(abs(fract(g*tr/62.8318)-.5),.05); float marca=smoothstep(.16,.07,f)*(1.-lado)*0.+smoothstep(.17,.08,f)*lado*smoothstep(alt*mix(.62,.30,1.-grande),alt*mix(.62,.30,1.-grande)-.006,abs(k.y+alt*.25))*(1.-peca);
          c*=1.-.75*marca*(1.-grande); float corre=.5+.5*sin(g*2.-t*(1.6+3.*uPensa)+Ra*9.); vec3 neon=mix(A,vec3(1.),.22)*(1.1+2.6*V+1.8*uPensa*corre); c+=neon*marca*grande*1.6; c+=neon*lado*(1.-peca)*exp(-pow((k.y-alt*.72)*190.,2.))*(.35+.9*corre*corre);
          a=1.; if(s>5.) c+=aura*.55; return vec4(c,1.); }
        halo=aura; return vec4(0.); }` },
    mercuria: { nome: 'Mercúrio mulher', cores: ['#7d6bff', '#ff86c3', '#ffd6ee'], cena: true, glsl: METAL(MULHER) },
    mercurio: { nome: 'Mercúrio homem', cores: ['#5a7dff', '#ff7ad1', '#a8f4ff'], cena: true, glsl: METAL(HOMEM) },
  });
  const ANTES = `precision highp float; uniform vec2 tela; uniform float T,V,uOuve,uFala,uPensa,uLiga,uErro,uVivo,uForma; uniform vec3 A,B,C;
    float acaso(float x){ return fract(sin(x*127.1+3.7)*43758.5453); }
    float acaso3(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.x+p.y)*p.z); }
    mat2 giro(float a){ float c=cos(a),s=sin(a); return mat2(c,-s,s,c); }
    float ruido(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); vec2 e=vec2(0.,1.);
      return mix(mix(mix(acaso3(i),acaso3(i+e.yxx),f.x),mix(acaso3(i+e.xyx),acaso3(i+e.yyx),f.x),f.y),mix(mix(acaso3(i+e.xxy),acaso3(i+e.yxy),f.x),mix(acaso3(i+e.xyy),acaso3(i+e.yyy),f.x),f.y),f.z); }
    float nuvem(vec3 p){ float v=0.,a=.5; for(int i=0;i<4;i++){ v+=a*ruido(p); p=p*2.03+4.7; a*=.5; } return v/.9375; }`;
  const DEPOIS = `
    #ifdef CENA
    #define NR 120.
    #define FINO 85.
    #define MIOLO .50
    #define FORCA .32
    #else
    #define NR 72.
    #define FINO 30.
    #define MIOLO R
    #define FORCA .5
    #endif
    void main(){
      vec2 p=(gl_FragCoord.xy-.5*tela)/(.5*min(tela.x,tela.y)); float r=length(p), g=atan(p.y,p.x); vec2 d=vec2(cos(g),sin(g));
      float R=.575+.010*sin(T*1.1)+.045*uFala*V, onda=ruido(vec3(d*1.9,T*1.6))-.5; R+=onda*(.012+.10*V*(uFala+.45*uOuve)); // o corpo respira e se deforma com a voz
      vec3 c=vec3(0.),fora=vec3(0.); float corpo;
      #ifdef CENA
      R=.655+.03*V; vec4 k3=cena(p,T); c=k3.rgb; corpo=k3.a; float x=max(r-R,0.), some=smoothstep(1.,.80,r); fora=halo*some;
      #else
      float px=2.5/min(tela.x,tela.y); corpo=smoothstep(R+px,R-px,r); vec2 q=p/R; float z=sqrt(max(0.,1.-dot(q,q))); vec3 n=vec3(q,z);
      if(corpo>0.){ c=tema(n,T); float borda=pow(1.-z,2.6); c*=mix(1.,.5,smoothstep(.2,-1.,q.y)*.7); c+=mix(A,C,.5+.5*q.y)*borda*(.55+.5*V);
        c+=vec3(1.)*(pow(max(dot(n,normalize(vec3(-.42,.60,.68))),0.),46.)*.62+smoothstep(.30,.0,length((q-vec2(-.30,.56))*vec2(1.,2.1)))*.13); c+=B*pow(max(dot(n,normalize(vec3(.5,-.72,.45))),0.),9.)*.26; }
      float x=max(r-R,0.), some=smoothstep(1.,.80,r); vec3 mista=mix(A,B,.5+.5*sin(g+T*.4));
      fora+=mista*exp(-x*(10.-4.*V))*(.30+.55*V)*some; // luz em volta
      #endif
      #ifdef CENA
      float raios=uFala, ondas=uOuve, vai=-1.; // falando: raios que seguem a voz dela; ouvindo: anéis entrando, como som que chega
      #else
      float raios=uOuve, ondas=uFala, vai=1.;
      #endif
      if(raios>.01){ float k=floor((g+3.14159)/6.28318*NR), a=abs(fract((g+3.14159)/6.28318*NR)-.5), m=ruido(vec3(cos(k*6.28318/NR)*5.,sin(k*6.28318/NR)*5.,T*3.4)), h=.018+.25*V*m*m*1.7;
        fora+=mix(B,C,V)*smoothstep(.30,.16,a)*smoothstep(.028,.036,x)*smoothstep(.036+h,.024+h,x)*(.45+.55*V)*raios*some; }
      if(ondas>.01) for(int i=0;i<3;i++){ float f=fract(vai*T*.42+float(i)/3.); fora+=mix(A,C,f)*exp(-pow((r-R-f*.34)*FINO,2.))*(1.-f)*(vai>0.?.08+1.05*V:.30+.9*V)*ondas*some; }
      if(uPensa>.01) for(int i=0;i<2;i++){ float s=float(i)*3.14159, w=mod(T*2.1+s-g,6.28318); fora+=mix(B,C,float(i))*exp(-w*1.5)*exp(-pow((r-R-.085)*46.,2.))*1.5*uPensa; } // pensando: dois cometas
      if(uLiga>.01){ float w=.5+.5*sin(g*3.+T*4.); fora+=mix(A,C,w)*pow(w,3.)*exp(-pow((r-R-.07)*60.,2.))*uLiga; }
      c=mix(c,vec3(dot(c,vec3(.33)))*vec3(1.35,.30,.26)+vec3(.12,0.,0.),uErro*.85); fora=mix(fora,vec3(1.,.16,.12)*exp(-max(r-MIOLO,0.)*9.)*FORCA*some,uErro);
      c*=.62+.38*uVivo; fora*=.45+.55*uVivo; 
      #ifdef CENA
      c*=.92; c=clamp(c*(2.51*c+.03)/(c*(2.43*c+.59)+.14),0.,1.); c=pow(c,vec3(.86)); // revelação de cinema: claro forte sem estourar
      #else
      c=1.-exp(-c*1.55);
      #endif
      fora=1.-exp(-fora*1.3);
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
      this.peso = { ouve: 0, fala: 0, pensa: 0, liga: 0, erro: 0, vivo: 0 }; this.nivel = this.forma = this.falou = 0; this.tempo = Math.random() * 40; this.demo = null; this.calmo = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      this.nitidez = 1; this.lento = 0.016; this.arrasta = 0; this.ligar(lara);
      this.tema(this.o.tema); this.vive = true; const roda = () => { if (!this.vive) return; this.quadro(); this.pedir(roda); }; this.pedir(roda);
    }
    /** Troca o motor que este orbe acompanha. */
    ligar(lara) {
      for (const [k, f] of Object.entries(this.ouvintes || {})) this.lara.removeEventListener(k, f); this.lara = lara; this.ouvintes = null;
      if (lara) { this.ouvintes = { estado: () => this.dizer(), fim: (e) => { if (e.detail.erro) this.erroAte = Date.now() + 5000; this.dizer(); } }; for (const [k, f] of Object.entries(this.ouvintes)) lara.addEventListener(k, f); } this.dizer(); return this;
    }
    dizer() { const e = this.lara?.estado || 'parada'; this.botao.setAttribute('aria-label', e === 'parada' ? this.o.rotulo : fr`${fr(DIZ[e])}. Clique para encerrar`); this.botao.setAttribute('aria-pressed', String(e !== 'parada')); this.botao.dataset.estado = e; }
    /** A janela onde o orbe está manda no ritmo: a página de trás pode estar escondida. Parado, desenha mais devagar para poupar o aparelho. */
    pedir(f) { const j = this.botao.ownerDocument.defaultView || window, lento = this.calmo || (!this.demo && (this.lara?.estado || 'parada') === 'parada' && this.peso.vivo < 0.02); if (lento) setTimeout(() => j.requestAnimationFrame(f), 25); else j.requestAnimationFrame(f); }

    /** Troca o visual na hora. */
    tema(id) { if (!Object.hasOwn(TEMAS, id)) id = 'seda'; const era = this.corAtual; this.o.tema = id; this.nitidez = 1; this.arrasta = 0; this.pintar(this.o.cores); this.corAtual = era || this.cor; return this.montar(); }
    /** Três cores: corpo, meio e brilho. null = as do tema. */
    pintar(cores) { this.o.cores = cores || null; this.cor = (cores?.length === 3 ? cores : TEMAS[this.o.tema].cores).map(rgb); this.corAtual = this.cor; if (this.simples) this.enfeitar(); return this; }
    /** Mostra um estado sem conversa, para escolher o visual. mostrar(null) volta ao normal. */
    mostrar(estado, nivel = 0.5) { this.demo = estado ? { estado, nivel } : null; return this; }

    montar() {
      const vez = this.montando = {}, cena = TEMAS[this.o.tema].cena, velha = this.tela, glVelho = this.gl, c = document.createElement('canvas'); Object.assign(c.style, { width: '100%', height: '100%', display: 'block', pointerEvents: 'none' });
      const g = c.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, powerPreference: 'low-power' }), tirar = () => { velha?.remove(); glVelho?.getExtension('WEBGL_lose_context')?.loseContext(); this.botao.style.background = 'none'; this.botao.style.transform = this.botao.style.filter = ''; };
      const desistir = (e) => { console.warn('Orbe sem placa de vídeo, usando o simples:', e.message); tirar(); g?.getExtension('WEBGL_lose_context')?.loseContext(); this.tela = this.gl = null; this.simples = true; this.enfeitar(); };
      try {
        if (!g) throw new Error('sem WebGL'); const p = g.createProgram(), partes = [];
        for (const [tipo, fonte] of [[g.VERTEX_SHADER, 'attribute vec2 a; void main(){ gl_Position=vec4(a,0.,1.); }'], [g.FRAGMENT_SHADER, ANTES + TEMAS[this.o.tema].glsl + DEPOIS]]) { const s = g.createShader(tipo); g.shaderSource(s, fonte); g.compileShader(s); g.attachShader(p, s); partes.push(s); }
        g.linkProgram(p);
        const pronto = () => {
          for (const s of partes) if (!g.getShaderParameter(s, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(s) || 'desenho recusado'); if (!g.getProgramParameter(p, g.LINK_STATUS)) throw new Error(g.getProgramInfoLog(p) || 'desenho recusado'); g.useProgram(p);
          g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); const a = g.getAttribLocation(p, 'a'); g.enableVertexAttribArray(a); g.vertexAttribPointer(a, 2, g.FLOAT, false, 0, 0);
          this.u = Object.fromEntries(['tela', 'T', 'V', 'uOuve', 'uFala', 'uPensa', 'uLiga', 'uErro', 'uVivo', 'uForma', 'A', 'B', 'C'].map((n) => [n, g.getUniformLocation(p, n)]));
          c.addEventListener('webglcontextlost', (e) => { e.preventDefault(); if (this.tela === c) this.perdeu = true; }); c.addEventListener('webglcontextrestored', () => { if (this.tela === c && this.vive) { this.perdeu = false; this.montar(); } });
          tirar(); this.simples = this.perdeu = false; this.arrasta = 0; this.lento = 0.016; this.tela = c; this.gl = g; this.corAtual = this.cor; this.botao.append(c);
        };
        // cena 3D demora a ser preparada (no Windows, até segundos): espera em segundo plano, com o visual anterior na tela
        const x = cena && g.getExtension('KHR_parallel_shader_compile'); if (!x) { pronto(); return this; }
        const olhar = () => { if (this.montando !== vez || this.vive === false) return g.getExtension('WEBGL_lose_context')?.loseContext(); if (!g.isContextLost() && !g.getProgramParameter(p, x.COMPLETION_STATUS_KHR)) return setTimeout(olhar, 40); try { pronto(); } catch (e) { desistir(e); } }; setTimeout(olhar, 0);
      } catch (e) { desistir(e); }
      return this;
    }
    enfeitar() { const [a, b, c] = this.cor.map((k) => `rgb(${k.map((v) => Math.round(v * 255)).join(',')})`); this.botao.style.background = `radial-gradient(circle at 34% 28%, #fff, ${c} 12%, ${b} 42%, ${a} 72%, #0b0b1a)`; }

    quadro() {
      const agora = performance.now(), passou = Math.min(0.5, (agora - (this.antes || agora)) / 1000), dt = Math.min(0.1, passou); this.antes = agora; // `passou` é o tempo de verdade (meio segundo no máximo, para uma pausa longa não contar)
      const L = this.lara, e = this.demo?.estado || L?.estado || 'parada', alvo = this.demo ? this.demo.nivel * (0.62 + 0.38 * Math.sin(agora / 130) * Math.sin(agora / 410)) : !L ? 0 : e === 'falando' ? L.nivelVoz : e === 'ouvindo' ? L.nivelMic * 1.6 : 0;
      // placa fraca: três segundos arrastando, desenha com menos pontos (só nas cenas; nunca abaixo da metade)
      if (TEMAS[this.o.tema].cena && e !== 'parada') { this.lento += (passou - this.lento) * Math.min(0.5, passou * 1.2); this.arrasta = this.lento > 0.030 ? this.arrasta + passou : 0; if (this.arrasta > 3 && this.nitidez > 0.5) { this.nitidez = Math.max(0.5, this.nitidez - 0.25); this.arrasta = 0; } }
      this.nivel += (Math.min(1, Math.sqrt(Math.max(0, alvo))) - this.nivel) * (1 - Math.exp(-dt * (alvo > this.nivel * this.nivel ? 20 : 6))); // sobe depressa, desce devagar
      const quer = { ouve: e === 'ouvindo', fala: e === 'falando', pensa: e === 'pensando', liga: e === 'conectando', vivo: e !== 'parada', erro: e === 'erro' || (e === 'parada' && Date.now() < (this.erroAte || 0)) };
      for (const k of Object.keys(this.peso)) this.peso[k] += ((quer[k] ? 1 : 0) - this.peso[k]) * (1 - Math.exp(-dt * 7));
      if (e === 'falando') this.falou = agora; const f = e === 'falando' || (e !== 'parada' && this.falou && agora - this.falou < 900); this.forma = Math.min(1, Math.max(0, this.forma + passou * (f ? 1.25 : -0.9))); // muda de forma em menos de um segundo e não se desfaz entre uma frase e outra
      this.tempo += dt * (this.calmo ? 0.25 : 0.55 + 0.45 * this.peso.vivo + 0.9 * this.nivel);
      if (this.simples) { this.botao.style.transform = `scale(${(0.8 + this.nivel * 0.2).toFixed(3)})`; this.botao.style.filter = this.peso.erro > 0.3 ? 'hue-rotate(120deg)' : ''; return; }
      const g = this.gl, c = this.tela; if (!g || this.perdeu) return; const cena = TEMAS[this.o.tema].cena, tela = Math.min(2, (this.botao.ownerDocument.defaultView || window).devicePixelRatio || 1), dpr = cena ? 2 * this.nitidez : tela, teto = cena ? Math.min(1, 900 / Math.max(1, c.clientWidth * dpr)) : 1, w = Math.round(c.clientWidth * dpr * teto), h = Math.round(c.clientHeight * dpr * teto); if (!w || !h) return;
      if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } g.viewport(0, 0, w, h);
      const u = this.u, P = this.peso; g.uniform2f(u.tela, w, h); g.uniform1f(u.T, this.tempo); g.uniform1f(u.V, this.nivel);
      for (const [k, v] of [['uOuve', P.ouve], ['uFala', P.fala], ['uPensa', P.pensa], ['uLiga', P.liga], ['uErro', P.erro], ['uVivo', P.vivo], ['uForma', this.forma]]) g.uniform1f(u[k], v); ['A', 'B', 'C'].forEach((k, i) => g.uniform3fv(u[k], this.corAtual[i]));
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
      const ultima = () => { const u = lara.conversa.at(-1); if (u) diz(`${u.quem === 'lara' ? '' : fr`Você: `}${u.texto.trim().slice(-220)}`, 7000); }, fs = { ouvido: ultima, falado: ultima, estado: (e) => { if (e.detail === 'conectando') diz(fr(DIZ.conectando)); else if (e.detail === 'ouvindo' && fala.textContent === fr(DIZ.conectando)) diz(fr`Pode falar`, 3000); }, fim: (e) => diz(fr(e.detail.erro || ''), 8000) };
      for (const [k, f] of Object.entries(fs)) lara.addEventListener(k, f); const fim = orbe.destruir.bind(orbe); orbe.destruir = () => { clearTimeout(some); for (const [k, f] of Object.entries(fs)) lara.removeEventListener(k, f); fim(); cx.remove(); }; return orbe;
    }
  }
  LaraOrbe.temas = Object.entries(TEMAS).map(([id, t]) => ({ id, nome: t.nome, cores: t.cores, cena: !!t.cena })); // cena: em 3D
  if (typeof module === 'object' && module.exports) module.exports = LaraOrbe;
  if (typeof window === 'object') window.LaraOrbe = LaraOrbe;
})();
