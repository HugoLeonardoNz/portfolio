import type { Auditado } from "../Moldura";
import { json, linhas } from "../util";

export type Fonte = "eolica" | "solar";
export type Razao = "ENE" | "CNF" | "REL" | "PAR" | "SEM";
export interface Mensal { mes: string; fonte: Fonte; uf: string; razao: Razao; gerado: number; cortado: number; cmo_zero: number; sem_cmo: number }
export interface Hora { mes: string; hora: number; fonte: Fonte; razao: Razao; cortado: number }
export interface Dia { dia: string; fonte: Fonte; cortado: number; gerado: number; carga: number | null }
export interface Conjunto { ano: number; fonte: Fonte; conjunto: string; uf: string; cortado: number; gerado: number }
export interface Auditoria { ano: number; fonte: Fonte; erro_proprio: number; vies_proprio: number; erro_ons: number; vies_ons: number; oficial: number; proprio: number; cobertura: number }
export interface Meta { ate: string; gerado_em: string; usinas: number; usinas_que_trocaram: number; linhas_usina: number; serie_inicio: string; serie_n: number }
export interface Execucao {
  inicio: string; status: "sucesso" | "alerta" | "falha"; duracao_s: number; linhas_bronze?: number; testes_ok?: number;
  testes_alerta?: number; arquivos_baixados?: number; arquivos_pulados?: number; mb_baixados?: number; dado_ate?: string;
}

/** Energia em GWh; série do simulador em MW médios por meia hora. */
export interface Dados {
  mensal: Mensal[]; hora: Hora[]; dia: Dia[]; conjunto: Conjunto[]; auditoria: Auditoria[]; meta: Meta;
  energetico: Uint16Array; rede: Uint16Array; saude: Execucao[]; auditado: Auditado;
}

const PASTA = "/dados/energia";

export async function buscar(): Promise<Dados> {
  const [bruto, bin, saude, auditado] = await Promise.all([
    json<Record<string, never>>(`${PASTA}/energia.json`),
    fetch(`${PASTA}/serie.bin`).then((r) => { if (!r.ok) throw new Error("série"); return r.arrayBuffer(); }),
    json<Execucao[]>(`${PASTA}/saude.json`),
    json<Auditado>(`${PASTA}/auditoria.json`),
  ]);
  const meta = bruto.meta as Meta, n = meta.serie_n;
  if (bin.byteLength !== n * 4) throw new Error("a série do simulador não tem o tamanho anunciado");
  return {
    mensal: linhas<Mensal>(bruto.mensal), hora: linhas<Hora>(bruto.hora), dia: linhas<Dia>(bruto.dia),
    conjunto: linhas<Conjunto>(bruto.conjunto), auditoria: linhas<Auditoria>(bruto.auditoria), meta,
    energetico: new Uint16Array(bin, 0, n), rede: new Uint16Array(bin, n * 2, n), saude, auditado,
  };
}
