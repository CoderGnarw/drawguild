import { grey, shadowOnGround, spherePoints } from "@/lib/geometry/light";
import { boxCorners, pathOf, place, project, projectBox, projectCircle } from "@/lib/geometry/scene";
import { convexHull, intersect, type Vec2, type Vec3 } from "@/lib/geometry/vec";
import { Arrow, BoxD, cam, CylinderD, Dia, Dot, Ell, Ln, Sausage, SphereD, T } from "./shapes";

const Steps = ({ xs, y, names }: { xs: number[]; y: number; names: string[] }) => <>{xs.map((x, i) => <T key={x} x={x} y={y}>{names[i]}</T>)}</>;

/* ---------- Construction subjects ---------- */

const Intersections = () => {
  const box = { at: [0, 0, 6] as Vec3, yaw: 38, pitch: 28 }, size: Vec3 = [1.8, 1, 1.8], turn = { ...box, at: [0, 0, 0] as Vec3 };
  const k1 = cam(160, 150, 520), k2 = cam(480, 150, 520);
  const ring = (k: typeof k1, y: number, r: number, from = 0, to = Math.PI * 2) =>
    projectCircle(place([0, y, 0], box), place([r, 0, 0], turn), place([0, 0, r], turn), k, from, to);
  const ball = project(place([0, 0.5, 0], box), k2), r = 0.55 * (520 / 6);
  return (
    <Dia w={640} h={295} title="Left: a cylinder pushed into the top of a box. Right: a ball sunk halfway into the top of a box. The seam where the two forms meet is drawn in red.">
      <BoxD size={size} place={box} cam={k1} /><BoxD size={size} place={box} cam={k2} />
      <CylinderD from={place([0, 0.5, 0], box)} to={place([0, 1.3, 0], box)} r={0.5} cam={k1} />
      <path d={pathOf(ring(k1, 0.5, 0.5, Math.PI * 1.21, Math.PI * 2.21))} className="red" style={{ strokeWidth: 3.4 }} />
      <path d={pathOf(convexHull([...ring(k2, 0.5, 0.55), ...Array.from({ length: 40 }, (_, i): Vec2 => [ball[0] + r * Math.cos((-i / 39) * Math.PI), ball[1] + r * Math.sin((-i / 39) * Math.PI)])]), true)} className="ink face" />
      <path d={pathOf(ring(k2, 0.5, 0.55, Math.PI * 1.21, Math.PI * 2.21))} className="red" style={{ strokeWidth: 3.4 }} />
      <T x={320} y={286} c="note">Red: the seam. It lies on both forms at once.</T>
    </Dia>
  );
};

const OrganicPile = () => (
  <Dia w={640} h={260} title="One sausage form lying across another. It sags over the lower one, and its shadow bends around the form underneath.">
    <defs><clipPath id="pile-lower"><rect x={96} y={96} width={448} height={76} rx={38} /></clipPath></defs>
    <Ell x={330} y={180} rx={236} ry={13} c="cast" />
    <Sausage a={[134, 134]} b={[506, 134]} r={38} bands={8} turn={[0.55, -0.35]} />
    <g clipPath="url(#pile-lower)"><path d="M288 200C300 150 330 110 392 84L436 90C392 124 372 160 366 200Z" style={{ fill: "var(--color-soft)", opacity: 0.6 }} /></g>
    <Sausage a={[252, 184]} b={[380, 70]} bend={-0.2} r={30} bands={6} turn={[-0.6, 0.15]} />
    <T x={320} y={248} c="note">It sags, it has weight, and its shadow follows the form underneath.</T>
  </Dia>
);

const Leaf = () => {
  const mid = (x: number) => `M${x} 170C${x + 14} 120 ${x + 70} 90 ${x + 118} 40`;
  const edge = (x: number) => `M${x} 170C${x - 24} 112 ${x + 34} 46 ${x + 118} 40C${x + 110} 104 ${x + 60} 158 ${x} 170Z`;
  return (
    <Dia w={680} h={220} title="A leaf in three stages: one flowing line, a simple leaf shape around it, and the finished leaf with veins and a wavy edge attached to the simple shape.">
      {[50, 270, 490].map((x, i) => (
        <g key={x}>
          {i > 0 && <path d={edge(x)} className={i === 1 ? "ink face" : "guide"} />}
          <path d={mid(x)} className={i === 0 ? "ink" : "thin"} />
          {i === 0 && <Arrow a={[x + 100, 58]} b={[x + 120, 38]} />}
          {i === 2 && <><path d={`M${x} 170c-10-18-14-30-8-44 4 4 8 4 6-8 4-18 14-30 26-42 2 6 8 4 8-6 14-14 34-26 48-28 2 4 8 2 12-2 10-2 20 0 26 0 0 10-2 20-8 28-2-2-6 2-4 8-6 18-18 34-32 46-4-4-8 2-8 6-14 16-40 36-66 42Z`} className="ink" />
            {[[16, 134, -12, -18], [34, 110, -10, -22], [58, 88, -4, -22], [28, 124, 24, 2], [50, 98, 26, 0], [76, 76, 22, -2]].map(([a, b, c, d]) => <path key={`${a}${b}`} d={`M${x + a} ${b}q${c / 2 + 2} ${d / 2 + 4} ${c} ${d}`} className="thin" />)}</>}
        </g>
      ))}
      <Steps xs={[110, 330, 550]} y={208} names={["1. How it flows", "2. Simple shape", "3. Edge and veins"]} />
    </Dia>
  );
};

