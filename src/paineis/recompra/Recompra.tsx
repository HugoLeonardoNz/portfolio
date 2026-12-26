import { useMemo, useState } from "react";
import { COR } from "../cores";
import { Calor, Colunas, Figura, LinhaDica, Linhas, Opcoes, type Serie } from "../graficos";
import { Auditado, Decisoes, Moldura, Secao } from "../Moldura";
import { json, linhas, mesCurto, num, pct, useDados } from "../util";

const REPO = "https://github.com/HugoLeonardoNz/recompra-ecommerce";

interface Mes { mes: string; bruto: number; devolvido: number; liquido: number; de_novos: number; clientes: number }
interface Coorte { coorte: string; idade: number; tamanho: number; voltaram: number; receita: number; censurada: boolean }
interface Quarentena { destino: string; linhas: number; vendido: number }
interface Devolucao { nota: string; descricao: string; quantidade: number; valor: number; devolvido: number; minutos: number }
type Lista = "modelo" | "gasto" | "recencia" | "perfeita";
interface Previsao {
  resumo: { clientes: number; voltaram: number; semanas: number; compras_previstas: number; compras_reais: number; receita_prevista: number; receita_real: number; erro_medio_modelo: number; erro_medio_ritmo: number };
  parametros: { r: number; alfa: number; a: number; b: number };
  captura: { n: number[] } & Record<Lista, number[]>;
  calibracao: { previsto: number[]; real: number[] };
}
interface Dados {
  mes: Mes[]; coorte: Coorte[]; quarentena: Quarentena[]; devolucao: Devolucao[]; previsao: Previsao;
  meta: { corte: string; fim: string; devolucoes_casadas: number; notas_canceladas: number; valor_notas_canceladas: number }; auditado: Auditado; saude: { duracao_s: number; testes_ok: number; linhas_bronze: number }[];
}

async function buscar(): Promise<Dados> {
  const [b, saude, auditado] = await Promise.all([json<Record<string, never>>("/dados/recompra/recompra.json"), json<Dados["saude"]>("/dados/recompra/saude.json"), json<Auditado>("/dados/recompra/auditoria.json")]);
  return { mes: linhas<Mes>(b.mes), coorte: linhas<Coorte>(b.coorte), quarentena: linhas<Quarentena>(b.quarentena), devolucao: linhas<Devolucao>(b.devolucao), previsao: b.previsao, meta: b.meta, saude, auditado };
}

const mil = (v: number, c = 0) => `£ ${num(v / 1000, c)} mil`;
const mi = (v: number, c = 1) => `£ ${num(v / 1e6, c)} mi`;

export function Recompra() {
  const c = useDados(buscar);
  return <Moldura repo={REPO} carga={c.estado}>{c.estado === "pronto" && <Painel d={c.dados} />}</Moldura>;
}

function Painel({ d }: { d: Dados }) {
  const r = d.previsao.resumo;
  return (
    <>
      <header className="painel-topo caixa">
        <h1>Quem volta a comprar</h1>
        <p className="painel-pergunta">
          Uma loja online britânica de presentes, um milhão de linhas de nota fiscal, dois anos de vendas.
          Dá para saber hoje quais clientes vão comprar nos próximos seis meses?
        </p>
      </header>
      <main>
        <section className="caixa abertura" aria-label="Resultado da previsão">
          <div className="manchete">
            <span className="manchete-valor">{num(r.compras_previstas)}</span>
            <span className="manchete-rotulo">compras previstas para seis meses. Aconteceram {num(r.compras_reais)}.</span>
          </div>
          <dl className="apoios">
            <div><dt>Erro no total de compras</dt><dd>{pct(Math.abs(r.compras_previstas / r.compras_reais - 1), 1)}</dd></div>
            <div><dt>Clientes que voltaram, de {num(r.clientes)}</dt><dd>{pct(r.voltaram / r.clientes)}</dd></div>
            <div><dt>Receita prevista contra a real</dt><dd>{mi(r.receita_prevista)} × {mi(r.receita_real)}</dd></div>
          </dl>
        </section>
        <Ligar p={d.previsao} />
        <Silencio p={d.previsao} />
        <Acerto p={d.previsao} />
        <Coortes c={d.coorte} />
        <Limpeza d={d} />
        <Agir p={d.previsao} />
        <ComoFoiFeito d={d} />
      </main>
    </>
  );
}

