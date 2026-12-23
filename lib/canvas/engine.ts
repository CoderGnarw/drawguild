/**
 * The drawing engine. It knows about pixels, layers and undo, and nothing about
 * React, lessons or storage. A native app could keep this file as it is.
 */
export type BrushId = "ink" | "pencil" | "soft" | "eraser";

export interface Brush {
  id: BrushId;
  size: number;
  opacity: number;
  color: string;
}

export interface Sample {
  x: number;
  y: number;
  /** 0 to 1. Mice report no pressure and are treated as a steady hand. */
  pressure: number;
}

export interface LayerInfo {
  id: number;
  name: string;
  visible: boolean;
  opacity: number;
}

export interface EngineState {
  layers: LayerInfo[];
  active: number;
  canUndo: boolean;
  canRedo: boolean;
  dirty: boolean;
  width: number;
  height: number;
}

export interface SavedDrawing {
  id: string;
  name: string;
  updatedAt: string;
  width: number;
  height: number;
  layers: { name: string; visible: boolean; opacity: number; image: Blob }[];
  preview: Blob;
}

interface Layer extends LayerInfo {
  canvas: HTMLCanvasElement;
}
interface Step {
  undo(): void;
  redo(): void;
}

export const MAX_LAYERS = 6;
const MAX_STEPS = 60;

export const emptyState: EngineState = {
  layers: [
    { id: 2, name: "Ink", visible: true, opacity: 1 },
    { id: 1, name: "Sketch", visible: true, opacity: 1 },
  ],
  active: 1,
  canUndo: false,
  canRedo: false,
  dirty: false,
  width: 1600,
  height: 1200,
};

const context = (c: HTMLCanvasElement) => c.getContext("2d", { willReadFrequently: true })!;

export class DrawingEngine {
  private layers: Layer[] = [];
  private active = 1;
  private nextId = 1;
  private done: Step[] = [];
  private undone: Step[] = [];
  private dirty = false;
  private edits = 0;
  private width: number;
  private height: number;

  private view: HTMLCanvasElement | null = null;
  private wet: HTMLCanvasElement | null = null;
  private brush: Brush | null = null;
  private last: Sample | null = null;
  private mid: Sample | null = null;
  private rest = 0;
  private box = [0, 0, 0, 0];
  private tips = new Map<string, HTMLCanvasElement>();

  private frame = 0;
  private snapshot: EngineState = emptyState;
  private listeners = new Set<() => void>();

  constructor(width = 1600, height = 1200) {
    this.width = width;
    this.height = height;
    this.snapshot = { ...emptyState, width, height };
  }