const Insect = () => (
  <Dia w={680} h={230} title="A beetle in three stages: three ball masses, the masses joined with wing shells and leg paths, and the finished beetle.">
    {[115, 340, 565].map((x, i) => {
      const y = 96;
      const legs = [[-14, 22, -46, 34, -62, 76], [10, 24, 6, 52, -8, 84], [30, 20, 56, 34, 74, 78]];
      return (
        <g key={x}>
          {i > 0 && legs.map(([a, b, c, d, e, f], j) => i === 1
            ? <g key={j}><path d={`M${x + a} ${y + b}L${x + c} ${y + d}L${x + e} ${y + f}`} className="guide" /><Dot at={[x + c, y + d]} c="dot-guide" r={3.500} /></g>
            : <g key={j}><path d={`M${x + a - 4} ${y + b}Q${x + (a + c) / 2 - 3} ${y + (b + d) / 2 - 8} ${x + c - 3} ${y + d}L${x + e} ${y + f}l-9 5M${x + a + 5} ${y + b}Q${x + (a + c) / 2 + 6} ${y + (b + d) / 2 + 2} ${x + c + 3} ${y + d}L${x + e} ${y + f}`} className="ink" /></g>)}
          <Ell x={x - 36} y={y - 2} rx={50} ry={32} rot={-6} c={i === 0 ? "ink face" : "ink face"} />
          <Ell x={x + 24} y={y - 4} rx={24} ry={25} c="ink face" />
          <Ell x={x + 58} y={y + 6} rx={16} ry={15} c="ink face" />
          {i > 0 && <><path d={`M${x + 4} ${y - 18}C${x - 30} ${y - 48} ${x - 88} ${y - 30} ${x - 92} ${y + 8}C${x - 60} ${y - 2} ${x - 20} ${y + 2} ${x + 2} ${y + 14}`} className={i === 1 ? "red" : "ink face"} /></>}
          {i === 2 && <><path d={`M${x + 3} ${y - 12}Q${x - 46} ${y - 28} ${x - 90} ${y + 6}M${x - 60} ${y - 26}q-4 10 0 24M${x - 36} ${y - 30}q-4 12 2 28`} className="thin" /><Dot at={[x + 64, y]} r={4} /><path d={`M${x + 68} ${y - 6}q14-26 32-26M${x + 72} ${y}q20-14 34-8M${x + 72} ${y + 14}l9 5-10 3`} className="ink" /></>}
        </g>
      );
    })}
    <Steps xs={[115, 340, 565]} y={218} names={["1. Three masses", "2. Shell and leg paths", "3. Build on top"]} />
  </Dia>
);

