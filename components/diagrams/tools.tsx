import type { ReactNode } from "react";
import { pathOf, type Placement } from "@/lib/geometry/scene";
import type { Vec2, Vec3 } from "@/lib/geometry/vec";
import { Arrow, BoxD, cam, Dia, Ell, Ln, T } from "./shapes";

/** Diagrams about materials and drawing programs, and a few comparisons for the older lessons. */

/* ---------- A mug, the model for all layer diagrams. Fits into 150 x 120. ---------- */

const MUG = "M34 30V88C34 100 98 100 98 88V30";
const HANDLE = "M98 42C128 38 128 80 98 78";
const MugInk = ({ c = "ink" }: { c?: string }) => <g><path d={MUG} className={c} /><Ell x={66} y={30} rx={32} ry={9} c={c} /><path d={HANDLE} className={c} /><path d="M98 52C113 50 113 70 98 68" className={c} /></g>;
const MugSketch = () => <g><path d="M66 8V112" className="guide" /><Ell x={66} y={30} rx={33} ry={10} c="guide" /><Ell x={66} y={89} rx={33} ry={11} c="guide" /><path d="M33 26V94M99 26V94M94 38C132 34 132 84 94 82" className="guide" /></g>;
const paint = "hsl(200 52% 62%)", shade = "hsl(214 48% 42%)";
const MugColor = ({ fill = paint }: { fill?: string }) => <g><path d="M34 30A32 9 0 0 1 98 30V88C98 100 34 100 34 88Z" style={{ fill }} /><path d="M98 42C128 38 128 80 98 78V68C113 70 113 50 98 52Z" style={{ fill }} /></g>;
const MugShade = () => <path d="M76 38.500C88 37 96 34 98 30V88C98 94 88 97 76 97Z" style={{ fill: shade }} />;

const Checker = ({ x = 0, y = 0, w = 150, h = 120 }: { x?: number; y?: number; w?: number; h?: number }) => (
  <g>
    <rect x={x} y={y} width={w} height={h} style={{ fill: "#fff" }} />
    {Array.from({ length: (w / 15) * (h / 15) }, (_, i) => ({ cx: i % (w / 15), cy: Math.floor(i / (w / 15)) })).filter((p) => (p.cx + p.cy) % 2).map((p) => <rect key={`${p.cx}-${p.cy}`} x={x + p.cx * 15} y={y + p.cy * 15} width={15} height={15} style={{ fill: "#e6e9ec" }} />)}
  </g>
);

const LayerStack = () => {
  const sheet = (y: number, name: string, note: string, child: ReactNode) => (
    <g>
      <g transform={`matrix(1 0 -0.55 0.62 96 ${y})`}>
        <rect width={170} height={120} className="face thin" /><g transform="translate(16 0)">{child}</g>
      </g>
      <T x={286} y={y + 30} a="start">{name}</T><T x={286} y={y + 50} a="start" c="note" size={14}>{note}</T>
    </g>
  );
  return (
    <Dia w={720} h={300} title="Three see-through sheets on top of each other: a blue sketch at the bottom, flat color in the middle, ink on top. Seen from above, they make one finished drawing of a mug.">
      {sheet(206, "Sketch", "blue, 30% opacity", <MugSketch />)}
      {sheet(112, "Color", "flat, below the lines", <MugColor />)}
      {sheet(18, "Ink", "lines only", <MugInk />)}
      <Arrow a={[470, 150]} b={[520, 150]} />
      <rect x={540} y={84} width={150} height={122} className="face thin" />
      <g transform="translate(546 86)"><MugColor /><MugInk /></g>
      <T x={615} y={236}>What you see</T>
    </Dia>
  );
};

