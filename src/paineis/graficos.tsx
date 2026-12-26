import { useState, type KeyboardEvent, type ReactNode } from "react";
import { rampa } from "./cores";
import { marcas, num, useLargura } from "./util";

export interface Serie { id: string; nome: string; cor: string }

/** Moldura de todo gráfico: título que diz a conclusão, legenda e a tabela por trás. */
export function Figura({ titulo, nota, legenda, tabela, children }: {
  titulo: string; nota?: ReactNode; legenda?: Serie[]; children: ReactNode;
  tabela?: { colunas: string[]; linhas: (string | number)[][] };
}) {
  return (
    <figure className="fig">
      <figcaption>
        <h3 className="fig-titulo">{titulo}</h3>
        {nota && <p className="fig-nota">{nota}</p>}
      </figcaption>
      {legenda && (
        <ul className="legenda">
          {legenda.map((s) => <li key={s.id}><i style={{ background: s.cor }} aria-hidden />{s.nome}</li>)}
        </ul>
      )}
      {children}
      {tabela && (
        <details className="fig-tabela">
          <summary>Ver em tabela</summary>
          <div className="rola">
            <table>
              <thead><tr>{tabela.colunas.map((c) => <th key={c} scope="col">{c}</th>)}</tr></thead>
              <tbody>{tabela.linhas.map((l, i) => <tr key={i}>{l.map((v, j) => <td key={j}>{v}</td>)}</tr>)}</tbody>
            </table>
          </div>
        </details>
      )}
    </figure>
  );
}

export function Dica({ x, y, w, children }: { x: number; y: number; w: number; children: ReactNode }) {
  const lado = x > w / 2;
  return (
    <div className="dica" role="status" style={{ left: x, top: y, transform: `translate(${lado ? "calc(-100% - 12px)" : "12px"}, -50%)` }}>
      {children}
    </div>
  );
}

export function LinhaDica({ cor, nome, valor }: { cor?: string; nome: string; valor: string }) {
  return <div className="dica-linha">{cor && <i style={{ background: cor }} aria-hidden />}<span>{nome}</span><b>{valor}</b></div>;
}

/** Setas andam entre as marcas: o que o mouse mostra, o teclado também mostra. */
function teclas(n: number, atual: number | null, ir: (i: number | null) => void) {
  return (e: KeyboardEvent) => {
    const passo = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (e.key === "Escape") ir(null);
    if (!passo) return;
    e.preventDefault();
    ir(atual === null ? (passo > 0 ? 0 : n - 1) : Math.max(0, Math.min(n - 1, atual + passo)));
  };
}

/** Coluna com a ponta arredondada e a base reta. */
function coluna(x: number, y: number, w: number, h: number, r: number) {
  const k = Math.min(r, h, w / 2);
  return `M${x},${y + h}V${y + k}Q${x},${y} ${x + k},${y}H${x + w - k}Q${x + w},${y} ${x + w},${y + k}V${y + h}Z`;
}