const Animal = () => (
  <Dia w={690} h={270} title="A dog in three stages: ribcage, pelvis and skull as three masses, the masses joined by a body and legs as simple tubes, and the finished dog.">
    {[112, 345, 578].map((x, i) => (
      <g key={x}>
        {i === 2 ? (
          <>
            <path d={`M${x + 38} 72C${x + 24} 88 ${x + 10} 94 ${x - 6} 97C${x - 28} 101 ${x - 44} 96 ${x - 58} 98C${x - 76} 96 ${x - 92} 82 ${x - 98} 58C${x - 90} 74 ${x - 82} 82 ${x - 72} 86`} className="ink" />
            <path d={`M${x - 70} 106C${x - 82} 128 ${x - 76} 146 ${x - 84} 160C${x - 92} 172 ${x - 78} 186 ${x - 78} 214H${x - 62}C${x - 60} 196 ${x - 68} 180 ${x - 62} 166C${x - 50} 154 ${x - 44} 146 ${x - 40} 134C${x - 20} 132 ${x - 4} 142 ${x + 14} 148C${x + 14} 168 ${x + 18} 190 ${x + 14} 214H${x + 30}C${x + 32} 188 ${x + 34} 168 ${x + 34} 146C${x + 48} 134 ${x + 50} 116 ${x + 60} 102`} className="ink" />
            <path d={`M${x + 38} 72C${x + 36} 54 ${x + 48} 42 ${x + 64} 44C${x + 74} 46 ${x + 78} 54 ${x + 84} 60L${x + 106} 66C${x + 112} 72 ${x + 108} 82 ${x + 100} 84C${x + 86} 90 ${x + 72} 92 ${x + 60} 102`} className="ink" />
            <path d={`M${x + 50} 48C${x + 34} 50 ${x + 32} 74 ${x + 40} 88C${x + 52} 86 ${x + 58} 66 ${x + 56} 52`} className="ink face" />
            <Dot at={[x + 76, 60]} r={3} /><path d={`M${x + 106} 66q-6 2-4 8M${x + 100} 84q-10-2-16-6M${x - 40} 134q-6-14-2-26M${x + 34} 146q-8-10-8-24M${x - 6} 214q0-34 6-66M${x - 48} 214q-2-30 4-58`} className="thin" />
          </>
        ) : (
          <>
            {i === 1 && <><path d={`M${x - 82} 82Q${x - 20} 92 ${x + 34} 78M${x - 70} 134Q${x - 20} 132 ${x + 16} 152M${x + 40} 80L${x + 48} 58M${x + 52} 128L${x + 74} 92`} className="red" />
              {[[x - 64, 122, x - 74, 164, x - 68, 212], [x + 24, 134, x + 26, 170, x + 24, 212]].map(([a, b, c, d, e, f]) => <g key={a}><path d={`M${a} ${b}L${c} ${d}L${e} ${f}`} className="guide" style={{ strokeWidth: 12, opacity: 0.35 }} /><path d={`M${a} ${b}L${c} ${d}L${e} ${f}`} className="guide" /><Dot at={[c, d]} c="dot-guide" r={4} /></g>)}</>}
            <Ell x={x + 18} y={112} rx={46} ry={36} rot={-14} c="ink face" />
            <Ell x={x - 62} y={108} rx={28} ry={25} rot={14} c="ink face" />
            <circle cx={x + 64} cy={66} r={21} className="ink face" />
            {i === 1 && <path d={`M${x + 80} 53L${x + 104} 66L${x + 102} 82L${x + 76} 84`} className="red" />}
          </>
        )}
      </g>
    ))}
    <Steps xs={[112, 345, 578]} y={256} names={["1. Ribcage, pelvis, skull", "2. Connect, add leg tubes", "3. Skin over the structure"]} />
  </Dia>
);

const Subdivide = () => {
  const c = cam(200, 128, 480, {}), at = { at: [0, -0.1, 5] as Vec3, yaw: 36, pitch: 18 };
  const b = projectBox([2, 1.3, 1.3], at, c);
  const q = [0, 2, 3, 1].map((i) => b.points[i]);
  const mid = intersect(q[0], q[2], q[1], q[3])!;
  const lerp = (a: Vec2, d: Vec2, t: number): Vec2 => [a[0] + (d[0] - a[0]) * t, a[1] + (d[1] - a[1]) * t];
  // The true middle of an edge in perspective, from 3D rather than from the ruler.
  const corners = boxCorners([2, 1.3, 1.3], at);
  const half = (i: number, j: number) => project([(corners[i][0] + corners[j][0]) / 2, (corners[i][1] + corners[j][1]) / 2, (corners[i][2] + corners[j][2]) / 2], c);
  return (
    <Dia w={640} h={270} title="A box whose front side has two diagonals. They cross in the true middle of the side, which is not the middle measured with a ruler.">
      <BoxD size={[2, 1.3, 1.3]} place={at} cam={c} />
      <Ln a={q[0]} b={q[2]} c="guide" /><Ln a={q[1]} b={q[3]} c="guide" />
      <Ln a={half(0, 1)} b={half(2, 3)} c="red" /><Dot at={mid} c="dot-red" r={5} />
      <Ln a={lerp(q[0], q[3], 0.5)} b={lerp(q[1], q[2], 0.5)} c="hidden-line" />
      <T x={400} y={90} a="start" c="bad">Red: the middle in space</T><T x={400} y={112} a="start" c="note">found where the diagonals cross</T>
      <T x={400} y={152} a="start">Blue dashes: the middle by ruler</T><T x={400} y={174} a="start" c="note">measured flat, so it is wrong</T>
    </Dia>
  );
};

