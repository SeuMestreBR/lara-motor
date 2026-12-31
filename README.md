# Lara — fale com o seu programa e ela faz

**by [SeuMestreBR](https://github.com/SeuMestreBR)** · [English](README.en.md)

[![Downloads](https://img.shields.io/github/downloads/SeuMestreBR/lara-motor/total?label=downloads&color=6a4dff)](https://github.com/SeuMestreBR/lara-motor/releases) [![Versão](https://img.shields.io/github/v/release/SeuMestreBR/lara-motor?label=vers%C3%A3o&color=35a48a)](NOVIDADES.md)

Assistente de voz em tempo real, com um orbe animado que flutua na janela. Você fala; ela escreve o pedido no chat, conta o andamento e avisa quando termina.

![Demonstração: a pessoa pede uma página de contato por voz, a Lara manda para o chat, narra os passos e avisa que terminou](imagens/como-funciona.gif)

*Gravado na janela do Kore, com respostas de exemplo.*

Serve para três coisas:

- **[Kore Desktop](#instalar-no-kore)**: instala colando um endereço na loja de plugins
- **[OpenCode Desktop oficial](#usar-no-opencode-desktop-o-oficial)**: copiando uma pasta
- **[Qualquer sistema ou site](#colocar-no-seu-sistema)**: dois arquivos, sem servidor e sem biblioteca

## Instalar no Kore

**1. Crie a sua chave do Gemini.** Entre em [aistudio.google.com](https://aistudio.google.com), clique em **Get API key** e copie. Quem cobra pela conversa é o Google, na sua conta: deixe lá um limite de gasto.

**2. Abra a loja de plugins.** No Kore: **Configurações → Loja de plugins**.

**3. Cole o endereço** em **Instalar via repositório** e clique em **Instalar**:

```
https://github.com/SeuMestreBR/lara-motor/releases/latest/download/lara-motor.zip
```

![Tela da Loja de plugins do Kore com o endereço colado no campo Instalar via repositório](imagens/loja.jpg)

**4. Clique no orbe** que aparece no canto da janela. Na primeira vez abrem os ajustes: cole a chave, escreva como ela deve chamar você, escolha modelo, voz e visual e clique em **Guardar**.

![Ajustes da Lara no Kore: chave do Gemini, modelo Gemini Live, voz, narração, tamanho e visual do orbe](imagens/ajustes.jpg)

**5. Feche os ajustes, clique no orbe e fale.** Se o computador perguntar do microfone, permita.

## Idioma

A Lara fala **português** e **inglês**. Botões, legendas, voz e o jeito de entender você mudam juntos.

Quem instala agora começa no idioma em que o Kore estiver. Para escolher, abra os ajustes (botão **⋯** embaixo do orbe): **Idioma** é a primeira opção. Troca na hora; se houver conversa aberta, ela encerra, e um clique no orbe recomeça.

Quem já usava uma versão anterior à 1.5.0 continua em português até trocar.

## Como usar

Fale normalmente, com uma conversa do seu projeto aberta:

- *"Cria uma página de contato e coloca no menu"*: ela manda para o chat e vai contando os passos
- *"Como está indo?"* · *"Para"* · *"Fica quieta até terminar"*
- Se o Kore chamar ajudantes (subagentes), ela acompanha também o que eles fazem. Enquanto o Kore trabalha ela não fica em silêncio, a não ser que você peça
- *"Abre uma sessão nova e cria a página de contato"*: a nova já começa com o pedido, e a anterior continua o que estava fazendo
- *"Abre uma conversa nova"* · *"Volta naquela conversa do site"*
- *"Primeiro só planeja"* · *"Pode executar"*
- *"Abre a aba plugins"* · *"Abre os modelos"* · *"Volta para a conversa"*: ela abre a tela do Kore; mexer no que está nela é com você

**Pode interromper.** Fale por cima dela, com voz normal: ela para e escuta. Enquanto você fala, o andamento do Kore espera; ela atende primeiro o que você pediu e depois conta as novidades, já com as mais recentes.

**O nome é você quem escolhe.** Nos ajustes, em **Nome dela (ou dele)**, escreva Lara, Ricardo ou outro. Para um homem, escolha também uma voz masculina: ele passa a falar de si no masculino. O visual *Mercúrio homem* combina.

**Do seu jeito.** Nos ajustes, em **Como ela deve se comportar**, escreva as suas regras: tom de voz, como tratar você, o que fazer e o que evitar. Valem na hora e ficam guardadas.

**Sempre ativa.** Depois do clique no orbe ela fica ligada até você mandar parar. Se você falar, ela para, escuta, atende e só depois conta o que ficou na fila.

**Quanto gasta.** Com a chave gratuita do Google, nada, dentro dos limites dela. Com a chave paga, o Google cobra o tempo ouvindo e cada fala dela, então conversar sem parar gasta mais. Para gastar menos: *Ela conta de vez em quando* ou *fica quieta e avisa quando terminar*, nos ajustes, ou o modo de espera. Preços: [ai.google.dev/gemini-api/docs/pricing](https://ai.google.dev/gemini-api/docs/pricing)

**Modo de espera.** Diga *"pode entrar em modo de espera"*: ela confirma e desliga o microfone, como no clique no orbe. O Kore continua trabalhando, mas em espera ela não ouve nem avisa. Para voltar, clique no orbe.

Quando o Kore faz uma pergunta, ela lê para você e leva a sua resposta. **Pedido de permissão ela não aprova**: isso continua sendo você, na tela.

Clicar no orbe enquanto ela fala faz ela calar; em silêncio, encerra a conversa. Arraste para mudar de lugar. Embaixo do orbe: microfone, ditado, transcrição (se ligada), ajustes e encerrar.

## Ditar

O lápis embaixo do orbe transforma a sua fala em texto na caixa do Kore. Clique, fale, clique de novo. **Nada é enviado sozinho**: você confere e envia.

Nos ajustes você escolhe *palavra por palavra*, *texto arrumado* (tira "é…", repetições e correções no meio da frase) ou *desligado*. Cada ditado vai até 10 minutos. Enquanto você dita, a Lara não ouve. O áudio vai para o Google, na sua chave.

## Transcrição

Guarda a conversa inteira com a Lara, para reler, copiar, salvar em arquivo ou apagar. **Vem desligada**: ligue nos ajustes, em **Texto**. Fica só no seu computador, e as conversas mais antigas saem quando enche.

![Tela da transcrição, com a conversa e os botões Copiar, Salvar e Apagar tudo](imagens/transcricao.jpg)

A legenda em cima do orbe também pode ser ligada e desligada ali.

![Ajustes de texto e de versão: legenda, transcrição, ditado e aviso de versão nova](imagens/opcoes.jpg)

## Visual

**Giroscópio**, **Mercúrio mulher** e **Mercúrio homem** são em 3D. O Mercúrio é um metal vivo: muda de forma sozinho e, na hora de falar, vira um rosto, de mulher ou de homem. Os outros são Seda, Oceano, Brasa e Cristal, mais leves.

> ⚠️ **Os dois Mercúrios exigem muito da placa de vídeo.** São os mais pesados de todos. Em computador simples, sem placa de vídeo dedicada ou na bateria, prefira o Giroscópio ou, mais leves ainda, os outros quatro. Se travar ou esquentar, troque em ajustes, *Visual*.

![Os orbes: Giroscópio, Mercúrio com espinhos, Mercúrio mulher, Mercúrio homem, Seda, Oceano, Brasa e Cristal](imagens/orbes.jpg)

## Atualizar e remover

A versão que você tem aparece no fim dos ajustes. O Kore não atualiza plugins sozinho: quando sai uma versão nova, a Lara põe uma bolinha verde no botão de ajustes e avisa por voz, uma vez, quando vocês estiverem conversando (dá para desligar). Diga *"atualiza"* ou clique em **Atualizar agora** nos ajustes: ela abre a loja com o endereço preenchido, e você clica em **Verifiquei, instalar**. Pergunte *"você está atualizada?"* e ela confere na hora. Se o serviço do Kore estiver parado, ela tenta ligar; se não der, clique em **Conectar serviço** na própria loja. Também dá para instalar de novo, por cima, pelo mesmo endereço. A chave, os ajustes e as transcrições continuam. O que mudou em cada uma: [NOVIDADES.md](NOVIDADES.md).

**Desativar ou remover:** Loja de plugins → **Plugins instalados**.

**Sua chave e as transcrições** ficam só no seu computador, nos dados do Kore. Outros plugins instalados nele também conseguem ler, então instale só plugins em que confia.

**Não deu certo?**

- *O orbe não apareceu:* veja em **Plugins instalados** se a Lara está ativa e clique em **Recarregar plugins**.
- *Ela fala, mas não ouve você:* nos ajustes, em **Microfone**, clique em **Testar o microfone** e fale. Se a barra não mexer, escolha outro na lista. Se nenhum funcionar, no Windows, **Configurações → Privacidade → Microfone** precisa estar liberado para aplicativos da área de trabalho.
- *Diz que a chave não serve:* copie de novo no site do Google, sem espaço no começo ou no fim.

<!-- pix -->
## Ajude a melhorar a Lara Live

A Lara é de graça e continua assim. Se ela ajuda você, contribua com quanto quiser. É voluntário: nada muda no uso.

**Pix**

<img src="imagens/pix.png" width="230" alt="QR Code do Pix para apoiar a Lara">

Abra o aplicativo do seu banco, escolha **Pix → Ler QR Code** e digite o valor. Pelo celular, use **Pix copia e cola** com este código:

```
00020126580014br.gov.bcb.pix01368b645c56-f78e-486d-8e33-666a9e61ecb25204000053039865802BR5911SeuMestreBR6006BRASIL62070503***63043AE8
```

O Pix vai para **SeuMestreBR**. Na hora de confirmar, o banco mostra o nome do titular da conta.

**De fora do Brasil:** [doar pelo PayPal](https://www.paypal.com/donate/?business=jogosvip%40hotmail.com&item_name=Lara%20Live&currency_code=USD), em dólar.
<!-- /pix -->

## Usar no OpenCode Desktop (o oficial)

Não precisa compilar nada. O orbe fica por cima da janela do OpenCode, você fala e ela comanda.

1. Feche o OpenCode e copie a pasta `opencode/lara` para `C:\Users\SEU_USUARIO\.config\opencode\plugins\` (crie a pasta `plugins` se não existir; se já houver uma `lara` antiga, apague antes). Dentro de `lara` precisam estar também `lara.js` e `orbe.js`; aqui no repositório já estão.
2. Abra o OpenCode num projeto e clique em **Enable** quando ele perguntar da Lara.
3. Clique no orbe, cole a chave do Gemini na tela que abre ao lado, escolha modelo, voz e visual, e **Guardar**.
4. Clique no orbe de novo e fale. Ela manda o pedido para o chat, conta o andamento e avisa quando termina. "Fica quieta até terminar" desliga a narração.

Detalhes: `INTEGRAR.md`, parte F.

## O que tem aqui

- `lara.js` — o motor: ouve, fala, deixa interromper, executa ações, volta sozinho se a ligação cair
- `orbe.js` — o visual: sete orbes que reagem à voz
- `idiomas/` — os idiomas: `en.js` é o inglês; para criar outro, copie e traduza
- `exemplo.html` — uma página completa e simples para copiar
- `INTEGRAR.md` — **passo a passo para outra IA colocar em qualquer sistema**
- `kore/` — o plugin do Kore (`index.js`, na raiz do repositório, é ele já montado)
- `opencode/lara/` — o plugin do OpenCode Desktop oficial
- `chave/` — proteção da chave em site (PHP, Node e Python)

## Ver funcionando numa página

1. Em `exemplo.html`, troque `COLE_SUA_CHAVE_AQUI` pela sua chave do Gemini.
2. Na pasta, rode `python3 -m http.server 8000` e abra `http://localhost:8000/exemplo.html`.

O microfone só funciona em **https** ou em **localhost**.

## Pedir para outra IA integrar

Entregue a pasta e diga: *"Leia INTEGRAR.md e integre a Lara neste sistema, passo a passo. Quero o orbe em (tal lugar), ela é (quem ela é), e deve conseguir (consultar isto, fazer aquilo)."*

## Colocar no seu sistema

```html
<script src="lara.js"></script>
<script src="orbe.js"></script>
<script>
  const lara = new Lara({ chave: 'SUA_CHAVE', persona: 'Você é a Lara, da Oficina do João…' });
  LaraOrbe.flutuar(lara);              // orbe no canto da tela. Ou num lugar seu: new LaraOrbe('#lugar', lara)
  // sem orbe: meuBotao.onclick = () => lara.abrir();
</script>
```

Com React, Vue e parecidos: `import './lara.js'; import './orbe.js'` e use `window.Lara` e `window.LaraOrbe`.

### O orbe

`new LaraOrbe(lugar, lara, opcoes)` ou `LaraOrbe.flutuar(lara, opcoes)`. Clicou, conversa; clicou de novo, encerra.

- `tema`: `giroscopio`, `mercurio` (em 3D), `seda`, `oceano`, `brasa`, `cristal` · `tamanho` em pixels · `cores`: três cores suas, `['#7c5cff', '#ff5ca8', '#38d6ff']` · `rotulo` para leitor de tela
- no flutuante: `lado` (`direita` ou `esquerda`), `legenda` (`true`)
- `orbe.tema('brasa')`, `orbe.pintar(cores)`, `orbe.janela()` (por cima de tudo, no Chrome e no Edge), `orbe.mostrar('falando', 0.7)` (só para ver), `orbe.destruir()`
- `LaraOrbe.temas`: a lista, para montar um seletor

### Opções

- `chave` ou `obterChave` — veja "Proteger a chave"
- `persona` — quem ela é e o que precisa saber · `contexto` — a situação de agora (nome da pessoa, tela aberta) · `saudacao` — primeira frase
- `voz` (padrão `Aoede`), `idioma` (`pt-BR`; vazio acompanha quem fala), `modelo` (`gemini-4-live`)
- `acoes`, `confirmar` — abaixo
- `buscaGoogle`, `microfone: false` (só texto), `microfoneId`, `silencioSeg` (60; 0 = nunca encerra), `maxMin` (20; 0 = sem limite), `podeEncerrar: (pessoa, lara) => true/false` (trava a despedida: sem isto quem decide é a IA)
- `som` — só para programa que não é navegador: `{ tocar(pcm), calar(), tocando() }`. A voz dela chega em `tocar` (PCM 16 bits, 24 kHz, mono); `calar` joga fora o que falta tocar; `tocando` responde se ainda há som. O que o microfone ouve entra por `lara.ouvir()`

### Ações: ela consulta e faz coisas no seu sistema

```js
acoes: {
  consultar_pedido: {
    descricao: 'Consulta a situação de um pedido pelo número.',      // é por aqui que ela decide quando usar
    parametros: { numero: 'Número do pedido' },
    executar: ({ numero }) => fetch('/api/pedidos/' + encodeURIComponent(numero)).then((r) => r.json()),
  },
  cancelar_pedido: {
    descricao: 'Cancela um pedido.',
    parametros: { numero: 'Número do pedido', motivo: { tipo: 'texto', descricao: 'Por quê', opcional: true } },
    confirmar: true,                                                 // só executa se a pessoa autorizar na tela
    executar: ({ numero, motivo }) => cancelar(numero, motivo),
  },
}
```

Tipos: `texto`, `numero`, `inteiro`, `sim_nao`; `opcoes: ['a','b']` limita as respostas. Devolva um objeto; em erro, `{ erro: 'motivo' }`.
As ações usam o login que a pessoa já tem na página. **Quem decide o que ela pode ver ou mudar é o seu servidor**, como em qualquer tela.
`confirmar: async (nome, argumentos, descricao) => true` nas opções troca a janela simples pela sua.

### Comandos e eventos

- `lara.abrir()` (dentro de um clique), `lara.fechar()`, `lara.silenciar()`, `lara.calar()` (corta a fala agora; `calar(true)` também descarta o resto da resposta)
- `lara.ouvir(pcm, { inicio, fim })` — só com a opção `som`: entrega a fala da pessoa (`Int16Array`, 16 kHz, mono) e diz onde ela começa e termina; quando o som dela acabar de tocar, chame `lara.situar()`
- `lara.texto('…')` escreve em vez de falar · `lara.informar('abriu o pedido 9')` ela fica sabendo sem responder · `lara.contar('o relatório ficou pronto')` ela avisa em voz alta
- `contar` e `informar` esperam a vez: nada sai enquanto a pessoa fala, espera resposta ou ela mesma fala. `contar` devolve uma promessa: `true` quando a novidade saiu, `false` se perdeu o sentido. O texto pode ser uma função, chamada só na hora de contar (vazio = não conta mais).
- `lara.contar(texto, { chave: 'pedido-9' })` troca a novidade guardada com a mesma chave pela mais nova; `passageira: true` é a que não precisa voltar se a pessoa interromper · `lara.esquecer('pedido-9')` tira da espera · `lara.segurar(true)` guarda tudo até `lara.segurar(false)`
- `lara.estado`: `parada`, `conectando`, `ouvindo`, `pensando`, `falando` · `lara.nivelMic` e `lara.nivelVoz` de 0 a 1 (para animar) · `lara.conversa` (tudo o que foi dito)
- A pessoa pode falar por cima dela: ela abaixa a voz na hora, para em cerca de meio segundo e avisa com o evento `interrompida`. A novidade que ela não terminou de contar volta depois, uma vez.
- `lara.em('estado' | 'ouvido' | 'falado' | 'turno' | 'interrompida' | 'acao' | 'fim', (dado) => …)`

## Proteger a chave

- **Programa só seu, no seu computador:** `chave: '…'` resolve.
- **Site ou sistema que outras pessoas abrem:** nunca escreva a chave na página, qualquer um consegue copiar. Guarde em `GEMINI_API_KEY` no servidor, ponha o arquivo da pasta `chave/` (PHP, Node ou Python) e use:

```js
obterChave: async () => (await (await fetch('/lara-chave', { method: 'POST' })).json()).chave
```

A página recebe uma chave temporária: serve para uma conversa e vence em 30 minutos. Só entregue a quem está logado e ponha um limite de gasto na conta do Google. Em outra linguagem é um pedido só:

```
POST https://generativelanguage.googleapis.com/v1alpha/auth_tokens
x-goog-api-key: SUA_CHAVE

{ "uses": 1, "newSessionExpireTime": "(agora + 2 min, UTC)", "expireTime": "(agora + 30 min, UTC)" }     → devolva o campo "name"
```

## Aplicativos, programas nativos e erros comuns

Em `INTEGRAR.md`: Electron, Android, iPhone, WebView2 (parte G), programa sem página web (parte H), erros comuns (parte I).

**Não vem no motor:** memória entre conversas, chamar pelo nome com tudo fechado, avatar 3D.

## Autoria e licença

Lara, by **[SeuMestreBR](https://github.com/SeuMestreBR)**. Copyright (c) 2026.

Pode usar, modificar, distribuir e até vender, **desde que mantenha o crédito**:

- o arquivo [LICENSE](LICENSE) e o aviso no começo de cada arquivo continuam lá;
- quem usa o programa consegue ver **"Lara, by SeuMestreBR"**, nos ajustes, no "Sobre", no rodapé ou na loja, com link quando der;
- se você modificou, diga que modificou.

Sem o crédito, não há permissão de uso. *Free to use, credit required: see [LICENSE](LICENSE).*
