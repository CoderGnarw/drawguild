import { pathOf, project, projectBox, projectCircle, vanishingPoint, place } from "@/lib/geometry/scene";
import { convexHull, type Vec2, type Vec3 } from "@/lib/geometry/vec";
import { Arrow, BoxD, cam, CylinderD, Dia, Dot, Ell, Ln, Sausage, T, wobbly } from "./shapes";

/* ---------- Part Zero ---------- */

const Pivots = () => (
  <Dia w={700} h={270} title="An arm seen from above. The wrist draws a small arc, the elbow a medium arc, the shoulder a long, nearly straight one.">
    <path d="M90 230 230 150 350 178 392 160" className="ink" style={{ strokeWidth: 14, opacity: 0.16 }} />
    {([[90, 230, "Shoulder"], [230, 150, "Elbow"], [350, 178, "Wrist"]] as const).map(([x, y, n]) => (
      <g key={n}><Dot at={[x, y]} r={8} /><T x={x} y={y - 18}>{n}</T></g>
    ))}
    <path d="M388 134a58 58 0 0 1 8 70" className="red" />
    <path d="M400 62a190 190 0 0 1 20 150" className="guide" style={{ strokeWidth: 3 }} />
    <path d="M437 40a390 390 0 0 1 42 205" className="ink" style={{ strokeWidth: 3 }} />
    <T x={406} y={226} a="start" c="bad" size={14}>wrist</T>
    <T x={404} y={52} a="end" c="note" size={14}>elbow</T>
    <T x={494} y={140} a="start">shoulder: long,</T>
    <T x={494} y={160} a="start">smooth, almost straight</T>
  </Dia>
);

const StarterKit = () => (
  <Dia w={680} h={250} title="A complete starter kit: one pencil, one black pen and a stack of cheap paper.">
    <g transform="translate(110 120) rotate(-32)">
      <path d="M-70 -9H52L78 0 52 9H-70z" className="ink face" /><path d="M52 -9V9M-54 -9V9" className="thin" /><path d="M68 -3.5 78 0 68 3.5z" className="solid" />
    </g>
    <g transform="translate(310 120) rotate(-32)">
      <path d="M-70 -8H-6V8H-70z" className="ink face" /><path d="M-6 -6.500H56L68 -2.500H80V2.500H68L56 6.500H-6z" className="ink" /><path d="M-62 8.500V13H-24" className="thin" />
    </g>
    {[0, 1, 2, 3].map((i) => <path key={i} d={`M${470 + i * 3} ${172 - i * 7}l58-66 104 14-52 72z`} className="ink face" />)}
    <T x={110} y={216}>One pencil</T><T x={310} y={216}>One black pen</T><T x={550} y={216}>Cheap paper, lots of it</T>
  </Dia>
);

const DeskAngle = () => (
  <Dia w={640} h={260} title="Two drawing setups from the side. On a flat desk the far end of the page is seen at an angle. On a tilted board the page faces the eye.">
    {([[0, 0, "Flat desk: the page looks squashed", "bad"], [320, 26, "Tilted board: the page faces you", "good"]] as const).map(([dx, tilt, label, c]) => {
      const L = 150, rad = (tilt * Math.PI) / 180;
      const near: Vec2 = [dx + 110, 190], far: Vec2 = [near[0] + L * Math.cos(rad), near[1] - L * Math.sin(rad)];
      const eye: Vec2 = [dx + 62, 60];
      return (
        <g key={dx}>
          <Ln a={[dx + 90, 194]} b={[dx + 290, 194]} c="faint" />
          <Ln a={near} b={far} />
          {tilt > 0 && <Ln a={far} b={[far[0], 194]} c="thin" />}
          <Ln a={eye} b={near} c="guide" /><Ln a={eye} b={far} c="guide" />
          <circle cx={eye[0] - 12} cy={eye[1] - 4} r={22} className="ink" />
          <Dot at={[eye[0] + 1, eye[1]]} r={3} />
          <T x={dx + 170} y={236} c={c}>{label}</T>
        </g>
      );
    })}
  </Dia>
);

