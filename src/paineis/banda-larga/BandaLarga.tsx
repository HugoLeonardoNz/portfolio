import { useCallback, useMemo, useState } from "react";
import { COR, rampa } from "../cores";
import { Barras, Figura, LinhaDica, Linhas, Opcoes, type Serie } from "../graficos";
import { Auditado, Decisoes, Moldura, Secao } from "../Moldura";
import { dataCurta, json, linhas, MESES, mesCurto, num, pct, useDados } from "../util";
import { Mapa } from "./Mapa";

const REPO = "https://github.com/HugoLeonardoNz/banda-larga-pipeline";
interface Brasil { mes: string; acessos: number; fibra: number; pequenos: number; prestadoras: number; provisorio: boolean; diferenca: number }
interface Uf { uf: string; acessos: number; fibra: number; pequenos: number }
interface Concorrente { concorrente: string; acessos: number; parte: number; top10: boolean }
interface Municipio { cod: string; nome: string; uf: string; acessos: number; fibra: number; pequenos: number; hhi: number; concorrentes: number; lider: string; parte_lider: number; densidade: number | null; instavel: boolean; mediana_6m: number | null }
interface Execucao { inicio: string; status: "sucesso" | "alerta" | "falha"; duracao_s: number; testes_ok?: number; testes_alerta?: number; linhas_bronze?: number }
interface Dados { brasil: Brasil[]; uf: Uf[]; concorrente: Concorrente[]; municipio: Municipio[]; malha: Int16Array; saude: Execucao[]; auditado: Auditado }

const P = "/dados/banda-larga";
async function buscar(): Promise<Dados> {
  const [b, bin, saude, auditado] = await Promise.all([
    json<Record<string, never>>(`${P}/banda-larga.json`),
    fetch(`${P}/malha.bin`).then((r) => { if (!r.ok) throw new Error("malha"); return r.arrayBuffer(); }),
    json<Execucao[]>(`${P}/saude.json`),
    json<Auditado>(`${P}/auditoria.json`),
  ]);
  return { brasil: linhas<Brasil>(b.brasil), uf: linhas<Uf>(b.uf), concorrente: linhas<Concorrente>(b.concorrente), municipio: linhas<Municipio>(b.municipio), malha: new Int16Array(bin), saude, auditado };
}
const mesLongo = (m: string) => `${MESES[Number(m.slice(5)) - 1]}/${m.slice(0, 4)}`;

export function BandaLarga() {
  const c = useDados(buscar);
  return <Moldura repo={REPO} carga={c.estado}>{c.estado === "pronto" && <Painel d={c.dados} />}</Moldura>;
}

function Painel({ d }: { d: Dados }) {
  const firmes = d.brasil.filter((b) => !b.provisorio);
  const r = firmes[firmes.length - 1], p = d.brasil[0];
  const um = d.municipio.filter((m) => m.parte_lider > 0.5).length;
  return (
    <>
      <header className="painel-topo caixa">
        <h1>Quem ligou o Brasil</h1>
        <p className="painel-pergunta">
          Em sete anos a internet fixa trocou o cobre pela fibra. Quem puxou o cabo não foram só as gigantes,
          e em muita cidade ainda manda uma empresa só. Onde?
        </p>
      </header>
      <main>
        <section className="caixa abertura" aria-label="Resumo">
          <div className="manchete">
            <span className="manchete-valor">{num(r.fibra * 100)}<small>%</small></span>
            <span className="manchete-rotulo">da internet fixa é fibra em {mesLongo(r.mes)}. Em {mesLongo(p.mes)} eram {pct(p.fibra)}.</span>
          </div>
          <dl className="apoios">
            <div><dt>Acessos no país</dt><dd>{num(r.acessos / 1e6, 1)} mi</dd></div>
            <div><dt>Nas mãos de provedores de pequeno porte</dt><dd>{pct(r.pequenos)}</dd></div>
            <div><dt>Municípios onde uma empresa tem mais da metade</dt><dd>{num(um)} de {num(d.municipio.length)}</dd></div>
          </dl>
        </section>
        <Onde m={d.municipio} malha={d.malha} />
        <Virada b={d.brasil} />
        <Quem c={d.concorrente} uf={d.uf} />
        <Entrar m={d.municipio} />
        <ComoFoiFeito d={d} />
      </main>
    </>
  );
}