export function Colunas({ rotulos, series, valores, unidade, casas = 1, altura = 300, aceso, eixoX, titulo, rotuloAria }: {
  rotulos: string[]; series: Serie[];
  /** valores[série][posição] */
  valores: number[][]; unidade: string; casas?: number; altura?: number;
  /** Posições em destaque; o resto fica apagado. */
  aceso?: (i: number) => boolean;
  /** Texto do eixo em cada posição; vazio pula. */
  eixoX?: (i: number) => string; titulo?: (i: number) => string; rotuloAria: string;
}) {
  const [ref, w] = useLargura<HTMLDivElement>();
  const [foco, setFoco] = useState<number | null>(null);
  const m = { e: 44, d: 4, t: 14, b: 26 };
  const total = rotulos.map((_, i) => valores.reduce((s, v) => s + v[i], 0));
  const ticks = marcas(Math.max(...total));
  const topo = ticks[ticks.length - 1];
  const iw = Math.max(0, w - m.e - m.d), ih = altura - m.t - m.b;
  const banda = iw / rotulos.length, larg = Math.min(24, Math.max(2, banda - (banda > 8 ? 3 : 1)));
  const y = (v: number) => m.t + ih - (v / topo) * ih;
  return (
    <div ref={ref} className="graf" style={{ height: altura }}>
      {w > 0 && (
        <svg width={w} height={altura} role="img" aria-label={rotuloAria} tabIndex={0}
          onKeyDown={teclas(rotulos.length, foco, setFoco)} onBlur={() => setFoco(null)}
          onPointerMove={(e) => {
            const i = Math.floor((e.clientX - e.currentTarget.getBoundingClientRect().left - m.e) / banda);
            setFoco(i >= 0 && i < rotulos.length ? i : null);
          }}
          onPointerLeave={() => setFoco(null)}>
          {ticks.map((t) => (
            <g key={t}><line x1={m.e} x2={w - m.d} y1={y(t)} y2={y(t)} className="grade" />
              <text x={m.e - 8} y={y(t)} dy="0.32em" textAnchor="end" className="eixo">{num(t, t % 1 ? 1 : 0)}</text></g>
          ))}
          {foco !== null && <rect x={m.e + foco * banda} y={m.t} width={banda} height={ih} className="faixa" />}
          {rotulos.map((_, i) => {
            const visiveis = series.map((s, k) => ({ s, v: valores[k][i] })).filter((p) => p.v > 0);
            const x = m.e + i * banda + (banda - larg) / 2;
            let base = 0;
            return (
              <g key={i} opacity={!aceso || aceso(i) ? 1 : 0.32}>
                {visiveis.map(({ s, v }, k) => {
                  const y1 = y(base + v), h = y(base) - y1 - (k > 0 ? 2 : 0);
                  base += v;
                  if (h <= 0) return null;
                  return k === visiveis.length - 1
                    ? <path key={s.id} d={coluna(x, y1, larg, h, 4)} fill={s.cor} />
                    : <rect key={s.id} x={x} y={y1} width={larg} height={h} fill={s.cor} />;
                })}
              </g>
            );
          })}
          {rotulos.map((r, i) => {
            const t = eixoX ? eixoX(i) : r;
            return t && <text key={i} x={m.e + (i + 0.5) * banda} y={altura - 7} textAnchor="middle" className="eixo">{t}</text>;
          })}
        </svg>
      )}
      {foco !== null && (
        <Dica x={m.e + (foco + 0.5) * banda} y={m.t + ih / 2} w={w}>
          <strong>{titulo ? titulo(foco) : rotulos[foco]}</strong>
          {series.map((s, k) => <LinhaDica key={s.id} cor={s.cor} nome={s.nome} valor={`${num(valores[k][foco], casas)} ${unidade}`} />)}
          {series.length > 1 && <LinhaDica nome="Total" valor={`${num(total[foco], casas)} ${unidade}`} />}
        </Dica>
      )}
    </div>
  );
}

/** Barras deitadas com nome e valor. Se `aoClicar` vier, cada barra é um filtro. */
export function Barras({ itens, valor, detalhe, ativo, aoClicar }: {
  itens: { id: string; nome: string; v: number }[]; valor: (v: number) => string;
  detalhe?: (id: string) => string; ativo?: string | null; aoClicar?: (id: string) => void;
}) {
  const max = Math.max(...itens.map((i) => i.v), 0);
  return (
    <ul className="barras">
      {itens.map((i) => {
        const miolo = (
          <>
            <span className="barras-nome">{i.nome}</span>
            <span className="barras-trilho"><i style={{ width: `${max ? (i.v / max) * 100 : 0}%` }} /></span>
            <span className="barras-valor">{valor(i.v)}</span>
            {detalhe && <span className="barras-detalhe">{detalhe(i.id)}</span>}
          </>
        );
        const classe = `barras-linha${ativo && ativo !== i.id ? " apagada" : ""}`;
        return (
          <li key={i.id}>
            {aoClicar
              ? <button type="button" className={classe} aria-pressed={ativo === i.id} onClick={() => aoClicar(i.id)}>{miolo}</button>
              : <div className={classe}>{miolo}</div>}
          </li>
        );
      })}
    </ul>
  );
}

