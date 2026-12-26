/** Paleta dos painéis. Validada para daltonismo sobre #0b0a0a (25/12/2026). */
export const COR = { azul: "#4a83e8", ambar: "#c98a2b", verde: "#2fa37c", apagado: "#4a4543" } as const;

const RAMPA = [[24, 22, 23], [27, 48, 94], [47, 107, 216], [126, 168, 240], [220, 232, 252]];
/** Luminosidade cresce sempre, então a ordem se lê até em preto e branco. */
export function rampa(t: number): string {
  const p = Math.max(0, Math.min(1, t)) * (RAMPA.length - 1), i = Math.min(RAMPA.length - 2, Math.floor(p)), f = p - i;
  return `rgb(${RAMPA[i].map((a, k) => Math.round(a + (RAMPA[i + 1][k] - a) * f)).join(",")})`;
}

