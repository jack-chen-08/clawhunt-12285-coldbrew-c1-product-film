// 场景渲染层：帧号 → 画面。零随机、零外部资源，逐帧确定性（同帧两次渲染像素一致）。
export const easeOut = (p) => 1 - Math.pow(1 - Math.min(1, Math.max(0, p)), 3);
export const easeInOut = (p) => {
  const x = Math.min(1, Math.max(0, p));
  return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
};

export function frameInfo(spec, i) {
  const total = spec.fps * spec.duration;
  const frame = Math.max(0, Math.min(total - 1, Math.round(i)));
  const sc = spec.scenes.find((s) => frame >= s.start && frame < s.end) || spec.scenes[spec.scenes.length - 1];
  const local = frame - sc.start;
  const len = sc.end - sc.start;
  return { frame, total, t: frame / spec.fps, scene: sc, local, len, progress: local / len };
}

export function captionAt(spec, i) {
  const { scene, local } = frameInfo(spec, i);
  const c = spec.copy;
  if (scene.id === "s1") return c.hook + " | " + c.hookSub;
  if (scene.id === "s2") {
    const idx = Math.min(c.features.length - 1, Math.floor(local / 60));
    return c.features[idx];
  }
  return c.cta + " | " + c.price;
}

function rrect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

export function drawFrame(ctx, spec, i) {
  const { w, h } = spec.canvas;
  const P = spec.palette;
  const { frame, local, len, progress, scene } = frameInfo(spec, i);
  const c = spec.copy;

  // 背景渐变（上下两色，逐帧一致）
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, P.bg0);
  g.addColorStop(1, P.bg1);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  if (scene.id === "s1") {
    const a = easeOut(local / 24);
    ctx.globalAlpha = a;
    ctx.fillStyle = P.accent;
    rrect(ctx, w / 2 - 150, 420 - 200 * (1 - a), 300, 12, 6);
    ctx.fill();
    ctx.fillStyle = P.text;
    ctx.font = "bold 132px 'Noto Sans CJK SC', 'PingFang SC', sans-serif";
    ctx.fillText(c.hook, w / 2, 760 - 60 * (1 - a));
    ctx.fillStyle = P.muted;
    ctx.font = "44px 'Noto Sans CJK SC', 'PingFang SC', sans-serif";
    ctx.fillText(c.hookSub, w / 2, 900);
    // 产品剪影：杯体 + 盖
    ctx.globalAlpha = 1;
    ctx.fillStyle = "#20405f";
    rrect(ctx, w / 2 - 130, 1080, 260, 420, 54);
    ctx.fill();
    ctx.fillStyle = "#2b5170";
    rrect(ctx, w / 2 - 150, 1040, 300, 70, 30);
    ctx.fill();
    ctx.fillStyle = P.accent;
    rrect(ctx, w / 2 - 38, 1250, 76, 76, 38);
    ctx.fill();
  } else if (scene.id === "s2") {
    ctx.fillStyle = P.text;
    ctx.font = "bold 72px 'Noto Sans CJK SC', 'PingFang SC', sans-serif";
    ctx.fillText("为什么是晨露 C1", w / 2, 300);
    c.features.forEach((txt, k) => {
      const start = k * 60;
      const p = easeInOut((local - start) / 36);
      if (local < start) return;
      const y = 560 + k * 300;
      ctx.globalAlpha = p;
      ctx.fillStyle = P.card;
      rrect(ctx, 120 + 80 * (1 - p), y, w - 240, 220, 36);
      ctx.fill();
      ctx.fillStyle = P.accent;
      ctx.font = "bold 60px 'Noto Sans CJK SC', 'PingFang SC', sans-serif";
      ctx.fillText("0" + (k + 1), 240, y + 110);
      ctx.fillStyle = P.text;
      ctx.font = "bold 64px 'Noto Sans CJK SC', 'PingFang SC', sans-serif";
      ctx.textAlign = "left";
      ctx.fillText(txt, 320, y + 112);
      ctx.textAlign = "center";
      ctx.globalAlpha = 1;
    });
  } else {
    const p = easeOut(local / 30);
    ctx.fillStyle = P.text;
    ctx.font = "bold 88px 'Noto Sans CJK SC', 'PingFang SC', sans-serif";
    ctx.globalAlpha = p;
    ctx.fillText(c.cta, w / 2, 760);
    ctx.fillStyle = P.pill;
    rrect(ctx, w / 2 - 230, 900, 460, 170, 85);
    ctx.fill();
    ctx.fillStyle = P.bg0;
    ctx.font = "bold 96px 'Noto Sans CJK SC', 'PingFang SC', sans-serif";
    ctx.fillText(c.price, w / 2, 988);
    ctx.globalAlpha = 1;
    ctx.fillStyle = P.muted;
    ctx.font = "40px 'Noto Sans CJK SC', 'PingFang SC', sans-serif";
    ctx.fillText("扫码带走 · 今日下单 48h 发货", w / 2, 1160);
  }

  // 进度条（全片常驻）
  ctx.fillStyle = "#0a1522";
  ctx.fillRect(0, h - 24, w, 24);
  ctx.fillStyle = P.accent;
  ctx.fillRect(0, h - 24, Math.round(w * (frame + 1) / (spec.fps * spec.duration)), 24);
  return frame;
}