const Car = () => {
  const mk = (cx: number, stage: number) => {
    const c = cam(cx, 100, 470), at = { at: [0, -0.25, 6] as Vec3, yaw: -36, pitch: 14 };
    const p = (x: number, y: number, z: number) => project(place([x, y, z], at), c);
    const L = 1.25, W = 0.55;
    const prof: [number, number][] = [[-L, -0.35], [-L, 0.02], [-0.95, 0.1], [-0.6, 0.12], [-0.25, 0.5], [0.55, 0.5], [1, 0.12], [L, 0.06], [L, -0.35]];
    const side = (z: number) => prof.map(([x, y]) => p(x, y, z));
    const wheel = (x: number, r = 0.27) => Array.from({ length: 49 }, (_, i) => { const t = (i / 48) * Math.PI * 2; return p(x + r * Math.cos(t), -0.36 + r * Math.sin(t), -W); });
    const near = side(-W), far = side(W);
    return (
      <g key={cx}>
        {stage === 0 && <BoxD size={[2 * L, 0.85, 2 * W]} place={{ ...at, at: [0, -0.2, 6] }} cam={c} hidden />}
        {stage > 0 && <>
          <path d={pathOf(far)} className={stage === 1 ? "hidden-line" : "thin"} style={stage === 2 ? { opacity: 0 } : undefined} />
          {[1, 3, 4, 5, 6, 7].map((i) => <path key={i} d={pathOf([near[i], far[i], far[i + 1] ?? far[i], near[i + 1] ?? near[i]], true)} className="ink face" />)}
          <path d={pathOf(near, true)} className="ink face" />
          {stage === 2 && <path d={pathOf([p(-0.44, 0.14, -W), p(-0.2, 0.43, -W), p(0.5, 0.43, -W), p(0.82, 0.14, -W)], true)} className="thin wash" />}
          {stage === 2 && <path d={pathOf([p(0.12, 0.43, -W), p(0.12, -0.3, -W)])} className="thin" />}
          {[-0.78, 0.8].map((x) => <path key={x} d={pathOf(wheel(x), true)} className="ink face" />)}
          {stage === 2 && [-0.78, 0.8].map((x) => <path key={x} d={pathOf(wheel(x, 0.15), true)} className="thin" />)}
        </>}
      </g>
    );
  };
  return (
    <Dia w={700} h={244} title="A car in three stages: a box in perspective, the side profile cut out of the box with wheels as ellipses, and the finished car with windows and doors.">
      {[120, 350, 580].map((x, i) => mk(x, i))}
      <Steps xs={[120, 350, 580]} y={230} names={["1. The box it fits in", "2. Cut the profile", "3. Windows, wheels, seams"]} />
    </Dia>
  );
};

/* ---------- Light ---------- */

const LIGHT: Vec3 = [-0.62, 0.72, 0.55];
const LightZones = () => (
  <Dia w={760} h={310} title="A ball lit from the upper left, with labels for highlight, light, halftone, core shadow, reflected light and cast shadow.">
    <path d="M330 262C420 236 520 236 560 250C540 276 420 290 330 262Z" style={{ fill: grey(0.18) }} />
    <SphereD x={330} y={160} r={106} light={LIGHT} base={0.42} steps={[[-0.72, 0.36], [-0.4, 0.24], [-0.02, 0.4], [0.16, 0.55], [0.4, 0.7], [0.66, 0.84], [0.94, 0.98]]} />
    {([[288, 98, 150, 50, "Highlight", "end"], [262, 146, 130, 130, "Light", "end"], [322, 196, 150, 226, "Halftone", "end"], [386, 190, 520, 110, "Core shadow, the darkest band", "start"], [418, 214, 520, 170, "Reflected light", "start"], [520, 256, 580, 220, "Cast shadow", "start"]] as const).map(([x, y, tx, ty, s, a]) => (
      <g key={s}><Ln a={[x, y]} b={[tx, ty]} c="thin" /><Dot at={[x, y]} r={3} c="dot-red" /><T x={tx + (a === "end" ? -8 : 8)} y={ty + 5} a={a}>{s}</T></g>
    ))}
    <Arrow a={[196, 20]} b={[232, 56]} c="red" /><T x={186} y={22} a="end" c="bad">light</T>
  </Dia>
);

const greys = [0.97, 0.8, 0.6, 0.4, 0.2];
const ValueScale = () => (
  <Dia w={640} h={150} title="A value scale of five steps from white to near black.">
    {greys.map((v, i) => <g key={v}><rect x={20 + i * 120} y={20} width={120} height={80} style={{ fill: grey(v) }} /><T x={80 + i * 120} y={128}>{i + 1}</T></g>)}
    <rect x={20} y={20} width={600} height={80} className="thin" />
  </Dia>
);

const ValueContext = () => (
  <Dia w={640} h={180} title="The same mid grey square on a light and on a dark background. On the light one it looks darker, on the dark one lighter.">
    <rect x={40} y={16} width={270} height={120} style={{ fill: grey(0.92) }} /><rect x={330} y={16} width={270} height={120} style={{ fill: grey(0.12) }} />
    {[175, 465].map((x) => <rect key={x} x={x - 32} y={44} width={64} height={64} style={{ fill: grey(0.5) }} />)}
    <T x={320} y={166} c="note">Both small squares are the same grey.</T>
  </Dia>
);

