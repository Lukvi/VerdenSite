import ctypes, hashlib, json, logging, os, re, shutil, subprocess, sys, threading, urllib.request, winreg
import tkinter
from logging.handlers import RotatingFileHandler
from tkinter import messagebox, simpledialog
from datetime import datetime
from pathlib import Path

import pystray
from PIL import Image
from pypresence import Presence

VERSAO = 0   # o GitHub troca pelo número da versão
APP_ID = "1580787282368008406"
REPO = "Lukvi/VerdenSite"
LOGO = f"https://raw.githubusercontent.com/{REPO}/HEAD/logo.png"
SUPABASE = "https://kwyejeaxhwjdqqxobjjp.supabase.co"
CHAVE = "sb_publishable_kBjG_lSsLgAOtmxSgJiNBw__lIoqPla"   # chave pública, a mesma do site

PASTA = Path(os.environ["APPDATA"]) / "VerdenRPG"
EXE = PASTA / "VerdenPresenca.exe"
CODIGO = PASTA / "codigo.txt"
LOG = PASTA / "registro.txt"
RUN = r"Software\Microsoft\Windows\CurrentVersion\Run"
parar, pausado, reabrir = threading.Event(), threading.Event(), threading.Event()


LIMPO = {"PYINSTALLER_RESET_ENVIRONMENT": "1"}


def abrir(caminho, *args):
    subprocess.Popen([str(caminho), *args], env={**os.environ, **LIMPO})


def instalar():
    """Na primeira vez, copia o programa para uma pasta fixa e continua de lá."""
    PASTA.mkdir(exist_ok=True)
    if not getattr(sys, "frozen", False) or Path(sys.executable) == EXE:
        return
    antigo = Path(sys.executable).parent / "verden_codigo.txt"
    if antigo.exists() and not CODIGO.exists():
        shutil.copy(antigo, CODIGO)
    try:
        shutil.copy(sys.executable, EXE)
    except OSError:
        pass   # já está aberto
    abrir(EXE, *sys.argv[1:])
    sys.exit()


def atualizar():
    """Se houver versão nova no GitHub, troca o próprio arquivo."""
    if not VERSAO or Path(sys.executable) != EXE:
        return False
    try:
        with urllib.request.urlopen(f"https://api.github.com/repos/{REPO}/releases/latest", timeout=15) as r:
            rel = json.load(r)
        if not rel["tag_name"].startswith("presenca-") or int(rel["tag_name"].split("-")[1]) <= VERSAO:
            return False
        arq = rel["assets"][0]
        novo, velho = PASTA / "VerdenPresenca-novo.exe", EXE.with_suffix(".old")
        urllib.request.urlretrieve(arq["browser_download_url"], novo)
        if arq.get("digest") != "sha256:" + hashlib.sha256(novo.read_bytes()).hexdigest():
            logging.warning("Atualização descartada: arquivo não confere")
            return False
        # só troca se a versão nova conseguir abrir
        subprocess.run([str(novo), "--teste"], env={**os.environ, **LIMPO}, timeout=90, check=True)
        velho.unlink(missing_ok=True)
        EXE.rename(velho)
        try:
            novo.rename(EXE)
        except OSError:
            velho.rename(EXE)
            raise
        return True
    except Exception:
        logging.exception("Falha ao atualizar")
        return False


def registrar_link():
    """Faz o botão "Conectar programa" do site abrir este programa."""
    if not getattr(sys, "frozen", False):
        return
    with winreg.CreateKey(winreg.HKEY_CURRENT_USER, r"Software\Classes\verdenrpg") as k:
        winreg.SetValueEx(k, "", 0, winreg.REG_SZ, "URL:Verden RPG")
        winreg.SetValueEx(k, "URL Protocol", 0, winreg.REG_SZ, "")
        with winreg.CreateKey(k, r"shell\open\command") as cmd:
            winreg.SetValueEx(cmd, "", 0, winreg.REG_SZ, f'"{EXE}" "%1"')


def receber_link():
    m = re.fullmatch(r"verdenrpg://conectar/([0-9a-f]{32})/?", sys.argv[1] if len(sys.argv) > 1 else "")
    if not m:
        return
    janela = tkinter.Tk()
    janela.withdraw()
    if messagebox.askyesno("Verden RPG", "Conectar o programa à conta do site que você acabou de usar?", parent=janela):
        CODIGO.write_text(m[1])   # o programa já aberto lê o arquivo a cada volta
    janela.destroy()


