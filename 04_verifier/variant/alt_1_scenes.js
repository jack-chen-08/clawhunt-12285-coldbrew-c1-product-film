// 等价实现 alt_1：不同排版/不同缓动写法（roundRect + 简化缓动），语义与参考解一致
export const easeOut = (p) => 1 - (1 - Math.min(1, Math.max(0, p))) ** 3;
export const easeInOut = (p) => {
  const x = Math.min(1, Math.max(0, p));
  return x < 0.5 ? 0.5 - Math.cos(Math.PI * x) / 2 : 0.5 + (1 - Math.cos(Math.PI * (1 - x))) / 2;
};

const pick = (spec, frame) => {
  for (const s of spec.scenes) if (frame >= s.start && frame < s.end) return s;
  return spec.scenes[spec.scenes.length - 1];
};

export function frameInfo(spec, i) {
  const total = spec.fps * spec.duration;
  const frame = Math.min(total - 1, Math.max(0, Math.round(i)));
  const sc = pick(spec, frame);
  const local = frame - sc.start;
  return { frame, total, t: frame / spec.fps, scene: sc, local, len: sc.end - sc.start, progress: local / (sc.end - sc.start) };
}

export function captionAt(spec, i) {
  const { scene, local } = frameInfo(spec, i);
  const c = spec.copy;
  const table = {
    s1: () => `${c.hook} | ${c.hookSub}`,
    s2: () => c.features[Math.min(c.features.length - 1, Math.floor(local / 60))],
    s3: () => `${c.cta} | ${c.price}`,
  };
  return (table[scene.id] || table.s1)();
}

export function drawFrame(ctx, spec, i) {
  const { w, h } = spec.canvas;
  const P = spec.palette;
  const { frame, local, progress, scene } = frameInfo(spec, i);
  const c = spec.copy;

  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, P.bg0);
  grad.addColorStop(1, P.bg1);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  if (scene.id === "s1") {
    const a = easeOut(local / 30);
    ctx.globalAlpha = a;
    ctx.fillStyle = P.text;
    ctx.font = "bold 128px sans-serif";
    ctx.fillText(c.hook, w / 2, 700 + 40 * (1 - a));
    ctx.fillStyle = P.muted;
    ctx.font = "42px sans-serif";
    ctx.fillText(c.hookSub, w / 2, 850);
    ctx.fillStyle = P.accent;
    ctx.beginPath();
    ctx.roundRect(w / 2 - 140, 430, 280, 14, 7);
    ctx.fill();
    ctx.beginPath();
    ctx.roundRect(w / 2 - 120, 1100, 240, 400, 48);
    ctx.fill();
    ctx.globalAlpha = 1;
  } else if (scene.id === "s2") {
    ctx.fillStyle = P.text;
    ctx.font = "bold 70px sans-serif";
    ctx.fillText("三个理由", w / 2, 320);
    c.features.forEach((t, k) => {
      const p = easeInOut((local - k * 60) / 40);
      if (p <= 0) return;
      const y = 560 + k * 300 + 40 * (1 - p);
      ctx.fillStyle = P.card;
      ctx.beginPath();
      ctx.roundRect(140, y, w - 280, 210, 32);
      ctx.fill();
      ctx.fillStyle = P.text;
      ctx.font = "bold 62px sans-serif";
      ctx.fillText(t, w / 2, y + 105);
    });
  } else {
    const p = easeOut(local / 24);
    ctx.globalAlpha = p;
    ctx.fillStyle = P.text;
    ctx.font = "bold 84px sans-serif";
    ctx.fillText(c.cta, w / 2, 700);
    ctx.fillStyle = P.pill;
    ctx.beginPath();
    ctx.roundRect(w / 2 - 220, 880, 440, 170, 85);
    ctx.fill();
    ctx.fillStyle = P.bg0;
    ctx.font = "bold 92px sans-serif";
    ctx.fillText(c.price, w / 2, 968);
    ctx.fillStyle = P.muted;
    ctx.font = "38px sans-serif";
    ctx.fillText("48h 内发货", w / 2, 1130);
    ctx.globalAlpha = 1;
  }

  ctx.fillStyle = "#08111d";
  ctx.fillRect(0, h - 24, w, 24);
  ctx.fillStyle = P.accent;
  ctx.fillRect(0, h - 24, Math.round((w * (frame + 1)) / (spec.fps * spec.duration)), 24);
  return frame;
}