const PressureCurve = () => {
  const curves: [string, string, (t: number) => number, string][] = [
    ["Too firm: only force makes a line", "bad", (t) => t ** 3.4, "red"],
    ["Straight: a good start", "good", (t) => t, "ink"],
    ["Softer: for a light hand", "good", (t) => t ** 0.5, "ink"],
  ];
  return (
    <Dia w={720} h={270} title="Three pressure curves. A curve that starts flat ignores light touches. A straight one follows the hand. One that rises early reacts to light touches.">
      {curves.map(([label, c, f, line], i) => {
        const x = 30 + i * 236, w = 190;
        const curve = Array.from({ length: 30 }, (_, k): Vec2 => [x + (w * k) / 29, 130 - 104 * f(k / 29)]);
        const thick = (k: number) => 9 * f(Math.sin((Math.PI * k) / 39));
        const stroke = Array.from({ length: 40 }, (_, k): Vec2 => [x + (w * k) / 39, 190 - thick(k)]);
        const back = Array.from({ length: 40 }, (_, k): Vec2 => [x + w - (w * k) / 39, 190 + thick(39 - k)]);
        return (
          <g key={label}>
            <rect x={x} y={26} width={w} height={104} className="faint" />
            <path d={pathOf(curve)} className={line} />
            <path d={pathOf([...stroke, ...back], true)} className={line === "red" ? "dot-red" : "dot"} />
            <T x={x + w / 2} y={236} c={c} size={14}>{label}</T>
          </g>
        );
      })}
      <T x={34} y={18} a="start" c="note" size={13}>line gets thicker, upward</T><T x={218} y={148} a="end" c="note" size={13}>pressing harder</T>
      <T x={360} y={262} c="note" size={13}>Below each curve: the same gentle stroke, drawn with that setting.</T>
    </Dia>
  );
};

/* ---------- Pencil and pen ---------- */

const patch = (x: number, y: number, w: number, h: number, step: number, slant: number): [Vec2, Vec2][] =>
  Array.from({ length: Math.floor(w / step) }, (_, i) => [[x + i * step, y + h], [x + i * step + slant, y]]);

const HatchPatches = () => {
  const hash = (i: number) => (Math.sin(i * 91.7) * 43758.5) % 1;
  return (
    <Dia w={720} h={200} title="Three patches of hatching. The first is even. In the second, every stroke ends in a hook and the edges are ragged. In the third, the strokes run in all directions.">
      {patch(40, 20, 170, 120, 7, 26).map(([a, b], i) => <Ln key={i} a={a} b={b} c="thin" />)}
      {patch(282, 20, 160, 120, 11, 26).map(([a, b], i) => <path key={i} d={`M${a[0] + hash(i) * 6} ${a[1] + hash(i + 40) * 14}Q${(a[0] + b[0]) / 2 + 7} ${(a[1] + b[1]) / 2} ${b[0]} ${b[1] + hash(i + 9) * 16}q3 -5 9 2`} className="red" style={{ strokeWidth: 1 + Math.abs(hash(i + 3)) * 1.6 }} />)}
      {Array.from({ length: 34 }, (_, i) => {
        const cx = 610 + hash(i) * 76, cy = 80 + hash(i + 70) * 46, t = hash(i + 31) * 3.1, r = 22 + hash(i + 5) * 8;
        return <Ln key={i} a={[cx - Math.cos(t) * r, cy - Math.sin(t) * r]} b={[cx + Math.cos(t) * r, cy + Math.sin(t) * r]} c="red" />;
      })}
      <T x={132} y={184} c="good">Even: reads as one grey</T><T x={372} y={184} c="bad">Rushed: hooks and gaps</T><T x={610} y={184} c="bad">Mixed: reads as hair</T>
    </Dia>
  );
};

const HatchLayers = () => (
  <Dia w={720} h={190} title="Four patches that get darker. Each one has one more layer of parallel strokes, laid over the last at a slight angle.">
    {[1, 2, 3, 4].map((n) => {
      const x = 30 + (n - 1) * 172;
      return (
        <g key={n}>
          <clipPath id={`hatch-${n}`}><rect x={x} y={16} width={140} height={120} /></clipPath>
          <g clipPath={`url(#hatch-${n})`}>
            {[30, 62, -6, -44].slice(0, n).map((slant) => patch(x - 60, 16, 260, 120, 7.500, slant).map(([a, b], i) => <Ln key={`${slant}-${i}`} a={a} b={b} c="thin" />))}
          </g>
          <T x={x + 70} y={166}>{["One layer", "Two", "Three", "Four"][n - 1]}</T>
        </g>
      );
    })}
  </Dia>
);

