import { useMemo, useState } from "react";
import { Barras, Calor, Colunas, Figura, LinhaDica, Linhas, Opcoes, type Serie } from "../graficos";
import { COR } from "../cores";
import { comSinal, dataCurta, MESES, mesCurto, num, pct, somar, useDados } from "../util";
import { buscar, type Dados, type Fonte } from "./dados";
import { EFICIENCIA, simular } from "./simulador";
import { Auditado, Decisoes, Moldura, Secao } from "../Moldura";

const REPO = "https://github.com/HugoLeonardoNz/energia-cortada";
type FiltroFonte = "todas" | Fonte;
const NOME_FONTE: Record<Fonte, string> = { eolica: "Eólica", solar: "Solar" };
const RAZOES: Serie[] = [
  { id: "ENE", nome: "Sobra de energia", cor: COR.azul },
  { id: "CNF", nome: "Segurança da rede", cor: COR.ambar },
  { id: "REL", nome: "Linha indisponível", cor: COR.verde },
];
const DIAS = ["seg", "ter", "qua", "qui", "sex", "sáb", "dom"];
const UF: Record<string, string> = {
  RN: "Rio Grande do Norte", BA: "Bahia", MG: "Minas Gerais", PI: "Piauí", CE: "Ceará", PB: "Paraíba", PE: "Pernambuco",
  RS: "Rio Grande do Sul", SP: "São Paulo", MA: "Maranhão", GO: "Goiás", MS: "Mato Grosso do Sul", SC: "Santa Catarina",
};
const twh = (gwh: number, casas = 1) => num(gwh / 1000, casas);
const soma = <T,>(l: T[], f: (t: T) => number) => l.reduce((s, t) => s + f(t), 0);

export function Energia() {
  const c = useDados(buscar);
  return (
    <Moldura repo={REPO} carga={c.estado}>
      {c.estado === "pronto" && <Painel d={c.dados} />}
    </Moldura>
  );
}

function Painel({ d }: { d: Dados }) {
  const anoFinal = Number(d.meta.ate.slice(0, 4));
  const anos = [2023, 2024, 2025, 2026, 2027, 2028].filter((a) => a <= anoFinal);
  const [ano, setAno] = useState(anoFinal);
  const [fonte, setFonte] = useState<FiltroFonte>("todas");
  const [uf, setUf] = useState<string | null>(null);
  const daFonte = (f: Fonte) => fonte === "todas" || f === fonte;
  const parcial = ano === anoFinal && !d.meta.ate.endsWith("12-31");
  const rotuloAno = parcial ? `${ano}, até ${dataCurta(d.meta.ate).slice(0, 5)}` : `${ano}`;

  const mensal = d.mensal.filter((m) => daFonte(m.fonte));
  const doAno = mensal.filter((m) => m.mes.startsWith(`${ano}`));
  const cortado = soma(doAno, (m) => m.cortado), gerado = soma(doAno, (m) => m.gerado);
  const fracao = cortado / (cortado + gerado || 1);

  const dias = d.dia.filter((x) => x.dia.startsWith(`${ano}`) && daFonte(x.fonte));
  // A carga é do sistema e se repete nas duas fontes: uma por dia.
  const cargas = new Map(dias.filter((x) => x.carga !== null).map((x) => [x.dia, x.carga as number]));
  const cargaMedia = soma([...cargas.values()], (v) => v) / (cargas.size || 1);
  const diasDeConsumo = cortado / (cargaMedia * 24 || 1);

  return (
    <>
      <header className="painel-topo caixa">
        <h1>Energia cortada</h1>
        <p className="painel-pergunta">
          O Brasil manda parque eólico e solar parar de gerar, com vento soprando e sol a pino.
          Quanto se perde, quando, onde, por quê, e o que uma bateria salvaria?
        </p>
      </header>

      <div className="filtros"><div className="caixa filtros-in">
        <Opcoes rotulo="Ano" valor={ano} mudar={setAno} opcoes={anos.map((a) => ({ v: a, nome: `${a}` }))} />
        <Opcoes rotulo="Fonte" valor={fonte} mudar={setFonte}
          opcoes={[{ v: "todas", nome: "Todas" }, { v: "eolica", nome: "Eólica" }, { v: "solar", nome: "Solar" }]} />
      </div></div>

      <main>
        <section className="caixa abertura" aria-label="Resumo do ano">
          <div className="manchete">
            <span className="manchete-valor">{twh(cortado)} <small>TWh</small></span>
            <span className="manchete-rotulo">cortados em {rotuloAno}</span>
          </div>
          {cortado > 0 ? (
            <dl className="apoios">
              <div><dt>Do que poderia ter sido gerado</dt><dd>{pct(fracao, 1)}</dd></div>
              <div><dt>Equivale ao consumo do país inteiro por</dt><dd>{num(diasDeConsumo, 1)} dias</dd></div>
              <div><dt>Usinas acompanhadas a cada 30 minutos</dt><dd>{num(d.meta.usinas)}</dd></div>
            </dl>
          ) : <p className="apoio-vazio">A ONS só publica o corte solar a partir de abril de 2024.</p>}
        </section>

        <Quanto mensal={mensal} ano={ano} />
        {cortado > 0 && <>
          <Quando d={d} ano={ano} rotuloAno={rotuloAno} daFonte={daFonte} />
          <PorQue doAno={doAno} rotuloAno={rotuloAno} />
          <Onde d={d} ano={ano} daFonte={daFonte} doAno={doAno} uf={uf} setUf={setUf} rotuloAno={rotuloAno} />
        </>}
        <Bateria d={d} anoFinal={anoFinal} />
        <Auditoria d={d} />
        <Agir d={d} ano={anoFinal} />
        <ComoFoiFeito d={d} />
      </main>
    </>
  );
}

