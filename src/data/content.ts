export const TICKER_ITEMS = [
  "SQL & Analytics", "Python", "dbt", "DuckDB", "ETL / ELT",
  "Parquet", "GitHub Actions", "Qualidade de dados", "API REST",
  "PostgreSQL", "React", "Streamlit", "Modelagem dimensional",
  "Churn & Retenção", "Machine Learning",
];

export const SERVICOS = [
  { icon: "layers"   as const, title: "Pipelines de dados",     desc: "Ingestão idempotente, camadas bronze, silver e gold e carga incremental que aguenta queda no meio.",   tags: ["ETL / ELT", "Parquet", "DuckDB"] },
  { icon: "database" as const, title: "SQL & Modelagem",        desc: "Modelos dbt em camadas, dimensão conformada entre fontes e window functions que respondem ao negócio.", tags: ["dbt", "PostgreSQL", "Star Schema"] },
  { icon: "zap"      as const, title: "Qualidade & Observabilidade", desc: "Testes de dado, contrato de colunas, reconciliação entre camadas e saúde do pipeline à vista na página.",  tags: ["dbt tests", "GitHub Actions", "Alertas"] },
  { icon: "code"     as const, title: "Python & Integrações",   desc: "Conectores de API com retomada, limite de requisição e reprocesso a partir do dado bruto.",            tags: ["Pandas", "API REST", "Automações"] },
  { icon: "chart"    as const, title: "Painéis",                desc: "Painéis em React e apps em Streamlit lendo só a camada final, com a origem do número na tela.",       tags: ["React", "TypeScript", "Streamlit"] },
  { icon: "trending" as const, title: "Churn & Retenção",       desc: "Score de risco, coorte, LTV e teste A/B com poder estatístico declarado.",                             tags: ["Risk Scoring", "Cohort Analysis", "Predição ML"] },
];

export const EXPERIENCE = [
  {
    title: "Analista de Dados Pleno", company: "Queima Diária",
    period: "Dez 2026 — Presente", location: "Início em 1º de dezembro de 2026",
    bullets: [] as string[],
    stack: [] as string[],
  },
  {
    title: "Analista de Dados Pleno", company: "Speed Fibra",
    period: "Jul 2023 — Nov 2026", location: "Belo Horizonte, MG · Presencial",
    bullets: [
      "Responsável por toda a inteligência de dados da operação — ponto focal para 6 setores: Comercial, Financeiro, NOC, Suporte, Projetos e Diretoria",
      "HUG — plataforma interna de dashboards construída do zero (FastAPI, MongoDB e React) que substituiu o BI de prateleira da operação: 12 painéis, ETLs agendados contra o ERP, controle de acesso por nível e por tag e mais de 600 testes automatizados",
      "Indicadores de metas, ranking e eficiência operacional consultados diariamente pela liderança como base para decisão",
      "Análise contínua de churn, inadimplência e inconsistências de faturamento — identificação de carteira em risco e padrões de cancelamento por plano e cidade",
      "Monitoramento de falhas no NOC com histórico de incidentes, pontos críticos e acompanhamento de SLA — visibilidade em tempo real das pontas críticas da rede",
      "Automação de reboot de ONUs em Python com log estruturado via Telegram — reduziu chamados repetitivos no Suporte e entregou rastreabilidade total aos eventos de rede",
      "Migração e configuração do ERP Elleven: setup fiscal, integração de serviços via API REST e melhorias contínuas no fluxo operacional",
    ],
    stack: ["SQL", "Python", "ETL", "FastAPI", "MongoDB", "API REST", "ERP Elleven"],
  },
  {
    title: "Analista de Dados Júnior", company: "Speed Fibra",
    period: "Fev 2023 — Jun 2023", location: "Belo Horizonte, MG",
    bullets: [
      "Início da trajetória com SQL e Python em análises operacionais e apoio estratégico",
      "Implantação de novas tecnologias e supervisão do ERP com rápida evolução técnica",
    ],
    stack: ["SQL", "Python", "ERP"],
  },
];

export const ABOUT_TEXT_STRINGS = [
  "Trabalho com dados desde fevereiro de 2023. Comecei como júnior num provedor de fibra e saí de lá, em novembro de 2026, respondendo por toda a inteligência de dados da operação. Desde dezembro de 2026 sou Analista de Dados Pleno na Queima Diária.",
  "O que aprendi nesses quase quatro anos é que painel bonito é a última parte. O que decide se a diretoria confia no número é o caminho até ele: de onde o dado vem, o que acontece quando a fonte cai no meio da carga, qual teste trava o número errado antes de ele chegar à tela.",
  "Por isso os projetos daqui mostram o back inteiro. Dado real da ONS, da Anatel e de um e-commerce, ingestão que não duplica, modelos em camadas com dbt, testes de dado, orquestração agendada e a saúde do próprio pipeline na página. O painel na ponta é a vitrine; o repositório é a prova.",
];