const LineWeight = () => (
  <Dia w={680} h={230} title="The same mug twice. On the left, every line is equally thin. On the right, lines on the shadow side and where forms overlap are thicker, and the mug looks solid.">
    <g transform="translate(110 20) scale(1.35)"><MugInk c="thin" /></g>
    <g transform="translate(440 20) scale(1.35)">
      <MugInk c="thin" />
      <path d="M34 80V88C34 100 98 100 98 88V34" className="ink" style={{ strokeWidth: 4.5 }} />
      <path d="M120.500 59C120.500 69 113 79 98 78" className="ink" style={{ strokeWidth: 4 }} /><path d="M98 38V46M98 74V82" className="ink" style={{ strokeWidth: 5.5 }} />
      <path d="M34 30A32 9 0 0 0 98 30" className="ink" style={{ strokeWidth: 2.6 }} />
    </g>
    <T x={205} y={206} c="bad">One weight everywhere: flat, like wire</T><T x={530} y={206} c="good">Heavier in shadow and at overlaps</T>
  </Dia>
);

const LineGaps = () => (
  <Dia w={680} h={230} title="The fill tool on two drawings of a mug. On the left there is a small gap in the outline, and the color runs out over the whole page. On the right the outline is closed and the color stays inside.">
    <rect x={60} y={14} width={230} height={166} style={{ fill: paint }} /><rect x={390} y={14} width={230} height={166} className="face thin" />
    <g transform="translate(86 26) scale(1.35)"><path d="M34 30V66M34 74V88C34 100 98 100 98 88V30" className="ink" /><Ell x={66} y={30} rx={32} ry={9} /><path d={HANDLE} className="ink" /><path d="M98 52C113 50 113 70 98 68" className="ink" /></g>
    <circle cx={132} cy={121} r={17} className="red" />
    <g transform="translate(416 26) scale(1.35)"><MugColor /><MugInk /></g>
    <T x={175} y={210} c="bad">One gap, and the color runs out</T><T x={505} y={210} c="good">Closed: the color stays inside</T>
  </Dia>
);

/* ---------- Drawing programs ---------- */

const MaskDemo = () => (
  <Dia w={720} h={200} title="Three frames. A layer with blue stripes, a mask that is black with a white mug on it, and the result: the stripes show only where the mask is white.">
    {[30, 285, 540].map((x) => <Checker key={x} x={x} y={16} />)}
    <clipPath id="mask-mug" transform="translate(549 16)"><path d="M34 30A32 9 0 0 1 98 30V88C98 100 34 100 34 88Z" /><path d="M98 42C128 38 128 80 98 78V68C113 70 113 50 98 52Z" /></clipPath>
    <rect x={30} y={16} width={150} height={120} style={{ fill: paint }} />{Array.from({ length: 8 }, (_, i) => <rect key={i} x={30} y={20 + i * 15} width={150} height={7} style={{ fill: shade }} />)}
    <rect x={285} y={16} width={150} height={120} style={{ fill: "#101318" }} /><g transform="translate(294 16)"><MugColor fill="#fff" /></g>
    <g clipPath="url(#mask-mug)"><rect x={540} y={16} width={150} height={120} style={{ fill: paint }} />{Array.from({ length: 8 }, (_, i) => <rect key={i} x={540} y={20 + i * 15} width={150} height={7} style={{ fill: shade }} />)}</g>
    {[30, 285, 540].map((x) => <rect key={x} x={x} y={16} width={150} height={120} className="thin" />)}
    <T x={232} y={82} size={26}>+</T><T x={488} y={82} size={26}>=</T>
    <T x={105} y={168}>The layer</T><T x={360} y={168}>The mask</T><T x={360} y={188} c="note" size={13}>white shows, black hides</T><T x={615} y={168}>The result</T>
  </Dia>
);

const ClipDemo = () => (
  <Dia w={680} h={230} title="A mug with a shadow, twice. On the left the shadow is a loose shape that hangs over the edge. On the right it is clipped to the mug and stops at the outline.">
    <g transform="translate(110 18) scale(1.35)"><MugColor /><path d="M76 20C96 22 112 34 110 60C108 84 118 100 92 108H76Z" style={{ fill: shade }} /><MugInk c="thin" /></g>
    <g transform="translate(430 18) scale(1.35)"><MugColor /><MugShade /><MugInk c="thin" /></g>
    <T x={205} y={206} c="bad">Free: the shadow spills over the edge</T><T x={525} y={206} c="good">Clipped: it can’t leave the shape below</T>
  </Dia>
);