function Quanto({ mensal, ano }: { mensal: Dados["mensal"]; ano: number }) {
  const meses = [...new Set(mensal.map((m) => m.mes))].sort();
  const mapa = somar(mensal, (m) => `${m.mes}|${m.razao}`, (m) => m.cortado);
  const valores = RAZOES.map((r) => meses.map((m) => mapa.get(`${m}|${r.id}`) ?? 0));
  const total = meses.map((_, i) => valores.reduce((s, v) => s + v[i], 0));
  const pico = total.indexOf(Math.max(...total));
  return (
    <Secao titulo="Quanto">
      <Figura titulo={`O pico foi ${mesCurto(meses[pico])}, com ${twh(total[pico])} TWh num mês só`}
        nota="Energia cortada por mês, em GWh, pelo motivo que a ONS registrou. O ano escolhido fica aceso."
        legenda={RAZOES}
        tabela={{ colunas: ["Mês", ...RAZOES.map((r) => r.nome), "Total (GWh)"], linhas: meses.map((m, i) => [mesCurto(m), ...valores.map((v) => num(v[i], 1)), num(total[i], 1)]) }}>
        <Colunas rotulos={meses} series={RAZOES} valores={valores} unidade="GWh" altura={320}
          aceso={(i) => meses[i].startsWith(`${ano}`)} titulo={(i) => mesCurto(meses[i])}
          eixoX={(i) => (meses[i].endsWith("-01") ? meses[i].slice(0, 4) : "")}
          rotuloAria="Colunas empilhadas: energia cortada por mês e motivo" />
      </Figura>
    </Secao>
  );
}