type Camada = "lider" | "fibra" | "pequenos";
const CAMADAS: Record<Camada, { nome: string; v: (m: Municipio) => number; titulo: (m: Municipio[]) => string; nota: string }> = {
  lider: { nome: "Domínio da líder", v: (m) => m.parte_lider, nota: "Parte dos acessos que está com a maior empresa de cada município. Mais claro, menos escolha.",
    titulo: (l) => `Em ${num(l.filter((m) => m.parte_lider > 0.9).length)} municípios, uma empresa tem mais de 90% dos acessos` },
  fibra: { nome: "Fibra", v: (m) => m.fibra, nota: "Parte dos acessos que já é fibra. Mais claro, mais fibra.",
    titulo: (l) => `${num(l.filter((m) => m.fibra < 0.5).length)} municípios ainda têm menos da metade em fibra` },
  pequenos: { nome: "Provedor pequeno", v: (m) => m.pequenos, nota: "Parte dos acessos com provedores de pequeno porte. Mais claro, mais provedor local.",
    titulo: (l) => `Em ${pct(l.filter((m) => m.pequenos > 0.5).length / l.length)} dos municípios, os pequenos são maioria` },
};
const semAcento = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

function Onde({ m, malha }: { m: Municipio[]; malha: Int16Array }) {
  const [camada, setCamada] = useState<Camada>("lider");
  const [foco, setFoco] = useState<number | null>(() => m.findIndex((x) => x.cod === "3106200"));
  const [busca, setBusca] = useState("");
  const c = CAMADAS[camada];
  const cor = useCallback((i: number) => rampa(0.08 + 0.92 * CAMADAS[camada].v(m[i])), [camada, m]);
  const achados = useMemo(() => {
    const q = semAcento(busca.trim());
    if (q.length < 2) return [];
    return m.map((x, i) => ({ x, i, n: semAcento(x.nome) })).filter((a) => a.n.includes(q))
      .sort((a, b) => Number(b.n.startsWith(q)) - Number(a.n.startsWith(q)) || b.x.acessos - a.x.acessos).slice(0, 6);
  }, [busca, m]);
  const s = foco === null || foco < 0 ? null : m[foco];
  return (
    <Secao titulo="Onde falta escolha">
      <Figura titulo={c.titulo(m)} nota={c.nota}>
        <div className="fig-controle">
          <Opcoes rotulo="Mostrar" valor={camada} mudar={setCamada} opcoes={(Object.keys(CAMADAS) as Camada[]).map((v) => ({ v, nome: CAMADAS[v].nome }))} />
        </div>
        <div className="mapa-grade">
          <div>
            <Mapa malha={malha} n={m.length} cor={cor} foco={s ? foco : null} aoFocar={setFoco} rotuloAria={`Mapa dos municípios do Brasil por ${c.nome.toLowerCase()}`} />
            <div className="escala" aria-hidden><span>0%</span><i style={{ background: `linear-gradient(90deg, ${[0, 0.25, 0.5, 0.75, 1].map((t) => rampa(0.08 + 0.92 * t)).join(",")})` }} /><span>100%</span></div>
          </div>
          <div className="ficha-mun">
            <label htmlFor="busca-mun">Procure um município</label>
            <input id="busca-mun" type="search" autoComplete="off" value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Ex.: Santa Luzia" />
            {achados.length > 0 && (
              <ul className="achados">{achados.map(({ x, i }) => (
                <li key={x.cod}><button type="button" onClick={() => { setFoco(i); setBusca(""); }}>{x.nome} <span>{x.uf}</span></button></li>
              ))}</ul>
            )}
            {busca.trim().length >= 2 && !achados.length && <p className="aviso">Nenhum município com esse nome.</p>}
            {s && (
              <div aria-live="polite">
                <h4>{s.nome}, {s.uf}</h4>
                <dl className="apoios">
                  <div><dt>Maior empresa</dt><dd>{s.lider}</dd></div>
                  <div><dt>Parte dela</dt><dd>{pct(s.parte_lider)}</dd></div>
                  <div><dt>Concorrentes com acesso ativo</dt><dd>{num(s.concorrentes)}</dd></div>
                  <div><dt>Em fibra</dt><dd>{pct(s.fibra)}</dd></div>
                  <div><dt>Com provedor pequeno</dt><dd>{pct(s.pequenos)}</dd></div>
                  <div><dt>Acessos</dt><dd>{num(s.acessos)}</dd></div>
                </dl>
                {s.instavel && s.mediana_6m !== null && <p className="aviso">Leitura instável: nos seis meses anteriores o normal aqui eram {num(s.mediana_6m)} acessos. Salto assim costuma ser provedor que atrasou ou mudou a declaração, não mercado.</p>}
              </div>
            )}
          </div>
        </div>
      </Figura>
    </Secao>
  );
}