const PracticeSplit = () => (
  <Dia w={640} h={130} title="A practice hour split in two equal halves: 30 minutes of exercises and 30 minutes of drawing for fun.">
    <rect x={20} y={30} width={300} height={56} className="wash" />
    <rect x={320} y={30} width={300} height={56} className="face" />
    <rect x={20} y={30} width={600} height={56} className="thin" />
    <Ln a={[320, 22]} b={[320, 94]} />
    <T x={170} y={63}>Exercises with a goal</T>
    <T x={470} y={63}>Drawing whatever you like</T>
    <T x={170} y={114} c="note">half the time</T>
    <T x={470} y={114} c="note">half the time, no excuses</T>
  </Dia>
);

const FlipCheck = () => {
  const face = (m: number, x: number, label: string) => (
    <g>
      <g transform={`translate(${x} 0) scale(${m} 1)`}>
        <path d="M-58 90c-4-50 26-74 62-72 40 2 60 30 56 74-4 50-30 84-52 86-28 2-62-36-66-88Z" className="ink" />
        <path d="M-34 98q14-14 30-2M20 84q16-14 32 0" className="ink" /><path d="M6 96 0 128l12 2" className="thin" /><path d="M-14 150q18 10 38-4" className="ink" />
      </g>
      <T x={x} y={216} c="note">{label}</T>
    </g>
  );
  return (
    <Dia w={640} h={230} title="The same simple face twice, the second one mirrored. Mirrored, it is easier to see that one eye sits higher than the other.">
      {face(1, 180, "Your drawing: looks fine to you")}
      {face(-1, 460, "Mirrored: one eye sits too high")}
      <path d="M390 98H530" className="red" style={{ strokeWidth: 1.6, strokeDasharray: "4 5" }} />
    </Dia>
  );
};

const TabletMapping = () => (
  <Dia w={680} h={210} title="A circle drawn on a tablet arrives as an oval on the screen when the shapes of tablet area and screen do not match.">
    {([[20, 116, 100, "Shapes differ: circles become ovals", "red", "bad"], [345, 140, 79, "Same proportions: circles stay circles", "ink", "good"]] as const).map(([x, w, h, label, cls, c]) => (
      <g key={x}>
        <rect x={x} y={90 - h / 2} width={w} height={h} rx={5} className="thin" /><Ell x={x + w / 2} y={90} rx={26} ry={26} />
        <Arrow a={[x + w + 8, 90]} b={[x + w + 32, 90]} />
        <rect x={x + w + 40} y={56} width={121} height={68} className="thin" /><Ell x={x + w + 100} y={90} rx={x === 20 ? 27 : 20} ry={x === 20 ? 16.500 : 20} c={cls} />
        <T x={x + 150} y={184} c={c} size={14}>{label}</T>
      </g>
    ))}
  </Dia>
);

/* ---------- Part One ---------- */

const LineQuality = () => {
  const rows: [string, string, Vec2[][], string][] = [
    ["Confident: one move, no steering", "good", [[[30, 40], [350, 34]]], "ink"],
    ["Wobbly: drawn slowly, corrected on the way", "bad", [wobbly([30, 96], [350, 90], 4)], "red"],
    ["Arced: pivoted from the wrist", "bad", [Array.from({ length: 30 }, (_, i): Vec2 => [30 + (320 * i) / 29, 156 - 22 * Math.sin((Math.PI * i) / 29)])], "red"],
    ["Hairy: many short strokes instead of one", "bad", Array.from({ length: 13 }, (_, i): Vec2[] => [[30 + i * 25, 206 + Math.sin(i * 2) * 3], [66 + i * 24, 203 + Math.cos(i * 3) * 3]]), "red"],
  ];
  return (
    <Dia w={740} h={232} title="Four lines: one confident, one wobbly, one bent into an arc and one made of many short hairy strokes.">
      {rows.map(([label, c, lines, cls], i) => (
        <g key={label}>
          {lines.map((l, j) => <path key={j} d={pathOf(l)} className={cls} />)}
          <T x={376} y={42 + i * 56} a="start" c={c}>{label}</T>
        </g>
      ))}
    </Dia>
  );
};