const PlanesLight = () => {
  const L: Vec3 = [-0.55, 0.8, -0.5];
  const c = (x: number) => cam(x, 105, 480);
  return (
    <Dia w={680} h={240} title="A box, a cylinder and a ball in the same light. The box changes value in jumps, the cylinder and ball change gradually.">
      <BoxD size={[1.3, 1.2, 1.3]} place={{ at: [0, 0, 6], yaw: 38, pitch: 22 }} cam={c(120)} shade={L} line="thin" />
      <CylinderD from={[0, -0.75, 6]} to={[0, 0.7, 6]} r={0.62} cam={{ ...c(340), eye: [0, 2.3, 0], pitch: 20 }} shade={L} line="thin" />
      <SphereD x={560} y={106} r={68} light={[-0.55, 0.8, 0.5]} />
      <T x={120} y={226}>Box: values jump</T><T x={340} y={226}>Cylinder: one direction</T><T x={560} y={226}>Ball: every direction</T>
    </Dia>
  );
};

const CastShadow = () => {
  const c = cam(250, 150, 430, { eye: [0, 1.7, 0], pitch: 16 }), at = { at: [0, 0.5, 5] as Vec3, yaw: 32 }, size: Vec3 = [1, 1, 1];
  const L: Vec3 = [-1, 1.15, 0.15];
  const b = projectBox(size, at, c);
  const tops = [2, 3, 6, 7];
  const land = (p: Vec3): Vec2 => project([p[0] - (L[0] / L[1]) * p[1], 0, p[2] - (L[2] / L[1]) * p[1]], c);
  return (
    <Dia w={680} h={290} title="A box and its cast shadow. A ray of light runs through each top corner to the ground. Connecting those points gives the shadow.">
      <path d={pathOf(shadowOnGround(b.corners, L, c), true)} style={{ fill: grey(0.3) }} />
      <BoxD size={size} place={at} cam={c} />
      {tops.slice(0).filter((i) => i !== 6).map((i) => { const p = b.corners[i], up: Vec3 = [p[0] + L[0] * 0.7, p[1] + L[1] * 0.7, p[2] + L[2] * 0.7]; return <g key={i}><Ln a={project(up, c)} b={land(p)} c="red" /><Dot at={land(p)} c="dot-red" /></g>; })}
      <T x={440} y={56} a="start">1. A ray through each top corner</T><T x={440} y={82} a="start">2. Follow it to the ground</T><T x={440} y={108} a="start">3. Connect the landing points</T>
    </Dia>
  );
};

const Edges = () => (
  <Dia w={640} h={220} title="Three shadow edges: sharp next to the object, softer further away, and lost where two darks meet.">
    <defs>
      <linearGradient id="soft-edge"><stop offset="0" stopColor={grey(0.15)} /><stop offset="1" stopColor={grey(0.9)} /></linearGradient>
      <linearGradient id="firm-edge"><stop offset="0.44" stopColor={grey(0.15)} /><stop offset="0.56" stopColor={grey(0.9)} /></linearGradient>
    </defs>
    {(["Hard: a corner, or a shadow close by", "Firm: a tight curve", "Soft: a slow turn of the form"] as const).map((s, i) => (
      <g key={s}><rect x={24 + i * 204} y={20} width={184} height={120} style={{ fill: i === 0 ? grey(0.9) : `url(#${i === 1 ? "firm" : "soft"}-edge)` }} />
        {i === 0 && <rect x={24} y={20} width={92} height={120} style={{ fill: grey(0.15) }} />}
        <T x={116 + i * 204} y={168} size={i === 0 ? 14 : 15}>{s.split(":")[0]}</T><T x={116 + i * 204} y={190} c="note" size={13}>{s.split(":")[1].trim()}</T></g>
    ))}
  </Dia>
);