function Quando({ d, ano, rotuloAno, daFonte }: { d: Dados; ano: number; rotuloAno: string; daFonte: (f: Fonte) => boolean }) {
  const horas = d.hora.filter((h) => h.mes.startsWith(`${ano}`) && daFonte(h.fonte));
  const mapa = somar(horas, (h) => `${h.mes.slice(5)}|${h.hora}`, (h) => h.cortado);
  const meses = [...new Set(d.dia.filter((x) => x.dia.startsWith(`${ano}`) && daFonte(x.fonte)).map((x) => x.dia.slice(5, 7)))].sort();
  const total = soma(horas, (h) => h.cortado);
  const manha = soma(horas.filter((h) => h.hora >= 8 && h.hora < 14), (h) => h.cortado) / (total || 1);

  const porDia = somar(d.dia.filter((x) => x.dia.startsWith(`${ano}`) && daFonte(x.fonte)), (x) => x.dia, (x) => x.cortado);
  const soma7 = new Array<number>(7).fill(0), n7 = new Array<number>(7).fill(0);
  porDia.forEach((v, dia) => { const k = (new Date(`${dia}T12:00:00Z`).getUTCDay() + 6) % 7; soma7[k] += v; n7[k]++; });
  const media = soma7.map((v, i) => v / (n7[i] || 1));
  const util = media.slice(0, 5).reduce((a, b) => a + b, 0) / 5;
  const vezes = media[6] / (util || 1);

  return (
    <Secao titulo="Quando">
      <div className="dupla dupla-larga">
        <Figura titulo={`${pct(manha)} do corte acontece entre 8h e 14h`}
          nota={`GWh cortados por mês e hora do dia, ${rotuloAno}. Quanto mais claro, mais energia perdida.`}
          tabela={{ colunas: ["Hora", ...meses.map((m) => MESES[Number(m) - 1])], linhas: Array.from({ length: 24 }, (_, h) => [`${h}h`, ...meses.map((m) => num(mapa.get(`${m}|${h}`) ?? 0, 1))]) }}>
          <Calor linhas={Array.from({ length: 24 }, (_, h) => `${h}h`)} colunas={meses.map((m) => MESES[Number(m) - 1])}
            valor={(l, c) => mapa.get(`${meses[c]}|${l}`) ?? 0} eixoY={(l) => (l % 3 === 0 ? `${l}h` : "")}
            dica={(l, c) => <><strong>{MESES[Number(meses[c]) - 1]}, {l}h às {l + 1}h</strong><LinhaDica nome="Cortado" valor={`${num(mapa.get(`${meses[c]}|${l}`) ?? 0, 1)} GWh`} /></>}
            rotuloAria="Mapa de calor da energia cortada por mês e hora" />
        </Figura>
        <Figura titulo={`Domingo corta ${num(vezes, 1)}× um dia útil`}
          nota="Média de GWh cortados por dia da semana. No domingo o consumo cai, e o vento e o sol não sabem disso."
          tabela={{ colunas: ["Dia", "GWh por dia"], linhas: DIAS.map((x, i) => [x, num(media[i], 1)]) }}>
          <Colunas rotulos={DIAS} series={[{ id: "m", nome: "Média por dia", cor: COR.azul }]} valores={[media]} unidade="GWh" altura={384}
            aceso={(i) => i >= 5} rotuloAria="Média de energia cortada por dia da semana" />
        </Figura>
      </div>
    </Secao>
  );
}

function PorQue({ doAno, rotuloAno }: { doAno: Dados["mensal"]; rotuloAno: string }) {
  const total = soma(doAno, (m) => m.cortado);
  const partes = RAZOES.map((r) => {
    const l = doAno.filter((m) => m.razao === r.id);
    const v = soma(l, (m) => m.cortado), comPreco = v - soma(l, (m) => m.sem_cmo);
    return { ...r, v, f: v / (total || 1), zero: comPreco > 0 ? soma(l, (m) => m.cmo_zero) / comPreco : 0 };
  });
  const maior = partes.reduce((a, b) => (b.v > a.v ? b : a));
  const texto: Record<string, string> = {
    ENE: "Havia mais geração do que consumo. Linha nova não resolve; guardar a energia ou deslocar o consumo, sim.",
    CNF: "A energia tinha para onde ir, mas passar tudo pela rede deixaria o sistema frágil a uma falha.",
    REL: "Linha ou equipamento de transmissão fora de operação.",
  };
  return (
    <Secao titulo="Por quê">
      <Figura titulo={`${maior.nome} explica ${pct(maior.f)} do corte`} nota={`Participação de cada motivo na energia cortada, ${rotuloAno}.`}>
        <div className="partida" role="img" aria-label={partes.map((p) => `${p.nome} ${pct(p.f)}`).join(", ")}>
          {partes.map((p) => p.f > 0 && <div key={p.id} style={{ flexGrow: p.f, background: p.cor }}>{p.f > 0.07 && pct(p.f)}</div>)}
        </div>
        <ul className="motivos">
          {partes.map((p) => (
            <li key={p.id}>
              <h4><i style={{ background: p.cor }} aria-hidden />{p.nome}</h4>
              <p className="motivos-valor">{twh(p.v, 2)} TWh</p>
              <p>{texto[p.id]}</p>
              {p.v > 0 && <p className="motivos-preco">Em <b>{pct(p.zero)}</b> dessa energia, o custo de gerar mais 1 MWh no sistema era de até R$ 1.</p>}
            </li>
          ))}
        </ul>
      </Figura>
    </Secao>
  );
}

