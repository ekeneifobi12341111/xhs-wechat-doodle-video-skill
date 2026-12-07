---
name: xhs-wechat-doodle-video
description: Create 9:16 Xiaohongshu vertical videos combining realistic WeChat chat animations (Remotion), hand-drawn doodle stick-figure reaction stickers, natural Mandarin dialogue voiceover, synced subtitles, and Shouzhuo-SFX-skill sound effects. Use when the user asks to make a Xiaohongshu lead-gen or study-buddy video (such as 考公/备考搭子, provincial job selection, or study-material sharing), generate a chat-log animation with doodle stickers, or batch-produce vertical dialogue videos from a script JSON.
---

# xhs-wechat-doodle-video

Build authentic, low-ad-feel 9:16 Xiaohongshu vertical videos using a data-driven Remotion WeChat chat template, reusable hand-drawn doodle stick-figure stickers, natural Mandarin dialogue voiceover, synced subtitles, and `Shouzhuo-SFX-skill` sound effects.

## When to Use

- Creating 9:16 Xiaohongshu vertical videos for private-group lead-gen (such as 考公备考搭子, provincial job lists, or study-material sharing)
- Turning a two-person WeChat dialogue into an animated video with hand-drawn stick-figure reaction stickers and file cards
- Batch-producing province-specific or topic-specific vertical videos by swapping a single JSON script

## Workflow

### 1. Draft a Low-Ad-Feel Dialogue Script (`script.json`)

Write a 4-turn (15 to 22 second) conversational script following `assets/script.example.json` and `references/xhs-conversion-guide.md`.

### 2. Generate or Reuse Hand-Drawn Doodle Stickers

Place `assets/doodle_cry.jpg`, `assets/doodle_cool.jpg`, and `assets/doodle_shock.jpg` in the Remotion project's `public/` directory.

### 3. Build the Audio-Master Clock

Generate one Mandarin WAV clip per turn, then run:

```bash
python3 scripts/build_voice_and_sfx.py --script script.json --wavs turn1.wav turn2.wav turn3.wav turn4.wav --out-dir ./build
```

### 4. Render 9:16 Video with Remotion

Copy `assets/WechatDoodleTemplate.tsx` and `./build/script.synced.json` (as `script.json`) into Remotion `src/`, then run:

```bash
npx remotion browser ensure --log=error
npx remotion render src/index.ts WechatDoodleXHS visual.mp4 --log=error
```

### 5. Mix Voiceover and `Shouzhuo-SFX-skill` Audio

```bash
ffmpeg -y -i visual.mp4 -i ./build/voice_master.wav -c:v copy -c:a aac -b:a 192k -shortest voiced.mp4
python3 <shouzhuo-sfx-dir>/scripts/render_sfx.py ./build/sfx_actions.json \
  --out ./build/sfx.wav --video voiced.mp4 --out-video final_xhs_video.mp4
```
