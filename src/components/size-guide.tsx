"use client";

import { useMemo, useRef, useState, type PointerEvent } from "react";
import { RotateCcw, RotateCw } from "lucide-react";
import Link from "next/link";

type Measure = "busto" | "cintura" | "cadera";
type Dot = { x: number; y: number; z: number; size: number };

const measures: Record<Measure, { title: string; instruction: string; y: number; width: number; depth: number }> = {
  busto: { title: "Contorno de busto", instruction: "Rodea la parte más prominente del busto. Mantén la cinta horizontal, cómoda y sin apretar. Esta medida es la que corresponde a la tabla de tallas.", y: 220, width: 78, depth: 44 },
  cintura: { title: "Contorno de cintura", instruction: "Mide la zona más estrecha del torso, normalmente por encima del ombligo. Respira con naturalidad y no metas el abdomen.", y: 292, width: 57, depth: 35 },
  cadera: { title: "Contorno de cadera", instruction: "Pasa la cinta por la parte más ancha de la cadera y los glúteos, con los pies juntos y la cinta paralela al suelo.", y: 368, width: 83, depth: 46 },
};

const sizeRanges = [
  { size: "XS", from: 82, to: 87.5, label: "82–87,5 cm" },
  { size: "S", from: 88, to: 91.5, label: "88–91,5 cm" },
  { size: "M", from: 92, to: 95.5, label: "92–95,5 cm" },
  { size: "L", from: 96, to: 99.5, label: "96–99,5 cm" },
  { size: "XL", from: 100, to: 103.5, label: "100–103,5 cm" },
];

function makeDots() {
  const dots: Dot[] = [];
  const ring = (cx: number, y: number, cz: number, rx: number, rz: number, count = 22, size = 1.7) => {
    for (let i = 0; i < count; i++) {
      const angle = i / count * Math.PI * 2 + (Math.round(y) % 2 ? 0.12 : 0);
      dots.push({ x: cx + rx * Math.cos(angle), y, z: cz + rz * Math.sin(angle), size });
    }
  };
  for (let i = 0; i <= 17; i++) {
    const latitude = -Math.PI / 2 + (i + 0.4) / 18 * Math.PI;
    ring(210, 79 + 55 * Math.sin(latitude), 0, 43 * Math.cos(latitude), 39 * Math.cos(latitude), 18, 1.6);
  }
  for (let y = 132; y <= 155; y += 7) ring(210, y, 0, 19, 18, 16);
  const torso = [
    [160, 64, 29], [178, 88, 35], [215, 79, 45], [245, 69, 41],
    [292, 57, 35], [332, 68, 39], [368, 83, 46], [402, 72, 43],
  ];
  for (let y = 160; y <= 402; y += 7) {
    const right = torso.findIndex(point => point[0] >= y);
    const a = torso[Math.max(0, right - 1)];
    const b = torso[Math.max(0, right)];
    const t = a === b ? 0 : (y - a[0]) / (b[0] - a[0]);
    ring(210, y, 0, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t, 24, 1.8);
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i <= 25; i++) {
      const t = i / 25;
      const y = 176 + t * 222;
      const x = 210 + side * (91 + 20 * t);
      ring(x, y, 0, 15 - t * 4, 16 - t * 4, 12, 1.5);
    }
    for (let i = 0; i <= 29; i++) {
      const t = i / 29;
      const y = 398 + t * 205;
      const x = 210 + side * (40 + 6 * Math.sin(t * Math.PI) - 5 * t);
      ring(x, y, 0, 28 - t * 7, 29 - t * 9, 14, 1.6);
    }
  }
  return dots;
}

const figureDots = makeDots();

function project(dot: Dot, angle: number) {
  const round = (value: number) => Math.round(value * 1000) / 1000;
  const cosine = Math.cos(angle);
  const sine = Math.sin(angle);
  const x = dot.x - 210;
  const turnedX = x * cosine + dot.z * sine;
  const turnedZ = dot.z * cosine - x * sine;
  const scale = 570 / (570 - turnedZ * 0.35);
  return { x: round(210 + turnedX * scale), y: round(325 + (dot.y - 325) * scale), z: round(turnedZ), size: round(dot.size * scale) };
}