function Onde({ d, ano, daFonte, doAno, uf, setUf, rotuloAno }: {
  d: Dados; ano: number; daFonte: (f: Fonte) => boolean; doAno: Dados["mensal"]; uf: string | null; setUf: (u: string | null) => void; rotuloAno: string;
}) {
  const corte = somar(doAno, (m) => m.uf, (m) => m.cortado), ger = somar(doAno, (m) => m.uf, (m) => m.gerado);
  const ufs = [...corte].filter(([, v]) => v >= 1).sort((a, b) => b[1] - a[1]);
  const total = soma(ufs, (u) => u[1]);
  const parte = (u: string) => (corte.get(u) ?? 0) / ((corte.get(u) ?? 0) + (ger.get(u) ?? 0) || 1);
  const ativo = uf && corte.has(uf) ? uf : null;
  const conj = d.conjunto.filter((c) => c.ano === ano && daFonte(c.fonte) && (!ativo || c.uf === ativo)).slice(0, 10);
  const dois = (ufs[0][1] + (ufs[1]?.[1] ?? 0)) / (total || 1);
  return (
    <Secao titulo="Onde">
      <div className="dupla">
        <Figura titulo={ufs.length > 1 ? `${UF[ufs[0][0]]} e ${UF[ufs[1][0]]} concentram ${pct(dois)}` : UF[ufs[0][0]]}
          nota="GWh cortados por estado e a parte da geração possível que se perdeu. Clique num estado para filtrar as usinas.">
          <Barras itens={ufs.map(([u, v]) => ({ id: u, nome: UF[u] ?? u, v }))} valor={(v) => num(v)} detalhe={(u) => pct(parte(u))}
            ativo={ativo} aoClicar={(u) => setUf(u === ativo ? null : u)} />
        </Figura>
        <Figura titulo={ativo ? `As usinas mais cortadas: ${UF[ativo]}` : "As dez usinas mais cortadas do país"}
          nota={`Conjuntos de usinas ligados no mesmo ponto da rede, ${rotuloAno}.`}>
          <div className="rola"><table className="tab-usinas">
            <thead><tr><th scope="col">Conjunto</th><th scope="col">UF</th><th scope="col">Fonte</th><th scope="col">GWh</th><th scope="col">Perdido</th></tr></thead>
            <tbody>{conj.map((c) => (
              <tr key={`${c.conjunto}-${c.fonte}`}><td>{c.conjunto.replace(/^Conj\.\s*/, "")}</td><td>{c.uf}</td><td>{NOME_FONTE[c.fonte]}</td>
                <td>{num(c.cortado)}</td><td>{pct(c.cortado / (c.cortado + c.gerado))}</td></tr>
            ))}</tbody>
          </table></div>
        </Figura>
      </div>
    </Secao>
  );
}

const MAX_GW = 30;