const Ghosting = () => (
  <Dia w={660} h={190} title="Ghosting in three steps: place two dots, rehearse the stroke in the air above them, then draw it once.">
    {[0, 220, 440].map((x, i) => {
      const a: Vec2 = [x + 30, 120], b: Vec2 = [x + 180, 50];
      return (
        <g key={x}>
          <Dot at={a} /><Dot at={b} />
          {i === 1 && [-9, -3, 4].map((o) => <path key={o} d={pathOf([[a[0] - 12, a[1] + 5 + o], [b[0] + 12, b[1] - 6 + o]])} className="hidden-line" />)}
          {i === 1 && <Arrow a={[x + 88, 76]} b={[x + 124, 59]} c="guide" />}
          {i === 2 && <Ln a={a} b={b} />}
          <T x={x + 105} y={170}>{["1. Plan: two dots", "2. Rehearse in the air", "3. One stroke"][i]}</T>
        </g>
      );
    })}
  </Dia>
);

const Superimposed = () => {
  const fan = (x: number, y: number, both: boolean) =>
    Array.from({ length: 8 }, (_, i) => {
      const o = (i - 3.5) * 3.2;
      return <path key={i} d={pathOf([[x, y + (both ? -o * 0.8 : 0)], [x + 240, y + o]])} className={both ? "red" : "ink"} style={{ strokeWidth: 1.2 }} />;
    });
  return (
    <Dia w={640} h={140} title="Eight lines drawn on top of each other. Left: they share a start and fan out at the end. Right: they fan out at both ends.">
      {fan(30, 60, false)}{fan(360, 60, true)}
      <T x={150} y={116} c="good">Frayed at one end: normal</T>
      <T x={480} y={116} c="bad">Frayed at both ends: slow down the start</T>
    </Dia>
  );
};

const EllipseDegrees = () => (
  <Dia w={680} h={230} title="Five ellipses with the same height, from very narrow to a full circle. A line through the narrow direction of each one marks the minor axis.">
    {[12, 30, 50, 68, 82].map((deg, i) => {
      const x = 76 + i * 132, ry = 58, rx = ry * Math.sin((deg * Math.PI) / 180);
      return (
        <g key={deg}>
          <Ln a={[x - 64, 90]} b={[x + 64, 90]} c="guide" />
          <Ell x={x} y={90} rx={rx} ry={ry} />
          <T x={x} y={180}>{deg}°</T>
        </g>
      );
    })}
    <T x={340} y={212} c="note">Blue: the minor axis. It cuts the ellipse in half through its narrow side.</T>
  </Dia>
);

const EllipseFaults = () => (
  <Dia w={680} h={190} title="Four ellipses. The first is evenly rounded. The second has pointed ends, the third has flat sides, the fourth does not close.">
    <Ell x={90} y={76} rx={66} ry={34} />
    <path d="M196 76Q262 22 328 76Q262 130 196 76Z" className="red" />
    <path d="M394 42h66q34 2 34 34t-34 34h-66q-34-2-34-34t34-34Z" className="red" />
    <path d="M632 50c-22-14-96-12-100 24-2 42 116 48 126 6 3-14-6-24-18-32" className="red" />
    <T x={90} y={160} c="good">Even all round</T><T x={262} y={160} c="bad">Pointed ends</T><T x={426} y={160} c="bad">Flat sides</T><T x={594} y={160} c="bad">Open, uneven</T>
  </Dia>
);

const boxCam = cam(160, 130, 520);
const boxAt = { at: [0, 0, 5.2] as Vec3, yaw: 38, pitch: 24 };

const BoxFaces = () => {
  const b = projectBox([1.5, 1.2, 1.5], boxAt, boxCam);
  const near = b.points[b.corners.reduce((m, c, i) => (c[2] < b.corners[m][2] ? i : m), 0)];
  return (
    <Dia w={700} h={260} title="A box with three visible sides. Three edges meet in the corner nearest to you and form a letter Y. The hidden edges are dashed.">
      <BoxD size={[1.5, 1.2, 1.5]} place={boxAt} cam={boxCam} hidden />
      {b.edges.filter((e) => e.visible && (e.a === near || e.b === near)).map((e, i) => <Ln key={i} a={e.a} b={e.b} c="red" />)}
      <Dot at={near} c="dot-red" r={6} />
      <T x={330} y={76} a="start" c="bad">The Y: three edges in the nearest corner</T>
      <T x={330} y={110} a="start">9 visible edges, 3 visible sides</T>
      <T x={330} y={144} a="start" c="note">3 hidden edges: draw through the box to check it</T>
      <T x={330} y={178} a="start" c="note">3 sets of 4 edges, each set goes one way</T>
    </Dia>
  );
};

