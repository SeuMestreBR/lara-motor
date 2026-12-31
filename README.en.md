# Lara — talk to your program and she gets it done

**by [SeuMestreBR](https://github.com/SeuMestreBR)** · [Português](README.md)

[![Downloads](https://img.shields.io/github/downloads/SeuMestreBR/lara-motor/total?label=downloads&color=6a4dff)](https://github.com/SeuMestreBR/lara-motor/releases) [![Version](https://img.shields.io/github/v/release/SeuMestreBR/lara-motor?label=version&color=35a48a)](NOVIDADES.md)

A real-time voice assistant with an animated orb that floats over the window. You speak; she writes the request in the chat, tells you how it is going and lets you know when it is done.

![Demo: a person asks for a contact page by voice, Lara sends it to the chat, narrates the steps and says it is finished](imagens/como-funciona.gif)

*Recorded in the Kore window, in Portuguese, with sample answers.*

You can use her in three places:

- **[Kore Desktop](#install-in-kore)**: paste an address into the plugin store
- **[Official OpenCode Desktop](#use-it-in-opencode-desktop-the-official-one)**: copy a folder (that plugin is still in Portuguese only)
- **[Any system or website](#put-it-in-your-own-system)**: two files, no server and no library

## Install in Kore

Some Kore buttons are in Portuguese in every language. They are written here exactly as they appear, with the meaning next to them.

**1. Create your Gemini key.** Go to [aistudio.google.com](https://aistudio.google.com), click **Get API key** and copy it. Google is the one that charges for the conversation, on your account: set a spending limit there.

**2. Open the plugin store.** In Kore: **Settings → Loja de plugins** (plugin store).

**3. Paste the address** into **Instalar via repositório** (install from repository) and click **Instalar** (install):

```
https://github.com/SeuMestreBR/lara-motor/releases/latest/download/lara-motor.zip
```

![Kore plugin store with the address pasted into the "Instalar via repositório" field](imagens/loja.jpg)

**4. Click the orb** that appears in the corner of the window. The first time, the settings open: paste the key, write what she should call you, pick the model, voice and look, and click **Save**.

![Lara's settings in Kore, in English: language, Gemini key, Gemini Live model, name and behaviour](imagens/ajustes-en.jpg)

**5. Close the settings, click the orb and speak.** If the computer asks about the microphone, allow it.

## Language

Lara speaks **English** and **Portuguese**. Buttons, captions, voice and the way she understands you all change together.

A new installation follows the language Kore is in. To choose it yourself, open the settings (the **⋯** button under the orb) and use the first option, **Language** (*Idioma*). It changes right away; if a conversation is open, it ends, and one click on the orb starts it again.

If you already had a version older than 1.5.0, she stays in Portuguese until you switch.

## How to use it

Speak normally, with a chat of your project open:

- *"Create a contact page and add it to the menu"*: she sends it to the chat and tells you the steps
- *"How is it going?"* · *"Stop"* · *"Stay quiet until it's done"*
- If Kore calls helpers (subagents), she follows what they do too. While Kore is working she does not go silent, unless you ask her to
- *"Open a new session and create the contact page"*: the new one starts with the request, and the previous one carries on with what it was doing
- *"Open a new chat"* · *"Go back to that chat about the website"*
- *"Just plan it first"* · *"Go ahead and do it"*
- *"Open the plugins tab"* · *"Open the models"* · *"Go back to the chat"*: she opens the Kore screen; changing what is on it is up to you

**You can interrupt.** Speak over her in a normal voice: she stops and listens. While you speak, Kore's progress waits; she deals with what you asked first and then gives you the news, already up to date.

**You choose the name.** In the settings, under **Her name (or his)**, write Lara, Richard or anything else. For a man, pick a male voice too. The *Mercury, man* look goes well with it.

**Your way.** In the settings, under **How she should behave**, write your own rules: tone, how to address you, what to do and what to avoid. They apply right away and are kept.

**Always on.** After you click the orb she stays on until you tell her to stop. If you speak, she stops, listens, answers, and only then tells you what was waiting.

**What it costs.** With Google's free key, nothing, within its limits. With a paid key, Google charges for the time she listens and for everything she says, so talking non-stop costs more. To spend less: *She gives occasional updates* or *She stays quiet and tells you when it's done*, in the settings, or standby. Prices: [ai.google.dev/gemini-api/docs/pricing](https://ai.google.dev/gemini-api/docs/pricing)

**Standby.** Say *"go on standby"*: she confirms and turns the microphone off, just like clicking the orb. Kore keeps working, but on standby she neither listens nor tells you anything. To come back, click the orb.

When Kore asks a question, she reads it to you and takes your answer back. **She never approves permission requests**: that is still you, on the screen.

Clicking the orb while she speaks makes her go quiet; when she is silent, it ends the conversation. Drag it to move it. Under the orb: microphone, dictation, transcript (if on), settings and end.

## Dictation

The pencil under the orb turns your speech into text in the Kore box. Click, speak, click again. **Nothing is sent by itself**: you check it and send it.

In the settings you choose *word for word*, *tidies the text* (removes "um…", repetitions and mid-sentence corrections) or *off*. Each dictation can last up to 10 minutes. While you dictate, Lara does not listen. The audio goes to Google, using your key.

## Transcript

Keeps the whole conversation with Lara, to read again, copy, save to a file or delete. **It is off by default**: turn it on in the settings, under **Text**. It stays on your computer only, and the oldest conversations go when it fills up.

The captions above the orb can be turned on and off there too.

## Looks

**Gyroscope**, **Mercury, woman** and **Mercury, man** are in 3D. Mercury is living metal: it changes shape by itself and, when speaking, turns into a face, a woman's or a man's. The others are Silk, Ocean, Ember and Crystal, which are lighter.

> ⚠️ **Both Mercury looks are very demanding on the graphics card.** They are the heaviest of all. On a simple computer, without a dedicated graphics card or on battery, prefer Gyroscope or, lighter still, the other four. If it stutters or runs hot, change it in the settings, *Look*.

![The orbs: Gyroscope, Mercury with spikes, Mercury woman, Mercury man, Silk, Ocean, Ember and Crystal](imagens/orbes.jpg)

## Update and remove

Your version is shown at the end of the settings. Kore does not update plugins by itself: when a new version comes out, Lara puts a green dot on the settings button and tells you by voice, once, while you are talking (you can turn this off). Say *"update yourself"* or click **Update now** in the settings: she opens the store with the address filled in, and you click **Verifiquei, instalar** (I checked it, install). Ask *"are you up to date?"* and she checks on the spot. If the Kore service is stopped, she tries to start it; if that fails, click **Conectar serviço** (connect service) in the store. You can also install again, on top, from the same address. Your key, settings and transcripts are kept. What changed in each version: [NOVIDADES.md](NOVIDADES.md), with a summary in English from 1.5.0 on.

**Turn off or remove:** Loja de plugins → **Plugins instalados** (installed plugins).

**Your key and transcripts** stay on your computer only, in Kore's data. Other plugins installed in it can read them too, so install only plugins you trust.

**Something went wrong?**

- *The orb did not appear:* check in **Plugins instalados** that Lara is active and click **Recarregar plugins** (reload plugins).
- *She speaks but does not hear you:* in the settings, under **Microphone**, click **Test the microphone** and speak. If the bar does not move, pick another one from the list. If none works, in Windows, **Settings → Privacy → Microphone** must be allowed for desktop apps.
- *She says the key is not valid:* copy it again from the Google site, with no space at the start or the end.

<!-- pix -->
## Help improve Lara Live

Lara is free and will stay free. If she helps you, chip in whatever you like. It is voluntary: nothing changes in how it works.

**From anywhere:** [donate with PayPal](https://www.paypal.com/donate/?business=jogosvip%40hotmail.com&item_name=Lara%20Live&currency_code=USD), in US dollars.

**From Brazil, with Pix:** scan the code with your bank app and enter the amount.

<img src="imagens/pix.png" width="230" alt="Pix QR code to support Lara">

On your phone, use **Pix copia e cola** with this code:

```
00020126580014br.gov.bcb.pix01368b645c56-f78e-486d-8e33-666a9e61ecb25204000053039865802BR5911SeuMestreBR6006BRASIL62070503***63043AE8
```

The Pix goes to **SeuMestreBR**. When you confirm, the bank shows the account holder's name.
<!-- /pix -->

## Use it in OpenCode Desktop (the official one)

Nothing to compile. The orb sits over the OpenCode window, you speak and she runs it. This plugin is in Portuguese only for now.

1. Close OpenCode and copy the `opencode/lara` folder to `C:\Users\YOUR_USER\.config\opencode\plugins\` (create the `plugins` folder if it does not exist; if there is an old `lara` there, delete it first). `lara.js` and `orbe.js` must be inside `lara` too; in this repository they already are.
2. Open OpenCode in a project and click **Enable** when it asks about Lara.
3. Click the orb, paste the Gemini key into the screen that opens beside it, choose the model, voice and look, and save (**Guardar**).
4. Click the orb again and speak. She sends the request to the chat, tells you how it is going and lets you know when it is done.

Details: `INTEGRAR.md`, part F (in Portuguese).

## What is in here

- `lara.js` — the engine: listens, speaks, can be interrupted, runs actions, comes back by itself if the connection drops
- `orbe.js` — the visual: seven orbs that react to the voice
- `idiomas/` — the languages: `en.js` is English; to add another one, copy it and translate
- `exemplo.html` — a complete, simple page to copy
- `INTEGRAR.md` — **step by step for another AI to put it into any system** (in Portuguese; AIs read it just fine)
- `kore/` — the Kore plugin (`index.js`, at the root of the repository, is the same thing already assembled)
- `opencode/lara/` — the plugin for the official OpenCode Desktop
- `chave/` — protects the key on a website (PHP, Node and Python)

## See it working on a page

1. In `exemplo.html`, replace `COLE_SUA_CHAVE_AQUI` with your Gemini key.
2. In the folder, run `python3 -m http.server 8000` and open `http://localhost:8000/exemplo.html`.

The microphone only works on **https** or **localhost**.

## Ask another AI to integrate it

Hand over the folder and say: *"Read INTEGRAR.md and integrate Lara into this system, step by step. I want the orb in (this place), she is (who she is), and she must be able to (look this up, do that)."*

## Put it in your own system

```html
<script src="lara.js"></script>
<script src="orbe.js"></script>
<script>
  const lara = new Lara({ chave: 'YOUR_KEY', idioma: 'en-US', persona: 'You are Lara, from John\'s Garage…' });
  LaraOrbe.flutuar(lara);              // orb in the corner of the screen. Or in a place of yours: new LaraOrbe('#place', lara)
  // without the orb: myButton.onclick = () => lara.abrir();
</script>
```

For the engine's own messages and instructions in English as well, load the languages **before** `lara.js` and choose one:

```html
<script src="idiomas/idioma.js"></script>
<script src="idiomas/en.js"></script>
<script>laraIdioma.usar('en');</script>
```

With React, Vue and the like: `import './lara.js'; import './orbe.js'` and use `window.Lara` and `window.LaraOrbe`. Names in the code are in Portuguese; each one is explained below.

### The orb

`new LaraOrbe(place, lara, options)` or `LaraOrbe.flutuar(lara, options)` (floating). Click to talk; click again to end.

- `tema` (look): `giroscopio`, `mercurio` (in 3D), `seda`, `oceano`, `brasa`, `cristal` · `tamanho`: size in pixels · `cores`: three colours of yours, `['#7c5cff', '#ff5ca8', '#38d6ff']` · `rotulo`: label for screen readers
- floating only: `lado` (side: `direita` right or `esquerda` left), `legenda` (captions, `true`)
- `orbe.tema('brasa')`, `orbe.pintar(colours)`, `orbe.janela()` (on top of everything, in Chrome and Edge), `orbe.mostrar('falando', 0.7)` (preview only), `orbe.destruir()`
- `LaraOrbe.temas`: the list, to build a picker

### Options

- `chave` (key) or `obterChave` (get key) — see "Protect the key"
- `persona` — who she is and what she needs to know · `contexto` — the current situation (person's name, open screen) · `saudacao` — first sentence
- `voz` (voice, default `Aoede`), `idioma` (language, default `pt-BR`; use `en-US` for English; empty follows whoever is speaking), `modelo` (`gemini-4-live`)
- `acoes` (actions), `confirmar` (confirm) — below
- `buscaGoogle` (Google search), `microfone: false` (text only), `microfoneId`, `silencioSeg` (seconds of silence, 60; 0 = never ends), `maxMin` (20; 0 = no limit), `podeEncerrar: (person, lara) => true/false` (guards the goodbye: without it, the AI decides)
- `som` (sound) — only for programs that are not a browser: `{ tocar(pcm), calar(), tocando() }`. Her voice arrives in `tocar` (16-bit PCM, 24 kHz, mono); `calar` throws away what is left to play; `tocando` says whether there is still sound. What the microphone hears goes in through `lara.ouvir()`

### Actions: she looks things up and does things in your system

```js
acoes: {
  look_up_order: {
    descricao: 'Looks up the status of an order by its number.',     // this is how she decides when to use it
    parametros: { number: 'Order number' },
    executar: ({ number }) => fetch('/api/orders/' + encodeURIComponent(number)).then((r) => r.json()),
  },
  cancel_order: {
    descricao: 'Cancels an order.',
    parametros: { number: 'Order number', reason: { tipo: 'texto', descricao: 'Why', opcional: true } },
    confirmar: true,                                                 // only runs if the person allows it on the screen
    executar: ({ number, reason }) => cancel(number, reason),
  },
}
```

Types: `texto` (text), `numero` (number), `inteiro` (integer), `sim_nao` (yes/no); `opcoes: ['a','b']` limits the answers. Return an object; on error, `{ erro: 'reason' }`.
Actions use the login the person already has on the page. **What they may see or change is decided by your server**, as on any screen.
`confirmar: async (name, args, description) => true` in the options replaces the simple window with yours.

### Commands and events

- `lara.abrir()` starts (inside a click), `lara.fechar()` ends, `lara.silenciar()` mutes, `lara.calar()` cuts her speech now (`calar(true)` also discards the rest of the answer)
- `lara.ouvir(pcm, { inicio, fim })` — only with the `som` option: delivers the person's speech (`Int16Array`, 16 kHz, mono) and says where it starts and ends; when her sound finishes playing, call `lara.situar()`
- `lara.texto('…')` writes instead of speaking · `lara.informar('opened order 9')` she knows without answering · `lara.contar('the report is ready')` she says it out loud
- `contar` and `informar` wait their turn: nothing goes out while the person speaks, waits for an answer or she is speaking. `contar` returns a promise: `true` when the news went out, `false` if it no longer made sense. The text can be a function, called only when it is time to tell (empty = nothing to tell any more).
- `lara.contar(text, { chave: 'order-9' })` replaces the stored news with the same key by the latest; `passageira: true` is news that need not come back if the person interrupts · `lara.esquecer('order-9')` removes it from the queue · `lara.segurar(true)` holds everything until `lara.segurar(false)`
- `lara.estado` (state): `parada` stopped, `conectando` connecting, `ouvindo` listening, `pensando` thinking, `falando` speaking · `lara.nivelMic` and `lara.nivelVoz` from 0 to 1 (for animation) · `lara.conversa` (everything that was said)
- The person can speak over her: she lowers her voice at once, stops in about half a second and fires the `interrompida` event. News she did not finish comes back later, once.
- `lara.em('estado' | 'ouvido' | 'falado' | 'turno' | 'interrompida' | 'acao' | 'fim', (data) => …)` listens to events: state, heard, spoken, turn, interrupted, action, end

## Protect the key

- **A program that is only yours, on your computer:** `chave: '…'` is enough.
- **A website or system that other people open:** never write the key in the page, anyone can copy it. Keep it in `GEMINI_API_KEY` on the server, add the file from the `chave/` folder (PHP, Node or Python) and use:

```js
obterChave: async () => (await (await fetch('/lara-chave', { method: 'POST' })).json()).chave
```

The page receives a temporary key: it works for one conversation and expires in 30 minutes. Hand it only to people who are logged in, and set a spending limit on the Google account. In another language it is a single request:

```
POST https://generativelanguage.googleapis.com/v1alpha/auth_tokens
x-goog-api-key: YOUR_KEY

{ "uses": 1, "newSessionExpireTime": "(now + 2 min, UTC)", "expireTime": "(now + 30 min, UTC)" }     → return the "name" field
```

## Apps, native programs and common errors

In `INTEGRAR.md` (in Portuguese): Electron, Android, iPhone, WebView2 (part G), programs without a web page (part H), common errors (part I).

**Not included in the engine:** memory between conversations, calling her by name with everything closed, 3D avatar.

## Credit and licence

Lara, by **[SeuMestreBR](https://github.com/SeuMestreBR)**. Copyright (c) 2026.

You may use, modify, distribute and even sell it, **as long as you keep the credit**:

- the [LICENSE](LICENSE) file and the notice at the top of each file stay there;
- people who use the program can see **"Lara, by SeuMestreBR"**, in the settings, in "About", in the footer or in the store, with a link when possible;
- if you modified it, say so.

Without the credit, there is no permission to use it.