function Bateria({ d, anoFinal }: { d: Dados; anoFinal: number }) {
  const [gw, setGw] = useState(10);
  const [horas, setHoras] = useState(4);
  const [ano, setAno] = useState(anoFinal);
  const [rede, setRede] = useState(false);

  const { serie, trava, inicio } = useMemo(() => {
    const t0 = Date.parse(`${d.meta.serie_inicio}Z`);
    const pos = (a: number) => Math.max(0, Math.min(d.meta.serie_n, (Date.UTC(a, 0, 1) - t0) / 1_800_000));
    const i = pos(ano), f = pos(ano + 1);
    const s = new Float32Array(f - i);
    for (let k = 0; k < s.length; k++) s[k] = d.energetico[i + k] + (rede ? d.rede[i + k] : 0);
    return { serie: s, trava: rede ? undefined : d.rede.subarray(i, f), inicio: t0 + i * 1_800_000 };
  }, [d, ano, rede]);

  const r = useMemo(() => simular(serie, gw, horas, true, trava), [serie, trava, gw, horas]);
  const curva = useMemo(() => Array.from({ length: MAX_GW + 1 }, (_, g) => {
    const x = simular(serie, g, horas, false, trava);
    return x.cortado ? x.guardado / x.cortado : 0;
  }), [serie, trava, horas]);
  const diasNoAno = serie.length / 48;

  // A semana que contém o dia de maior corte: o caso difícil, não o bonito.
  const semana = useMemo(() => {
    let melhor = 0, max = -1;
    for (let k = 0; k + 48 <= serie.length; k += 48) {
      let s = 0;
      for (let j = 0; j < 48; j++) s += serie[k + j];
      if (s > max) { max = s; melhor = k; }
    }
    return Math.max(0, Math.min(serie.length - 336, melhor - 144));
  }, [serie]);
  const fatia = Array.from({ length: Math.min(336, serie.length) }, (_, i) => semana + i);
  const guardado = fatia.map((i) => r.serie![i] / 1000), perdido = fatia.map((i) => Math.max(0, (serie[i] - r.serie![i]) / 1000));
  const quando = (i: number) => new Date(inicio + i * 1_800_000).toISOString();
  const salva = r.cortado ? r.guardado / r.cortado : 0;
  const ganho = (curva[Math.min(MAX_GW, gw + 1)] - curva[gw]) * 100;

  return (
    <Secao titulo="E se houvesse bateria?"
      nota="Este é um simulador. Mexa no tamanho da bateria: a conta roda aqui no seu navegador, sobre cada meia hora do ano. Os filtros do topo não valem para esta parte.">
      <div className="simulador">
        <div className="controles">
          <label>
            <span>Potência <output>{gw} GW</output></span>
            <input type="range" min={1} max={MAX_GW} value={gw} onChange={(e) => setGw(Number(e.target.value))} />
          </label>
          <label>
            <span>Duração <output>{horas} h</output></span>
            <input type="range" min={1} max={12} value={horas} onChange={(e) => setHoras(Number(e.target.value))} />
          </label>
          <Opcoes rotulo="Ano" valor={ano} mudar={setAno} opcoes={[2025, 2026, 2027, 2028].filter((a) => a <= anoFinal).map((a) => ({ v: a, nome: `${a}` }))} />
          <Opcoes rotulo="Cortes" valor={rede ? "todos" : "sobra"} mudar={(v) => setRede(v === "todos")}
            opcoes={[{ v: "sobra", nome: "Só sobra de energia" }, { v: "todos", nome: "Todos" }]} />
          {rede && <p className="aviso">Com os cortes de rede, a conta supõe uma bateria do lado de cada usina travada. É bem mais otimista.</p>}
        </div>
        <dl className="saidas">
          <div className="saida-principal"><dt>do corte{rede ? "" : " por sobra"} seria guardado</dt><dd>{pct(salva)}</dd></div>
          <div><dt>devolvidos à rede, já com a perda de {pct(1 - EFICIENCIA)}</dt><dd>{num(r.entregue / 1e6, 1)} TWh</dd></div>
          <div><dt>cargas completas por ano</dt><dd>{num(diasNoAno ? (r.ciclos / diasNoAno) * 365 : 0)}</dd></div>
        </dl>
      </div>
      <div className="dupla">
        <Figura titulo="A pior semana do ano, com essa bateria"
          nota={`GW cortados a cada meia hora, de ${dataCurta(quando(fatia[0]))} a ${dataCurta(quando(fatia[fatia.length - 1]))}.`}
          legenda={[{ id: "g", nome: "Guardado na bateria", cor: COR.azul }, { id: "p", nome: "Ainda perdido", cor: COR.apagado }]}>
          <Linhas n={fatia.length} area series={[{ id: "g", nome: "Guardado", cor: COR.azul }, { id: "p", nome: "Perdido", cor: COR.apagado }]}
            valores={[guardado, perdido]} eixoX={[0, 1, 2, 3, 4, 5, 6].map((k) => ({ i: k * 48 + 24, texto: DIAS[(new Date(quando(fatia[0])).getUTCDay() + 6 + k) % 7] }))}
            dica={(i) => <><strong>{dataCurta(quando(fatia[i])).slice(0, 5)}, {quando(fatia[i]).slice(11, 16)}</strong>
              <LinhaDica cor={COR.azul} nome="Guardado" valor={`${num(guardado[i], 1)} GW`} /><LinhaDica cor={COR.apagado} nome="Perdido" valor={`${num(perdido[i], 1)} GW`} /></>}
            rotuloAria="Área empilhada da energia guardada e perdida na pior semana" />
        </Figura>
        <Figura titulo={gw < MAX_GW ? `O próximo GW salvaria mais ${num(ganho, 1)} pontos` : "Daqui para cima quase nada muda"}
          nota={`Parte do corte guardada conforme a potência, com ${horas} h de duração. A curva deita: o primeiro GW trabalha quase todo dia, o último só nos picos.`}>
          <Linhas n={MAX_GW + 1} series={[{ id: "c", nome: "Guardado", cor: COR.azul }]} valores={[curva]} topo={1} marca={gw}
            formatoY={(v) => pct(v)} eixoX={[0, 10, 20, 30].map((i) => ({ i, texto: `${i} GW` }))}
            dica={(i) => <><strong>{i} GW × {horas} h</strong><LinhaDica cor={COR.azul} nome="Guardado" valor={pct(curva[i], 1)} /></>}
            rotuloAria="Curva da parte do corte guardada conforme a potência da bateria" />
        </Figura>
      </div>
      <p className="ressalva">
        É um teto, não um projeto. A bateria carrega sempre que há corte e devolve quando não há nenhum; a rede entre ela e a usina
        não entra na conta, nem o custo.
      </p>
    </Secao>
  );
}

