# Lara · by SeuMestreBR · https://github.com/SeuMestreBR/lara-motor · Uso livre, com crédito obrigatório: veja LICENSE
"""Chave TEMPORÁRIA para a página (Python). A verdadeira fica só no servidor, em GEMINI_API_KEY.

Flask:   @app.post("/lara-chave")
         @login_required
         def lara_chave(): return {"chave": chave_temporaria()}
Django:  return JsonResponse({"chave": chave_temporaria()})
"""
import datetime, json, os, urllib.request


def chave_temporaria():
    ate = lambda m: (datetime.datetime.now(datetime.timezone.utc) + datetime.timedelta(minutes=m)).strftime("%Y-%m-%dT%H:%M:%SZ")
    pedido = urllib.request.Request(
        os.environ.get("LARA_TESTE", "https://generativelanguage.googleapis.com") + "/v1alpha/auth_tokens",
        json.dumps({"uses": 1, "newSessionExpireTime": ate(2), "expireTime": ate(30)}).encode(),
        {"Content-Type": "application/json", "x-goog-api-key": os.environ["GEMINI_API_KEY"]},
    )
    with urllib.request.urlopen(pedido, timeout=15) as r:
        return json.load(r)["name"]