  /* ---------- State for the interface ---------- */

  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => void this.listeners.delete(listener);
  };
  getState = () => this.snapshot;

  private touch() {
    this.dirty = true;
    this.edits++;
  }
  /** Remember this number before saving, and pass it to markSaved afterward. */
  get version() {
    return this.edits;
  }
  /** Strokes drawn while the file was being written still count as unsaved. */
  markSaved(version = this.edits) {
    if (version !== this.edits) return;
    this.dirty = false;
    this.changed();
  }
  private changed() {
    this.snapshot = {
      layers: this.layers.map(({ id, name, visible, opacity }) => ({ id, name, visible, opacity })),
      active: this.active,
      canUndo: this.done.length > 0,
      canRedo: this.undone.length > 0,
      dirty: this.dirty,
      width: this.width,
      height: this.height,
    };
    this.listeners.forEach((l) => l());
    this.render();
  }

  /** Connects the visible canvas. Creates the first layers on first use. */
  attach(view: HTMLCanvasElement) {
    this.view = view;
    if (!this.layers.length) this.reset(this.width, this.height);
    else this.changed();
    return () => {
      cancelAnimationFrame(this.frame);
      this.frame = 0;
      this.view = null;
    };
  }

  private make() {
    const c = document.createElement("canvas");
    c.width = this.width;
    c.height = this.height;
    return c;
  }

  reset(width = this.width, height = this.height) {
    this.width = width;
    this.height = height;
    this.wet = this.make();
    this.nextId = 1;
    const sketch = { id: this.nextId++, name: "Sketch", visible: true, opacity: 1, canvas: this.make() };
    const ink = { id: this.nextId++, name: "Ink", visible: true, opacity: 1, canvas: this.make() };
    this.layers = [ink, sketch]; // top layer first, as in every painting program
    this.active = sketch.id;
    this.done = [];
    this.undone = [];
    this.dirty = false;
    this.changed();
  }

  /* ---------- Drawing ---------- */

  private get target() {
    return this.layers.find((l) => l.id === this.active);
  }

  /** Returns false when the active layer is hidden, so the UI can say so. */
  start(p: Sample, brush: Brush): boolean {
    if (!this.target?.visible || !this.wet) return false;
    this.brush = brush;
    this.last = p;
    this.mid = p;
    this.rest = 0;
    this.box = [p.x, p.y, p.x, p.y];
    context(this.wet).clearRect(0, 0, this.width, this.height);
    this.stampOrLine(p, p);
    this.render();
    return true;
  }

  move(p: Sample) {
    if (!this.brush || !this.last || !this.mid) return;
    const m = { x: (this.last.x + p.x) / 2, y: (this.last.y + p.y) / 2, pressure: (this.last.pressure + p.pressure) / 2 };
    this.stampOrLine(this.mid, m, this.last);
    this.mid = m;
    this.last = p;
    this.render();
  }

  end() {
    const layer = this.target;
    if (!this.brush || !this.last || !this.mid || !this.wet || !layer) return this.cancel();
    this.stampOrLine(this.mid, this.last);
    const pad = this.brush.size + 2;
    const x = Math.max(0, Math.floor(this.box[0] - pad)), y = Math.max(0, Math.floor(this.box[1] - pad));
    const w = Math.min(this.width, Math.ceil(this.box[2] + pad)) - x, h = Math.min(this.height, Math.ceil(this.box[3] + pad)) - y;
    if (w > 0 && h > 0) {
      const ctx = context(layer.canvas);
      const before = ctx.getImageData(x, y, w, h);
      this.dry(ctx);
      const after = ctx.getImageData(x, y, w, h);
      this.push({ undo: () => ctx.putImageData(before, x, y), redo: () => ctx.putImageData(after, x, y) });
    }
    this.brush = null;
    this.changed();
  }

  cancel() {
    this.brush = null;
    this.render();
  }

  private dry(ctx: CanvasRenderingContext2D) {
    if (!this.brush || !this.wet) return;
    ctx.save();
    ctx.globalAlpha = this.brush.opacity;
    ctx.globalCompositeOperation = this.brush.id === "eraser" ? "destination-out" : "source-over";
    ctx.drawImage(this.wet, 0, 0);
    ctx.restore();
  }

  private widthAt(pressure: number) {
    return Math.max(0.8, this.brush!.size * (0.25 + 0.75 * pressure));
  }

  private stampOrLine(a: Sample, b: Sample, control?: Sample) {
    const ctx = context(this.wet!);
    const brush = this.brush!;
    for (const p of control ? [a, b, control] : [a, b]) {
      this.box = [Math.min(this.box[0], p.x), Math.min(this.box[1], p.y), Math.max(this.box[2], p.x), Math.max(this.box[3], p.y)];
    }
    if (brush.id === "ink" || brush.id === "eraser") {
      ctx.strokeStyle = brush.id === "eraser" ? "#000" : brush.color;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.lineWidth = this.widthAt((a.pressure + b.pressure) / 2);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      if (control) ctx.quadraticCurveTo(control.x, control.y, b.x, b.y);
      else ctx.lineTo(b.x, b.y);
      ctx.stroke();
      return;
    }
    // Pencil and soft brush are made of overlapping stamps.
    const tip = this.tip(brush);
    const len = Math.hypot(b.x - a.x, b.y - a.y);
    const gap = Math.max(1, brush.size * (brush.id === "soft" ? 0.12 : 0.18));
    let t = a === b ? 0 : this.rest;
    for (; t <= len; t += gap) {
      const k = len ? t / len : 0;
      const pressure = a.pressure + (b.pressure - a.pressure) * k;
      const c = control ?? { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      const x = (1 - k) ** 2 * a.x + 2 * k * (1 - k) * c.x + k * k * b.x;
      const y = (1 - k) ** 2 * a.y + 2 * k * (1 - k) * c.y + k * k * b.y;
      const s = brush.id === "soft" ? brush.size : this.widthAt(pressure);
      ctx.globalAlpha = (brush.id === "soft" ? 0.09 : 0.42) * (0.3 + pressure);
      ctx.drawImage(tip, x - s / 2, y - s / 2, s, s);
    }
    ctx.globalAlpha = 1;
    this.rest = Math.max(0, t - len);
  }

  private tip(brush: Brush) {
    const key = `${brush.id}${brush.color}`;
    const cached = this.tips.get(key);
    if (cached) return cached;
    const c = document.createElement("canvas");
    c.width = c.height = 64;
    const ctx = context(c);
    if (brush.id === "soft") {
      const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
      g.addColorStop(0, brush.color);
      g.addColorStop(1, `${brush.color}00`);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 64, 64);
    } else {
      // Paper tooth: a disc with holes in it.
      ctx.fillStyle = brush.color;
      for (let i = 0; i < 520; i++) {
        const r = Math.sqrt((i + 0.5) / 520) * 31, a = i * 2.39996;
        const n = Math.sin(i * 12.9898) * 43758.5453;
        if (n - Math.floor(n) > 0.42) ctx.fillRect(32 + r * Math.cos(a) - 1.4, 32 + r * Math.sin(a) - 1.4, 2.8, 2.8);
      }
    }
    this.tips.set(key, c);
    return c;
  }

  /* ---------- Undo ---------- */

  private push(step: Step) {
    this.done.push(step);
    if (this.done.length > MAX_STEPS) this.done.shift();
    this.undone = [];
    this.touch();
  }
  undo() {
    const step = this.done.pop();
    if (!step) return;
    step.undo();
    this.undone.push(step);
    this.touch();
    this.changed();
  }
  redo() {
    const step = this.undone.pop();
    if (!step) return;
    step.redo();
    this.done.push(step);
    this.touch();
    this.changed();
  }

  /* ---------- Layers ---------- */

  select(id: number) {
    this.active = id;
    this.changed();
  }

  private swapLayers(next: Layer[], active: number) {
    const before = this.layers, beforeActive = this.active;
    const apply = (l: Layer[], a: number) => { this.layers = l; this.active = a; };
    apply(next, active);
    this.push({ undo: () => apply(before, beforeActive), redo: () => apply(next, active) });
    this.changed();
  }

  addLayer() {
    if (this.layers.length >= MAX_LAYERS) return;
    const id = this.nextId++;
    this.swapLayers([{ id, name: `Layer ${id}`, visible: true, opacity: 1, canvas: this.make() }, ...this.layers], id);
  }

  removeLayer(id: number) {
    if (this.layers.length < 2) return;
    const next = this.layers.filter((l) => l.id !== id);
    this.swapLayers(next, this.active === id ? next[0].id : this.active);
  }

  moveLayer(id: number, by: -1 | 1) {
    const i = this.layers.findIndex((l) => l.id === id), j = i + by;
    if (j < 0 || j >= this.layers.length) return;
    const next = [...this.layers];
    [next[i], next[j]] = [next[j], next[i]];
    this.swapLayers(next, this.active);
  }

  updateLayer(id: number, patch: Partial<Pick<LayerInfo, "visible" | "opacity" | "name">>) {
    this.layers = this.layers.map((l) => (l.id === id ? { ...l, ...patch } : l));
    this.touch();
    this.changed();
  }

  clearLayer(id = this.active) {
    const layer = this.layers.find((l) => l.id === id);
    if (!layer) return;
    const ctx = context(layer.canvas);
    const before = ctx.getImageData(0, 0, this.width, this.height);
    const clear = () => ctx.clearRect(0, 0, this.width, this.height);
    clear();
    this.push({ undo: () => ctx.putImageData(before, 0, 0), redo: clear });
    this.changed();
  }

  /* ---------- Output ---------- */

  private render() {
    if (this.frame || !this.view) return;
    this.frame = requestAnimationFrame(() => {
      this.frame = 0;
      if (this.view) this.compose(this.view);
    });
  }

  private compose(out: HTMLCanvasElement) {
    if (out.width !== this.width) out.width = this.width;
    if (out.height !== this.height) out.height = this.height;
    const ctx = out.getContext("2d")!;
    ctx.globalAlpha = 1;
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, this.width, this.height);
    for (const l of [...this.layers].reverse()) {
      if (!l.visible) continue;
      ctx.globalAlpha = l.opacity;
      if (this.brush && l.id === this.active && this.wet) {
        // Preview the stroke on a copy, so an eraser only erases its own layer.
        const copy = this.scratch();
        const c = context(copy);
        c.clearRect(0, 0, this.width, this.height);
        c.drawImage(l.canvas, 0, 0);
        this.dry(c);
        ctx.drawImage(copy, 0, 0);
      } else ctx.drawImage(l.canvas, 0, 0);
    }
    ctx.globalAlpha = 1;
  }

  private spare: HTMLCanvasElement | null = null;
  private scratch() {
    if (!this.spare || this.spare.width !== this.width || this.spare.height !== this.height) this.spare = this.make();
    return this.spare;
  }

  async toPng(): Promise<Blob> {
    const out = this.make();
    this.compose(out);
    return toBlob(out);
  }

  /** Everything on the sheet, ready to be stored. */
  async copy(id: string, name: string): Promise<SavedDrawing> {
    const small = document.createElement("canvas");
    small.width = 480;
    small.height = Math.round((480 * this.height) / this.width);
    const full = this.make();
    this.compose(full);
    small.getContext("2d")!.drawImage(full, 0, 0, small.width, small.height);
    const layers = this.layers.map(({ name, visible, opacity }) => ({ name, visible, opacity }));
    // All at once: browsers take their time with each picture.
    const [preview, ...images] = await Promise.all([small, ...this.layers.map((l) => l.canvas)].map(toBlob));
    return { id, name, updatedAt: new Date().toISOString(), width: this.width, height: this.height, layers: layers.map((l, i) => ({ ...l, image: images[i] })), preview };
  }

  async load(d: SavedDrawing, dirty = false) {
    const images = await Promise.all(d.layers.map((l) => createImageBitmap(l.image)));
    this.reset(d.width, d.height);
    this.layers = d.layers.map((l, i) => {
      const canvas = this.make();
      context(canvas).drawImage(images[i], 0, 0);
      return { id: this.nextId++, name: l.name, visible: l.visible, opacity: l.opacity, canvas };
    });
    this.active = this.layers[this.layers.length - 1].id;
    if (dirty) this.touch();
    this.changed();
  }
}

const toBlob = (c: HTMLCanvasElement) =>
  new Promise<Blob>((resolve, reject) => c.toBlob((b) => (b ? resolve(b) : reject(new Error("Could not save the image"))), "image/png"));
