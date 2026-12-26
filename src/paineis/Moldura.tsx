import { ArrowLeft, ArrowUpRight } from "lucide-react";
import type { ReactNode } from "react";
import { GitHubMark } from "../components/ui/Marcas";
import { Marca } from "../components/ui/Marca";

/** Topo e rodapé comuns às páginas de painel. */
export function Moldura({ repo, carga, children }: { repo: string; carga: "carregando" | "erro" | "pronto"; children: ReactNode }) {
  return (
    <div className="painel">
      <div className="painel-barra caixa">
        <a href="/#projetos" className="painel-volta"><ArrowLeft size={16} aria-hidden /> Hugo Nazário</a>
        <a href={repo} target="_blank" rel="noopener noreferrer" className="link-sub"><GitHubMark size={15} /> Código <ArrowUpRight size={14} aria-hidden /></a>
      </div>
      {carga === "carregando" && <p className="caixa painel-espera" role="status">Carregando os dados…</p>}
      {carga === "erro" && <p className="caixa painel-espera" role="alert">Os dados não carregaram. Recarregue a página; se continuar, o código e os números estão no repositório.</p>}
      {children}
      <footer className="rodape"><div className="caixa rodape-in">
        <a href="/" className="rodape-marca"><Marca size={22} semCirculo /> Hugo Nazário</a>
        <a href="/#contato" className="link-sub">Vamos conversar</a>
      </div></footer>
    </div>
  );
}

export function Secao({ titulo, nota, children }: { titulo: string; nota?: ReactNode; children: ReactNode }) {
  return (
    <section className="caixa painel-secao">
      <h2>{titulo}</h2>
      {nota && <p className="painel-secao-nota">{nota}</p>}
      {children}
    </section>
  );
}

/** O fecho do painel: o que alguém faria na segunda-feira com o que acabou de ler. */
export function Decisoes({ itens }: { itens: { faca: string; porque: ReactNode }[] }) {
  return (
    <Secao titulo="O que fazer com isso">
      <ol className="decisoes">{itens.map((x) => <li key={x.faca}><h3>{x.faca}</h3><p>{x.porque}</p></li>)}</ol>
    </Secao>
  );
}

export interface Auditado { feita_em: string; conferencias: number; bateram: number }
/** Resultado de `auditoria.py`, que refaz os números sem usar o pipeline. */
export function Auditado({ a, repo }: { a: Auditado; repo: string }) {
  return (
    <p className="auditado">
      <b>{a.bateram} de {a.conferencias} conferências bateram.</b> Um segundo programa refaz os números desta página a partir do dado bruto, sem usar o pipeline.{" "}
      <a href={`${repo}/blob/main/auditoria.py`} target="_blank" rel="noopener noreferrer">Ver como</a>
    </p>
  );
}