const SelectionEdge = () => (
  <Dia w={680} h={200} title="A filled circle with a crisp edge next to one with a feathered, blurry edge.">
    <circle cx={175} cy={84} r={67} style={{ fill: shade }} /><circle cx={175} cy={84} r={68} className="thin" style={{ strokeDasharray: "6 5" }} />
    {Array.from({ length: 14 }, (_, i) => <circle key={i} cx={505} cy={84} r={76 - i * 3} style={{ fill: shade, opacity: 0.17 }} />)}<circle cx={505} cy={84} r={34} style={{ fill: shade }} /><circle cx={505} cy={84} r={68} className="thin" style={{ strokeDasharray: "6 5" }} />
    <T x={175} y={186}>Hard selection: a clean cut</T><T x={505} y={186}>Feathered: fades across the edge</T>
  </Dia>
);

/* ---------- Paint ---------- */

const pigment = { yellow: "#f0c419", red: "#c4302b", blue: "#1f4e9c", green: "#4d8b3a", brown: "#6a4b33", mud: "#5b5449", white: "#fbfaf6" };

const PaintMud = () => {
  const row = (y: number, parts: string[], result: string, label: string, note: string, c = "") => (
    <g>
      {parts.map((p, i) => <g key={i}><circle cx={52 + i * 62} cy={y} r={24} style={{ fill: p }} className="faint" />{i < parts.length - 1 && <T x={83 + i * 62} y={y + 6} size={18}>+</T>}</g>)}
      <Arrow a={[272, y]} b={[310, y]} />
      <path d={`M328 ${y}c-2-26 30-34 52-28 26-8 48 6 44 28 4 24-24 32-48 26-28 6-50-4-48-26Z`} style={{ fill: result }} />
      <T x={448} y={y - 2} a="start" c={c}>{label}</T><T x={448} y={y + 19} a="start" c="note" size={14}>{note}</T>
    </g>
  );
  return (
    <Dia w={740} h={270} title="Mixing paint. Yellow and blue make a clean green. Red and green make brown. Four colors together make a dull grey-brown.">
      {row(46, [pigment.yellow, pigment.blue], pigment.green, "Two neighbors: clean", "yellow and blue share green")}
      {row(134, [pigment.red, pigment.green], pigment.brown, "Two opposites: quiet brown", "useful when you want it")}
      {row(222, [pigment.yellow, pigment.blue, pigment.red, pigment.green], pigment.mud, "Everything at once: mud", "nobody ordered this", "bad")}
    </Dia>
  );
};

const PaintShadow = () => (
  <Dia w={700} h={230} title="An orange with a black shadow next to an orange with a dark red-violet shadow. The second one still looks like a lit orange.">
    {([[170, "#3d2a17", "#8a5312", "Darkened with black: dirty", "bad"], [520, "#7c2436", "#c0501f", "Darkened with red and violet: still glows", "good"]] as const).map(([x, dark, mid, label, c]) => (
      <g key={x}>
        <Ell x={x + 40} y={164} rx={84} ry={13} c="cast" />
        <circle cx={x} cy={96} r={72} style={{ fill: "#ee8a1d" }} />
        <path d={`M${x + 42} ${96 - 58.500}A72 72 0 1 1 ${x - 58.500} ${96 + 42}C${x - 10} ${96 + 40} ${x + 36} ${96 + 2} ${x + 42} ${96 - 58.500}Z`} style={{ fill: mid }} />
        <path d={`M${x + 64} ${96 - 33}A72 72 0 0 1 ${x - 33} ${96 + 64}C${x + 14} ${96 + 58} ${x + 56} ${96 + 22} ${x + 64} ${96 - 33}Z`} style={{ fill: dark }} />
        <T x={x} y={212} c={c}>{label}</T>
      </g>
    ))}
  </Dia>
);

