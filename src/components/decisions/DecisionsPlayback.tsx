"use client";

import { useEffect, useRef } from "react";

type Mode = "three" | "two";

type PitchExample = {
  type: "FASTBALL" | "CURVEBALL";
  x: number;
  y: number;
  good: boolean;
  swing: boolean;
  roundEndingSwing?: boolean;
};

const TAU = Math.PI * 2;
const GREEN = "#68e3ac";
const RED = "#e88879";
const CYAN = "#5e9db6";
const LOOP = 11.7;

const THREE_BALL_EXAMPLES: PitchExample[] = [
  { type: "FASTBALL", x: -0.34, y: 3.22, good: true, swing: true },
  { type: "CURVEBALL", x: 0.34, y: 1.87, good: true, swing: true },
  { type: "FASTBALL", x: -1.02, y: 2.95, good: false, swing: false },
  { type: "CURVEBALL", x: 0.13, y: 2.73, good: true, swing: true },
  { type: "FASTBALL", x: 0.92, y: 2.35, good: false, swing: false },
  { type: "CURVEBALL", x: -0.3, y: 2.12, good: true, swing: false },
];

const TWO_BALL_EXAMPLES: PitchExample[] = [
  { type: "FASTBALL", x: -0.23, y: 3.18, good: true, swing: true },
  { type: "CURVEBALL", x: 0.23, y: 1.9, good: true, swing: true },
  { type: "FASTBALL", x: -1.02, y: 2.95, good: false, swing: false },
  { type: "CURVEBALL", x: 0.08, y: 2.75, good: true, swing: true },
  { type: "FASTBALL", x: 0.92, y: 2.35, good: false, swing: false },
  {
    type: "CURVEBALL",
    x: 0.66,
    y: 2.4,
    good: false,
    swing: true,
    roundEndingSwing: true,
  },
];

function smooth(t: number) {
  t = Math.max(0, Math.min(1, t));
  return t * t * (3 - 2 * t);
}

/**
 * Authoritative Decisions pillar playback — canvas 2D projection math
 * ported from decisions_cursor_clean_playback HTML. Continuous two-round
 * auto loop: Three Ball (LHH) → Two Ball (RHH) → restart. No controls.
 */
