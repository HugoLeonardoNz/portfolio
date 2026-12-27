"""Traz para o site os dados mais novos de cada painel, direto do repositório do pipeline.

    python tools/buscar_dados.py

Roda no deploy, antes do build. A cópia versionada em public/dados/ é a reserva: se o
repositório não responder ou o arquivo vier estranho, o painel sobe com a cópia, e o
deploy avisa. Os arquivos de um painel são trocados juntos e saem todos do MESMO commit:
metade nova e metade velha daria gráfico coerente com nada.
"""
from __future__ import annotations

import json
import os
import re
import sys
import urllib.request
from pathlib import Path

DADOS = Path(__file__).resolve().parents[1] / "public" / "dados"
DONO = "HugoLeonardoNz"
LOG = {"observabilidade/run_log.json": "saude.json", "observabilidade/auditoria.json": "auditoria.json"}
PAINEIS = {
    "energia": ("energia-cortada", {"saida/energia.json": "energia.json", "saida/serie.bin": "serie.bin", **LOG}),
    "recompra": ("recompra-ecommerce", {"saida/recompra.json": "recompra.json", **LOG}),
    "anuncio": ("anuncio-incremental", {"saida/anuncio.json": "anuncio.json", "observabilidade/auditoria.json": "auditoria.json"}),
    "empresas": ("vida-das-empresas", {"saida/ouro.json": "ouro.json", "observabilidade/auditoria.json": "auditoria.json"}),
    "banda-larga": ("banda-larga-pipeline", {"saida/banda-larga.json": "banda-larga.json", "saida/malha.bin": "malha.bin", **LOG}),
}


def baixar(url: str) -> bytes:
    req = urllib.request.Request(url, headers={"User-Agent": "buscar-dados"})
    if url.startswith("https://api.github.com/") and os.environ.get("GITHUB_TOKEN"):
        req.add_header("Authorization", f"Bearer {os.environ['GITHUB_TOKEN']}")
    with urllib.request.urlopen(req, timeout=60) as r:
        return r.read()


def forma(v) -> object:
    """Chaves e colunas do JSON, sem os valores: é o contrato que a página espera."""
    return {k: forma(x) for k, x in v.items()} if isinstance(v, dict) else None


def conferir(nome: str, novo: bytes, atual: bytes) -> None:
    if len(novo) < len(atual) * 0.7:
        raise ValueError(f"{nome}: encolheu de {len(atual)} para {len(novo)} bytes")
    if nome.endswith(".bin"):
        if len(novo) % 2:
            raise ValueError(f"{nome}: número ímpar de bytes numa série de 16 bits")
        return
    n, a = json.loads(novo), json.loads(atual)
    if type(n) is not type(a) or not n:
        raise ValueError(f"{nome}: tipo trocado ou vazio")
    if isinstance(n, dict):
        if forma(n) != forma(a):
            raise ValueError(f"{nome}: chaves ou colunas mudaram")
        for tabela, colunas in n.items():
            tamanhos = {len(c) for c in colunas.values() if isinstance(c, list)} if isinstance(colunas, dict) else set()
            if len(tamanhos) > 1:
                raise ValueError(f"{nome}: colunas de tamanhos diferentes em {tabela}")


def atualizar(painel: str) -> str:
    repo, arquivos = PAINEIS[painel]
    commit = json.loads(baixar(f"https://api.github.com/repos/{DONO}/{repo}/commits/main"))["sha"]
    if not re.fullmatch(r"[0-9a-f]{40}", commit):
        raise ValueError("commit inválido")
    novos = {}
    for origem, destino in arquivos.items():
        novos[destino] = baixar(f"https://raw.githubusercontent.com/{DONO}/{repo}/{commit}/{origem}")
        conferir(destino, novos[destino], (DADOS / painel / destino).read_bytes())
    for destino, conteudo in novos.items():
        (DADOS / painel / destino).write_bytes(conteudo)
    return commit[:7]


def main() -> int:
    for painel in PAINEIS:
        try:
            print(f"ok     {painel}: dados do commit {atualizar(painel)}")
        except Exception as e:  # qualquer problema na fonte cai na cópia versionada
            print(f"::warning::{painel}: usando a cópia versionada ({type(e).__name__}: {e})")
    return 0


if __name__ == "__main__":
    sys.exit(main())
