import { ArrowRight, ArrowUpRight } from "lucide-react";
import { PROJECTS, type Project } from "../data/projects";
import { SectionHead } from "./ui/SectionHead";
import { Telas } from "./ui/Telas";
import { GitHubMark } from "./ui/Marcas";

/**
 * Projetos. A passagem densa do site e a razão de o visitante estar aqui.
 *
 * O primeiro ocupa a largura inteira; os outros vão em duas colunas. A prova
 * (telas do painel ou manchete) vem antes do texto, e a procedência do dado
 * anda colada ao título: marcador vazado para dado sintético, cheio para
 * observado. A ordem é editorial e vem de `data/projects.ts`.
 */
function procedencia(dado: string) {
  return dado.startsWith("Sintético") ? "sintetico" : "observado";
}

function Prova({ p }: { p: Project }) {
  if (p.telas) return <Telas slug={p.telas.slug} total={p.telas.total} alt={p.title} />;
  if (p.destaque) {
    return (
      <div className="proj-destaque">
        <span className="proj-destaque-valor">{p.destaque.valor}</span>
        <span className="proj-destaque-rotulo">{p.destaque.rotulo}</span>
      </div>
    );
  }
  return null;
}

export function Projects() {
  return (
    <section id="projetos" className="secao">
      <div className="caixa">
        <SectionHead
         
          titulo="Projetos"
          nota="Cada um responde a uma pergunta, com o código aberto e a origem do dado declarada."
        />

        <ol className="proj-lista">
          {PROJECTS.map((p) => (
            <li key={p.id} className="proj hl-revela">
              <div className="proj-texto">
                <div className="proj-topo">
                  <span className={`proj-dado mono dado-${procedencia(p.dado)}`}>
                    <i aria-hidden />{p.dado}
                  </span>
                </div>
                <h3 className="proj-titulo">{p.title}</h3>
                <p className="proj-tipo mono">{p.tipo}</p>
                <p className="proj-desc">{p.description}</p>
                <p className="proj-tags mono">{p.tags.join("  ·  ")}</p>
                <div className="proj-links">
                  {p.painel && <a href={p.painel} className="botao">Abrir painel <ArrowRight size={16} aria-hidden /></a>}
                  {p.liveUrl && (
                    <a href={p.liveUrl} target="_blank" rel="noopener noreferrer" className="link-sub">
                      Ver ao vivo <ArrowUpRight size={14} aria-hidden />
                    </a>
                  )}
                  <a href={p.githubUrl} target="_blank" rel="noopener noreferrer" className="link-sub">
                    <GitHubMark size={15} /> Repositório <ArrowUpRight size={14} aria-hidden />
                  </a>
                </div>
              </div>
              <div className="proj-prova">
                <Prova p={p} />
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
