/*! Lara · by SeuMestreBR · https://github.com/SeuMestreBR/lara-motor · Uso livre, com crédito obrigatório: veja LICENSE */
// Chave TEMPORÁRIA para a página (Node). A verdadeira fica só no servidor, em GEMINI_API_KEY.
//   app.post('/lara-chave', exigirLogin, async (req, res) => res.json({ chave: await chaveTemporaria() }));
export async function chaveTemporaria(chave = process.env.GEMINI_API_KEY, google = process.env.LARA_TESTE || 'https://generativelanguage.googleapis.com') {
  const ate = (min) => new Date(Date.now() + min * 60000).toISOString();
  const r = await fetch(`${google}/v1alpha/auth_tokens`, { method: 'POST', signal: AbortSignal.timeout(15000), headers: { 'Content-Type': 'application/json', 'x-goog-api-key': chave }, body: JSON.stringify({ uses: 1, newSessionExpireTime: ate(2), expireTime: ate(30) }) });
  const d = await r.json().catch(() => ({}));
  if (!d.name) throw new Error('O Google não liberou a chave temporária.');
  return d.name;
}