/** Mapa de calor. Um tom só, do fundo ao azul claro: mais claro é mais. */
export function Calor({ linhas, colunas, valor, dica, rotuloAria, alturaCelula = 15, eixoY, margem = 44 }: {
  linhas: string[]; colunas: string[]; valor: (l: number, c: number) => number | null;
  dica: (l: number, c: number) => ReactNode; rotuloAria: string; alturaCelula?: number; margem?: number; eixoY?: (l: number) => string;
}) {
  const [ref, w] = useLargura<HTMLDivElement>();
  const [foco, setFoco] = useState<[number, number] | null>(null);
  const me = margem, mb = 24, altura = linhas.length * alturaCelula + mb;
  const banda = Math.max(0, w - me) / colunas.length;
  let max = 0;
  linhas.forEach((_, l) => colunas.forEach((_, c) => { max = Math.max(max, valor(l, c) ?? 0); }));
  return (
    <div ref={ref} className="graf" style={{ height: altura }}>
      {w > 0 && (
        <svg width={w} height={altura} role="img" aria-label={rotuloAria}
          onPointerMove={(e) => {
            const r = e.currentTarget.getBoundingClientRect();
            const c = Math.floor((e.clientX - r.left - me) / banda), l = Math.floor((e.clientY - r.top) / alturaCelula);
            setFoco(c >= 0 && c < colunas.length && l >= 0 && l < linhas.length && valor(l, c) !== null ? [l, c] : null);
          }}
          onPointerLeave={() => setFoco(null)}>
          {linhas.map((_, l) => colunas.map((_, c) => {
            const v = valor(l, c);
            if (v === null) return null;
            return <rect key={`${l}-${c}`} x={me + c * banda + 1} y={l * alturaCelula + 1} width={Math.max(0, banda - 2)} height={alturaCelula - 2} rx={2}
              fill={rampa(max ? v / max : 0)} stroke={foco?.[0] === l && foco[1] === c ? "#ede8e3" : "none"} strokeWidth={1.5} />;
          }))}
          {linhas.map((t, l) => {
            const r = eixoY ? eixoY(l) : t;
            return r && <text key={l} x={me - 8} y={(l + 0.5) * alturaCelula} dy="0.32em" textAnchor="end" className="eixo">{r}</text>;
          })}
          {colunas.map((t, c) => <text key={t} x={me + (c + 0.5) * banda} y={altura - 6} textAnchor="middle" className="eixo">{w < 420 ? t[0] : t}</text>)}
        </svg>
      )}
      {foco && <Dica x={me + (foco[1] + 0.5) * banda} y={(foco[0] + 0.5) * alturaCelula} w={w}>{dica(foco[0], foco[1])}</Dica>}
    </div>
  );
}

