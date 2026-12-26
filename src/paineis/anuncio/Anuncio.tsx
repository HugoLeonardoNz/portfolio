import { useMemo, useState } from "react";
import { COR } from "../cores";
import { Barras, Figura, LinhaDica, Linhas, Opcoes, type Serie } from "../graficos";
import { Auditado, Decisoes, Moldura, Secao } from "../Moldura";
import { json, num, pct, useDados } from "../util";

const REPO = "https://github.com/HugoLeonardoNz/anuncio-incremental";

interface Efeito { valor: number; min: number; max: number }
type Area = [number, number, number];
type Lista = "efeito" | "chance";
type Alvo = "conversao" | "visita";
interface Resultado {
  taxa: { viu: number; nao_viu: number; controle: number; tratado: number };
  oferta: { simples: Efeito; ajustado: Efeito };
  quem_viu: { ingenuo: Efeito; simples: Efeito; ajustado: Efeito };
  creditadas: number; causadas: Efeito;
  listas: Record<Lista, { ganho: number[]; min: number[]; max: number[]; area: Area }>;
  efeito_contra_chance: Area;
}
interface Dados {
  base: { pessoas: number; tratados: number; controle: number; viram: number; visitas: number; conversoes: number };
  sorteio: { coluna: string[]; antes: number[]; depois: number[]; acaso: number };
  conversao: Resultado; visita: Resultado; auditado: Auditado;
}

async function buscar(): Promise<Dados> {
  const [d, auditado] = await Promise.all([json<Omit<Dados, "auditado">>("/dados/anuncio/anuncio.json"), json<Auditado>("/dados/anuncio/auditoria.json")]);
  return { ...d, auditado };
}

const NOME: Record<Alvo, { um: string; muitos: string }> = { conversao: { um: "conversão", muitos: "conversões" }, visita: { um: "visita", muitos: "visitas" } };
const ALVOS: { v: Alvo; nome: string }[] = [{ v: "conversao", nome: "Conversão" }, { v: "visita", nome: "Visita" }];
const maior = (v: number[]) => Math.max(...v.map(Math.abs));

export function Anuncio() {
  const c = useDados(buscar);
  return <Moldura repo={REPO} carga={c.estado}>{c.estado === "pronto" && <Painel d={c.dados} />}</Moldura>;
}

function Painel({ d }: { d: Dados }) {
  const r = d.conversao, parte = (v: number) => v / r.creditadas;
  return (
    <>
      <header className="painel-topo caixa">
        <h1>O anúncio funcionou?</h1>
        <p className="painel-pergunta">
          Quem vê um anúncio compra mais. Mas quem vê o anúncio já navegava mais, e parte dessas pessoas compraria sem ele.
          Um experimento com {num(d.base.pessoas / 1e6)} milhões de pessoas separa uma coisa da outra.
        </p>
      </header>
      <main>
        <section className="caixa abertura" aria-label="Resultado do experimento">
          <div className="manchete">
            <span className="manchete-valor">{num(parte(r.causadas.valor) * 100)}<small> em 100</small></span>
            <span className="manchete-rotulo">conversões creditadas ao anúncio foram causadas por ele. As outras aconteceriam de qualquer jeito.</span>
          </div>
          <dl className="apoios">
            <div><dt>Conversões de quem viu o anúncio</dt><dd>{num(r.creditadas)}</dd></div>
            <div><dt>Causadas pelo anúncio</dt><dd>{num(r.causadas.valor)}</dd></div>
            <div><dt>Margem do cálculo, com 95% de confiança</dt><dd>{num(parte(r.causadas.min) * 100)} a {num(parte(r.causadas.max) * 100)} em 100</dd></div>
          </dl>
        </section>
        <Contas d={d} />
        <Torto d={d} />
        <Quem d={d} />
        <Agir d={d} />
        <ComoFoiFeito d={d} />
      </main>
    </>
  );
}

function Contas({ d }: { d: Dados }) {
  const [alvo, setAlvo] = useState<Alvo>("conversao");
  const q = d[alvo].quem_viu, casas = alvo === "conversao" ? 1 : 0;
  const itens = [
    { id: "ingenuo", nome: "Relatório: quem viu contra quem não viu", v: q.ingenuo.valor * 1000 },
    { id: "simples", nome: "Teste, conta simples", v: q.simples.valor * 1000 },
    { id: "ajustado", nome: "Teste, com os grupos igualados", v: q.ajustado.valor * 1000 },
  ];
  return (
    <Secao titulo="Três contas, três respostas" nota="O mesmo dado, a mesma campanha. O que muda é com quem se compara quem viu o anúncio.">
      <Figura titulo={`O relatório de mídia mostra ${num(q.ingenuo.valor / q.ajustado.valor, 1)} vezes o efeito real`}
        nota={`${NOME[alvo].muitos[0].toUpperCase()}${NOME[alvo].muitos.slice(1)} a mais que o anúncio teria trazido, a cada mil pessoas que o viram.`}
        tabela={{ colunas: ["Conta", "A mais por mil", "Margem de 95%"], linhas: (["ingenuo", "simples", "ajustado"] as const).map((k, i) => [itens[i].nome, num(itens[i].v, 1), `${num(q[k].min * 1000, 1)} a ${num(q[k].max * 1000, 1)}`]) }}>
        <div className="fig-controle"><Opcoes rotulo="Medir por" valor={alvo} mudar={setAlvo} opcoes={ALVOS} /></div>
        <Barras itens={itens} valor={(v) => num(v, casas)} />
      </Figura>
    </Secao>
  );
}