const StillLife = () => {
  const L: Vec3 = [-0.9, 1, -0.35];
  const scene = (cx: number, mode: number) => {
    const c = cam(cx, 120, 420, { eye: [0, 1.7, 0], pitch: 14 });
    const g = (v: number) => grey(mode === 0 ? (v > 0.45 ? 0.95 : 0.25) : v);
    const box = { at: [-0.62, 0.5, 5.6] as Vec3, yaw: 28 };
    const b = projectBox([1, 1, 1], box, c), sc: Vec3 = [0.62, 0.45, 4.9], sp = project(sc, c), r = (0.45 * 420) / 5;
    return (
      <g key={cx}>
        <rect x={cx - 150} y={16} width={300} height={90} style={{ fill: g(0.3) }} /><rect x={cx - 150} y={104} width={300} height={104} style={{ fill: g(0.78) }} />
        <path d={pathOf(shadowOnGround(b.corners, L, c), true)} style={{ fill: g(0.2) }} />
        <path d={pathOf(shadowOnGround(spherePoints(sc, 0.45, L), L, c), true)} style={{ fill: g(0.16) }} />
        {b.faces.filter((f) => f.visible).map((f) => <path key={f.id} d={pathOf(f.points, true)} style={{ fill: g(f.id === "top" ? 0.9 : f.id === "front" ? 0.62 : 0.3) }} />)}
        {mode === 0 ? <SphereD x={sp[0]} y={sp[1]} r={r} light={[-0.9, 1, 0.35]} base={0.25} steps={[[0.12, 0.95]]} /> : <SphereD x={sp[0]} y={sp[1]} r={r} light={[-0.9, 1, 0.35]} base={0.3} />}
        <rect x={cx - 150} y={16} width={300} height={192} className="thin" />
      </g>
    );
  };
  return (
    <Dia w={660} h={245} title="A box and a ball on a table under one light. Left: only two values, light and shadow. Right: the full range of values built on the same shapes.">
      {scene(165, 0)}{scene(495, 1)}
      <T x={165} y={234}>First: two values</T><T x={495} y={234}>Then: the steps in between</T>
    </Dia>
  );
};

/* ---------- Figure, composition, tracks ---------- */

const Gesture = () => (
  <Dia w={640} h={280} title="The same standing pose twice. Left: one sweeping line runs from the head through the body to the foot. Right: stiff straight limbs without rhythm.">
    <circle cx={150} cy={38} r={18} className="ink" /><path d="M146 57C120 110 178 140 158 176C148 200 146 220 128 250" className="red" style={{ strokeWidth: 3.500 }} />
    <path d="M136 82C112 92 100 118 118 142M142 78C176 82 196 100 206 132M158 172C176 196 178 222 188 250" className="ink" /><path d="M112 88 178 74M138 176 180 164" className="guide" />
    <circle cx={460} cy={38} r={18} className="ink" /><path d="M460 57V166M420 78H500M420 78V146M500 78V146M436 166H484M436 166V250M484 166V250" className="ink" />
    <T x={150} y={274} c="good">Flow first: it is doing something</T><T x={470} y={274} c="bad">Parts first: a mannequin</T>
  </Dia>
);

const Thumbs = () => (
  <Dia w={680} h={200} title="Three small compositions of the same tree and hill. In the first everything is centered and equal. In the second and third, one large, one medium and one small shape lead the eye.">
    {[20, 240, 460].map((x, i) => (
      <g key={x}>
        <rect x={x} y={16} width={200} height={130} style={{ fill: grey(0.92) }} />
        {i === 0 && <><path d={`M${x} 92h200v54h-200Z`} style={{ fill: grey(0.55) }} /><circle cx={x + 100} cy={62} r={26} style={{ fill: grey(0.2) }} /><rect x={x + 95} y={82} width={10} height={26} style={{ fill: grey(0.2) }} /></>}
        {i === 1 && <><path d={`M${x} 124Q${x + 80} 84 ${x + 200} 108v38h-200Z`} style={{ fill: grey(0.55) }} /><circle cx={x + 142} cy={62} r={38} style={{ fill: grey(0.2) }} /><circle cx={x + 168} cy={80} r={24} style={{ fill: grey(0.2) }} /><rect x={x + 142} y={90} width={14} height={34} style={{ fill: grey(0.2) }} /><rect x={x + 44} y={98} width={5} height={11} style={{ fill: grey(0.2) }} /></>}
        {i === 2 && <><path d={`M${x} 40Q${x + 100} 60 ${x + 200} 128v18h-200Z`} style={{ fill: grey(0.2) }} /><path d={`M${x + 90} 146Q${x + 150} 112 ${x + 200} 118v28Z`} style={{ fill: grey(0.55) }} /><circle cx={x + 142} cy={74} r={9} style={{ fill: grey(0.2) }} /><rect x={x + 140} y={80} width={4} height={20} style={{ fill: grey(0.2) }} /></>}
        <rect x={x} y={16} width={200} height={130} className="thin" />
      </g>
    ))}
    <Steps xs={[120, 340, 560]} y={174} names={["Equal and centered", "Big, medium, small", "Same story, new view"]} />
  </Dia>
);