def buscar(codigo):
    req = urllib.request.Request(f"{SUPABASE}/rest/v1/rpc/presenca_atual",
                                 data=json.dumps({"codigo": codigo}).encode(),
                                 headers={"apikey": CHAVE, "Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=15) as r:
        return json.load(r)


def montar(d):
    hp = f" · ❤️ {d['hp_atual']}/{d['hp_total']}" if d.get("hp_total") is not None else ""
    ficha = " · ".join(x for x in (d.get("raca"), d.get("classe"),
                                   f"Nível {d['nivel']}" if d.get("nivel") else None) if x)
    a = {"details": f"{d['nome']}{hp}"[:128], "large_image": LOGO, "large_text": "Verden RPG"}
    if d.get("local"):
        a["state"] = f"📍 #{d['local']}"[:128]
    if str(d.get("avatar") or "").startswith("https://") and len(d["avatar"]) <= 256:
        a["small_image"], a["small_text"] = d["avatar"], (ficha or d["nome"])[:128].ljust(2)
    elif ficha:
        a["large_text"] = ficha[:128]
    if d.get("inicio"):
        a["start"] = int(datetime.fromisoformat(d["inicio"]).timestamp())
    return a


def pedir_codigo():
    janela = tkinter.Tk()
    janela.withdraw()
    texto = simpledialog.askstring("Verden RPG", "Cole o código gerado no site:", parent=janela)
    janela.destroy()
    return (texto or "").strip()


def trabalhar(icone):
    icone.visible = True
    rpc, voltas, estado = None, 0, None
    while not parar.is_set():
        try:
            if voltas % 240 == 0 and atualizar():   # ao abrir e a cada hora
                reabrir.set()
                break
            voltas += 1
            d = None if pausado.is_set() else buscar(CODIGO.read_text().strip())
            if d and d.get("erro"):
                CODIGO.unlink()
                reabrir.set()
                break
            if rpc is None:
                rpc = Presence(APP_ID)
                rpc.connect()
            rpc.update(**montar(d)) if d else rpc.clear()
            icone.title = "Verden RPG: pausado" if pausado.is_set() else "Verden RPG: conectado"
        except Exception as e:
            rpc = None
            icone.title = "Verden RPG: tentando conectar"
            if str(e) != estado:
                logging.warning("Erro: %r", e)
        novo_estado = icone.title
        if "tentando" not in novo_estado and novo_estado != estado:
            logging.info(novo_estado)
        estado = novo_estado
        parar.wait(15)
    try:
        rpc.clear()
        rpc.close()
    except Exception:
        pass
    icone.stop()


def inicia_com_windows(_=None):
    try:
        with winreg.OpenKey(winreg.HKEY_CURRENT_USER, RUN) as k:
            winreg.QueryValueEx(k, "VerdenRPG")
        return True
    except OSError:
        return False


def alternar_inicio():
    ligado = inicia_com_windows()
    with winreg.OpenKey(winreg.HKEY_CURRENT_USER, RUN, 0, winreg.KEY_SET_VALUE) as k:
        if ligado:
            winreg.DeleteValue(k, "VerdenRPG")
        else:
            winreg.SetValueEx(k, "VerdenRPG", 0, winreg.REG_SZ, f'"{EXE}"')


def trocar_codigo():
    CODIGO.unlink(missing_ok=True)
    reabrir.set()
    parar.set()


def main():
    if "--teste" in sys.argv:
        Image.open(Path(getattr(sys, "_MEIPASS", Path(__file__).parent)) / "logo.png").load()
        montar({"nome": "Teste"})
        return
    instalar()
    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(message)s",
                        handlers=[RotatingFileHandler(LOG, maxBytes=200_000, backupCount=1, encoding="utf-8")])
    registrar_link()
    receber_link()
    trava = ctypes.windll.kernel32.CreateMutexW(None, False, "VerdenPresenca")
    if ctypes.windll.kernel32.GetLastError() == 183:   # já está aberto
        return
    if not CODIGO.exists():
        codigo = pedir_codigo()
        if not codigo:
            return
        CODIGO.write_text(codigo)
    imagem = Image.open(Path(getattr(sys, "_MEIPASS", Path(__file__).parent)) / "logo.png")
    item = pystray.MenuItem
    pystray.Icon("verden", imagem, "Verden RPG", pystray.Menu(
        item("Pausar", lambda: pausado.clear() if pausado.is_set() else pausado.set(),
             checked=lambda _: pausado.is_set()),
        item("Abrir junto com o Windows", alternar_inicio, checked=inicia_com_windows),
        item("Trocar código", trocar_codigo),
        item("Ver registro", lambda: os.startfile(LOG)),
        item("Sair", lambda: parar.set()),
    )).run(setup=trabalhar)
    ctypes.windll.kernel32.CloseHandle(trava)
    if reabrir.is_set():
        abrir(EXE if getattr(sys, "frozen", False) else sys.executable)


main()
