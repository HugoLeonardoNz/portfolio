# Hugo Nazário — Portfólio

Site de portfólio de **Hugo Nazário**, Analista de Dados Pleno. React 19 +
TypeScript, publicado no GitHub Pages: a página inicial e três painéis que moram
aqui dentro, [`/energia/`](https://hugonazario.com/energia/),
[`/recompra/`](https://hugonazario.com/recompra/) e
[`/banda-larga/`](https://hugonazario.com/banda-larga/). Os gráficos são SVG e
canvas próprios, sem biblioteca, e cada painel lê o arquivo que o pipeline dele
publica.

**No ar:** https://hugonazario.com/

---

## O que este repositório tem de diferente

O site **não é o portfólio inteiro** — ele é a capa de repositórios que
vivem separados. Isso cria um problema que a maioria dos portfólios ignora: a
capa envelhece sozinha, e ninguém percebe.

Por isso o deploy é bloqueado por uma conferência automática
([`tools/conferir_repos.py`](tools/conferir_repos.py)). Antes de publicar, ela
lê a lista de projetos direto de [`src/data/projects.ts`](src/data/projects.ts)
e recusa a publicação se, em qualquer repositório anunciado:

- o repositório não for público, ou estiver arquivado;
- a última execução de CI não tiver passado;
- o README não apontar de volta para o site;
- a contagem de testes reivindicada pelo site não bater com a soma real dos
  repositórios.

A lista de projetos é **derivada**, nunca mantida à mão: apagar um cartão do
site tira o repositório da conferência no mesmo commit. E a última regra existe
porque o número já ficou errado uma vez — o cartão de compartilhamento anunciava
151 testes quando eram 144.

---

## Stack

| Tecnologia | Uso |
|---|---|
| React 19 | UI e componentização |
| TypeScript 6 | Tipagem estática |
| Vite 8 | Bundler e dev server |
| Lucide React | Ícones |
| Pillow (Python) | Geração do cartão de compartilhamento e das miniaturas |

**Não há framework de CSS nem biblioteca de gráfico.** Os estilos são folhas
próprias ([`src/estilo.css`](src/estilo.css) no site,
[`src/paineis/painel.css`](src/paineis/painel.css) nos painéis) e os gráficos
saem de [`src/paineis/graficos.tsx`](src/paineis/graficos.tsx).

---

## Estrutura

```
index.html                         página inicial, Open Graph
energia/, recompra/, banda-larga/  a página HTML de cada painel
public/dados/                      cópia de reserva dos dados dos painéis
public/telas/                      miniaturas dos cartões
src/data/projects.ts               os cartões; fonte da conferência de repositórios
src/components/                    seções da página inicial
src/paineis/                       kit de gráficos e os três painéis
tools/                             ver abaixo
.github/workflows/deploy.yml       conferência, busca de dados, build e Pages
```

---

## Ferramentas

Os PNGs do site não são print tirado à mão: são gerados, para poderem ser
refeitos quando o projeto muda.

| Script | O que faz |
|---|---|
| `conferir_repos.py` | Confere se o site e os repositórios anunciados continuam alinhados. Roda no deploy. |
| `buscar_dados.py` | Traz os dados mais novos dos painéis no deploy; a cópia em `public/dados/` é a reserva. |
| `capturar_paineis.py` | Fotografa `/energia/`, `/recompra/` e `/banda-larga/` para as miniaturas. |
| `gerar_og.py` | Gera o cartão de compartilhamento 1200×630, lendo as provas do `og:image:alt`. |
| `gerar_telas.py` | Monta as miniaturas navegáveis dos cartões de projeto. |
| `capturar_pbix.ps1` | Grava as páginas de um relatório Power BI como PNG. |
| `capturar_streamlit.ps1` | Grava as abas de um app Streamlit como PNG. |
| `recortar_pbix.py` | Tira a moldura do Power BI Desktop das capturas. |
| `recortar_streamlit.py` | Tira a moldura do Chrome das capturas do Streamlit. |

---

## Como rodar

```bash
npm install
npm run dev        # http://localhost:5173/
npm run build
npm run preview
npx eslint src     # o CI reprova com qualquer aviso
```

A conferência de alinhamento precisa de um token com leitura de repositório
público:

```bash
GITHUB_TOKEN=$(gh auth token) python tools/conferir_repos.py
```

---

## Painéis

Cada painel responde uma pergunta, fecha com o que fazer com a resposta e diz os
próprios limites. Os números de cada um são refeitos do dado bruto por um segundo
programa (`auditoria.py`, no repositório do projeto), e o resultado aparece na página.

| Painel | Pergunta | Repositório |
|---|---|---|
| `/energia/` | Quanto vento e sol o Brasil manda desligar, e o que uma bateria salvaria? | `energia-cortada` |
| `/recompra/` | Quais clientes voltam a comprar nos próximos seis meses? | `recompra-ecommerce` |
| `/banda-larga/` | Quem levou fibra a cada município, e onde falta escolha? | `banda-larga-pipeline` |

---

## Autor

**Hugo Nazário** · Analista de Dados Pleno · Santa Luzia, MG
[![LinkedIn](https://img.shields.io/badge/LinkedIn-Hugo%20Naz%C3%A1rio-0077B5?style=flat&logo=linkedin)](https://www.linkedin.com/in/hugo-nazario/)
[![GitHub](https://img.shields.io/badge/GitHub-HugoLeonardoNz-181717?style=flat&logo=github)](https://github.com/HugoLeonardoNz)
