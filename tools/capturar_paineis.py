"""Fotografa os painéis do site para as miniaturas dos cartões.

    npm run build && python tools/capturar_paineis.py

Sai do mesmo build que vai ao ar: a miniatura não envelhece em relação à página.
"""
from __future__ import annotations

import functools
import http.server
import threading
from pathlib import Path

from playwright.sync_api import sync_playwright

RAIZ = Path(__file__).resolve().parents[1]
# Seções fotografadas, pela posição do h2 na página. -1 é o topo.
# A primeira é a que o cartão mostra: sempre um gráfico, porque o título já está ao lado.
TELAS = {"empresas": [1, 0, 2, -1], "anuncio": [0, 2, 1, -1], "energia": [1, 0, 4, -1], "recompra": [1, 0, 3, -1], "banda-larga": [0, 1, 2, -1]}


class Quieto(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass


def main() -> None:
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Quieto, directory=str(RAIZ / "dist")))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    with sync_playwright() as p:
        nav = p.chromium.launch(channel="chrome")
        pg = nav.new_page(viewport={"width": 1360, "height": 765}, reduced_motion="reduce")
        for painel, secoes in TELAS.items():
            pasta = RAIZ / "public" / "telas" / painel
            pasta.mkdir(parents=True, exist_ok=True)
            pg.goto(f"http://127.0.0.1:{srv.server_port}/{painel}/", wait_until="networkidle")
            pg.wait_for_selector(".manchete-valor")
            for i, s in enumerate(secoes, 1):
                pg.evaluate("(s) => { const y = s < 0 ? 60 : document.querySelectorAll('main h2')[s].getBoundingClientRect().top + scrollY - (document.querySelector('.filtros')?.offsetHeight ?? 0) - 40; scrollTo(0, y); }", s)
                pg.wait_for_timeout(250)
                pg.screenshot(path=str(pasta / f"{i:02d}.png"))
            print(painel, len(secoes))
        nav.close()
    srv.shutdown()


if __name__ == "__main__":
    main()
