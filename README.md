# MISC. — The Odd-Jobs Arcade

A fast, funny, browser-based microgame arcade. You are the newest temp at Misc. Corp, where every shift is a random stream of six odd jobs. Finish each job before the clock runs out to build your streak, earn promotions, and chase a new personal best. Miss three and you're clocked out.

No build step, no dependencies — plain HTML, CSS, Canvas 2D, and WebAudio.

## Play

```bash
./start.sh          # serves on http://localhost:3000 (override with PORT)
```

Open the page and hit **Start Game**. Each job card tells you what to do. Mouse, keyboard, and touch all work.

| Job | How to clear it |
| --- | --- |
| **Clip Catch** | Move the mug (mouse, drag, or ← →) to catch falling paperclips. |
| **Bubble Wrap** | Pop every bubble on the sheet before time runs out. |
| **Perfect Stamp** | Stamp (click/tap/Space) only while the marker is inside the green zone. |
| **Phone Frenzy** | Answer every ringing phone; ignore the quiet ones. |
| **Plant Patrol** | Hold to water the plant, then release while the gauge is inside the green band. |
| **Memory Fax** | Watch the flashing icons, then tap or press 1–4 to repeat the order. |

Other controls: **P / Esc** pause, **M** mute, **H** how-to-play from the title screen. Your best score and mute preference are saved in `localStorage`.

## Link Battle (2 players)

Hit **Link Battle** on the title screen (or press **L**) for a pass-and-play duel on one device. Both players take on the same odd job back-to-back, with roles alternating each clash. The higher score claims a link; if both players miss or tie, the job is replayed. First to **3 links** wins the shift.

- **P1** goes first on Clash 1, **P2** on Clash 2, and so on.
- Each turn starts with a ready button and the usual job card; tap or press **Space** to skip the card.
- **Esc** leaves the battle from the handoff screen; pause/quit works mid-job.

## Project layout

- `index.html` — screens, HUD, help modal, and inline SVG icon sprite
- `styles.css` — full responsive arcade cabinet styling
- `js/main.js` — game loop, round flow, scoring, persistence, input
- `js/games-a.js` / `js/games-b.js` — the six microgames
- `js/draw.js` — shared Canvas drawing helpers and particles
- `js/audio.js` — synthesized WebAudio sound effects
- `assets/fonts/` — locally bundled Bungee, Space Grotesk, and DM Mono
- `capture.sh` — captures fresh desktop and mobile screenshots via Playwright

<!-- omgithub:readme:start -->
## 🚀 Build, play, and remix with OMGithub

**Remixed using [OMGithub.com](https://go.ondev.store/).**

[![OMGithub](https://img.shields.io/badge/OMGithub-Open%20project-orange?style=for-the-badge)](https://go.ondev.store/collinhoke7-hub/Miscgame)
[![GitHub](https://img.shields.io/badge/GitHub-Source-181717?logo=github&style=for-the-badge)](https://github.com/collinhoke7-hub/Miscgame)

- 🎮 [Open the project](https://go.ondev.store/collinhoke7-hub/Miscgame).
- ✨ [Remix this project](https://go.ondev.store/collinhoke7-hub/Miscgame?remix=1).
- 💻 [Explore the source](https://github.com/collinhoke7-hub/Miscgame).
- 🛠️ [Check build runs](https://github.com/collinhoke7-hub/Miscgame/actions).
- 🐛 [Report an issue](https://github.com/collinhoke7-hub/Miscgame/issues).
- 👤 [Explore the creator's projects](https://go.ondev.store/collinhoke7-hub).
- 🌍 [Create with OMGithub](https://go.ondev.store/).
- 🧬 [Explore the remix source](https://github.com/collinhoke7-hub/Miscgame).
<!-- omgithub:readme:end -->