const LISTAS: (Serie & { id: Lista })[] = [
  { id: "modelo", nome: "Modelo", cor: COR.azul },
  { id: "gasto", nome: "Quem mais gastou", cor: COR.ambar },
  { id: "recencia", nome: "Quem comprou por último", cor: COR.verde },
];

function Ligar({ p }: { p: Previsao }) {
  const c = p.captura;
  const [pos, setPos] = useState(() => c.n.findIndex((n) => n >= 500));
  const real = p.resumo.receita_real, n = c.n[pos];
  const dif = c.modelo[pos] - c.gasto[pos];
  const eixo = [0, 1000, 2000, 3000, 4000].map((v) => ({ i: c.n.indexOf(v), texto: num(v) })).filter((e) => e.i >= 0);
  return (
    <Secao titulo="Para quem ligar?" nota="A equipe não consegue falar com todo mundo. Escolha quantos clientes ela atende e compare três jeitos de montar a lista, medidos pelo que cada cliente gastou de verdade nos seis meses seguintes.">
      <div className="simulador">
        <div className="controles">
          <label>
            <span>Clientes na lista <output>{num(n)}</output></span>
            <input type="range" min={1} max={c.n.length - 1} value={pos} onChange={(e) => setPos(Number(e.target.value))} aria-valuetext={`${num(n)} clientes`} />
          </label>
          <p className="aviso">São {pct(n / p.resumo.clientes)} da base. A lista perfeita, que só existe olhando o futuro, pegaria {pct(c.perfeita[pos])} da receita.</p>
        </div>
        <dl className="saidas">
          <div className="saida-principal"><dt>da receita futura está na lista do modelo</dt><dd>{pct(c.modelo[pos])}</dd></div>
          <div><dt>na lista de quem mais gastou</dt><dd>{pct(c.gasto[pos], 1)}</dd></div>
          <div><dt>na lista de quem comprou por último</dt><dd>{pct(c.recencia[pos], 1)}</dd></div>
        </dl>
      </div>
      <Figura titulo={Math.abs(dif) < 0.025 ? "Para montar a lista, ordenar por gasto quase empata com o modelo" : dif > 0 ? "O modelo monta a melhor lista" : "Aqui ordenar por gasto ganha do modelo"}
        nota={`Com ${num(n)} clientes, a diferença é de ${num(dif * 100, 1)} ponto${Math.abs(dif * 100) >= 2 ? "s" : ""}, ou ${mil(Math.abs(dif) * real)}. Se a pergunta for só esta, a planilha resolve. O modelo se paga nas duas seguintes: quanto vai entrar, e quem está indo embora.`}
        legenda={LISTAS}>
        <Linhas n={c.n.length} series={LISTAS} valores={LISTAS.map((l) => c[l.id])} topo={1} marca={pos} altura={340}
          formatoY={(v) => pct(v)} eixoX={eixo}
          dica={(i) => <><strong>{num(c.n[i])} clientes</strong>{LISTAS.map((l) => <LinhaDica key={l.id} cor={l.cor} nome={l.nome} valor={pct(c[l.id][i], 1)} />)}</>}
          rotuloAria="Parte da receita futura capturada conforme o tamanho da lista, para três formas de ordenar" />
      </Figura>
    </Secao>
  );
}

/** Mesma fórmula de `prob_ativo` em pipeline/modelo.py. */
function probAtivo(q: Previsao["parametros"], recompras: number, ultima: number, idade: number) {
  if (recompras === 0) return 1;
  return 1 / (1 + (q.a / (q.b + recompras - 1)) * ((q.alfa + idade) / (q.alfa + ultima)) ** (q.r + recompras));
}

const PERFIS: (Serie & { compras: number })[] = [
  { id: "2", nome: "2 compras no ano", cor: COR.verde, compras: 2 },
  { id: "6", nome: "6 compras no ano", cor: COR.ambar, compras: 6 },
  { id: "24", nome: "24 compras no ano", cor: COR.azul, compras: 24 },
];

