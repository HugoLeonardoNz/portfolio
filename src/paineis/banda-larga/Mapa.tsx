import { useEffect, useMemo, useRef, useState } from "react";
import { useLargura } from "../util";

/** Anéis de cada município num só Path2D, na grade da malha. */
function montar(malha: Int16Array, n: number) {
  const formas = Array.from({ length: n }, () => new Path2D());
  let maxX = 0, maxY = 0;
  for (let p = 0; p < malha.length;) {
    const f = formas[malha[p]], k = malha[p + 1];
    p += 2;
    for (let j = 0; j < k; j++, p += 2) {
      const x = malha[p], y = malha[p + 1];
      if (j) f.lineTo(x, y); else f.moveTo(x, y);
      if (x > maxX) maxX = x;
      if (y > maxY) maxY = y;
    }
    f.closePath();
  }
  return { formas, maxX, maxY };
}

/**
 * Mapa dos municípios em canvas: 5.571 formas em SVG travariam o celular.
 * A forma sob o ponteiro sai do próprio canvas (isPointInPath), sem biblioteca.
 */
export function Mapa({ malha, n, cor, foco, aoFocar, rotuloAria }: {
  malha: Int16Array; n: number; cor: (i: number) => string; foco: number | null; aoFocar: (i: number) => void; rotuloAria: string;
}) {
  const [ref, w] = useLargura<HTMLDivElement>();
  const tela = useRef<HTMLCanvasElement>(null);
  const cima = useRef<HTMLCanvasElement>(null);
  const [dpr] = useState(() => Math.min(2, window.devicePixelRatio || 1));
  const { formas, maxX, maxY } = useMemo(() => montar(malha, n), [malha, n]);
  const escala = w / maxX, h = Math.round(maxY * escala);

  useEffect(() => {
    const c = tela.current?.getContext("2d");
    if (!c || !w) return;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, w * dpr, h * dpr);
    c.scale(escala * dpr, escala * dpr);
    c.lineWidth = 0.6 / escala;
    formas.forEach((f, i) => { c.fillStyle = c.strokeStyle = cor(i); c.fill(f, "evenodd"); c.stroke(f); });
  }, [formas, cor, w, h, escala, dpr]);

  useEffect(() => {
    const c = cima.current?.getContext("2d");
    if (!c || !w) return;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, w * dpr, h * dpr);
    if (foco === null) return;
    c.scale(escala * dpr, escala * dpr);
    c.lineJoin = "round";
    c.lineWidth = 5 / escala; c.strokeStyle = "#0b0a0a"; c.stroke(formas[foco]);
    c.lineWidth = 2 / escala; c.strokeStyle = "#ede8e3"; c.stroke(formas[foco]);
  }, [formas, foco, w, h, escala, dpr]);

  const achar = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const c = cima.current?.getContext("2d");
    if (!c) return;
    const r = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - r.left) / escala, y = (e.clientY - r.top) / escala;
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0);
    const i = formas.findIndex((f) => c.isPointInPath(f, x, y, "evenodd"));
    c.restore();
    if (i >= 0 && i !== foco) aoFocar(i);
  };
  return (
    <div ref={ref} className="mapa" style={{ height: h || undefined }}>
      {w > 0 && <>
        <canvas ref={tela} width={w * dpr} height={h * dpr} style={{ width: w, height: h }} role="img" aria-label={rotuloAria} />
        <canvas ref={cima} width={w * dpr} height={h * dpr} style={{ width: w, height: h }} aria-hidden onPointerMove={achar} onPointerDown={achar} />
      </>}
    </div>
  );
}
