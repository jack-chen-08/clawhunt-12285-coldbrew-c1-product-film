// 等价实现 alt_2：按场景分函数 + 查表取文案，逐帧纯函数（无状态、无随机）
const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const easeOut = (p) => 1 - Math.pow(1 - clamp01(p), 2);
const easeInOut = (p) => {
  const x = clamp01(p);
  return x * x * (3 - 2 * x);
};

function sceneOf(spec, frame) {
  return spec.scenes.find((s) => frame >= s.start && frame < s.end) || spec.scenes[spec.scenes.length - 1];
}

export function frameInfo(spec, i) {
  const total = spec.fps * spec.duration;
  const frame = Math.max(0, Math.min(total - 1, Math.round(i)));
  const s = sceneOf(spec, frame);
  const local = frame - s.start;
  return { frame, total, t: frame / spec.fps, scene: s, local, len: s.end - s.start, progress: local / (s.end - s.start) };
}

export function captionAt(spec, i) {
  const info = frameInfo(spec, i);
  const c = spec.copy;
  if (info.scene.id === "s2") {
    const k = Math.floor(info.local / 60);
    return c.features[Math.max(0, Math.min(c.features.length - 1, k))];
  }
  return info.scene.id === "s3" ? c.cta + " | " + c.price : c.hook + " | " + c.hookSub;
}

function bg(ctx, spec) {
  const { w, h } = spec.canvas;
  ctx.fillStyle = spec.palette.bg1;
  ctx.fillRect(0, 0, w, h);
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, spec.palette.bg0);
  g.addColorStop(1, spec.palette.bg1);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
}

function hook(ctx, spec, local) {
  const { w } = spec.canvas;
  const P = spec.palette, c = spec.copy;
  const a = easeOut(local / 20);
  ctx.globalAlpha = 0.4 + 0.6 * a;
  ctx.fillStyle = P.text;
  ctx.font = "bold 124px sans-serif";
  ctx.fillText(c.hook, w / 2, 780);
  ctx.fillStyle = P.muted;
  ctx.font = "42px sans-serif";
  ctx.fillText(c.hookSub, w / 2, 910);
  ctx.fillStyle = P.accent;
  ctx.fillRect(w / 2 - 160, 1010, 320, 10);
  ctx.beginPath();
  ctx.arc(w / 2, 1320, 120, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
}

function features(ctx, spec, local) {
  const { w } = spec.canvas;
  const P = spec.palette, c = spec.copy;
  ctx.fillStyle = P.text;
  ctx.font = "bold 68px sans-serif";
  ctx.fillText("三处细节", w / 2, 300);
  c.features.forEach((t, k) => {
    const p = easeInOut((local - k * 60) / 30);
    if (p <= 0) return;
    const y = 600 + k * 290;
    ctx.globalAlpha = p;
    ctx.fillStyle = P.card;
    ctx.fillRect(150, y, w - 300, 200);
    ctx.fillStyle = P.text;
    ctx.font = "bold 60px sans-serif";
    ctx.fillText(t, w / 2, y + 100);
    ctx.globalAlpha = 1;
  });
}

function cta(ctx, spec, local) {
  const { w } = spec.canvas;
  const P = spec.palette, c = spec.copy;
  const p = easeOut(local / 26);
  ctx.globalAlpha = 0.5 + 0.5 * p;
  ctx.fillStyle = P.text;
  ctx.font = "bold 86px sans-serif";
  ctx.fillText(c.cta, w / 2, 740);
  ctx.fillStyle = P.pill;
  ctx.fillRect(w / 2 - 210, 890, 420, 160);
  ctx.fillStyle = P.bg0;
  ctx.font = "bold 90px sans-serif";
  ctx.fillText(c.price, w / 2, 978);
  ctx.globalAlpha = 1;
  ctx.fillStyle = P.muted;
  ctx.font = "40px sans-serif";
  ctx.fillText("扫码下单", w / 2, 1120);
}

function progressBar(ctx, spec, frame) {
  const { w, h } = spec.canvas;
  ctx.fillStyle = "#070f1a";
  ctx.fillRect(0, h - 24, w, 24);
  ctx.fillStyle = spec.palette.accent;
  const total = spec.fps * spec.duration;
  ctx.fillRect(0, h - 24, Math.floor((w * (frame + 1)) / total), 24);
}

export function drawFrame(ctx, spec, i) {
  const info = frameInfo(spec, i);
  bg(ctx, spec);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const dispatch = { s1: hook, s2: features, s3: cta };
  (dispatch[info.scene.id] || hook)(ctx, spec, info.local);
  progressBar(ctx, spec, info.frame);
  return info.frame;
}