function converge(size: Vec3, at: typeof boxAt, c: ReturnType<typeof cam>, extend: number) {
  const b = projectBox(size, at, c);
  return b.edges.map((e, i) => {
    // Extend away from the viewer, toward the vanishing point.
    const [near, far] = b.corners[[0, 2, 4, 6, 0, 1, 4, 5, 0, 1, 2, 3][i]][2] < b.corners[[1, 3, 5, 7, 2, 3, 6, 7, 4, 5, 6, 7][i]][2] ? [e.a, e.b] : [e.b, e.a];
    return { axis: e.axis, visible: e.visible, near, far, end: [far[0] + (far[0] - near[0]) * extend, far[1] + (far[1] - near[1]) * extend] as Vec2 };
  });
}

const axisClass = ["guide", "faint", "thin"];
const BoxConverge = () => {
  const c = cam(330, 124, 320);
  const place_ = { at: [0, 0, 3.6] as Vec3, yaw: 42, pitch: 26 };
  return (
    <Dia w={660} h={345} title="A box whose edges are extended away from the viewer. Each set of four lines slowly comes together.">
      {converge([1.4, 1.1, 1.4], place_, c, 1.5).map((e, i) => <Ln key={i} a={e.far} b={e.end} c={axisClass[e.axis]} />)}
      <BoxD size={[1.4, 1.1, 1.4]} place={place_} cam={c} />
      <T x={330} y={334} c="note">Extend the edges away from you. Each set of four must come together.</T>
    </Dia>
  );
};

/** A plausible beginner box: the far edges open up instead of closing in. */
export const BoxDiverge = () => {
  const n: Vec2 = [300, 190], up: Vec2 = [300, 96], l: Vec2 = [176, 156], lu: Vec2 = [170, 40], r: Vec2 = [430, 160], ru: Vec2 = [436, 74], back: Vec2 = [318, 18];
  return (
    <Dia w={640} h={240} title="A drawn box with three visible sides. Its left side is taller at the back than at the front.">
      {([[n, up], [n, l], [n, r], [up, lu], [up, ru], [l, lu], [r, ru], [lu, back], [ru, back]] as [Vec2, Vec2][]).map(([a, b], i) => <Ln key={i} a={a} b={b} />)}
      <T x={150} y={104} c="note" size={18}>A</T><T x={462} y={122} c="note" size={18}>B</T><T x={314} y={148} a="start" c="note" size={18}>C</T>
    </Dia>
  );
};

const ContourSausage = () => (
  <Dia w={680} h={200} title="Two bent sausages. On the left the contour lines curve around the form. On the right they are straight, and the form looks flat.">
    <Sausage a={[70, 110]} b={[290, 100]} bend={0.16} r={36} turn={[0.62, -0.35]} />
    <Sausage a={[410, 110]} b={[630, 100]} bend={0.16} r={36} flat />
    <T x={180} y={190} c="good">Lines wrap around: it turns in space</T>
    <T x={520} y={190} c="bad">Straight lines: a flat sticker</T>
  </Dia>
);

const ContourDegree = () => (
  <Dia w={640} h={180} title="A straight tube with full contour ellipses that are wide at the near end, narrow in the middle and wide again at the far end.">
    <Sausage a={[70, 80]} b={[570, 80]} r={44} bands={7} turn={[0.8, -0.8]} full axis />
    <T x={26} y={162} a="start">faces you: wide</T><T x={320} y={162}>side view: narrow</T><T x={614} y={162} a="end">faces away: wide again</T>
  </Dia>
);

