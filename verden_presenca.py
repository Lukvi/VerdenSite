import json, time, urllib.request
from datetime import datetime
from pathlib import Path
import sys

from pypresence import Presence

APP_ID = "1580787282368008406"
LOGO = "https://raw.githubusercontent.com/Lukvi/VerdenSite/HEAD/logo.png"
SUPABASE = "https://kwyejeaxhwjdqqxobjjp.supabase.co"
CHAVE = "sb_publishable_kBjG_lSsLgAOtmxSgJiNBw__lIoqPla"   # chave pública, a mesma do site

pasta = Path(sys.executable if getattr(sys, "frozen", False) else __file__).parent
arquivo = pasta / "verden_codigo.txt"


def buscar(codigo):
    req = urllib.request.Request(f"{SUPABASE}/rest/v1/rpc/presenca_atual",
                                 data=json.dumps({"codigo": codigo}).encode(),
                                 headers={"apikey": CHAVE, "Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=15) as r:
        return json.load(r)


def montar(d):
    hp = f" · ❤️ {d['hp_atual']}/{d['hp_total']}" if d.get("hp_total") is not None else ""
    ficha = [d.get("raca"), d.get("classe"), f"Nível {d['nivel']}" if d.get("nivel") else None]
    a = {"details": f"{d['nome']}{hp}"[:128], "large_image": LOGO,
         "large_text": "Verden RPG"}
    if d.get("local"):
        a["state"] = f"📍 #{d['local']}"[:128]
    if str(d.get("avatar") or "").startswith("https://") and len(d["avatar"]) <= 256:
        a["small_image"] = d["avatar"]
        a["small_text"] = (" · ".join(x for x in ficha if x) or d["nome"])[:128].ljust(2)
    elif any(ficha):
        a["large_text"] = " · ".join(x for x in ficha if x)[:128]
    if d.get("inicio"):
        a["start"] = int(datetime.fromisoformat(d["inicio"]).timestamp())
    return a


codigo = arquivo.read_text().strip() if arquivo.exists() else input("Cole o código do site: ").strip()
arquivo.write_text(codigo)
rpc = None
anterior = {}
print("Verden RPG ligado. Deixe esta janela aberta.")
while True:
    try:
        d = buscar(codigo)
        if d and d.get("erro"):
            arquivo.unlink(missing_ok=True)
            input("Código inválido. Gere outro no site e abra o programa de novo.")
            break
        if rpc is None:
            rpc = Presence(APP_ID)
            rpc.connect()
        atual = montar(d) if d else None
        rpc.update(**atual) if atual else rpc.clear()
        if atual != anterior:
            anterior = atual
            print(datetime.now().strftime("%H:%M:%S"), "atualizado:",
                  f"{atual['details']} {atual.get('state', '')}" if atual else "nada para mostrar")
    except Exception as e:
        print("Tentando de novo:", e)
        rpc = None
    time.sleep(15)
