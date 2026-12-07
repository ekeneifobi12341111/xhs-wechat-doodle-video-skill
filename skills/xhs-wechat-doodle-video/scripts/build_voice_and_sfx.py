#!/usr/bin/env python3
"""
Audio-Master Clock builder for xhs-wechat-doodle-video.
Trims silence from per-turn TTS WAV clips, applies brisk 1.12x Xiaohongshu pacing,
renders voice_master.wav (48kHz stereo), updates script.json timestamps, and emits
a voice-safe Shouzhuo-SFX-skill actions.json (select ratio <= 20%, -6 to -8 dB).

Usage:
  python3 build_voice_and_sfx.py --script script.json --wavs turn1.wav turn2.wav ... --out-dir ./build
"""

import argparse
import json
import os
import subprocess


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--script", required=True, help="Path to script.json")
    parser.add_argument("--wavs", nargs="+", required=True, help="Per-turn WAV files in order")
    parser.add_argument("--out-dir", required=True, help="Output directory")
    parser.add_argument("--tempo", type=float, default=1.12, help="Voiceover playback tempo")
    args = parser.parse_args()

    os.makedirs(args.out_dir, exist_ok=True)
    with open(args.script, "r", encoding="utf-8") as f:
        data = json.load(f)

    turns = data["turns"]
    assert len(turns) == len(args.wavs), "Number of WAV files must match script turns"

    processed = []
    for idx, wav in enumerate(args.wavs):
        outp = os.path.join(args.out_dir, f"turn_{idx + 1}.wav")
        subprocess.run(
            [
                "ffmpeg", "-y", "-i", wav,
                "-af",
                f"silenceremove=start_periods=1:start_silence=0.05:start_threshold=-45dB,"
                f"areverse,silenceremove=start_periods=1:start_silence=0.05:start_threshold=-45dB,"
                f"areverse,atempo={args.tempo},aresample=48000",
                "-ac", "2", outp, "-loglevel", "error",
            ],
            check=True,
        )
        dur = float(
            subprocess.check_output(
                [
                    "ffprobe", "-v", "error", "-show_entries", "format=duration",
                    "-of", "default=noprint_wrappers=1:nokey=1", outp,
                ]
            ).decode().strip()
        )
        processed.append((outp, dur))

    t_cur = 0.45
    actions = []
    for idx, ((outp, dur), turn) in enumerate(zip(processed, turns)):
        if idx > 0:
            typing_start = round(t_cur - 0.48, 3)
            turn["typingFromSec"] = typing_start
            if idx in (1, 2):
                actions.append({
                    "action": "typing",
                    "at_sec": typing_start,
                    "text": "正在输入",
                    "duration_sec": 0.42,
                    "gain_db": -8.0,
                    "label": f"Turn {idx + 1} 对方正在输入",
                })

        turn["startSec"] = round(t_cur, 3)
        turn["endSec"] = round(t_cur + dur, 3)
        pan = -0.25 if turn["side"] == "left" else 0.25
        actions.append({
            "action": "soft_click",
            "at_sec": turn["startSec"],
            "pan": pan,
            "gain_db": -6.0,
            "label": f"Turn {idx + 1} 气泡弹出",
        })

        if "fileCard" in turn and turn["fileCard"]:
            fc_at = round(turn["startSec"] + dur * 0.44, 3)
            turn["fileCard"]["atSec"] = fc_at
            actions.append({
                "action": "whoosh",
                "at_sec": fc_at,
                "duration_sec": 0.36,
                "easing": "expo-out",
                "direction": "rtl" if pan > 0 else "ltr",
                "gain_db": -7.5,
                "label": f"Turn {idx + 1} 文件卡滑入",
            })
            actions.append({
                "action": "select",
                "peak_at_sec": round(fc_at + 0.36, 3),
                "gain_db": -7.0,
                "label": f"Turn {idx + 1} 文件卡定格提亮",
            })

        if turn.get("stickerFile"):
            st_at = round(turn["startSec"] + dur * (0.68 if "fileCard" in turn else 0.45), 3)
            turn["stickerAtSec"] = st_at
            actions.append({
                "action": "click",
                "at_sec": st_at,
                "pan": pan,
                "gain_db": -7.5,
                "label": f"Turn {idx + 1} 手绘小人弹出",
            })

        t_cur += dur + (0.55 if idx < len(turns) - 2 else 0.50)

    cta_start = round(turns[-1]["startSec"] + 1.4, 3)
    data["ctaStartSec"] = cta_start
    actions.append({
        "action": "whoosh",
        "at_sec": cta_start,
        "duration_sec": 0.38,
        "easing": "expo-out",
        "direction": "ltr",
        "gain_db": -7.5,
        "label": "底部引流横幅滑入",
    })
    actions.append({
        "action": "select",
        "peak_at_sec": round(cta_start + 0.40, 3),
        "gain_db": -6.5,
        "label": "底部引流引导定格提亮",
    })

    total_dur = round(turns[-1]["endSec"] + 1.25, 2)

    # Mix voice_master.wav
    inputs = ["-f", "lavfi", "-t", str(total_dur), "-i", "anullsrc=r=48000:cl=stereo"]
    f_parts = []
    mix_labels = ["[0:a]"]
    for i, ((outp, _), turn) in enumerate(zip(processed, turns), start=1):
        inputs += ["-i", outp]
        ms = int(round(turn["startSec"] * 1000))
        f_parts.append(f"[{i}:a]adelay={ms}|{ms},volume=1.05[v{i}]")
        mix_labels.append(f"[v{i}]")

    fc = ";".join(f_parts) + f";{''.join(mix_labels)}amix=inputs={len(mix_labels)}:duration=first:normalize=0,alimiter=limit=0.92[out]"
    voice_master = os.path.join(args.out_dir, "voice_master.wav")
    subprocess.run(
        ["ffmpeg", "-y"] + inputs + ["-filter_complex", fc, "-map", "[out]", "-ar", "48000", "-ac", "2", voice_master, "-loglevel", "error"],
        check=True,
    )

    out_script = os.path.join(args.out_dir, "script.synced.json")
    with open(out_script, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)

    sfx_json = os.path.join(args.out_dir, "sfx_actions.json")
    with open(sfx_json, "w", encoding="utf-8") as f:
        json.dump({"duration_sec": total_dur, "seed": 505, "actions": actions}, f, ensure_ascii=False, indent=2)

    print(f"TOTAL_DUR={total_dur}")
    print(f"FRAMES_30FPS={int(round(total_dur * 30))}")
    print(f"VOICE_MASTER={voice_master}")
    print(f"SYNCED_SCRIPT={out_script}")
    print(f"SFX_ACTIONS={sfx_json}")


if __name__ == "__main__":
    main()