const Bits = ({ x, n, w, dense }: { x: number; n: number; w: number; dense: (t: number) => number }) => (
  <>
    {Array.from({ length: n }, (_, i) => {
      const u = (i * 0.618034) % 1, v = (i * 0.754877) % 1;
      const k = dense(u);
      return ((i * 0.569840) % 1) < k ? <path key={i} d={`M${(x + u * w).toFixed(1)} ${(30 + v * 100).toFixed(1)}q${(4 + k * 5).toFixed(1)}-6 ${(8 + k * 9).toFixed(1)}-1q-4 ${(4 + 5 * k).toFixed(1)}-${(8 + k * 9).toFixed(1)} 1Z`} className="dot" /> : null;
    })}
  </>
);
const TextureGradient = () => (
  <Dia w={660} h={180} title="A strip of texture. Small shadow shapes are crowded together on the left and thin out until the right side is blank paper.">
    <rect x={20} y={24} width={620} height={114} className="thin" />
    <Bits x={26} n={620} w={590} dense={(t) => (1 - t) ** 1.7} />
    <T x={24} y={164} a="start">dense: many shadows</T><T x={636} y={164} a="end" c="note">sparse: your eye fills in the rest</T>
  </Dia>
);

const TextureShadow = () => (
  <Dia w={660} h={190} title="Pebbles drawn twice. Left: every pebble has a full outline. Right: only the shadows between the pebbles are drawn.">
    {Array.from({ length: 12 }, (_, i) => {
      const x = 60 + (i % 4) * 58 + (Math.floor(i / 4) % 2) * 26, y = 42 + Math.floor(i / 4) * 40, r = 17 + ((i * 7) % 5);
      return (
        <g key={i}>
          <Ell x={x} y={y} rx={r + 5} ry={r - 2} c="red" />
          <path d={`M${x + 326 - r} ${y - 1}C${x + 322 - r} ${y + r * 1.5} ${x + 338 + r} ${y + r * 1.6} ${x + 336 + r} ${y - 4}C${x + 330 + r} ${y + r * 0.8} ${x + 330 - r * 0.4} ${y + r * 1.05} ${x + 326 - r} ${y - 1}Z`} className="dot" />
        </g>
      );
    })}
    <T x={160} y={176} c="bad">Outlining everything: symbols</T><T x={490} y={176} c="good">Only the shadows: stones</T>
  </Dia>
);

const cylPlace = { a: [-0.9, -0.35, 5.4] as Vec3, b: [0.9, 0.35, 4.6] as Vec3 };
const CylinderAxis = () => (
  <Dia w={680} h={240} title="Two cylinders. On the left the ellipses sit square to the center line. On the right the end ellipse leans, and the cylinder looks broken.">
    <CylinderD from={cylPlace.a} to={cylPlace.b} r={0.52} cam={cam(170, 110, 460)} hidden axis />
    <g>
      <path d="M432 118 583 53M464 196 624 127" className="ink" />
      <Ell x={604} y={90} rx={18} ry={43} rot={29} c="red" /><Ell x={448} y={157} rx={16} ry={42} rot={-22} c="hidden-line" />
      <path d="M415 175 648 76" className="red" style={{ strokeWidth: 1.6 }} />
    </g>
    <T x={170} y={226} c="good">Minor axis on the center line</T><T x={530} y={226} c="bad">Ellipse leans: it falls apart</T>
  </Dia>
);

export const CylinderEndMistake = () => (
  <Dia w={600} h={210} title="A lying cylinder. The near end is a wide ellipse, the far end is a much narrower one.">
    <path d="M150 48 430 62M150 164 430 150" className="ink" /><Ell x={150} y={106} rx={38} ry={58} /><Ell x={430} y={106} rx={10} ry={44} />
    <T x={150} y={196} c="note">near end</T><T x={430} y={196} c="note">far end</T>
  </Dia>
);

