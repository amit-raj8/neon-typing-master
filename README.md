# SyntaxX — Type. Destroy. Repeat.

A futuristic, gaming-inspired typing master web application built with **React**, **TypeScript**, **Vite**, **Tailwind CSS**, **Framer Motion**, **Zustand**, **HTML5 Canvas**, and **Web Audio API**.

No login, no signup, no database, and no external API keys required — open the app and start typing immediately. Your personal best WPM, selected theme, background scene, and preferences persist locally via `localStorage`.

## Highlights

- **Signature Dragon Companion**: An original animated chibi neon Dragon that glides cleanly above the active word as you type (without covering letters), sleeps with floating `Zzz` when idle, enters a powered aura in Flow State (20+ combo), celebrates New Personal Bests, and fires a neon flame-breath beam to destroy every completed word.
- **Neon Kashi — Where Tradition Meets Technology** *(default background)*: A multi-layered midnight Banaras (Varanasi) scene featuring custom SVG ghat staircases, Nagara-style temple shikharas, chhatri pavilions, drifting river fog, floating golden diyas, and a flowing Ganga river with a reactive digital perspective grid. Switch anytime between **Neon Kashi** and **Cyber Grid** in **Settings** (`syntaxx_background`).
- **Real Text-to-Particle Destruction**: Every correctly completed word submitted with `Space` is rendered onto an offscreen canvas, sampled pixel-by-pixel, and disintegrated into pooled physics particles originating from the *actual shape of the word*.
- **9 Configurable Particle Styles**: Pixel Disintegration, Neon Explosion, Fire Embers, Electric Sparks, Glass Shatter, Galaxy Stardust, Sakura Petals, Digital Glitch, and Black Hole Absorption.
- **Calm, Distraction-Free Typing Experience**:
  - Wide `1320px` typing stage with clean, crisp typography (default `38px`, adjustable `24–48px`) and no distracting box around the active word.
  - Row 1 auto-scroll keeps the active line at the top with fresh upcoming lines below and no empty blank gap.
  - No word/box shaking or dragon reaction on typos — mistakes stay clearly underlined in red.
  - Press `Backspace` after `Space` to jump back and fix any mistyped (non-destroyed) word.
  - **Smart Auto-Pause**: Timer pauses automatically after 3 seconds of inactivity or when clicking Settings, menus, or outside the typing area, then resumes seamlessly.
- **Combo, Shockwave & Flow State**: Milestones at 5/10/20/30/50/100 combo, expanding shockwave rings every 10 words, cyan energy waves across the Neon Kashi river grid, Flow State after 20 error-free words, and velocity-reactive speed tiers (Calm → Energized → High Velocity → Hyperdrive → Overdrive).
- **7 Typing & Arcade Modes**:
  - **Classic** (`15s`/`30s`/`60s`/`120s`, `10–200` words, Easy–Expert, Numbers, Punctuation, Capitalization, Quotes, Custom Text — infinite word refill in Time mode)
  - **Zen Mode** (distraction-free unlimited practice with optional ambient audio)
  - **Developer Mode** (syntax-highlighted snippets for TypeScript, JavaScript, Python, Java, C, C++, SQL, HTML, CSS)
  - **Smart Practice** (locally adapts to mistyped keys, bigrams, and corrected words)
  - **Asteroid Mode** (space shooter typing game)
  - **Survival Mode** (3-life escalating falling words game)
  - **Boss Battle Mode** (4 animated bosses with HP bars, crits, and counter-attacks)
- **6 Complete Themes**: Cyberpunk (`#050814` deep navy with cyan/purple neon), Galaxy, Matrix, Inferno, Frozen, and Sakura.
- **Zero-Latency Procedural Sound Engine**: Mechanical, Typewriter, Soft Click, Bubble Pop, Laser, Electric Sparks, and Digital Beep plus error, shatter, dragon attack, combo, boss damage, and PB fanfare sounds.
- **Results Screen & QWERTY Keyboard Heatmap**: Interactive SVG WPM/Raw/Accuracy timeline graph and a clean hoverable full-width staggered **QWERTY** keyboard heatmap (character, number, and symbol keys only — no modifier keys).

## Getting Started

```bash
# Install dependencies
npm install

# Run development server
npm run dev

# Run unit tests
npm test

# Type-check without emitting
npm run typecheck

# Type-check & build for production
npm run build

# Preview production build
npm run preview
```

## Keyboard Shortcuts

- `Tab` + `Enter` — Restart test
- `Esc` — Close modal / exit menu
- `Ctrl` + `Shift` + `M` — Toggle sound
- `Ctrl` + `Shift` + `S` — Open Settings
- `F11` — Toggle native fullscreen
- `Space` — Submit & destroy active word
- `Backspace` — Edit current word or jump back to fix a mistyped previous word

## Local Storage Keys

- `syntaxx_best_wpm` — Personal best WPM record (updated only after valid standard Classic `time` / `words` tests)
- `syntaxx_settings` — Versioned user preferences (`v2`)
- `syntaxx_theme` — Selected visual theme
- `syntaxx_background` — Selected background scene (`kashi` or `cyber`)

## Architecture

```text
src/
├── audio-engine/     # Procedural Web Audio API sound synthesizer (incl. Dragon attack FX)
├── components/       # UI shell, TypingArea, NeonKashiBackground, AmbientBackground, ParticleCanvas, ResultsScreen, KeyboardHeatmap, Modals
├── data/             # Word lists, quotes, and 9-language code snippets
├── dragon-engine/    # Signature animated chibi Dragon companion & state machine
├── game-modes/       # Lazy-loaded Asteroid, Survival, Boss Battle, and Developer modes
├── particle-engine/  # Pooled offscreen pixel-sampling particle, shockwave & flame-breath engine
├── stores/           # Zustand store for settings, theme, PB, and Smart Practice telemetry
├── tests/            # Vitest unit tests for typing calculations & generators
├── themes/           # 6 theme palettes + CSS custom property applier
├── types/            # Shared TypeScript interfaces
├── typing-engine/    # Pure WPM, raw WPM, accuracy, consistency, combo & velocity math
└── utilities/        # Versioned localStorage persistence & zero-re-render scene event bus
```

## Calculation Rules

- **WPM** = `(correct credited characters / 5) / elapsed minutes`
- **Raw WPM** = `(all entered characters / 5) / elapsed minutes`
- **Accuracy** = `(correct character attempts / total character attempts) × 100`
- **Consistency** = `max(0, min(100, 100 × (1 − coefficient of variation)))`
- Personal Best updates only after valid completed standard Classic (`time` / `words`) tests.