function Silencio({ p }: { p: Previsao }) {
  const semanas = 53;
  const curvas = useMemo(() => PERFIS.map((f) => Array.from({ length: semanas }, (_, s) => probAtivo(p.parametros, f.compras - 1, 52, 52 + s))), [p]);
  const alerta = curvas.map((c) => c.findIndex((v) => v < 0.5));
  return (
    <Secao titulo="Quando o silêncio preocupa">
      <Figura titulo={alerta[2] > 0 ? `Com ${alerta[2]} semanas de silêncio, quem comprava 24 vezes por ano provavelmente já saiu` : "O mesmo silêncio pesa diferente para cada cliente"}
        nota="Chance de o cliente ainda estar ativo conforme passam as semanas sem comprar. Um prazo único, do tipo “inativo depois de 90 dias”, erra dos dois lados: demora para reagir a quem era fiel e dá por perdido quem só compra no Natal."
        legenda={PERFIS}
        tabela={{ colunas: ["Semanas sem comprar", ...PERFIS.map((f) => f.nome)], linhas: [0, 4, 8, 13, 26, 39, 52].map((s) => [s, ...curvas.map((c) => pct(c[s]))]) }}>
        <Linhas n={semanas} series={PERFIS} valores={curvas} topo={1} altura={320} formatoY={(v) => pct(v)}
          eixoX={[0, 13, 26, 39, 52].map((i) => ({ i, texto: i ? `${i} sem.` : "0" }))}
          dica={(i) => <><strong>{i} semana{i === 1 ? "" : "s"} em silêncio</strong>{PERFIS.map((f, k) => <LinhaDica key={f.id} cor={f.cor} nome={f.nome} valor={pct(curvas[k][i])} />)}</>}
          rotuloAria="Chance de o cliente seguir ativo por semanas sem comprar, para três ritmos de compra" />
      </Figura>
    </Secao>
  );
}

function Acerto({ p }: { p: Previsao }) {
  const { previsto, real } = p.calibracao, r = p.resumo;
  const S: Serie[] = [{ id: "p", nome: "Previsto", cor: COR.azul }, { id: "r", nome: "Aconteceu", cor: COR.ambar }];
  return (
    <Secao titulo="A previsão acerta?" nota="O modelo aprendeu com o que havia até 9 de junho de 2011. Os seis meses seguintes ficaram escondidos dele e só entraram na conferência.">
      <div className="dupla">
        <Figura titulo="Quem ele disse que compraria mais, comprou mais" legenda={S}
          nota="Clientes em dez grupos iguais, do menos ao mais promissor. Média de compras em seis meses."
          tabela={{ colunas: ["Grupo", "Previsto", "Aconteceu"], linhas: previsto.map((v, i) => [i + 1, num(v, 2), num(real[i], 2)]) }}>
          <Linhas n={10} series={S} valores={[previsto, real]} eixoX={previsto.map((_, i) => ({ i, texto: `${i + 1}` }))}
            dica={(i) => <><strong>Grupo {i + 1}</strong><LinhaDica cor={S[0].cor} nome="Previsto" valor={num(previsto[i], 2)} /><LinhaDica cor={S[1].cor} nome="Aconteceu" valor={num(real[i], 2)} /></>}
            rotuloAria="Compras previstas e reais por grupo de clientes" />
        </Figura>
        <div className="prosa">
          <p>Por cliente, o erro médio foi de <b>{num(r.erro_medio_modelo, 2)}</b> compra. Supor que cada um segue no ritmo que tinha erra <b>{num(r.erro_medio_ritmo, 2)}</b>: essa conta não percebe quem já foi embora.</p>
          <p>Em dinheiro ele ficou <b>{pct(1 - r.receita_prevista / r.receita_real)}</b> abaixo. O período escondido inclui a temporada de Natal, e o modelo não conhece estação do ano: para ele, novembro vale o mesmo que junho.</p>
          <p>O método é o BG/NBD, que separa quem compra pouco de quem parou de comprar, com o Gama-Gama para o valor. Escrevi os dois do zero e testei com clientes simulados, de comportamento conhecido.</p>
        </div>
      </div>
    </Secao>
  );
}