const CylinderDegrees = () => (
  <Dia w={640} h={292} title="Glasses standing at different heights around eye level. At eye level the rim is a flat line. The further below or above, the rounder it gets.">
    <Ln a={[20, 130]} b={[620, 130]} c="guide" /><T x={26} y={122} a="start" c="note" size={14}>eye level</T>
    {([[130, 1.3], [230, 0.42], [330, -0.42], [440, -1.2], [560, -1.55]] as const).map(([x, y], i) => (
      <CylinderD key={i} from={[(x - 320) / 100, y - 0.32, 6]} to={[(x - 320) / 100, y + 0.32, 6]} r={0.36} cam={cam(320, 130, 420)} hidden />
    ))}
  </Dia>
);

const Construction = () => {
  const c = [cam(110, 120, 520), cam(330, 120, 520), cam(550, 120, 520)];
  const mug = (k: ReturnType<typeof cam>, line: string) => <CylinderD from={[0, -0.75, 6]} to={[0, 0.55, 6]} r={0.6} cam={{ ...k, eye: [0, 2.2, 0], pitch: 18 }} hidden={line !== "ink"} line={line} />;
  return (
    <Dia w={660} h={250} title="A mug in three stages: a plain cylinder, the cylinder with a flat ring attached for the handle, and the finished mug with rim thickness and tea.">
      {c.map((k, i) => {
        const x = k.cx;
        return (
          <g key={i}>
            {i > 0 && <path transform="translate(0 16)" d={`M${x + 50} 96c52-14 58 74-4 68M${x + 51} 110c28-8 32 42-4 40`} className={i === 1 ? "red" : "ink face"} />}
            {mug(k, "ink")}
            {i === 2 && <><Ell x={x} y={97} rx={45} ry={10.5} c="thin" /><clipPath id="mug-inside"><ellipse cx={x} cy={97} rx={45} ry={10.5} /></clipPath><g clipPath="url(#mug-inside)"><ellipse cx={x} cy={105} rx={44} ry={10} style={{ fill: "var(--color-soft)" }} /></g></>}
            <T x={x} y={236}>{["1. The big form", "2. Attach the parts", "3. Then the details"][i]}</T>
          </g>
        );
      })}
    </Dia>
  );
};

const Wheel = () => (
  <Dia w={680} h={220} title="A wheel in three stages: a flat cylinder, a second larger ellipse in the middle so the tire bulges, and a finished wheel with hub, spokes and tread.">
    {[110, 340, 570].map((x, i) => {
      const e = (o: number, k: number, c: string) => <Ell x={x + o} y={96} rx={34 * k} ry={74 * k} c={c} />;
      return (
        <g key={x}>
          {i === 0 && <>{e(-24, 1, "hidden-line")}{e(24, 1, "ink face")}<path d={`M${x - 24} 22h48M${x - 24} 170h48`} className="ink" /><Ln a={[x - 85, 96]} b={[x + 85, 96]} c="red" /></>}
          {i === 1 && <>{e(-24, 1, "hidden-line")}{e(0, 1.09, "red")}{e(24, 1, "ink face")}<path d={`M${x - 24} 22Q${x} 8 ${x + 24} 22M${x - 24} 170Q${x} 184 ${x + 24} 170`} className="ink" /></>}
          {i === 2 && <><path d={`M${x + 24} 22Q${x} 8 ${x - 24} 22A34 74 0 0 0 ${x - 24} 170Q${x} 184 ${x + 24} 170Z`} className="ink face" />
            {Array.from({ length: 9 }, (_, j) => { const y = 36 + j * 15, d = Math.sqrt(1 - ((y - 96) / 76) ** 2) * 34; return <path key={j} d={`M${x + 20 - d} ${y}q-14 3-40 0`} className="thin" />; })}
            {e(24, 1, "ink face")}{e(26, 0.72, "thin")}{e(28, 0.2, "ink")}
            {Array.from({ length: 5 }, (_, j) => { const t = (j / 5) * 6.283 + 0.3; return <Ln key={j} a={[x + 28 + 7 * Math.cos(t), 96 + 15 * Math.sin(t)]} b={[x + 26 + 24 * Math.cos(t), 96 + 53 * Math.sin(t)]} />; })}</>}
          <T x={x} y={210}>{["1. A flat cylinder", "2. Bulge the middle", "3. Hub, spokes, tread"][i]}</T>
        </g>
      );
    })}
  </Dia>
);