function Torto({ d }: { d: Dados }) {
  const { antes, depois, acaso, coluna } = d.sorteio;
  const ordem = coluna.map((_, i) => i).sort((a, b) => Math.abs(antes[b]) - Math.abs(antes[a]));
  const o = d.conversao.oferta, v = d.visita.oferta;
  return (
    <Secao titulo="O próprio teste estava torto">
      <div className="dupla">
        <div className="prosa">
          <p><b>Sorteio de verdade deixa os grupos iguais.</b> Aqui, quem recebeu a campanha e quem não recebeu já eram diferentes antes do anúncio: a maior diferença é {num(maior(antes) / acaso)} vezes o que o acaso explica. Pequena no tamanho, suficiente para mudar a resposta.</p>
          <p><b>Sem corrigir, o teste infla o resultado em {pct(v.simples.valor / v.ajustado.valor - 1)} nas visitas e {pct(o.simples.valor / o.ajustado.valor - 1)} nas conversões.</b> A correção compara pessoas parecidas dos dois lados.</p>
          <p><b>A causa provável está na ordem do arquivo.</b> Ele é uma colagem de vários testes, em trechos seguidos, sem coluna dizendo qual é qual. Tentei separar os testes por essa ordem e não deu para garantir onde cada um termina, então a conta não depende disso.</p>
        </div>
        <Figura titulo={`Depois do ajuste, a maior diferença cai de ${num(maior(antes) * 100, 1)} para ${num(maior(depois) * 100, 1)}`}
          nota="Diferença entre os grupos em cada característica, em centésimos de desvio padrão: antes e, na seta, depois do ajuste. As características vêm sem nome, por privacidade."
          tabela={{ colunas: ["Característica", "Antes", "Depois"], linhas: ordem.map((i) => [coluna[i], num(antes[i] * 100, 2), num(depois[i] * 100, 2)]) }}>
          <Barras itens={ordem.map((i) => ({ id: coluna[i], nome: coluna[i], v: Math.abs(antes[i]) * 100 }))} valor={(x) => num(x, 1)}
            detalhe={(id) => `→ ${num(Math.abs(depois[coluna.indexOf(id)]) * 100, 1)}`} />
        </Figura>
      </div>
    </Secao>
  );
}

const LISTAS: (Serie & { id: Lista })[] = [
  { id: "chance", nome: "Quem tem mais chance de converter", cor: COR.azul },
  { id: "efeito", nome: "Quem o anúncio mais muda", cor: COR.ambar },
];
const ACASO: Serie = { id: "acaso", nome: "Ao acaso", cor: COR.apagado };