function Auditoria({ d }: { d: Dados }) {
  const a = d.auditoria, ult = Math.max(...a.map((x) => x.ano));
  const rec = a.filter((x) => x.ano >= ult - 1);
  const dif = rec.map((x) => x.proprio / x.oficial - 1);
  const antes = a.filter((x) => x.ano < ult - 1).map((x) => x.proprio / x.oficial - 1);
  const melhor = a.filter((x) => x.erro_proprio < x.erro_ons).length;
  return (
    <Secao titulo="Dá para confiar nesse número?"
      nota="Energia cortada não se mede: ninguém vê o que não foi gerado. A ONS estima. Então refiz a estimativa por conta própria, do zero.">
      <div className="dupla">
        <div className="prosa">
          <p>Para cada usina, aprendi a curva que liga vento ou sol à geração, usando só as meias horas sem corte. Curva aprendida
            nas semanas pares só estima as ímpares, e o contrário: nenhuma usina é avaliada com o dado que a ensinou.</p>
          <p>Primeiro, o teste onde a resposta é conhecida, as horas sem corte. Minha curva errou menos que a referência da ONS em <b>{melhor} de {a.length}</b> comparações.</p>
          <p>Depois, as horas cortadas. Em {ult - 1} e {ult}, minha estimativa ficou entre <b>{comSinal(Math.min(...dif))}</b> e <b>{comSinal(Math.max(...dif))}</b> da oficial: o número da ONS se sustenta.
            {antes.length > 0 && <> Nos anos anteriores, com bem menos corte para comparar, a minha dá mais alta: de <b>{comSinal(Math.min(...antes))}</b> a <b>{comSinal(Math.max(...antes))}</b>.</>}</p>
          <p className="ressalva">A comparação usa só conjuntos com medição válida em todas as usinas, {pct(Math.min(...rec.map((x) => x.cobertura)))} a {pct(Math.max(...rec.map((x) => x.cobertura)))} da energia cortada nesses anos.
            O sensor de vento também lê diferente com a turbina parada, e isso nenhuma das duas contas corrige.</p>
        </div>
        <Figura titulo="As duas contas lado a lado" nota="Erro: diferença média para a geração real, nas meias horas sem corte. Cortado: a energia perdida segundo cada conta, em GWh.">
          <div className="rola"><table className="tab-auditoria">
            <thead><tr><th scope="col">Ano</th><th scope="col">Fonte</th><th scope="col">Erro ONS</th><th scope="col">Erro meu</th><th scope="col">Cortado ONS</th><th scope="col">Cortado meu</th><th scope="col">Diferença</th></tr></thead>
            <tbody>{a.map((x) => (
              <tr key={`${x.ano}${x.fonte}`}><td>{x.ano}</td><td>{NOME_FONTE[x.fonte]}</td><td>{pct(x.erro_ons, 1)}</td><td>{pct(x.erro_proprio, 1)}</td>
                <td>{num(x.oficial)}</td><td>{num(x.proprio)}</td><td>{comSinal(x.proprio / x.oficial - 1)}</td></tr>
            ))}</tbody>
          </table></div>
        </Figura>
      </div>
    </Secao>
  );
}

