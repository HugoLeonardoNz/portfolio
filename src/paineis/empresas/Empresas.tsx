import { useState } from "react";
import { COR } from "../cores";
import { Barras, Colunas, Figura, LinhaDica, Linhas, Opcoes, type Serie } from "../graficos";
import { Auditado, Decisoes, Moldura, Secao } from "../Moldura";
import { dataCurta, json, num, pct, useDados } from "../util";
import { SETOR } from "./setores";

const REPO = "https://github.com/HugoLeonardoNz/vida-das-empresas";

type Tipo = "mei" | "demais";
type Leitura = "cadastro" | "atividade" | "atividade_60" | "sem_limpezas";
interface Marco { tipo: Tipo; marco: number; sobrevive: number; em_risco: number }
interface Dados {
  meta: { mes: string; corte: string; desde: number };
  contagem: { lidas: number; aceitas: number; empresas: number; estudadas: number; quarentena: { problema: string; count: number }[] };
  situacao: { tipo: Tipo; situacao: string; count: number }[];
  dias: { dia: string; motivo: string; count: number }[];
  baixas_ano: { ano: number; omissao: boolean; count: number }[];
  curvas: { tipo: Tipo; leitura: Leitura; idade: number; sobrevive: number }[];
  por_divisao: (Marco & { divisao: string })[]; por_uf: (Marco & { uf: string })[];
  tempos: Record<string, number>; auditado: Auditado;
}

async function buscar(): Promise<Dados> {
  const [d, auditado] = await Promise.all([json<Omit<Dados, "auditado">>("/dados/empresas/ouro.json"), json<Auditado>("/dados/empresas/auditoria.json")]);
  return { ...d, auditado };
}

const TIPOS: (Serie & { id: Tipo })[] = [{ id: "mei", nome: "MEI", cor: COR.azul }, { id: "demais", nome: "Demais empresas", cor: COR.ambar }];
const OPCOES_TIPO: { v: Tipo; nome: string }[] = [{ v: "mei", nome: "MEI" }, { v: "demais", nome: "Demais empresas" }];
const mi = (v: number, c = 1) => `${num(v / 1e6, c)} mi`;
/** Sobrevivência ao completar `meses` de idade. */
const vivas = (d: Dados, tipo: Tipo, leitura: Leitura, meses: number) => d.curvas.filter((c) => c.tipo === tipo && c.leitura === leitura && c.idade < meses).reduce((s, c) => Math.min(s, c.sobrevive), 1);

export function Empresas() {
  const c = useDados(buscar);
  return <Moldura repo={REPO} carga={c.estado}>{c.estado === "pronto" && <Painel d={c.dados} />}</Moldura>;
}

function Painel({ d }: { d: Dados }) {
  const mei = vivas(d, "mei", "atividade", 60), demais = vivas(d, "demais", "atividade", 60);
  return (
    <>
      <header className="painel-topo caixa">
        <h1>Quanto tempo vive uma empresa?</h1>
        <p className="painel-pergunta">
          Os {num(d.contagem.estudadas / 1e6)} milhões de empresas abertas no Brasil desde {d.meta.desde}, no cadastro da Receita Federal.
          Quantas continuam de pé depois de cinco anos?
        </p>
      </header>
      <main>
        <section className="caixa abertura" aria-label="Sobrevivência em cinco anos">
          <div className="manchete">
            <span className="manchete-valor">{num(mei * 100)}<small> em 100</small></span>
            <span className="manchete-rotulo">MEIs seguem em atividade cinco anos depois de abrir. Das demais empresas, {num(demais * 100)} em 100.</span>
          </div>
          <dl className="apoios">
            <div><dt>MEIs vivos aos cinco anos, segundo o cadastro</dt><dd>{num(vivas(d, "mei", "cadastro", 60) * 100)} em 100</dd></div>
            <div><dt>Demais empresas, segundo o cadastro</dt><dd>{num(vivas(d, "demais", "cadastro", 60) * 100)} em 100</dd></div>
            <div><dt>Linhas lidas do cadastro</dt><dd>{mi(d.contagem.lidas)}</dd></div>
          </dl>
        </section>
        <Curva d={d} />
        <Engana d={d} />
        <Setores d={d} />
        <Estados d={d} />
        <Agir d={d} />
        <ComoFoiFeito d={d} />
      </main>
    </>
  );
}

