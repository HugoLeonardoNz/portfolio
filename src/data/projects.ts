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
 * Os três painéis se atualizam sozinhos, então a descrição só traz número de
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
    id: 2, title: "Quem volta a comprar",
    tipo: "Modelo de recompra · painel",
    dado: "E-commerce · observado",
    description: "Um milhão de linhas de venda de uma loja online. O modelo previu 7.587 compras para seis meses que nunca viu, e aconteceram 7.737. O painel também mostra onde uma lista simples quase empata com ele.",
    tags: ["Python", "BG/NBD", "dbt", "React"],
    githubUrl: "https://github.com/HugoLeonardoNz/recompra-ecommerce",
    painel: "/recompra/",
    telas: { slug: "recompra", total: 4 },
  },
  {
    id: 3, title: "Quem ligou o Brasil",
    tipo: "Pipeline semanal · mapa por município",
    dado: "Anatel · observado",
    description: "Quem levou fibra a cada município e onde uma empresa só domina. São 48 milhões de linhas, baixando apenas o que mudou num zip de 1 GB, com o total batendo com o oficial em todos os meses desde 2019.",
    tags: ["Python", "dbt", "DuckDB", "React"],
    githubUrl: "https://github.com/HugoLeonardoNz/banda-larga-pipeline",
    painel: "/banda-larga/",
    telas: { slug: "banda-larga", total: 4 },
  },
  {
    id: 4, title: "Conectores de API",
    tipo: "Engenharia de dados · API para PostgreSQL",
    dado: "Sintético · API simulada",
    description: "Sincronização que aguenta o que dá errado: queda no meio da carga, campo renomeado sem aviso, limite de requisições, número corrigido depois. Cada garantia aponta para o teste que falha se ela quebrar.",
    tags: ["Python", "PostgreSQL", "API REST", "Docker"],
    githubUrl: "https://github.com/HugoLeonardoNz/data-integration-connectors",
    destaque: { valor: "0", rotulo: "linhas perdidas ou repetidas quando a carga cai no meio e recomeça" },
  },
  {
    id: 5, title: "Customer Churn Predictor",
    tipo: "Pipeline de ML · app Streamlit",
    dado: "Sintético",
    description: "Predição de cancelamento sobre 15.000 contratos: 4 modelos comparados, SHAP e fila de retenção com MRR em risco. O gerador embute 15% de ruído, a AUC fica em 0,785 e o teste reprova acima de 0,92.",
    tags: ["scikit-learn", "XGBoost", "SHAP", "Streamlit"],
    githubUrl: "https://github.com/HugoLeonardoNz/churn-predictor",
    liveUrl: "https://hugo-churn-predictor.streamlit.app/",
    telas: { slug: "churn", total: 4 },
  },
];