function Virada({ b }: { b: Brasil[] }) {
  const S: Serie[] = [{ id: "f", nome: "Fibra", cor: COR.azul }, { id: "p", nome: "Provedores de pequeno porte", cor: COR.ambar }];
  const prov = b.filter((x) => x.provisorio);
  // "Passou da metade" = primeiro mês a partir do qual nunca mais voltou para baixo.
  const metade = (k: "fibra" | "pequenos") => b[b.findLastIndex((x) => x[k] <= 0.5) + 1];
  const passou = metade("fibra"), peq = metade("pequenos");
  const firme = b.filter((x) => !x.provisorio).at(-1)!;
  return (
    <Secao titulo="A virada">
      <Figura titulo={`A fibra passou da metade em ${mesLongo(passou.mes)}; os pequenos, em ${mesLongo(peq.mes)}`}
        nota={<>Parte dos acessos do país, mês a mês. Em {mesLongo(firme.mes)} a fibra tinha {pct(firme.fibra, 1)} e os pequenos, {pct(firme.pequenos, 1)}. O porte é o que a Anatel atribui hoje a cada empresa, aplicado à série toda.</>}
        legenda={S}
        tabela={{ colunas: ["Mês", "Fibra", "Pequenos", "Acessos (mi)"], linhas: b.map((x) => [mesCurto(x.mes) + (x.provisorio ? " (provisório)" : ""), pct(x.fibra, 1), pct(x.pequenos, 1), num(x.acessos / 1e6, 1)]) }}>
        <Linhas n={b.length} series={S} valores={[b.map((x) => x.fibra), b.map((x) => x.pequenos)]} topo={1} altura={340} formatoY={(v) => pct(v)}
          eixoX={b.map((x, i) => ({ i, texto: x.mes.slice(0, 4), m: x.mes })).filter((x) => x.m.endsWith("-01"))}
          dica={(i) => <><strong>{mesLongo(b[i].mes)}{b[i].provisorio ? ", provisório" : ""}</strong><LinhaDica cor={S[0].cor} nome="Fibra" valor={pct(b[i].fibra, 1)} /><LinhaDica cor={S[1].cor} nome="Pequenos" valor={pct(b[i].pequenos, 1)} /><LinhaDica nome="Prestadoras" valor={num(b[i].prestadoras)} /></>}
          rotuloAria="Participação da fibra e dos provedores de pequeno porte desde 2019" />
      </Figura>
      {prov.length > 0 && <p className="ressalva">{prov.map((x) => mesLongo(x.mes)).join(" e ")} ainda {prov.length > 1 ? "são provisórios" : "é provisório"}: nem todas as prestadoras reportaram, e a Anatel completa depois.
        Todo retrato desta página é de {mesLongo(firme.mes)}, o último mês com pelo menos 98% delas.</p>}
    </Secao>
  );
}

