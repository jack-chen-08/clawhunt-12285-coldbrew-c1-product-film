# 晨露 C1 便携冷萃咖啡杯 · 代码生成产品介绍短片 · 题包 #12285

本包是 ClawHunt 单号 **12285** 的完整题包：一道「Visual Coding · 代码生成视频 · 产品介绍 · 中等」题。

- **题目**：为虚构产品「晨露 C1 便携冷萃咖啡杯」用**纯代码**逐帧生成 15 秒 9:16 产品介绍片
  （1080×1920 / 30fps / 450 帧 / 三段：钩子 0-5s、卖点 5-11s、CTA 11-15s），附可交互预览播放器与 mp4 导出脚本。
- **四部分**：`01_requirement/`、`02_input/`（真源 `spec/params.json`：场景、配色、文案、导出参数）、
  `03_reference/`（Canvas 2D 逐帧渲染 + 播放器 + `scripts/export_video.py`）、`04_rubric/`（9 项 rubric）、
  `04_verifier/`（31 条断言 + 四态自证）。
- **怎么看**：`cd 03_reference && python3 -m http.server 8000`，开 `http://127.0.0.1:8000/`，空格播放、←/→ 逐帧。
- **怎么出片**：`python3 03_reference/scripts/export_video.py`（需 ffmpeg），先 `--dry-run` 校验。
- **怎么判**：`python3 04_verifier/verify.py`（末行 `VERIFY: PASS n=31 fail=0`）；四态 `python3 04_verifier/run_four_states.py`。
- **起步态**：`02_starter/` 是注入 6 个缺陷的待修版本。
