import { useEffect, useRef, useState } from "react";

const cache = new Map<number, Intl.NumberFormat>();
/** Número em português com casas fixas. */
export function num(v: number, casas = 0): string {
  let f = cache.get(casas);
  if (!f) { f = new Intl.NumberFormat("pt-BR", { minimumFractionDigits: casas, maximumFractionDigits: casas }); cache.set(casas, f); }
  return f.format(v);
}
export const pct = (v: number, casas = 0) => `${num(v * 100, casas)}%`;
export const comSinal = (v: number, casas = 1) => `${v > 0 ? "+" : v < 0 ? "−" : ""}${num(Math.abs(v) * 100, casas)}%`;

export const MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
/** "2026-10" vira "out/26". */
export const mesCurto = (m: string) => `${MESES[Number(m.slice(5, 7)) - 1]}/${m.slice(2, 4)}`;
export const dataCurta = (d: string) => `${d.slice(8, 10)}/${d.slice(5, 7)}/${d.slice(0, 4)}`;

/** Soma `valor` por chave. */
export function somar<T>(itens: T[], chave: (t: T) => string, valor: (t: T) => number): Map<string, number> {
  const m = new Map<string, number>();
  for (const t of itens) { const k = chave(t); m.set(k, (m.get(k) ?? 0) + valor(t)); }
  return m;
}

/** O pipeline publica colunas; a tela trabalha com linhas. */
export function linhas<T>(colunas: { [K in keyof T]: T[K][] }): T[] {
  const nomes = Object.keys(colunas) as (keyof T)[];
  return Array.from({ length: colunas[nomes[0]].length }, (_, i) => {
    const l = {} as T;
    for (const n of nomes) l[n] = colunas[n][i];
    return l;
  });
}

/** Marcas "redondas" de eixo, de zero até cobrir o máximo. */
export function marcas(max: number, n = 4): number[] {
  if (!(max > 0)) return [0, 1];
  const bruto = max / n, base = 10 ** Math.floor(Math.log10(bruto));
  const passo = [1, 2, 2.5, 5, 10].map((k) => k * base).find((p) => p >= bruto) ?? 10 * base;
  const r: number[] = [];
  for (let i = 0; ; i++) { const v = Number((i * passo).toPrecision(12)); r.push(v); if (v >= max) return r; }
}

/** Largura do elemento, acompanhando o redimensionamento. */
export function useLargura<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [w, setW] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setW(Math.floor(e.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, w] as const;
}

export type Carga<T> = { estado: "carregando" } | { estado: "erro" } | { estado: "pronto"; dados: T };

export function useDados<T>(buscar: () => Promise<T>): Carga<T> {
  const [c, setC] = useState<Carga<T>>({ estado: "carregando" });
  const fn = useRef(buscar);
  useEffect(() => {
    let vivo = true;
    fn.current().then((dados) => vivo && setC({ estado: "pronto", dados }), () => vivo && setC({ estado: "erro" }));
    return () => { vivo = false; };
  }, []);
  return c;
}

export async function json<T>(url: string): Promise<T> {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${url}: ${r.status}`);
  return r.json() as Promise<T>;
}