const Chest = () => {
  const base: Vec3 = [1.9, 0.8, 1.15], yaw = 34, pitch = 16;
  return (
    <Dia w={680} h={250} title="A treasure chest in three stages: a box, a second box on top with half a cylinder inside it, and the finished chest with bands and a lock.">
      {[115, 340, 565].map((cx, i) => {
        const k = cam(cx, 100, 460), at = { at: [0, -0.35, 5.4] as Vec3, yaw, pitch };
        const p = (v: Vec3) => project(place(v, at), k);
        const arch = (x: number) => projectCircle(place([x, 0.4, 0], at), place([0, 0, 0.575], { ...at, at: [0, 0, 0] }), place([0, 0.55, 0], { ...at, at: [0, 0, 0] }), k, 0, Math.PI, 30);
        return (
          <g key={cx}>
            {i === 1 && <BoxD size={[1.9, 0.55, 1.15]} place={{ ...at, at: place([0, 0.675, 0], at) }} cam={k} hidden line="guide" />}
            <BoxD size={base} place={at} cam={k} hidden={i === 0} />
            {i > 0 && <><path d={pathOf(convexHull([...arch(-0.95), ...arch(0.95)]), true)} className="ink face" /><path d={pathOf(arch(0.95), true)} className="ink face" /></>}
            {i === 2 && [-0.55, 0.55].map((x) => <g key={x}><path d={pathOf(arch(x).slice(15))} className="ink" /><path d={pathOf([p([x, 0.4, -0.575]), p([x, -0.4, -0.575])])} className="ink" /></g>)}
            {i === 2 && <path d={pathOf([p([-0.13, 0.5, -0.575]), p([0.13, 0.5, -0.575]), p([0.13, 0.12, -0.575]), p([-0.13, 0.12, -0.575])], true)} className="ink wash" />}
            <T x={cx} y={236}>{["1. A box", "2. A box for the lid, then its arch", "3. Bands, lock, wear"][i]}</T>
          </g>
        );
      })}
    </Dia>
  );
};

/* ---------- Perspective ---------- */

const Horizon = () => {
  const c = cam(320, 130, 420, {});
  return (
    <Dia w={640} h={270} title="Four equal boxes at different heights. Above eye level you see the underside, below it you see the top. At eye level you see neither.">
      <Ln a={[10, 130]} b={[630, 130]} c="guide" /><T x={14} y={122} a="start" c="note" size={14}>horizon = your eye level</T>
      {([[-2.2, -1.25], [-0.75, -0.62], [0.75, 0], [2.2, 1.05]] as const).map(([x, y]) => <BoxD key={x} size={[0.85, 0.6, 0.8]} place={{ at: [x, y, 5.2] }} cam={c} />)}
      <T x={14} y={52} a="start" c="note" size={14}>Below the horizon you see the top,</T><T x={14} y={72} a="start" c="note" size={14}>above it the underside.</T>
    </Dia>
  );
};

const OnePoint = () => {
  const vp: Vec2 = [320, 130], c = cam(vp[0], vp[1], 250);
  const f = [[-2.1, -1.1], [2.1, -1.1], [2.1, 1.1], [-2.1, 1.1]] as const;
  return (
    <Dia w={640} h={270} title="A corridor in one-point perspective. All lines that run away from the viewer meet in one point on the horizon.">
      <Ln a={[10, 130]} b={[630, 130]} c="guide" />
      {f.map(([x, y]) => <Ln key={`${x}${y}`} a={project([x, y, 2.4], c)} b={vp} c="guide" />)}
      {[2.4, 3.6, 5.6, 9].map((z) => <path key={z} d={pathOf(f.map(([x, y]) => project([x, y, z], c)), true)} className="ink" />)}
      {f.map(([x, y]) => <Ln key={`i${x}${y}`} a={project([x, y, 2.4], c)} b={project([x, y, 9], c)} />)}
      <Dot at={vp} c="dot-red" r={6} /><Arrow a={[560, 76]} b={[330, 126]} c="red" /><T x={566} y={72} a="start" c="bad" size={14}>vanishing</T><T x={566} y={89} a="start" c="bad" size={14}>point</T>
      <T x={14} y={122} a="start" c="note" size={14}>horizon</T>
    </Dia>
  );
};