function orientation(angle: number) {
  const degrees = ((angle * 180 / Math.PI) % 360 + 360) % 360;
  if (degrees < 42 || degrees > 318) return "Vista frontal";
  if (degrees < 138) return "Vista lateral";
  if (degrees < 222) return "Vista posterior";
  return "Vista lateral";
}

function DottedFigure({ active, onChange }: { active: Measure; onChange: (measure: Measure) => void }) {
  const [angle, setAngle] = useState(0);
  const gesture = useRef<{ startX: number; lastX: number; startY: number } | null>(null);
  const projected = useMemo(() => figureDots.map((dot, index) => ({ ...project(dot, angle), index })).sort((a, b) => a.z - b.z || a.index - b.index), [angle]);
  const markers = useMemo(() => Object.entries(measures).flatMap(([name, measure], measureIndex) => Array.from({ length: 56 }, (_, index) => {
    const theta = index / 56 * Math.PI * 2;
    return { ...project({ x: 210 + measure.width * Math.cos(theta), y: measure.y, z: measure.depth * Math.sin(theta), size: name === active ? 3.1 : 1.8 }, angle), name, index, order: measureIndex * 56 + index };
  })).sort((a, b) => a.z - b.z || a.order - b.order), [active, angle]);

  function pointerDown(event: PointerEvent<SVGSVGElement>) {
    gesture.current = { startX: event.clientX, lastX: event.clientX, startY: event.clientY };
    event.currentTarget.setPointerCapture(event.pointerId);
  }
  function pointerMove(event: PointerEvent<SVGSVGElement>) {
    if (!gesture.current) return;
    const distance = event.clientX - gesture.current.lastX;
    gesture.current.lastX = event.clientX;
    setAngle(previous => previous + distance * 0.015);
  }
  function pointerUp(event: PointerEvent<SVGSVGElement>) {
    const start = gesture.current;
    gesture.current = null;
    if (!start || Math.abs(event.clientX - start.startX) > 6 || Math.abs(event.clientY - start.startY) > 6) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    const y = (event.clientY - bounds.top) / bounds.height * 650;
    const nearest = (Object.keys(measures) as Measure[]).reduce((best, name) => Math.abs(measures[name].y - y) < Math.abs(measures[best].y - y) ? name : best, "busto");
    if (Math.abs(measures[nearest].y - y) < 35) onChange(nearest);
  }

  return <div className="figure-panel">
    <div className="figure-topline"><span>FIGURA INTERACTIVA</span><strong>{orientation(angle)}</strong></div>
    <svg viewBox="0 0 420 650" className="dotted-figure" role="img" aria-label={`Maniquí de puntos. ${orientation(angle)}. Arrastra para girar; toca busto, cintura o cadera para ver cómo medir.`} onPointerDown={pointerDown} onPointerMove={pointerMove} onPointerUp={pointerUp} onPointerCancel={() => { gesture.current = null; }}>
      <ellipse cx="210" cy="618" rx="90" ry="11" className="figure-shadow" />
      {projected.map(dot => <circle key={dot.index} cx={dot.x} cy={dot.y} r={dot.size} className="figure-dot" opacity={dot.z > 0 ? 0.78 : 0.34} />)}
      {markers.map(dot => <circle key={`${dot.name}-${dot.index}`} cx={dot.x} cy={dot.y} r={dot.size} className={dot.name === active ? "measure-dot active" : "measure-dot"} opacity={dot.z > 0 ? 1 : 0.42} />)}
    </svg>
    <div className="figure-controls"><button type="button" onClick={() => setAngle(previous => previous - Math.PI / 4)} aria-label="Girar figura a la izquierda"><RotateCcw size={19}/></button><span>Arrastra para girar · toca una medida</span><button type="button" onClick={() => setAngle(previous => previous + Math.PI / 4)} aria-label="Girar figura a la derecha"><RotateCw size={19}/></button></div>
  </div>;
}

