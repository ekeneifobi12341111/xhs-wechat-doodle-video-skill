# xhs-wechat-doodle-video-skill

An Agent Skill (`SKILL.md`) for batch-producing 9:16 Xiaohongshu vertical videos combining:

- Realistic WeChat chat animations (`Remotion`)
- Reusable hand-drawn doodle stick-figure reaction stickers
- Natural Mandarin dialogue voiceover + synced live subtitles
- Synchronized sound effects (`Shouzhuo-SFX-skill`)

## Install

```bash
npx skills add ekeneifobi12341111/xhs-wechat-doodle-video-skill
```

Or copy `skills/xhs-wechat-doodle-video/` into your agent's skills directory.

## Structure

- `skills/xhs-wechat-doodle-video/SKILL.md` — Core skill instructions
- `skills/xhs-wechat-doodle-video/assets/WechatDoodleTemplate.tsx` — Data-driven Remotion 9:16 template
- `skills/xhs-wechat-doodle-video/assets/script.example.json` — Example dialogue script JSON
- `skills/xhs-wechat-doodle-video/assets/doodle_*.jpg` — Reusable hand-drawn stick-figure stickers
- `skills/xhs-wechat-doodle-video/scripts/build_voice_and_sfx.py` — Audio-master clock + SFX timeline builder
- `skills/xhs-wechat-doodle-video/references/xhs-conversion-guide.md` — Xiaohongshu safe-zone & conversion checklist