function Quem({ d }: { d: Dados }) {
  const [valor, setValor] = useState(100), [custo, setCusto] = useState(20);
  const r = d.conversao, n = 101, g = r.listas.chance.ganho, total = g[n - 1];
  const lucro = useMemo(() => g.map((x, i) => (x * valor - (i / 100) * (custo / 1000)) * 1e6), [g, valor, custo]);
  const melhor = lucro.reduce((m, v, i) => (v > lucro[m] ? i : m), 0);
  const acaso = Array.from({ length: n }, (_, i) => i / 100);
  const dif = r.efeito_contra_chance;
  const titulo = dif[1] > 0 ? "Procurar quem o anúncio muda monta a melhor lista"
    : dif[2] < 0 ? "A lista simples ganhou da sofisticada" : "As duas listas empatam";
  return (
    <Secao titulo="Para quem anunciar?" nota="Diga quanto vale uma conversão e quanto custa anunciar. A conta procura o tamanho de campanha que mais sobra dinheiro. Os valores iniciais são exemplos: a base não traz preço.">
      <div className="simulador">
        <div className="controles">
          <label><span>Valor de uma conversão <output>R$ {num(valor)}</output></span>
            <input type="range" min={10} max={500} step={10} value={valor} onChange={(e) => setValor(Number(e.target.value))} aria-valuetext={`${valor} reais`} /></label>
          <label><span>Custo por mil pessoas <output>R$ {num(custo)}</output></span>
            <input type="range" min={1} max={200} value={custo} onChange={(e) => setCusto(Number(e.target.value))} aria-valuetext={`${custo} reais`} /></label>
          <p className="aviso">Pessoas na mira da campanha. Só {pct(d.base.viram / d.base.tratados, 1)} delas chegam a ver o anúncio.</p>
        </div>
        <dl className="saidas">
          <div className="saida-principal"><dt>{melhor ? "da base é o tamanho que mais rende" : "anunciar não se paga com esses valores"}</dt><dd>{melhor}%</dd></div>
          <div><dt>sobra por milhão de pessoas na base</dt><dd>R$ {num(lucro[melhor])}</dd></div>
          <div><dt>anunciando para todo mundo</dt><dd>{lucro[n - 1] < 0 ? "−" : ""}R$ {num(Math.abs(lucro[n - 1]))}</dd></div>
        </dl>
      </div>
      <Figura titulo={titulo} legenda={[...LISTAS, ACASO]}
        nota="Quanto do efeito total do anúncio cada lista captura, conforme o tamanho da campanha. Cada pessoa foi avaliada por um modelo que nunca a viu."
        tabela={{ colunas: ["Parte da base", ...LISTAS.map((l) => l.nome)], linhas: [5, 10, 20, 30, 50, 100].map((i) => [`${i}%`, ...LISTAS.map((l) => pct(r.listas[l.id].ganho[i] / total))]) }}>
        <Linhas n={n} series={[...LISTAS, ACASO]} valores={[...LISTAS.map((l) => r.listas[l.id].ganho.map((v) => Math.max(0, v / total))), acaso]} topo={1} marca={melhor} altura={340}
          formatoY={(v) => pct(v)} eixoX={[0, 25, 50, 75, 100].map((i) => ({ i, texto: `${i}%` }))}
          dica={(i) => <><strong>{i}% da base</strong>{LISTAS.map((l) => <LinhaDica key={l.id} cor={l.cor} nome={l.nome} valor={pct(r.listas[l.id].ganho[i] / total)} />)}</>}
          rotuloAria="Parte do efeito do anúncio capturada conforme o tamanho da campanha, para duas formas de escolher as pessoas e ao acaso" />
      </Figura>
    </Secao>
  );
}

function Agir({ d }: { d: Dados }) {
  const r = d.conversao, l = r.listas, total = l.chance.ganho[100], q = r.quem_viu;
  const simplesGanha = r.efeito_contra_chance[2] < 0, melhor = r.efeito_contra_chance[1] > 0 ? l.efeito : l.chance;
  return (
    <Decisoes itens={[
      { faca: "Descontar o relatório de mídia antes de decidir verba", porque: <>Nesta base, cada 100 conversões creditadas valem <b>{num((r.causadas.valor / r.creditadas) * 100)}</b>. Um custo por conversão de R$ 50 no relatório seria, na verdade, de <b>R$ {num((50 * r.creditadas) / r.causadas.valor)}</b>.</> },
      { faca: "Conferir o sorteio antes de ler o resultado do teste", porque: <>A conta simples daria <b>{num(q.simples.valor * 1000, 1)}</b> conversões a mais por mil pessoas; com os grupos igualados são <b>{num(q.ajustado.valor * 1000, 1)}</b>. Teste A/B também erra quando os grupos nascem diferentes.</> },
      { faca: "Anunciar para menos gente", porque: <>Os <b>10%</b> do topo da lista concentram <b>{pct(melhor.ganho[10] / total)}</b> do efeito. {simplesGanha ? "E a lista pode ser a simples, por chance de converter: o modelo que procura quem muda de ideia não ganhou dela aqui." : "Depois disso, cada pessoa a mais custa o mesmo e rende muito menos."}</> },
    ]} />
  );
}

function ComoFoiFeito({ d }: { d: Dados }) {
  return (
    <Secao titulo="Como foi feito">
      <ol className="etapas">
        <li><h3>Buscar</h3><p>Baixa o experimento, confere a assinatura do arquivo e para se alguém do controle tiver visto o anúncio.</p></li>
        <li><h3>Igualar</h3><p>Estima a chance de cada pessoa cair em cada grupo e corrige a diferença. Se os grupos seguirem desiguais, nada é publicado.</p></li>
        <li><h3>Medir</h3><p>Separa o efeito em quem estava na mira do efeito em quem de fato viu. Toda conta sai com margem de erro.</p></li>
        <li><h3>Conferir</h3><p>12 testes em populações simuladas de resposta conhecida, inclusive uma em que o anúncio não faz nada e a conta precisa dar zero.</p></li>
      </ol>
      <Auditado a={d.auditado} repo={REPO} />
      <p className="ressalva">Fonte: Criteo Uplift v2.1 (Diemert e outros, 2018), licença CC BY-NC-SA 4.0, uso não comercial. A Criteo alterou a amostra por privacidade, então o tamanho do efeito vale para esta base e não mede o negócio dela. O ajuste corrige só o que as {d.sorteio.coluna.length} características enxergam.</p>
    </Secao>
  );
}