function Quem({ c, uf }: { c: Concorrente[]; uf: Uf[] }) {
  const [por, setPor] = useState<"pequenos" | "fibra">("pequenos");
  const nomeadas = c.filter((x) => x.top10), demais = c.find((x) => !x.top10 && /pequenos/.test(x.concorrente));
  const minoria = uf.filter((x) => x.pequenos < 0.5).map((x) => x.uf), menor = [...uf].sort((a, b) => a.fibra - b.fibra)[0];
  const ordem = [...uf].sort((a, b) => b[por] - a[por]);
  return (
    <Secao titulo="Quem são">
      <div className="pilha">
        <Figura titulo={demais ? `Fora das dez maiores, os provedores pequenos somam ${pct(demais.parte)}` : "As dez maiores"}
          nota="As dez maiores empresas do país e a parte de cada uma nos acessos. Empresas do mesmo grupo contam juntas.">
          <Barras itens={nomeadas.map((x) => ({ id: x.concorrente, nome: x.concorrente, v: x.parte }))} valor={(v) => pct(v, 1)} detalhe={(id) => `${num(c.find((x) => x.concorrente === id)!.acessos / 1e6, 1)} mi`} />
        </Figura>
        <Figura titulo={por === "pequenos" ? `O provedor pequeno só é minoria em ${new Intl.ListFormat("pt-BR").format(minoria)}` : `${menor.uf} é o estado com menos fibra: ${pct(menor.fibra)}`} nota="Por estado, do maior para o menor.">
          <div className="fig-controle"><Opcoes rotulo="Medir" valor={por} mudar={setPor} opcoes={[{ v: "pequenos", nome: "Provedor pequeno" }, { v: "fibra", nome: "Fibra" }]} /></div>
          <div className="em-colunas"><Barras itens={ordem.map((x) => ({ id: x.uf, nome: x.uf, v: x[por] }))} valor={(v) => pct(v)} /></div>
        </Figura>
      </div>
    </Secao>
  );
}

/** Onde uma empresa manda, a fibra não chegou e já há clientes para disputar. */
function Entrar({ m }: { m: Municipio[] }) {
  const firmes = m.filter((x) => !x.instavel);
  const alvo = firmes.filter((x) => x.parte_lider > 0.5 && x.fibra < 0.5 && x.acessos >= 2000).sort((a, b) => b.acessos * (1 - b.fibra) - a.acessos * (1 - a.fibra));
  const semFibra = alvo.reduce((s, x) => s + x.acessos * (1 - x.fibra), 0);
  const satelite = alvo.filter((x) => x.lider === "Starlink"), cabo = alvo.filter((x) => x.lider !== "Starlink");
  const disputado = firmes.filter((x) => x.acessos >= 2000 && x.parte_lider < 0.3 && x.fibra > 0.9).length;
  if (!cabo.length || !satelite.length) return null;
  return (
    <>
      <Secao titulo="Onde entrar primeiro" nota="Três filtros sobre o mapa: uma empresa com mais da metade dos acessos, menos da metade em fibra e pelo menos 2 mil acessos ativos. Cidade com leitura instável fica de fora. O dado não diz quanto custa chegar lá, e boa parte da lista é Amazônia.">
        <Figura titulo={`${num(alvo.length)} cidades passam nos três filtros, com ${num(semFibra / 1000)} mil acessos ainda fora da fibra`} nota="As dez com mais acessos para converter.">
          <div className="rola"><table className="tab-entrar">
            <thead><tr><th scope="col">Município</th><th scope="col">UF</th><th scope="col">Quem manda</th><th scope="col">Parte dela</th><th scope="col">Fibra</th><th scope="col">Sem fibra</th></tr></thead>
            <tbody>{alvo.slice(0, 10).map((x) => (
              <tr key={x.cod}><td>{x.nome}</td><td>{x.uf}</td><td>{x.lider}</td><td>{pct(x.parte_lider)}</td><td>{pct(x.fibra)}</td><td>{num(x.acessos * (1 - x.fibra))}</td></tr>
            ))}</tbody>
          </table></div>
        </Figura>
      </Secao>
      <Decisoes itens={[
        { faca: `Expansão comum: começar por ${cabo[0].nome} (${cabo[0].uf})`, porque: <>Em <b>{num(cabo.length)}</b> das {num(alvo.length)} cidades quem manda é um provedor de rede em terra: já dá para operar ali, falta trocar a tecnologia. Só em {cabo[0].nome} são <b>{num(cabo[0].acessos * (1 - cabo[0].fibra))}</b> acessos sem fibra.</> },
        { faca: "Tratar o resto como projeto de rede longa", porque: <>Nas outras <b>{num(satelite.length)}</b>, a líder é a Starlink. Quando o satélite passa da metade, a barreira costuma ser levar o cabo até a cidade, não o cliente. A conta ali começa pelo transporte.</> },
        { faca: "Não disputar só com fibra onde ela já é regra", porque: <>Em <b>{num(disputado)}</b> cidades a fibra passa de 90% e ninguém tem 30% dos acessos. Ali a tecnologia não diferencia; sobra preço e atendimento, que este dado não mede.</> },
      ]} />
    </>
  );
}