function Coortes({ c }: { c: Coorte[] }) {
  const [medida, setMedida] = useState<"clientes" | "receita">("clientes");
  const nomes = [...new Set(c.map((x) => x.coorte))].sort().filter((m) => m < "2011-11");
  const mapa = new Map(c.map((x) => [`${x.coorte}|${x.idade}`, x]));
  const idades = Array.from({ length: 24 }, (_, i) => i + 1);
  // Dezembro de 2011 tem só 9 dias: mês pela metade pareceria fuga de cliente.
  const ultima = (l: number) => { const [a, m] = nomes[l].split("-").map(Number); return (2011 - a) * 12 + 11 - m; };
  const valor = (l: number, k: number) => {
    if (idades[k] > ultima(l)) return null;
    const x = mapa.get(`${nomes[l]}|${idades[k]}`), base = mapa.get(`${nomes[l]}|0`)!;
    if (!x) return 0;
    return medida === "clientes" ? x.voltaram / x.tamanho : x.receita / base.receita;
  };
  const mes1 = c.filter((x) => x.idade === 1 && !x.censurada && x.coorte < "2011-11");
  const volta = mes1.reduce((s, x) => s + x.voltaram, 0) / mes1.reduce((s, x) => s + x.tamanho, 0);
  return (
    <Secao titulo="O que sobra de cada safra">
      <Figura titulo={`Um em cada ${num(1 / volta)} clientes novos volta já no mês seguinte`}
        nota="Cada linha é o grupo que comprou pela primeira vez naquele mês; cada coluna, quantos meses depois. Mais claro, mais gente de volta. A primeira linha mistura clientes antigos, porque a base começa ali.">
        <div className="fig-controle">
          <Opcoes rotulo="Medir por" valor={medida} mudar={setMedida} opcoes={[{ v: "clientes", nome: "Clientes" }, { v: "receita", nome: "Receita" }]} />
        </div>
        <div className="rola"><div className="calor-largo">
          <Calor linhas={nomes.map(mesCurto)} colunas={idades.map(String)} valor={valor} alturaCelula={20} margem={56}
            dica={(l, k) => { const b = mapa.get(`${nomes[l]}|0`)!, x = mapa.get(`${nomes[l]}|${idades[k]}`);
              return <><strong>Safra {mesCurto(nomes[l])}, mês {idades[k]}</strong><LinhaDica nome="Voltaram" valor={`${num(x?.voltaram ?? 0)} de ${num(b.tamanho)}`} />
                <LinhaDica nome="Receita sobre o 1º mês" valor={pct((x?.receita ?? 0) / b.receita)} /></>; }}
            rotuloAria="Mapa de calor de retenção por safra de clientes" />
        </div></div>
      </Figura>
    </Secao>
  );
}

function Limpeza({ d }: { d: Dados }) {
  const q = new Map(d.quarentena.map((x) => [x.destino, x]));
  const rep = q.get("aba repetida")!, sem = q.get("sem cliente")!, com = q.get("cliente conhecido")!;
  const falsas = d.devolucao.filter((x) => x.minutos < 60);
  const meses = d.mes.filter((m) => m.mes !== "2011-12");
  const S: Serie[] = [{ id: "n", nome: "Clientes novos", cor: COR.ambar }, { id: "a", nome: "Clientes que voltaram", cor: COR.azul }];
  const novos = meses.map((m) => m.de_novos / 1000), voltam = meses.map((m) => Math.max(0, m.liquido - m.de_novos) / 1000);
  const total = meses.slice(1).reduce((s, m) => s + m.liquido, 0), dosNovos = meses.slice(1).reduce((s, m) => s + m.de_novos, 0);
  return (
    <Secao titulo="O que a base escondia">
      <div className="dupla">
        <div className="prosa">
          <p><b>{num(rep.linhas)} linhas em dobro.</b> A planilha tem duas abas, e as duas trazem os primeiros dias de dezembro de 2010. Empilhar sem olhar soma {mil(rep.vendido)} de venda que não existiu.</p>
          <p><b>{mil(falsas.reduce((s, x) => s + x.devolvido, 0))} em {falsas.length} pedidos cancelados em minutos.</b> Um deles tinha {num(falsas[0]?.quantidade ?? 0)} unidades do mesmo item e durou {falsas[0]?.minutos} minutos. Sem ligar a devolução à venda, ele seria a maior venda de toda a base.</p>
          <p><b>{pct(d.meta.devolucoes_casadas)} das unidades devolvidas voltaram para a venda de origem.</b> A base não traz essa ligação. Ela foi refeita por cliente, produto e ordem de chegada; quase todo o resto não tem venda anterior na base, que começa em dezembro de 2009.</p>
          <p><b>{num(d.meta.notas_canceladas)} notas canceladas sem dizer o produto.</b> Saíram com um código genérico, “Manual”. Foram achadas pelo valor, igual ao centavo ao de uma nota do mesmo cliente: mais {mil(d.meta.valor_notas_canceladas)} que não eram venda.</p>
          <p><b>{pct(sem.vendido / (sem.vendido + com.vendido))} da venda não tem cliente identificado.</b> Fica fora de tudo nesta página, porque não dá para saber se voltou.</p>
        </div>
        <Figura titulo={`${pct(1 - dosNovos / total)} da receita vem de quem já era cliente`} legenda={S}
          nota="Receita por mês, já sem as devoluções, em milhares de libras. O primeiro mês conta todo mundo como novo, porque a base começa ali, e fica fora do percentual."
          tabela={{ colunas: ["Mês", "Novos", "Voltaram"], linhas: meses.map((m, i) => [mesCurto(m.mes), num(novos[i]), num(voltam[i])]) }}>
          <Colunas rotulos={meses.map((m) => m.mes)} series={S} valores={[novos, voltam]} unidade="mil £" casas={0} altura={320}
            titulo={(i) => mesCurto(meses[i].mes)} eixoX={(i) => (i % 6 === 1 ? mesCurto(meses[i].mes) : "")} rotuloAria="Receita mensal de clientes novos e de clientes que voltaram" />
        </Figura>
      </div>
    </Secao>
  );
}