const MangaHead = () => (
  <Dia w={680} h={260} title="A manga head in three stages: a ball with a center line and an eye line, the jaw added below, and the features placed on the lines.">
    {[115, 340, 565].map((x, i) => (
      <g key={x}>
        <circle cx={x} cy={90} r={64} className={i === 0 ? "ink" : "guide"} />
        <path d={`M${x + 14} 27C${x + 42} 60 ${x + 42} 122 ${x + 16} ${i ? 204 : 152}`} className={i === 2 ? "guide" : "red"} /><path d={`M${x - 63} 100C${x - 30} 124 ${x + 30} 124 ${x + 63} 100`} className={i === 2 ? "guide" : "red"} />
        {i > 0 && <path d={`M${x - 56} 118C${x - 44} 156 ${x - 14} 190 ${x + 14} 204C${x + 36} 190 ${x + 56} 158 ${x + 62} 108`} className="ink" />}
        {i === 2 && <>
          <path d={`M${x - 26} 112q14-14 34-2M${x + 40} 110q10-12 20-4`} className="ink" style={{ strokeWidth: 4 }} /><Ell x={x - 8} y={124} rx={9} ry={14} c="ink" /><Ell x={x + 48} y={122} rx={6} ry={13} c="ink" /><Dot at={[x - 8, 126]} r={5} /><Dot at={[x + 48, 124]} r={4} />
          <path d={`M${x + 30} 148l4 6M${x + 8} 176q12 4 22-2M${x - 30} 98q18-10 36-2M${x + 38} 96q12-8 20 0`} className="ink" />
          <path d={`M${x - 64} 128C${x - 84} 60 ${x - 50} 8 ${x + 6} 14C${x + 50} 16 ${x + 80} 60 ${x + 64} 108C${x + 60} 90 ${x + 54} 78 ${x + 46} 66C${x + 46} 82 ${x + 42} 90 ${x + 36} 98C${x + 26} 82 ${x + 18} 72 ${x + 12} 62C${x + 4} 84 ${x - 10} 96 ${x - 26} 102C${x - 22} 90 ${x - 20} 80 ${x - 20} 70C${x - 36} 90 ${x - 50} 108 ${x - 64} 128Z`} className="ink face" />
        </>}
      </g>
    ))}
    <Steps xs={[115, 340, 565]} y={244} names={["1. Ball and two lines", "2. Jaw", "3. Features on the lines"]} />
  </Dia>
);

const ComicFlow = () => (
  <Dia w={620} h={300} title="Two page layouts with arrows for the reading order. In the first the order is clear. In the second the reader cannot tell whether to go right or down.">
    {[30, 340].map((x, i) => (
      <g key={x}>
        {i === 0 ? <><rect x={x} y={16} width={250} height={70} className="ink" /><rect x={x} y={98} width={120} height={70} className="ink" /><rect x={x + 130} y={98} width={120} height={70} className="ink" /><rect x={x} y={180} width={250} height={70} className="ink" />
          <path d={`M${x + 24} 50H${x + 226}L${x + 30} 132H${x + 222}L${x + 24} 216H${x + 222}`} className="guide" style={{ strokeWidth: 3 }} /></>
          : <><rect x={x} y={16} width={120} height={110} className="ink" /><rect x={x} y={136} width={120} height={114} className="ink" /><rect x={x + 130} y={16} width={120} height={234} className="ink" />
            <Arrow a={[x + 60, 70]} b={[x + 180, 70]} c="red" /><Arrow a={[x + 60, 70]} b={[x + 60, 186]} c="red" /><T x={x + 90} y={136} c="bad" size={30}>?</T></>}
        <T x={x + 125} y={280} c={i ? "bad" : "good"}>{i ? "Right or down? They stop to think" : "One clear way through"}</T>
      </g>
    ))}
  </Dia>
);

const Silhouette = () => (
  <Dia w={640} h={260} title="Two black silhouettes of a person with a watering can. In the first the arm and can disappear inside the body. In the second they stand out clearly.">
    <g style={{ transform: "translate(0px, 0px)" }}>
      <path d="M160 24a22 22 0 1 1 0 44 22 22 0 0 1 0-44ZM130 74h60q14 40 12 84l-10 70h-26l-6-56-6 56h-26l-10-70q-2-44 12-84Z" className="dot" />
      <path d="M440 24a22 22 0 1 1 0 44 22 22 0 0 1 0-44ZM414 74h46l64 34-6 12-54-20q6 34 2 58l12 70h-24l-14-60-22 60h-24l16-74q-8-44 4-80ZM512 104h44v44h-44ZM556 118l34-22 6 6-40 34ZM420 75L364 128l38 36 10-11-25-25 34-30Z" className="dot" />
    </g>
    <T x={160} y={252} c="bad">What is this person doing?</T><T x={470} y={252} c="good">Watering plants. You can tell at once</T>
  </Dia>
);