function ComoFoiFeito({ d }: { d: Dados }) {
  const u = d.saude[d.saude.length - 1];
  const situacao = { sucesso: "Tudo certo", alerta: "Certo, com aviso", falha: "Falhou" }[u.status];
  const firme = d.brasil.filter((x) => !x.provisorio).at(-1)!;
  return (
    <Secao titulo="Como foi feito">
      <ol className="etapas">
        <li><h3>Buscar</h3><p>A Anatel publica um zip de 1 GB. O pipeline lê só o índice dele, pela rede, e baixa apenas os arquivos que mudaram.</p></li>
        <li><h3>Modelar</h3><p>dbt sobre DuckDB. Cada empresa concorre pelo grupo econômico ou pela raiz do CNPJ, para filial não virar concorrente.</p></li>
        <li><h3>Conferir</h3><p>O total bate com o número oficial da Anatel nos {num(d.brasil.length)} meses, com diferença zero.</p></li>
        <li><h3>Desconfiar</h3><p>Mês que a Anatel ainda está completando entra na série, marcado, mas não serve de retrato.</p></li>
      </ol>
      <dl className="saude">
        <div><dt>Última execução</dt><dd><i className={`sinal sinal-${u.status}`} aria-hidden />{situacao}</dd></div>
        <div><dt>Quando</dt><dd>{dataCurta(u.inicio)}</dd></div>
        <div><dt>Linhas na base</dt><dd>{num((u.linhas_bronze ?? 0) / 1e6, 1)} mi</dd></div>
        <div><dt>Testes de dado</dt><dd>{num(u.testes_ok ?? 0)} passaram</dd></div>
        <div><dt>Duração</dt><dd>{num(u.duracao_s)} s</dd></div>
        <div><dt>Mês de referência</dt><dd>{mesLongo(firme.mes)}</dd></div>
      </dl>
      <Auditado a={d.auditado} repo={REPO} />
      <p className="ressalva">Fonte: Anatel, Dados Abertos (acessos de banda larga fixa). Malha municipal: IBGE. Nos municípios não entram chips de máquina (M2M), que não são cliente de internet; nos totais do país e dos estados entram, como na conta oficial. Cada empresa declara os próprios acessos: em {num(d.municipio.filter((x) => x.instavel).length)} municípios o total
        ficou mais de 25% longe do normal dos seis meses anteriores, e a ficha deles avisa. Lugar com poucos acessos oscila mais.</p>
    </Secao>
  );
}