const WashBead = () => (
  <Dia w={720} h={230} title="A flat wash in three steps. Each stroke touches the wet bead of paint at the lower edge of the one before. At the end a dry brush picks up the last bead.">
    {[0, 1, 2].map((i) => {
      const x = 40 + i * 230, rows = [1, 3, 5][i], h = 24;
      return (
        <g key={i}>
          <rect x={x} y={14} width={180} height={150} className="face thin" />
          <rect x={x + 14} y={26} width={152} height={rows * h} style={{ fill: "hsl(208 62% 70%)" }} />
          {i < 2 ? <path d={`M${x + 14} ${26 + rows * h}h152q2 9 -8 9h-136q-10 0-8-9Z`} style={{ fill: "hsl(210 66% 46%)" }} /> : <Arrow a={[x + 40, 156]} b={[x + 150, 156]} />}
          {i < 2 && <Arrow a={[x + 30, 26 + rows * h + 18]} b={[x + 140, 26 + rows * h + 18]} />}
          <T x={x + 90} y={192}>{["1. First stroke", "2. Pick up the bead", "3. Lift the last drop"][i]}</T>
        </g>
      );
    })}
    <T x={360} y={220} c="note" size={14}>The board is tilted, so the wet paint collects at the lower edge.</T>
  </Dia>
);

/* ---------- More for the basics ---------- */

const LookUpDown = () => {
  const size: Vec3 = [0.9, 1.9, 0.9];
  const views: [number, Placement, string][] = [
    [120, { at: [0, 0.05, 4.4], yaw: 40, pitch: -26 }, "From below: narrow at the top"],
    [360, { at: [0, -0.1, 4.4], yaw: 40 }, "Straight on: upright"],
    [600, { at: [0, 0.05, 4.4], yaw: 40, pitch: 26 }, "From above: narrow at the foot"],
  ];
  return (
    <Dia w={720} h={270} title="The same tall box three times: seen from below it narrows toward the top, straight on its sides stay upright, from above it narrows toward the foot.">
      {views.map(([x, p, label]) => <g key={x}><BoxD size={size} place={p} cam={cam(x, 118, 420)} /><T x={x} y={258} size={14}>{label}</T></g>)}
    </Dia>
  );
};

const ThirdPointClose = () => {
  const one = (x: number, f: number, z: number) => <BoxD size={[0.9, 1.9, 0.9]} place={{ at: [0, 0, z], yaw: 42, pitch: -30 }} cam={cam(x, 122, f)} />;
  return (
    <Dia w={640} h={290} title="A tower seen from below, twice. With the third point far away it looks tall. With the third point too close it turns into a pyramid.">
      {one(170, 900, 9)}{one(480, 150, 1.95)}
      <T x={170} y={278} c="good">Third point far away: tall</T><T x={480} y={278} c="bad">Third point too close: a pyramid</T>
    </Dia>
  );
};

const PanelGap = () => (
  <Dia w={680} h={210} title="Two comic panels. In the first a hand reaches for three cookies on a plate. In the second the plate is empty except for crumbs.">
    <rect x={40} y={14} width={270} height={150} className="face ink" /><rect x={370} y={14} width={270} height={150} className="face ink" />
    {[40, 370].map((x) => <g key={x}><Ell x={x + 120} y={122} rx={86} ry={20} /><Ell x={x + 120} y={119} rx={58} ry={11} c="thin" /></g>)}
    {([[132, 108], [186, 110], [160, 92]] as const).map(([x, y]) => <g key={x}><Ell x={x} y={y} rx={27} ry={13} c="ink face" /><path d={`M${x - 10} ${y - 2}h3M${x + 6} ${y - 5}h3M${x + 2} ${y + 5}h3`} className="ink" /></g>)}
    <path d="M308 40C276 44 262 52 244 60C226 66 208 70 204 78C206 86 222 82 232 80C222 88 216 94 222 98C230 100 240 90 250 86C246 94 248 100 254 98C266 90 284 76 308 74" className="ink face" />
    <path d="M462 116l5-2M492 122l6 1M480 110l4 3M514 117l5-3M470 124l3 2M503 110l4 1" className="ink" />
    <path d="M326 88h28" className="red" /><T x={340} y={192} c="bad">The eating happens in the gap</T>
  </Dia>
);

export const tools = {
  "layer-stack": LayerStack, "pressure-curve": PressureCurve, "hatch-patches": HatchPatches, "hatch-layers": HatchLayers, "line-weight": LineWeight, "line-gaps": LineGaps,
  "mask-demo": MaskDemo, "clip-demo": ClipDemo, "selection-edge": SelectionEdge, "paint-mud": PaintMud, "paint-shadow": PaintShadow, "wash-bead": WashBead,
  "look-up-down": LookUpDown, "third-point-close": ThirdPointClose, "panel-gap": PanelGap,
};
