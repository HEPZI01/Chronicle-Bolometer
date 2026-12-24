# Chronicle Bolometer (G0809)

A polished 2D action game set inside mysterious illuminated manuscript chambers.
Aim golden radiant beams from your bolometer sensor to reveal hidden heat sources and energize parchment seals before rising water and fading marginalia ink overtake the chamber.

## Features

- **Illuminated Manuscript Aesthetic:** Custom HTML5 Canvas rendering for warm parchment chambers, dark flooded archives, golden radiant beams, wax/parchment seals, glowing heat sources, rising blue water, and particle effects.
- **Parchment-Seal Bolometer Mechanic:** Aim with your mouse and activate radiant beams (`Click` / `Space`) occluded by platforms to reveal hidden heat sources and charge parchment seals.
- **Two Distinct Playable Levels:**
  - **Level 1 – The Forgotten Manuscript (Easy Tutorial):** Introduces movement, jumping, sensor aiming, hidden heat sources, stationary ink hazards, and seal activation with in-world visual hints.
  - **Level 2 – The Flooded Archive (Medium):** Features rising water every 10 seconds with warning banners, a lower lever that cannot be activated once submerged, predictable moving marginalia ink hazards, and a 3-seal puzzle.
- **Progression & Persistence:** Level 2 remains locked until Level 1 is completed. Progress is saved in `localStorage`.
- **Web Audio Feedback:** Synthesized sound effects for jumps, heat reveals, seal activation, unlocking, damage, and victory, with a mute toggle in the HUD.
- **Automated Test Suite:** 15 Node.js unit and simulation tests covering physics, beams, seals, hazards, water, lever submersion, unlocking, and restart.

## Controls

| Key / Input | Action |
| --- | --- |
| `A` / `D` or `←` / `→` | Move left / right |
| `W` / `↑` | Jump |
| `Mouse` | Aim the radiant sensor |
| `Left Click` / `Space` | Activate radiant beam |
| `R` | Restart current level |
| `ESC` | Pause / resume game |

## How to Run

1. Open `index.html` directly in any modern web browser (no build step required), **or**
2. Serve the folder locally (e.g., `npx serve .` or VS Code Live Server) and open the shown URL.

## How to Run Tests

```bash
npm test
```

## Technologies Used

- HTML5 Canvas
- CSS3 (responsive layout and manuscript UI styling)
- Vanilla JavaScript (ES6+ modular architecture)
- Web Audio API
- `localStorage`
- Node.js built-in `assert` & `vm` (for automated tests)