const TwoPoint = () => {
  const c = cam(330, 90, 230), at = { at: [0, -0.35, 2.5] as Vec3, yaw: 40 };
  const vpA = vanishingPoint(place([1, 0, 0], { at: [0, 0, 0], yaw: 40 }), c)!, vpB = vanishingPoint(place([0, 0, 1], { at: [0, 0, 0], yaw: 40 }), c)!;
  const b = projectBox([0.9, 1.25, 0.9], at, c);
  return (
    <Dia w={660} h={270} title="A box in two-point perspective. The two sets of horizontal edges run to two different points on the same horizon. The uprights stay vertical.">
      <Ln a={[5, 90]} b={[655, 90]} c="guide" />
      {b.edges.filter((e) => e.visible && e.axis !== 1).map((e, i) => { const v = e.axis === 0 ? vpA : vpB; const near = Math.abs(e.a[0] - v[0]) < Math.abs(e.b[0] - v[0]) ? e.a : e.b; return <Ln key={i} a={near} b={v} c="guide" />; })}
      <BoxD size={[0.9, 1.25, 0.9]} place={at} cam={c} />
      <Dot at={vpA} c="dot-red" r={6} /><Dot at={vpB} c="dot-red" r={6} />
      <T x={330} y={262} c="note">Uprights stay vertical. Everything else runs to one of the two points.</T>
    </Dia>
  );
};

const ThreePoint = () => {
  const c = cam(330, 168, 210, {}), at = { at: [0, 0, 2.5] as Vec3, yaw: 42, pitch: 34 };
  const dirs: Vec3[] = [[1, 0, 0], [0, -1, 0], [0, 0, 1]];
  const vps = dirs.map((d) => vanishingPoint(place(d, { ...at, at: [0, 0, 0] }), c)!);
  const b = projectBox([0.85, 1.3, 0.85], at, c);
  return (
    <Dia w={660} h={505} title="A tall box seen from above in three-point perspective. The uprights also come together, in a third point far below.">
      {b.edges.filter((e) => e.visible).map((e, i) => <Ln key={i} a={e.a} b={vps[e.axis]} c="guide" />)}
      <BoxD size={[0.85, 1.3, 0.85]} place={at} cam={c} />
      {vps.map((v, i) => <Dot key={i} at={v} c="dot-red" r={6} />)}
    </Dia>
  );
};

const VpDistance = () => {
  const one = (cx: number, f: number, z: number) => <BoxD size={[1.2, 1.2, 1.2]} place={{ at: [0, -0.3, z], yaw: 45, pitch: 20 }} cam={cam(cx, 110, f)} hidden />;
  return (
    <Dia w={640} h={286} title="Two views of the same cube. On the left the vanishing points are far apart and it looks natural. On the right they are too close and it looks stretched.">
      {one(160, 900, 9)}{one(480, 120, 1.62)}
      <T x={160} y={274} c="good">Points far apart: natural</T><T x={480} y={274} c="bad">Points too close: stretched</T>
    </Dia>
  );
};

export const basics = {
  pivots: Pivots, "starter-kit": StarterKit,
  "desk-angle": DeskAngle, "practice-split": PracticeSplit, "flip-check": FlipCheck, "tablet-mapping": TabletMapping,
  "line-quality": LineQuality, ghosting: Ghosting, superimposed: Superimposed, "ellipse-degrees": EllipseDegrees, "ellipse-faults": EllipseFaults,
  "box-faces": BoxFaces, "box-converge": BoxConverge, "box-diverge": BoxDiverge, "contour-sausage": ContourSausage, "contour-degree": ContourDegree,
  "texture-gradient": TextureGradient, "texture-shadow": TextureShadow, "cylinder-axis": CylinderAxis, "cylinder-end-mistake": CylinderEndMistake,
  "cylinder-degrees": CylinderDegrees, construction: Construction, wheel: Wheel, chest: Chest,
  horizon: Horizon, "one-point": OnePoint, "two-point": TwoPoint, "three-point": ThreePoint, "vp-distance": VpDistance,
};