function Curva({ d }: { d: Dados }) {
  const [leitura, setLeitura] = useState<Leitura>("atividade");
  const n = 181;
  const valores = TIPOS.map((t) => { const v: (number | null)[] = new Array(n).fill(null); v[0] = 1; for (const c of d.curvas) if (c.tipo === t.id && c.leitura === leitura && c.idade + 1 < n) v[c.idade + 1] = c.sobrevive; return v; });
  const metade = valores.map((v) => v.findIndex((x) => x !== null && x < 0.5));
  const anos = (m: number) => `${num(m / 12, 1)} anos`;
  return (
    <Secao titulo="Quem continua de pé" nota="Empresa que ainda está aberta não viveu “para sempre”: ela conta até hoje e sai da conta, sem virar morte nem sobrevivente eterna.">
      <Figura titulo={metade[0] > 0 ? `Metade dos MEIs para em ${anos(metade[0])}${metade[1] > 0 ? `; das demais empresas, em ${anos(metade[1])}` : ""}` : "MEI para antes das demais empresas em todas as idades"}
        nota="Parte das empresas ainda viva conforme a idade. Pela atividade, quem parou de declarar deixa de contar quando parou; pelo cadastro, só quando a Receita dá baixa." legenda={TIPOS}
        tabela={{ colunas: ["Idade", ...TIPOS.map((t) => t.nome)], linhas: [12, 24, 36, 60, 84, 120, 180].map((m) => [`${m / 12} ano${m > 12 ? "s" : ""}`, ...valores.map((v) => (v[m] === null ? "–" : pct(v[m]!, 1)))]) }}>
        <div className="fig-controle"><Opcoes rotulo="Medir por" valor={leitura} mudar={setLeitura} opcoes={[{ v: "atividade", nome: "Atividade" }, { v: "cadastro", nome: "Cadastro" }]} /></div>
        <Linhas n={n} series={TIPOS} valores={valores} topo={1} altura={340} formatoY={(v) => pct(v)} eixoX={[0, 36, 60, 120, 180].map((i) => ({ i, texto: i ? `${i / 12} anos` : "0" }))}
          dica={(i) => <><strong>{i < 12 ? `${i} meses` : `${Math.floor(i / 12)} ano${i >= 24 ? "s" : ""}${i % 12 ? ` e ${i % 12} m` : ""}`}</strong>{TIPOS.map((t, k) => valores[k][i] !== null && <LinhaDica key={t.id} cor={t.cor} nome={t.nome} valor={pct(valores[k][i]!, 1)} />)}</>}
          rotuloAria="Parte das empresas ainda viva por idade, para MEI e demais empresas" />
      </Figura>
    </Secao>
  );
}

function Engana({ d }: { d: Dados }) {
  const S: Serie[] = [{ id: "p", nome: "Fechou por pedido ou outro motivo", cor: COR.azul }, { id: "o", nome: "A Receita encerrou por falta de declaração", cor: COR.ambar }];
  const anos = [...new Set(d.baixas_ano.map((b) => b.ano))].sort((a, b) => a - b);
  const v = (o: boolean) => anos.map((a) => (d.baixas_ano.find((b) => b.ano === a && b.omissao === o)?.count ?? 0) / 1e6);
  const lote = d.dias.filter((x) => ["71", "67", "73"].includes(x.motivo)).slice(0, 3);
  const inaptas = d.situacao.filter((s) => s.situacao === "04").reduce((s, x) => s + x.count, 0);
  return (
    <Secao titulo="A data que engana">
      <div className="dupla">
        <div className="prosa">
          <p><b>{mi(lote.reduce((s, x) => s + x.count, 0))} de empresas “morreram” em {lote.length} dias.</b> {lote.map((x) => `${mi(x.count)} em ${dataCurta(x.dia)}`).join(", ")}. Nenhuma crise fez isso: foi limpeza de cadastro. Elas tinham parado muito antes.</p>
          <p><b>{mi(inaptas)} abertas desde {d.meta.desde} estão inaptas.</b> Não foram fechadas, mas deixaram de declarar. Contar essas empresas como vivas é o que infla a sobrevivência.</p>
          <p><b>A correção usa a regra da época.</b> Até agosto de 2021 a Receita esperava dois anos sem declaração; depois, 90 dias. A morte recua esse tempo. Supondo cinco anos para todas, o MEI chegaria aos cinco anos com {num(vivas(d, "mei", "atividade_60", 60) * 100)} em 100, em vez de {num(vivas(d, "mei", "atividade", 60) * 100)}.</p>
          <p><b>Muito CNPJ não é empresa.</b> Candidato a eleição, condomínio, igreja e órgão público também têm. Ficaram de fora: só entra natureza jurídica empresarial.</p>
        </div>
        <Figura titulo="Três anos concentram as limpezas" legenda={S} nota="Baixas por ano, em milhões de empresas, de qualquer ano de abertura."
          tabela={{ colunas: ["Ano", ...S.map((s) => s.nome)], linhas: anos.map((a, i) => [a, num(v(false)[i], 2), num(v(true)[i], 2)]) }}>
          <Colunas rotulos={anos.map(String)} series={S} valores={[v(false), v(true)]} unidade="mi" casas={2} altura={320} eixoX={(i) => (anos[i] % 5 === 0 ? String(anos[i]) : "")} rotuloAria="Baixas de empresas por ano, separando limpezas da Receita" />
        </Figura>
      </div>
    </Secao>
  );
}