/** Sempre o ano mais novo e todas as fontes: é recomendação, não filtro. */
function Agir({ d, ano }: { d: Dados; ano: number }) {
  const doAno = d.mensal.filter((m) => m.mes.startsWith(`${ano}`));
  const total = soma(doAno, (m) => m.cortado), parte = (r: string) => soma(doAno.filter((m) => m.razao === r), (m) => m.cortado) / (total || 1);
  const horas = d.hora.filter((h) => h.mes.startsWith(`${ano}`) && h.razao === "ENE");
  const janela = soma(horas.filter((h) => h.hora >= 8 && h.hora < 14), (h) => h.cortado) / (soma(horas, (h) => h.cortado) || 1);
  const bateria = useMemo(() => {
    const i = Math.max(0, (Date.UTC(ano, 0, 1) - Date.parse(`${d.meta.serie_inicio}Z`)) / 1_800_000);
    const s = d.energetico.subarray(i), t = d.rede.subarray(i);
    return [5, 10, 20].map((g) => { const x = simular(s, g, 4, false, t); return { g, f: x.guardado / (x.cortado || 1) }; });
  }, [d, ano]);
  return (
    <Decisoes itens={[
      { faca: "Guardar ou deslocar energia, antes de contar com linha nova", porque: <>Sobra de energia responde por <b>{pct(parte("ENE"))}</b> do corte de {ano}. Linha indisponível, só <b>{pct(parte("REL"))}</b>. Transmissão resolve a parte menor do problema.</> },
      { faca: "Levar consumo flexível para a manhã", porque: <><b>{pct(janela)}</b> da sobra cai entre 8h e 14h. Indústria, bombeamento e recarga nessa janela aproveitam energia que hoje se perde, sem usina nova. Quanto dá para deslocar, este dado não diz.</> },
      { faca: "Dimensionar a bateria pela curva, não pelo pico", porque: <>Com 4 horas de duração, 5 GW guardam <b>{pct(bateria[0].f)}</b> da sobra, 10 GW guardam <b>{pct(bateria[1].f)}</b> e 20 GW, <b>{pct(bateria[2].f)}</b>. Dobrar o tamanho não dobra o resultado: o preço de cada GW precisa ser comparado com o que ele acrescenta.</> },
    ]} />
  );
}

function ComoFoiFeito({ d }: { d: Dados }) {
  const u = d.saude[d.saude.length - 1];
  const situacao = { sucesso: "Tudo certo", alerta: "Certo, com aviso", falha: "Falhou" }[u.status];
  return (
    <Secao titulo="Como foi feito">
      <ol className="etapas">
        <li><h3>Buscar</h3><p>Lê a listagem da ONS e baixa só o arquivo que mudou. A ONS reescreve meses passados, então mês fechado também volta a ser conferido.</p></li>
        <li><h3>Modelar</h3><p>dbt sobre DuckDB. Usina troca de conjunto ({num(d.meta.usinas_que_trocaram)} já trocaram), e o histórico guarda onde cada uma estava em cada data.</p></li>
        <li><h3>Testar</h3><p>O corte recalculado bate linha a linha com o campo oficial, e a geração eólica confere com outro arquivo da ONS, o balanço do sistema.</p></li>
        <li><h3>Publicar</h3><p>Só depois de todos os testes. Se um mês fechado encolher mais de 10%, a publicação para e o site fica com o dado anterior.</p></li>
      </ol>
      <dl className="saude">
        <div><dt>Última execução</dt><dd><i className={`sinal sinal-${u.status}`} aria-hidden />{situacao}</dd></div>
        <div><dt>Quando</dt><dd>{new Date(u.inicio).toLocaleDateString("pt-BR")}</dd></div>
        <div><dt>Linhas na base</dt><dd>{num((u.linhas_bronze ?? 0) / 1e6, 1)} mi</dd></div>
        <div><dt>Testes de dado</dt><dd>{num(u.testes_ok ?? 0)} passaram{u.testes_alerta ? `, ${u.testes_alerta} com aviso` : ""}</dd></div>
        <div><dt>Duração</dt><dd>{num(u.duracao_s)} s</dd></div>
        <div><dt>Dado até</dt><dd>{dataCurta(d.meta.ate)}</dd></div>
      </dl>
      <Auditado a={d.auditado} repo={REPO} />
      <p className="ressalva">Fonte: ONS, Dados Abertos (restrição de operação de usinas eólicas e fotovoltaicas, balanço de energia e custo marginal de operação).
        Corte é a Geração Não Realizada Apurada Final, a mesma que a ONS envia para liquidação. Horário de Brasília.</p>
    </Secao>
  );
}
