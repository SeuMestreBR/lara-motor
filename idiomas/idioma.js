/*! Lara · by SeuMestreBR · https://github.com/SeuMestreBR/lara-motor · Uso livre, com crédito obrigatório: veja LICENSE */
// IDIOMA: o português está escrito no próprio código, em t`…`; cada outro idioma é um arquivo nesta pasta, com a frase em português e a tradução.
// Idioma novo: copie en.js, troque as traduções e rode "node teste/idiomas.mjs", que acusa o que faltar. Frase sem tradução aparece em português.
(() => {
  'use strict';
  const idiomas = { pt: { nome: 'Português', local: 'pt-BR', textos: {} } }; let id = 'pt';
  globalThis.laraIdioma = {
    juntar: (qual, dados) => { idiomas[qual] = dados; },
    usar: (qual) => { id = Object.hasOwn(idiomas, qual) ? qual : 'pt'; },
    get atual() { return id; }, get lista() { return Object.entries(idiomas).map(([k, v]) => [k, v.nome]); },
    /** pt-BR, en-US…: para datas e para a voz. */
    get local() { return idiomas[id].local; },
    /** O idioma da lista mais perto do que o programa usa ("en-GB" → "en"). Nenhum: inglês. */
    perto: (tag) => { const k = String(tag || 'pt').toLowerCase().split('-')[0]; return Object.hasOwn(idiomas, k) ? k : 'en'; },
    /** t`Saiu a versão ${v}.` procura "Saiu a versão {}." Na tradução, {} segue a ordem do português; {0}, {1}… mudam a ordem. */
    t: (s, ...v) => { const chave = typeof s === 'string' ? s : s.join('{}'), d = idiomas[id].textos, x = Object.hasOwn(d, chave) ? d[chave] : chave; let n = 0; return typeof s === 'string' ? x : x.replace(/\{(\d*)\}/g, (_, k) => String(v[k === '' ? n++ : +k])); },
  };
})();