function Setores({ d }: { d: Dados }) {
  const [tipo, setTipo] = useState<Tipo>("mei");
  const maiores = d.por_divisao.filter((x) => x.tipo === tipo && x.marco === 60 && SETOR[x.divisao]).sort((a, b) => b.em_risco - a.em_risco).slice(0, 18).sort((a, b) => b.sobrevive - a.sobrevive);
  const topo = maiores[0], fim = maiores[maiores.length - 1];
  return (
    <Secao titulo="O setor muda o jogo">
      <Figura titulo={`${SETOR[topo.divisao]}: ${num(topo.sobrevive * 100)} em 100 chegam aos cinco anos. ${SETOR[fim.divisao]}: ${num(fim.sobrevive * 100)}`}
        nota="Parte das empresas em atividade ao completar cinco anos, nos 18 setores com mais empresas nessa idade. O setor é o que consta hoje no cadastro.">
        <div className="fig-controle"><Opcoes rotulo="Mostrar" valor={tipo} mudar={setTipo} opcoes={OPCOES_TIPO} /></div>
        <Barras itens={maiores.map((x) => ({ id: x.divisao, nome: SETOR[x.divisao], v: x.sobrevive }))} valor={(v) => pct(v)} />
      </Figura>
    </Secao>
  );
}

function Estados({ d }: { d: Dados }) {
  const [tipo, setTipo] = useState<Tipo>("mei");
  const ufs = d.por_uf.filter((x) => x.tipo === tipo && x.marco === 60 && x.uf !== "EX").sort((a, b) => b.sobrevive - a.sobrevive);
  return (
    <Secao titulo="Onde elas duram mais">
      <Figura titulo={`Em ${ufs[0].uf}, ${num(ufs[0].sobrevive * 100)} em 100 chegam aos cinco anos; em ${ufs[ufs.length - 1].uf}, ${num(ufs[ufs.length - 1].sobrevive * 100)}`}
        nota="Parte em atividade ao completar cinco anos, por estado. Diferença de setor e de tamanho entre os estados explica parte disso.">
        <div className="fig-controle"><Opcoes rotulo="Mostrar" valor={tipo} mudar={setTipo} opcoes={OPCOES_TIPO} /></div>
        <div className="em-colunas"><Barras itens={ufs.map((x) => ({ id: x.uf, nome: x.uf, v: x.sobrevive }))} valor={(v) => pct(v)} /></div>
      </Figura>
    </Secao>
  );
}

function Agir({ d }: { d: Dados }) {
  const v = (t: Tipo, l: Leitura, m: number) => vivas(d, t, l, m);
  const cond = (t: Tipo, a: number, b: number) => v(t, "atividade", b) / v(t, "atividade", a);
  const s = d.situacao, soma = (sit: string) => s.filter((x) => x.situacao === sit).reduce((a, x) => a + x.count, 0);
  return (
    <Decisoes itens={[
      { faca: "Não tratar “não baixada” como cliente vivo", porque: <>Para cada 100 empresas ativas no cadastro há <b>{num((soma("04") / soma("02")) * 100)}</b> inaptas, que pararam de declarar e ninguém fechou. Filtre pela situação e pela data, não só pela baixa.</> },
      { faca: "Separar MEI das demais em qualquer meta ou risco", porque: <>Aos cinco anos são <b>{num(v("mei", "atividade", 60) * 100)}</b> contra <b>{num(v("demais", "atividade", 60) * 100)}</b> em 100. Uma média única erra para os dois lados.</> },
      { faca: "Dar peso à idade da empresa", porque: <>Um MEI que já completou três anos tem <b>{pct(cond("mei", 36, 60))}</b> de chance de chegar aos cinco; um recém-aberto, <b>{pct(v("mei", "atividade", 60))}</b>.</> },
    ]} />
  );
}

function ComoFoiFeito({ d }: { d: Dados }) {
  const fora = d.contagem.quarentena.reduce((s, q) => s + q.count, 0), tempo = Object.values(d.tempos).reduce((a, b) => a + b, 0);
  return (
    <Secao titulo="Como foi feito">
      <ol className="etapas">
        <li><h3>Buscar</h3><p>Baixa os 21 arquivos da Receita e corta telefone, e-mail, endereço e nome antes de qualquer outra etapa.</p></li>
        <li><h3>Organizar</h3><p>Spark e Delta em camadas. {num(fora)} linhas com data impossível ou repetidas saem com o motivo escrito; o resto precisa fechar com a entrada.</p></li>
        <li><h3>Medir</h3><p>Curva de sobrevivência de Kaplan-Meier em {num(d.contagem.estudadas / 1e6)} milhões de empresas. Grupo com menos de 30 não aparece.</p></li>
        <li><h3>Conferir</h3><p>Testes com 40 mil empresas simuladas, de vida conhecida, e uma auditoria em outro banco, com outro código.</p></li>
      </ol>
      <Auditado a={d.auditado} repo={REPO} />
      <p className="ressalva">Fonte: Cadastro Nacional da Pessoa Jurídica, Receita Federal, foto de {dataCurta(d.meta.corte)}. {num(d.contagem.lidas)} linhas processadas em {num(tempo / 60)} minutos num servidor comum. Fechar não é falir: muito MEI para porque a pessoa arrumou emprego. O cadastro não diz o motivo. Não há comparação entre anos de abertura porque a regra de inaptidão mudou em 2021, e a diferença misturaria regra com realidade.</p>
    </Secao>
  );
}
