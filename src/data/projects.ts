export interface Project {
  id: number;
  title: string;
  /** Uma linha dizendo o que a peça É, antes do que ela mostra. */
  tipo: string;
  /** De onde vem o dado. Fica na cara do cartão: quem lê rápido entende base
   *  gerada como base real, se ninguém avisar. */
  dado: string;
  description: string;
  tags: string[];
  githubUrl: string;
  /** Painel que mora neste site, em rota própria. */
  painel?: string;
  /** App hospedado fora daqui; `tools/conferir_apps.py` visita cada um. */
  liveUrl?: string;
  /** Pasta em public/telas/ e quantas telas ela tem. As dos painéis saem de
   *  tools/capturar_paineis.py, do mesmo build que vai ao ar. */
  telas?: { slug: string; total: number };
  /** Projeto sem telas mostra uma manchete no lugar da galeria. */
  destaque?: { valor: string; rotulo: string };
}

/**
 * A ordem é editorial: o primeiro cartão ocupa a largura inteira. Cada projeto
 * conta a própria história e não depende do vizinho.
 *
 * Painel com pipeline semanal se atualiza sozinho, então a descrição só traz número de
 * período fechado. Número que anda toda semana mora na página do painel.
 */
export const PROJECTS: Project[] = [
  {
    id: 1, title: "Energia cortada",
    tipo: "Pipeline semanal · painel com simulador",
    dado: "ONS · observado",
    description: "Em 2025 o Brasil mandou desligar 23,5 TWh de vento e sol. O pipeline lê 125 milhões de medições, refaz a conta oficial usina por usina para ver se dá para confiar nela, e o simulador mostra quanto uma bateria salvaria.",
    tags: ["Python", "dbt", "DuckDB", "React"],
    githubUrl: "https://github.com/HugoLeonardoNz/energia-cortada",
    painel: "/energia/",
    telas: { slug: "energia", total: 4 },
  },
  {
    id: 2, title: "Quanto tempo vive uma empresa?",
    tipo: "Spark e Delta · 75 milhões de linhas",
    dado: "Receita Federal · observado",
    description: "Cinco anos depois de abrir, 44 em cada 100 MEIs seguem em atividade; o cadastro oficial faz parecer 58. O pipeline lê o CNPJ inteiro, separa morte de limpeza de cadastro e mede a vida de 50 milhões de empresas.",
    tags: ["PySpark", "Delta Lake", "Python", "React"],
    githubUrl: "https://github.com/HugoLeonardoNz/vida-das-empresas",
    painel: "/empresas/",
    telas: { slug: "empresas", total: 4 },
  },
  {
    id: 3, title: "O anúncio funcionou?",
    tipo: "Causa e efeito · painel com simulador",
    dado: "Criteo · experimento real",
    description: "De cada 100 conversões creditadas a um anúncio, só 53 foram causadas por ele. A conta usa um experimento com 14 milhões de pessoas, descobre que o próprio sorteio estava torto, corrige e mostra para quem vale anunciar.",
    tags: ["Python", "Inferência causal", "DuckDB", "React"],
    githubUrl: "https://github.com/HugoLeonardoNz/anuncio-incremental",
    painel: "/anuncio/",
    telas: { slug: "anuncio", total: 4 },
  },
  {
    id: 4, title: "Quem volta a comprar",
    tipo: "Modelo de recompra · painel",
    dado: "E-commerce · observado",
    description: "Um milhão de linhas de venda de uma loja online. O modelo previu 7.584 compras para seis meses que nunca viu, e aconteceram 7.736. O painel também mostra onde uma lista simples quase empata com ele.",
    tags: ["Python", "BG/NBD", "dbt", "React"],
    githubUrl: "https://github.com/HugoLeonardoNz/recompra-ecommerce",
    painel: "/recompra/",
    telas: { slug: "recompra", total: 4 },
  },
  {
    id: 5, title: "Quem ligou o Brasil",
    tipo: "Pipeline semanal · mapa por município",
    dado: "Anatel · observado",
    description: "Quem levou fibra a cada município e onde uma empresa só domina. São 48 milhões de linhas, baixando apenas o que mudou num zip de 1 GB, com o total batendo com o oficial em todos os meses desde 2019.",
    tags: ["Python", "dbt", "DuckDB", "React"],
    githubUrl: "https://github.com/HugoLeonardoNz/banda-larga-pipeline",
    painel: "/banda-larga/",
    telas: { slug: "banda-larga", total: 4 },
  },
  {
    id: 6, title: "Conectores de API",
    tipo: "Engenharia de dados · API para PostgreSQL",
    dado: "Sintético · API simulada",
    description: "Sincronização que aguenta o que dá errado: queda no meio da carga, campo renomeado sem aviso, limite de requisições, número corrigido depois. Cada garantia aponta para o teste que falha se ela quebrar.",
    tags: ["Python", "PostgreSQL", "API REST", "Docker"],
    githubUrl: "https://github.com/HugoLeonardoNz/data-integration-connectors",
    destaque: { valor: "0", rotulo: "linhas perdidas ou repetidas quando a carga cai no meio e recomeça" },
  },
];
