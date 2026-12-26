/**
 * Uma bateria do tamanho do país contra a energia cortada, meia hora por meia hora.
 *
 * Regra: havendo corte, carrega; sem corte nenhum no país, devolve. `trava` traz os cortes
 * que a bateria não aproveita: ela não carrega com eles, mas também não despeja energia
 * numa rede que já está mandando usina parar. Potência limita os dois
 * sentidos, a capacidade é potência × duração, e a perda de ida e volta sai na descarga.
 * É um TETO: supõe que a bateria está no lugar certo e que a rede leva a energia até ela.
 */
export const EFICIENCIA = 0.85;

export interface Resultado {
  cortado: number; guardado: number; entregue: number; ciclos: number;
  /** MW guardados em cada meia hora, só quando pedido. */
  serie?: Float32Array;
}

/** `corte` em MW médios por meia hora; saídas de energia em MWh. */
export function simular(corte: ArrayLike<number>, gw: number, horas: number, comSerie = false, trava?: ArrayLike<number>): Resultado {
  const porPasso = gw * 1000 * 0.5, capacidade = gw * 1000 * horas;
  const serie = comSerie ? new Float32Array(corte.length) : undefined;
  let carga = 0, cortado = 0, guardado = 0, entregue = 0;
  for (let i = 0; i < corte.length; i++) {
    const e = corte[i] * 0.5;
    if (e > 0) {
      const k = Math.min(e, porPasso, capacidade - carga);
      carga += k; guardado += k; cortado += e;
      if (serie) serie[i] = k * 2;
    } else if (!trava?.[i]) {
      const d = Math.min(porPasso, carga);
      carga -= d; entregue += d * EFICIENCIA;
    }
  }
  return { cortado, guardado, entregue, ciclos: capacidade ? guardado / capacidade : 0, serie };
}
