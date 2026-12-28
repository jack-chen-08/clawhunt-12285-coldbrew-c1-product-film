#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""时间线与播放器断言（D* 时间线 / F* 播放交互）——只调 window.Video 公开 API 与 DOM。"""
import json


def txt(pg, sel):
    return (pg.ev("(document.querySelector(%s) || {}).textContent || ''" % repr(sel)) or "").strip()


def run(pg, app, spec, oracle):
    res = []
    T = oracle["timeline"]

    # D1 总帧数/帧率/时长
    meta = pg.ev("({frames: Video.frames, fps: Video.fps, duration: Video.duration})")
    res.append(("D1_clip_meta", meta["frames"] == T["total"] and meta["fps"] == T["fps"]
                and meta["duration"] == T["duration"], str(meta)))

    # D2 场景边界
    got = {str(k): pg.ev("Video.sceneAt(%d)" % k) for k in (0, 149, 150, 329, 330, 449)}
    ok = all(got[k] == v for k, v in T["bounds"].items() if k in got)
    res.append(("D2_scene_boundaries", ok and len(got) == 6, "边界=%s 期望=%s" % (got, T["bounds"])))

    # D3 文案随场景/条目切换
    caps = {k: pg.ev("Video.captionAt(%d)" % int(k)) for k in oracle["captions"]}
    bad = [k for k, v in oracle["captions"].items() if caps.get(k) != v]
    res.append(("D3_caption_schedule", not bad, "全部一致=%s%s" % (not bad, "" if not bad else " 差: %s" % bad)))

    # D4 场景内进度单调、边界为 0/近 1
    p0 = pg.ev("Video.frameInfo(0).progress")
    p150 = pg.ev("Video.frameInfo(150).progress")
    p149 = pg.ev("Video.frameInfo(149).progress")
    mono = pg.ev("(() => { let p = -1; for (let i = 150; i < 330; i++) { const q = Video.frameInfo(i).progress; if (q < p) return false; p = q; } return true; })()")
    ok = p0 == 0 and p150 == 0 and abs(p149 - 149 / 150) < 1e-9 and mono is True
    res.append(("D4_progress_schedule", ok, "p(0)=%s p(150)=%s p(149)=%.6f 单调=%s" % (p0, p150, p149, mono)))

    # D5 seek 换算与夹紧
    r = pg.ev("(() => { const a = Video.seek(5); const b = Video.seek(15); const c = Video.seek(-3); const d = Video.seekFrame(999); const e = Video.frameInfo(120).local; return [a,b,c,d,e]; })()")
    ok = r == [150, 449, 0, 449, 120]
    res.append(("D5_seek_and_clamp", ok, "seek(5)=%s seek(15)=%s seek(-3)=%s seekFrame(999)=%s local(120)=%s" % tuple(r)))

    # F1 拖动条驱动
    pg.ev("(() => { const s = document.getElementById('scrub'); s.value = '240'; s.dispatchEvent(new Event('input')); })()")
    cur = pg.ev("Video.currentFrame()")
    tm = txt(pg, "#time")
    res.append(("F1_scrub_control", cur == 240 and tm == "00:08 / 00:15", "frame=%s time=%s" % (cur, tm)))

    # F2 play 前进 / pause 停住
    pg.ev("Video.seekFrame(0); Video.play();")
    advanced = True
    try:
        pg.page.wait_for_function("Video.currentFrame() > 3", timeout=5000)
    except Exception:
        advanced = False
    during = pg.ev("Video.currentFrame()")
    pg.ev("Video.pause();")
    pg.page.wait_for_timeout(350)
    after = pg.ev("Video.currentFrame()")
    res.append(("F2_play_pause", advanced and during > 3 and after == during,
                "播放后 frame=%s 暂停后=%s" % (during, after)))

    # F3 空格切换
    pg.ev("Video.pause(); Video.seekFrame(10); document.body.focus();")
    pg.page.keyboard.press("Space")
    p1 = pg.ev("Video.playing()")
    pg.page.keyboard.press("Space")
    p2 = pg.ev("Video.playing()")
    res.append(("F3_space_toggle", p1 is True and p2 is False, "空格一次=%s 两次=%s" % (p1, p2)))

    # F4 ←/→/Home
    pg.ev("Video.pause(); Video.seekFrame(50);")
    pg.page.keyboard.press("ArrowRight")
    a1 = pg.ev("Video.currentFrame()")
    pg.page.keyboard.press("ArrowLeft")
    a2 = pg.ev("Video.currentFrame()")
    pg.page.keyboard.press("Home")
    a3 = pg.ev("Video.currentFrame()")
    res.append(("F4_frame_step_keys", a1 == 51 and a2 == 50 and a3 == 0, "→%s ←%s Home→%s" % (a1, a2, a3)))

    # F5 播到片尾回首帧
    pg.ev("Video.seekFrame(445); Video.play();")
    wrapped_ok = True
    try:
        pg.page.wait_for_function("Video.currentFrame() < 100", timeout=8000)
    except Exception:
        wrapped_ok = False
    wrapped = pg.ev("Video.currentFrame()")
    pg.ev("Video.pause()")
    res.append(("F5_loop_at_end", wrapped_ok and 0 <= wrapped < 100, "片尾播放后 frame=%s" % wrapped))

    # F6 画布下方字幕联动
    pg.ev("Video.seekFrame(200)")
    c1 = txt(pg, "#caption")
    pg.ev("Video.seekFrame(420)")
    c2 = txt(pg, "#caption")
    ok = c1 == oracle["captions"]["200"] and c2 == oracle["captions"]["420"]
    res.append(("F6_caption_dom", ok, "200→%r 420→%r" % (c1, c2)))

    # F7 时间码格式
    pg.ev("Video.seekFrame(449)")
    tm = txt(pg, "#time")
    res.append(("F7_timecode", tm == "00:14 / 00:15", "末帧时间码=%s" % tm))

    # F8 控制台洁净
    res.append(("F8_console_clean", not pg.errors, "pageerror/console.error: %s" % (pg.errors[:2] or "无")))
    return res