const Measuring = () => (
  <Dia w={660} h={270} title="Measuring a bottle with a pencil held at arm’s length. The width of the bottle fits into its height three and a half times.">
    <path d="M154 34h20v46q18 10 18 34v116h-56V114q0-24 18-34Z" className="ink" />
    {[0, 1, 2].map((i) => <path key={i} d={`M136 ${230 - i * 56}h56`} className="guide" />)}
    <path d="M226 230v-56m-6 0h12m-12 56h12M226 174v-56m-6 0h12M226 118v-56m-6 0h12M226 62v-28m-6 0h12" className="red" /><path d="M136 246h56m-56-5v10m56-10v10" className="red" />
    <T x={164} y={264} c="bad" size={13}>1 width</T><T x={244} y={136} a="start" c="bad">3½ widths high</T>
    <circle cx={420} cy={96} r={22} className="ink" /><path d="M418 118q-14 50-6 112M416 138 520 126" className="ink" /><path d="M524 88v58" className="red" style={{ strokeWidth: 5 }} /><Ln a={[438, 92]} b={[640, 60]} c="guide" /><Ln a={[438, 92]} b={[640, 190]} c="guide" /><path d="M620 62h26v122h-26Z" className="thin" />
    <T x={520} y={236}>Arm straight, one eye closed</T>
  </Dia>
);

const hsl = (h: number, s: number, l: number) => `hsl(${h} ${s}% ${l}%)`;
const ColorAxes = () => (
  <Dia w={660} h={230} title="Three rows of swatches. The first changes hue, the second changes value from dark to light, the third changes saturation from grey to vivid.">
    {([["Hue: which color", (i: number) => hsl(i * 45, 62, 52)], ["Value: how light or dark", (i: number) => hsl(205, 50, 12 + i * 11)], ["Saturation: how grey or vivid", (i: number) => hsl(205, i * 13, 48)]] as const).map(([name, f], row) => (
      <g key={name}>
        {Array.from({ length: 8 }, (_, i) => <rect key={i} x={250 + i * 49} y={14 + row * 70} width={45} height={50} rx={2} style={{ fill: f(i) }} />)}
        <T x={20} y={44 + row * 70} a="start">{name}</T>
      </g>
    ))}
  </Dia>
);

const ShapeLanguage = () => (
  <Dia w={640} h={210} title="Three characters built from different base shapes: a round one that looks friendly, a square one that looks solid, and a pointed one that looks dangerous.">
    <circle cx={110} cy={100} r={58} className="ink" /><circle cx={110} cy={36} r={24} className="ink face" /><path d="M54 92q-24 14-18 40M166 92q24 14 18 40M88 156v16M132 156v16" className="ink" />
    <rect x={262} y={56} width={116} height={96} className="ink" /><rect x={296} y={18} width={48} height={40} className="ink face" /><path d="M262 66h-26v70h20M378 66h26v70h-20M284 152v20h26v-20M330 152v20h26v-20" className="ink" />
    <path d="M530 170 472 56h116Z" className="ink" /><path d="M530 64 506 14l24 10 24-10Z" className="ink face" /><path d="M472 56l-28 60 14 8M588 56l28 60-14 8M530 170l-10 6M530 170l10 6" className="ink" />
    <T x={110} y={200}>Round: friendly</T><T x={320} y={200}>Square: solid</T><T x={530} y={200}>Pointed: danger</T>
  </Dia>
);

const BlindContour = () => (
  <Dia w={620} h={230} title="A hand drawn in one continuous wandering line without looking at the paper. The proportions are off, the line is alive.">
    <path d="M196 214C184 178 160 168 148 142C140 128 154 116 168 126C184 138 190 150 198 152C202 118 188 74 196 44C200 30 214 30 216 46C220 74 218 96 224 116C226 88 224 50 234 28C242 14 256 20 254 38C252 70 246 92 250 116C258 92 262 58 274 42C284 32 296 40 292 56C286 82 274 104 272 126C284 110 292 92 306 86C318 82 322 96 314 108C300 130 292 160 284 178C278 194 280 204 282 216" className="ink" />
    <path d="M202 154q14 4 24-6M250 120q-4 10-12 12M206 66q6 4 10 0M242 48q6 4 10 0M280 66q4 4 8 2" className="thin" />
    <T x={360} y={96} a="start">One line, no lifting,</T><T x={360} y={120} a="start">eyes on the hand, never on the page.</T><T x={360} y={152} a="start" c="note">It will look odd. That is not the point.</T>
  </Dia>
);

export const subjects = {
  intersections: Intersections, "organic-pile": OrganicPile, leaf: Leaf, insect: Insect, animal: Animal, subdivide: Subdivide, car: Car,
  "light-zones": LightZones, "value-scale": ValueScale, "value-context": ValueContext, "planes-light": PlanesLight, "cast-shadow": CastShadow, edges: Edges, "still-life": StillLife,
  gesture: Gesture, thumbnails: Thumbs, "manga-head": MangaHead, "comic-flow": ComicFlow, silhouette: Silhouette, measuring: Measuring, "color-axes": ColorAxes, "shape-language": ShapeLanguage, "blind-contour": BlindContour,
};