function Agir({ p }: { p: Previsao }) {
  const c = p.captura, i = c.n.findIndex((n) => n >= 500), r = p.resumo;
  const limite = (compras: number) => { for (let s = 0; s < 200; s++) if (probAtivo(p.parametros, compras - 1, 52, 52 + s) < 0.5) return s; return null; };
  const fiel = limite(24), medio = limite(6);
  return (
    <Decisoes itens={[
      { faca: "Montar a lista de ligação por gasto, sem modelo", porque: <>Os 500 clientes que mais gastaram trazem <b>{pct(c.gasto[i], 1)}</b> da receita dos seis meses seguintes; com o modelo, <b>{pct(c.modelo[i], 1)}</b>. São <b>{mil((c.modelo[i] - c.gasto[i]) * r.receita_real)}</b> a mais em seis meses, e um modelo para manter. O que não vale é ordenar por quem comprou por último: <b>{pct(c.recencia[i], 1)}</b>.</> },
      { faca: "Trocar o prazo único de inatividade por um de cada cliente", porque: <>Quem comprava 24 vezes por ano pede contato antes de <b>{fiel} semanas</b> de silêncio{medio ? <>; quem comprava 6 vezes, antes de <b>{medio}</b></> : null}. Depois disso, a chance de já ter saído passa da metade.</> },
      { faca: "Planejar o semestre pelo modelo e somar o Natal à parte", porque: <>O total de compras saiu com erro de <b>{pct(Math.abs(r.compras_previstas / r.compras_reais - 1), 1)}</b>, bom para estoque e equipe. A receita ficou <b>{pct(1 - r.receita_prevista / r.receita_real)}</b> abaixo, então ela precisa de um ajuste de temporada por cima.</> },
    ]} />
  );
}

function ComoFoiFeito({ d }: { d: Dados }) {
  const u = d.saude[d.saude.length - 1];
  return (
    <Secao titulo="Como foi feito">
      <ol className="etapas">
        <li><h3>Buscar</h3><p>Baixa a base da UCI e confere a assinatura do arquivo. Se a fonte mudar, a carga para.</p></li>
        <li><h3>Limpar</h3><p>Nenhuma linha some calada: a que não entra na conta sai com o motivo escrito, e um teste confere que entrada e saída batem.</p></li>
        <li><h3>Prever</h3><p>No dia do corte, o modelo só vê o que existia naquele dia. Devolução feita depois não vaza para o histórico.</p></li>
        <li><h3>Conferir</h3><p>{num(u.testes_ok)} testes de dado e 7 do modelo, um deles com 12 mil clientes simulados de comportamento conhecido.</p></li>
      </ol>
      <Auditado a={d.auditado} repo={REPO} />
      <p className="ressalva">Fonte: Online Retail II, UCI Machine Learning Repository (Chen, 2012). Vendas reais de dez/2009 a dez/2011; é uma base histórica, sem atualização. Muitos clientes são revendedores, então o ritmo de compra é maior que o de um consumidor comum. {num(u.linhas_bronze)} linhas processadas em {num(u.duracao_s)} segundos.</p>
    </Secao>
  );
}