/** Linhas ou áreas empilhadas sobre um eixo contínuo. */
export function Linhas({ n, series, valores, area = false, topo, altura = 280, eixoX, dica, marca, formatoY, rotuloAria }: {
  n: number; series: Serie[]; valores: (number | null)[][]; area?: boolean; topo?: number; altura?: number;
  eixoX: { i: number; texto: string }[]; dica: (i: number) => ReactNode;
  /** Ponto fixo destacado (posição na série 0). */
  marca?: number; formatoY?: (v: number) => string; rotuloAria: string;
}) {
  const [ref, w] = useLargura<HTMLDivElement>();
  const [foco, setFoco] = useState<number | null>(null);
  const m = { e: 48, d: 10, t: 12, b: 26 };
  const soma = Array.from({ length: n }, (_, i) => valores.reduce((s, v) => s + (v[i] ?? 0), 0));
  const ticks = marcas(topo ?? Math.max(...(area ? soma : valores.flat().map((v) => v ?? 0))));
  const max = ticks[ticks.length - 1];
  const iw = Math.max(0, w - m.e - m.d), ih = altura - m.t - m.b;
  const x = (i: number) => m.e + (n > 1 ? (i / (n - 1)) * iw : iw / 2), y = (v: number) => m.t + ih - (v / max) * ih;
  const base = new Array<number>(n).fill(0);
  const formas = series.map((s, k) => {
    const v = valores[k];
    if (area) {
      const baixo = [...base];
      v.forEach((a, i) => { base[i] += a ?? 0; });
      const cima = base.map((b, i) => `${x(i).toFixed(1)},${y(b).toFixed(1)}`).join("L");
      const volta = baixo.map((b, i) => `${x(i).toFixed(1)},${y(b).toFixed(1)}`).reverse().join("L");
      return <path key={s.id} d={`M${cima}L${volta}Z`} fill={s.cor} />;
    }
    let d = "", solto = true;
    v.forEach((a, i) => { if (a === null) { solto = true; return; } d += `${solto ? "M" : "L"}${x(i).toFixed(1)},${y(a).toFixed(1)}`; solto = false; });
    return <path key={s.id} d={d} fill="none" stroke={s.cor} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />;
  });
  return (
    <div ref={ref} className="graf" style={{ height: altura }}>
      {w > 0 && (
        <svg width={w} height={altura} role="img" aria-label={rotuloAria} tabIndex={0}
          onKeyDown={teclas(n, foco, setFoco)} onBlur={() => setFoco(null)}
          onPointerMove={(e) => {
            const p = (e.clientX - e.currentTarget.getBoundingClientRect().left - m.e) / iw;
            setFoco(p < -0.02 || p > 1.02 ? null : Math.max(0, Math.min(n - 1, Math.round(p * (n - 1)))));
          }}
          onPointerLeave={() => setFoco(null)}>
          {ticks.map((t) => (
            <g key={t}><line x1={m.e} x2={w - m.d} y1={y(t)} y2={y(t)} className="grade" />
              <text x={m.e - 8} y={y(t)} dy="0.32em" textAnchor="end" className="eixo">{formatoY ? formatoY(t) : num(t, t % 1 ? 1 : 0)}</text></g>
          ))}
          {formas}
          {eixoX.map((e) => <text key={e.i} x={x(e.i)} y={altura - 7} textAnchor={e.i === 0 ? "start" : e.i === n - 1 ? "end" : "middle"} className="eixo">{e.texto}</text>)}
          {marca !== undefined && valores[0][marca] !== null && <circle cx={x(marca)} cy={y(valores[0][marca]!)} r={6} fill={series[0].cor} stroke="#0b0a0a" strokeWidth={2} />}
          {foco !== null && <line x1={x(foco)} x2={x(foco)} y1={m.t} y2={m.t + ih} className="mira" />}
          {foco !== null && !area && series.map((s, k) => valores[k][foco] !== null &&
            <circle key={s.id} cx={x(foco)} cy={y(valores[k][foco]!)} r={4.5} fill={s.cor} stroke="#0b0a0a" strokeWidth={2} />)}
        </svg>
      )}
      {foco !== null && <Dica x={x(foco)} y={m.t + ih / 2} w={w}>{dica(foco)}</Dica>}
    </div>
  );
}

export function Opcoes<T extends string | number>({ rotulo, opcoes, valor, mudar }: {
  rotulo: string; opcoes: { v: T; nome: string }[]; valor: T; mudar: (v: T) => void;
}) {
  return (
    <div className="opcoes" role="group" aria-label={rotulo}>
      <span className="opcoes-rotulo">{rotulo}</span>
      <div>{opcoes.map((o) => (
        <button key={o.v} type="button" aria-pressed={o.v === valor} onClick={() => mudar(o.v)}>{o.nome}</button>
      ))}</div>
    </div>
  );
}