export default function DecisionsPlayback() {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const ctx = canvas.getContext("2d", { alpha: false });
    if (!ctx) return;

    let W = 0;
    let H = 0;
    let DPR = 1;
    let mode: Mode = "three";
    let raf = 0;
    let origin = performance.now();
    let running = true;

    function resize() {
      W = container!.clientWidth;
      H = container!.clientHeight;
      DPR = Math.min(window.devicePixelRatio || 1, 2);
      canvas!.width = W * DPR;
      canvas!.height = H * DPR;
      ctx!.setTransform(DPR, 0, 0, DPR, 0, 0);
    }

    function P(x: number, y: number, z: number): [number, number, number] {
      // Permanent catcher-side camera: behind plate, elevated above zone, looking toward mound.
      // No orbit or cinematic camera movement. +Z points toward pitcher.
      const eyeY = 5.15;
      const eyeZ = -9.5;
      const targetY = 2.05;
      const targetZ = 4.0;
      const tilt = Math.atan2(targetY - eyeY, targetZ - eyeZ);
      const dy = y - eyeY;
      const dz = z - eyeZ;
      const ct = Math.cos(tilt);
      const st = Math.sin(tilt);
      const up = dy * ct - dz * st;
      const depth = dy * st + dz * ct;
      const focal = Math.min(W * 0.95, H * 1.45);
      const scale = focal / Math.max(2, depth);
      return [W * 0.5 + x * scale, H * 0.54 - up * scale, scale];
    }

    function path(
      pts: number[][],
      color: string,
      width = 1,
      alpha = 1,
      dash: number[] = [],
    ) {
      if (pts.length < 2) return;
      ctx!.save();
      ctx!.globalAlpha = alpha;
      ctx!.strokeStyle = color;
      ctx!.lineWidth = width;
      ctx!.setLineDash(dash);
      ctx!.beginPath();
      let p = P(pts[0][0], pts[0][1], pts[0][2]);
      ctx!.moveTo(p[0], p[1]);
      for (let i = 1; i < pts.length; i++) {
        p = P(pts[i][0], pts[i][1], pts[i][2]);
        ctx!.lineTo(p[0], p[1]);
      }
      ctx!.stroke();
      ctx!.restore();
    }

    function line(
      a: number[],
      b: number[],
      color = CYAN,
      alpha = 0.5,
      width = 1,
      dash: number[] = [],
    ) {
      path([a, b], color, width, alpha, dash);
    }

    function fill(pts: number[][], color: string, alpha: number) {
      ctx!.save();
      ctx!.globalAlpha = alpha;
      ctx!.fillStyle = color;
      ctx!.beginPath();
      let p = P(pts[0][0], pts[0][1], pts[0][2]);
      ctx!.moveTo(p[0], p[1]);
      for (let i = 1; i < pts.length; i++) {
        p = P(pts[i][0], pts[i][1], pts[i][2]);
        ctx!.lineTo(p[0], p[1]);
      }
      ctx!.closePath();
      ctx!.fill();
      ctx!.restore();
    }

    function ball(
      x: number,
      y: number,
      z: number,
      r: number,
      color: string,
      glow = false,
    ) {
      const p = P(x, y, z);
      const R = Math.max(2, r * p[2]);
      ctx!.save();
      if (glow) {
        ctx!.shadowBlur = 17;
        ctx!.shadowColor = color;
      }
      const grad = ctx!.createRadialGradient(
        p[0] - R * 0.3,
        p[1] - R * 0.4,
        R * 0.05,
        p[0],
        p[1],
        R,
      );
      grad.addColorStop(0, "#b1e8be");
      grad.addColorStop(0.35, color);
      grad.addColorStop(1, "#2c7954");
      ctx!.fillStyle = grad;
      ctx!.beginPath();
      ctx!.arc(p[0], p[1], R, 0, TAU);
      ctx!.fill();
      ctx!.restore();
    }

    function environment() {
      for (let x = -10; x <= 10; x += 0.65) {
        line([x, 0, -3], [x, 0, 22], "#31576a", 0.12, 0.75);
      }
      for (let z = -3; z <= 22; z += 0.75) {
        line([-10, 0, z], [10, 0, z], "#31576a", 0.12, 0.75);
      }
      fill(
        [
          [-0.87, 0.02, 0.55],
          [0.87, 0.02, 0.55],
          [0.87, 0.02, 0],
          [0, 0.02, -0.62],
          [-0.87, 0.02, 0],
        ],
        "#d6eaf0",
        0.055,
      );
      path(
        [
          [-0.87, 0.03, 0.55],
          [0.87, 0.03, 0.55],
          [0.87, 0.03, 0],
          [0, 0.03, -0.62],
          [-0.87, 0.03, 0],
          [-0.87, 0.03, 0.55],
        ],
        "#d5edf3",
        2,
        0.9,
      );
      const L = -0.76;
      const R = 0.76;
      const bottom = 1.45;
      const top = 3.75;
      const z = 0.48;
      for (const x of [L, R]) {
        line([x, bottom, z], [x, top, z], CYAN, 0.28, 1, [4, 5]);
      }
      for (const y of [bottom, top]) {
        line([L, y, z], [R, y, z], CYAN, 0.28, 1, [4, 5]);
      }
      for (const x of mode === "three" ? [-0.26, 0, 0.26] : [-0.13, 0.13]) {
        ball(x, 0.13, 0.55, 0.13, "#65c985", false);
      }
    }

    function windowZone(alpha: number) {
      if (alpha <= 0) return;
      const halfWidth = mode === "three" ? 0.39 : 0.26;
      const l = -halfWidth;
      const r = halfWidth;
      const z = 0.55;
      const lo = mode === "two" ? 1.82 : 1.7;
      const hi = mode === "two" ? 3.38 : 3.5;
      fill(
        [
          [l, lo, z],
          [r, lo, z],
          [r, hi, z],
          [l, hi, z],
        ],
        GREEN,
        0.1 * alpha,
      );
      path(
        [
          [l, lo, z],
          [l, hi, z],
          [r, hi, z],
          [r, lo, z],
          [l, lo, z],
        ],
        GREEN,
        1.8,
        0.85 * alpha,
      );
    }

    function pitchPoint(f: PitchExample, u: number): [number, number, number] {
      const z = 17.5 - 16.95 * u;
      const startX = -0.48;
      const lateral =
        f.type === "CURVEBALL"
          ? -0.42 * Math.sin(Math.PI * u)
          : 0.025 * Math.sin(Math.PI * u);
      const x = startX + (f.x - startX) * u + lateral;
      const releaseY = f.type === "CURVEBALL" ? 5.15 : 5.0;
      const drop = f.type === "CURVEBALL" ? 2.1 : 0.22;
      const y = releaseY + (f.y - releaseY) * u + drop * u * (1 - u);
      return [x, y, z];
    }

    function swingVisual(f: PitchExample, t: number) {
      if (!f.swing || t < 0.59 || t > 0.97) return;
      const a = smooth((t - 0.59) / 0.31);
      const fade = Math.max(
        0,
        Math.min(1, (t - 0.59) / 0.08, (0.97 - t) / 0.08),
      );
      const side = mode === "three" ? 1 : -1;
      const pivot = [side * 1.25, 2.15, -0.38];
      const angle = ((-72 + 142 * a) * Math.PI) / 180;
      const axis = [
        -side * Math.cos(angle),
        0.2 * (1 - a),
        Math.sin(angle) * 0.55,
      ];
      const axisLen = Math.hypot(...axis);
      const dir = axis.map((v) => v / axisLen);
      const length = 1.88;
      const profile: [number, number][] = [
        [-0.12, 0.067],
        [-0.09, 0.08],
        [0, 0.043],
        [0.18, 0.038],
        [0.43, 0.039],
        [0.59, 0.052],
        [0.7, 0.082],
        [0.81, 0.103],
        [0.95, 0.111],
        [1, 0.105],
        [1.035, 0.064],
      ];
      const points = profile.map(([fraction, r]) => {
        const pt = pivot.map((v, i) => v + dir[i] * length * fraction) as [
          number,
          number,
          number,
        ];
        return { pt, screen: P(...pt), r };
      });
      const first = points[0].screen;
      const last = points[points.length - 1].screen;
      const dx = last[0] - first[0];
      const dy = last[1] - first[1];
      const mag = Math.max(1, Math.hypot(dx, dy));
      const nx = -dy / mag;
      const ny = dx / mag;
      const barrelScale = Math.max(1.0, Math.min(W / 95, H / 60) * 0.95);
      const edge = (s: number) =>
        points.map(({ screen, r }) => [
          screen[0] + s * nx * r * barrelScale,
          screen[1] + s * ny * r * barrelScale,
        ]);
      const top = edge(1);
      const bottom = edge(-1).reverse();
      ctx!.save();
      ctx!.globalAlpha = fade * 0.96;
      ctx!.beginPath();
      ctx!.moveTo(top[0][0], top[0][1]);
      for (const pt of top.slice(1)) ctx!.lineTo(pt[0], pt[1]);
      for (const pt of bottom) ctx!.lineTo(pt[0], pt[1]);
      ctx!.closePath();
      ctx!.fillStyle = "#dce8e8";
      ctx!.fill();
      ctx!.lineWidth = 1.2;
      ctx!.strokeStyle = "#91b5c5";
      ctx!.stroke();
      const collar = points[6].screen;
      ctx!.beginPath();
      ctx!.moveTo(
        collar[0] - nx * points[6].r * barrelScale,
        collar[1] - ny * points[6].r * barrelScale,
      );
      ctx!.lineTo(
        collar[0] + nx * points[6].r * barrelScale,
        collar[1] + ny * points[6].r * barrelScale,
      );
      ctx!.strokeStyle = "#91aab8";
      ctx!.lineWidth = 1;
      ctx!.stroke();
      ctx!.restore();
    }

    function pitchVisual(p: number) {
      const slot = 1.95;
      const start = 0;
      const idx = Math.floor((p - start) / slot);
      if (idx < 0 || idx >= 6) return;
      const f = (mode === "three" ? THREE_BALL_EXAMPLES : TWO_BALL_EXAMPLES)[
        idx
      ];
      const elapsed = (p - start) % slot;
      const t = Math.min(elapsed / 1.25, 0.999);
      const u = smooth(Math.min(t / 0.8, 1));
      const pts: number[][] = [];
      for (let i = 0; i <= 64; i++) pts.push(pitchPoint(f, i / 64));
      path(pts, f.good ? GREEN : RED, 1.45, 0.32, [3, 5]);
      const trail: number[][] = [];
      for (let i = 0; i <= 30; i++) {
        trail.push(
          pitchPoint(f, Math.max(0, u - 0.22) + Math.min(0.22, u) * (i / 30)),
        );
      }
      path(trail, f.good ? GREEN : RED, 2.1, 0.82);
      const q = pitchPoint(f, u);
      ball(q[0], q[1], q[2], 0.085, f.good ? GREEN : RED, false);
      swingVisual(f, t);
      const labelPoint = P(0, 4.45, 0.55);
      ctx!.save();
      ctx!.textAlign = "center";
      ctx!.font = `700 ${Math.max(11, Math.min(17, W * 0.017))}px system-ui`;
      if (t > 0.82) {
        const label = f.roundEndingSwing
          ? "ROUND ENDS  /  SWING OUTSIDE"
          : f.good
            ? f.swing
              ? "+1  /  SWING"
              : "ROUND ENDS  /  TAKE"
            : "+1  /  TAKE OUTSIDE";
        ctx!.fillStyle = f.roundEndingSwing
          ? RED
          : f.good
            ? f.swing
              ? GREEN
              : RED
            : GREEN;
        ctx!.globalAlpha = Math.min(1, (t - 0.82) * 10);
        ctx!.fillText(label, labelPoint[0], labelPoint[1]);
      }
      ctx!.restore();
    }

    function roundTitle() {
      const anchor = P(0, 5.05, 0.55);
      const title =
        mode === "three" ? "THREE BALL ROUND" : "TWO BALL (HITTER’S COUNT)";
      ctx!.save();
      ctx!.textAlign = "center";
      ctx!.shadowColor = "#071320";
      ctx!.shadowBlur = 5;
      ctx!.font = `800 ${Math.max(13, Math.min(22, W * 0.023))}px system-ui`;
      ctx!.fillStyle = "#e9f6ff";
      ctx!.fillText(title, anchor[0], anchor[1] - 17);
      ctx!.restore();
    }

    function draw(ts: number) {
      if (!running) return;
      const clock = ((ts - origin) / 1000) % (LOOP * 2);
      mode = clock < LOOP ? "three" : "two";
      const p = clock % LOOP;
      ctx!.fillStyle = "#071320";
      ctx!.fillRect(0, 0, W, H);
      const bg = ctx!.createRadialGradient(
        W * 0.5,
        H * 0.52,
        10,
        W * 0.5,
        H * 0.52,
        Math.max(W, H) * 0.75,
      );
      bg.addColorStop(0, "#173345");
      bg.addColorStop(1, "#071320");
      ctx!.fillStyle = bg;
      ctx!.fillRect(0, 0, W, H);
      environment();
      windowZone(1);
      roundTitle();
      pitchVisual(p);
      ctx!.strokeStyle = "#2b4c60";
      ctx!.lineWidth = 1;
      ctx!.strokeRect(12, 12, W - 24, H - 24);
      raf = requestAnimationFrame(draw);
    }

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(container);
    window.addEventListener("resize", resize);
    raf = requestAnimationFrame(draw);

    return () => {
      running = false;
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener("resize", resize);
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className="relative h-[320px] w-full overflow-hidden rounded-2xl bg-[#071320] sm:h-[420px] lg:h-[520px]"
    >
      <canvas
        ref={canvasRef}
        aria-label="Animated 3D strike-zone decisions competition with green plyo balls and a simple bat swing"
        className="block h-full w-full"
      />
    </div>
  );
}