export default function SizeGuide({ intro, whatsapp }: { intro: string; whatsapp: string }) {
  const [active, setActive] = useState<Measure>("busto");
  const [bust, setBust] = useState("");
  const numericBust = Number(bust.replace(",", "."));
  const match = bust && Number.isFinite(numericBust) ? sizeRanges.find(row => numericBust >= row.from && numericBust <= row.to) : undefined;
  const message = encodeURIComponent(`Hola, quiero confirmar mi talla para una pieza Daiana Layos Apparel. Mi contorno de busto es ${bust || "___"} cm, cintura ___ cm y cadera ___ cm.`);

  return <div className="guide-page">
    <section className="page-heading guide-heading"><span className="eyebrow">UN AJUSTE HECHO PARA TI</span><h1>Guía de <em>tallas</em></h1><p>{intro}</p></section>
    <section className="guide-interactive" aria-label="Cómo tomar tus medidas">
      <DottedFigure active={active} onChange={setActive} />
      <div className="measure-panel"><span className="eyebrow">TOMA TUS MEDIDAS</span><h2>Tu cuerpo, <em>tu medida</em></h2><p>Usa una cinta métrica flexible y anota cada contorno en centímetros. La cinta debe quedar paralela al suelo.</p>
        <div className="measure-list">{(Object.keys(measures) as Measure[]).map((name, index) => <button type="button" key={name} className={active === name ? "measure-option active" : "measure-option"} onClick={() => setActive(name)} aria-pressed={active === name}><span className="measure-number">0{index + 1}</span><span>{measures[name].title}</span><span className="measure-option-indicator" /></button>)}</div>
        <div className="measure-detail" aria-live="polite"><strong>{measures[active].title}</strong><p>{measures[active].instruction}</p></div>
        <p className="guide-aside">Mídete de pie, con ropa ligera o directamente sobre el cuerpo. Si alguien te ayuda, será más fácil mantener la cinta recta.</p>
      </div>
    </section>

    <section className="guide-sizing section-pad"><div className="guide-sizing-copy"><span className="eyebrow">REFERENCIA DE TALLAS</span><h2>Encuentra tu <em>punto de partida</em></h2><p>La tabla del catálogo usa el contorno de busto. La recomendación es orientativa: el ajuste final puede variar según la pieza y la personalización.</p><label htmlFor="bust-measure">Tu contorno de busto (cm)</label><div className="size-finder"><input id="bust-measure" inputMode="decimal" type="number" min="1" step="0.1" placeholder="Ej. 92" value={bust} onChange={event => setBust(event.target.value)} /><span>cm</span></div><p className="size-result" aria-live="polite">{bust ? match ? <>Según el busto, tu talla de referencia es <strong>{match.size}</strong>.</> : <>No hay un rango exacto para esta medida. Escríbenos para elegir el ajuste adecuado.</> : "Introduce tu medida para ver una talla de referencia."}</p><Link className="primary-button" href={`https://wa.me/${whatsapp}?text=${message}`} target="_blank" rel="noreferrer">Confirmar mi talla por WhatsApp</Link></div><div className="size-table guide-size-table"><div className="size-table-head"><span>Talla</span><span>Contorno de busto</span></div>{sizeRanges.map(row => <div key={row.size} className={match?.size === row.size ? "suggested-size" : ""}><span>{row.size}</span><span>{row.label}</span></div>)}<p>Para prendas bajo pedido, comparte también cintura y cadera al solicitar asesoría.</p></div></section>
    <section className="guide-closing"><span className="eyebrow">¿DUDAS CON EL AJUSTE?</span><h2>La mejor talla es la que se siente tuya.</h2><p>Si estás entre dos rangos o quieres adaptar una pieza, conversemos antes de confirmar el pedido.</p><Link href="/coleccion" className="text-link">Explorar la colección</Link></section>
  </div>;
}
