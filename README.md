
<div align="center">

# SLAB // E1

**A concept landing page for a pocket e-ink Linux cyberdeck — a quiet computer for developers who hate notifications.**

![React 19](https://img.shields.io/badge/React-19-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Three.js](https://img.shields.io/badge/Three.js-WebGPU_%2F_WebGL2-000000?style=for-the-badge&logo=threedotjs&logoColor=white)
![Vite 8](https://img.shields.io/badge/Vite-8-646CFF?style=for-the-badge&logo=vite&logoColor=white)
![Tailwind CSS v4](https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)

</div>

> **Concept project.** SLAB // E1 is not a real product. All specifications are invented, nothing is for sale, and the waitlist is a demo that sends and stores nothing.

---

## ✨ Features

- **Brutalist Editorial Layout** — Swiss grid design with International Orange (`#FF4F00`) as the sole accent.
- **Interactive 3D Device** — Real-time 3D cyberdeck that lifts off the poster as you scroll.
- **Live Typeable Terminal** — Fully interactive terminal rendered directly on the device screen.
- **Tactile 3D Keycaps** — Keys physically press as you type, with optional synthesized sound (off by default).
- **Screen Themes** — Switch between **Paper** and **Glow** display modes.
- **Modern Graphics Pipeline** — WebGPU rendering with WebGL 2 fallback, using materials written in Three.js TSL.
- **Developer Friendly** — Built-in Dev Mode overlay and full `prefers-reduced-motion` support.

---

## 💻 Terminal Commands

Type any of these directly on the 3D device screen:

text
help · ls · cat <file> · specs · theme · sound · about · waitlist · clear


---

## 🛠️ Tech Stack

| Category | Technologies |
| --- | --- |
| **Core** | React 19 · TypeScript · Vite 8 |
| **Styling & Motion** | Tailwind CSS v4 · GSAP (ScrollTrigger) · Lenis |
| **3D & Rendering** | Three.js (TSL) · WebGPU · WebGL 2 fallback |

---

## 🚀 Getting Started

Requires **Node.js `20.19+` or `22.12+`**.

```bash
npm install
npm run dev      # open the local URL it prints
npm run build    # production build in dist/

```

---

## 🐛 Debug Options

Append these query parameters to the page URL:

| Option | Effect |
| --- | --- |
| `?webgl` | Force the WebGL 2 backend |
| `?static` | Show the static version |
| `?pose` | Tune the device pose |

> Press **`D`** outside the terminal to toggle **Dev Mode**.

---

## 📂 Project Structure

```text
src/
  App.tsx            # hero and scroll timeline
  Editorial.tsx      # manifesto, specifications, waitlist
  TerminalDock.tsx   # terminal controls
  terminal.ts        # command parser
  device/            # 3D scene, materials, keys, poses
public/
  models/slab.glb    # device model
  images/            # fallback renders and reference posters
scripts/
  render-fallbacks.mjs

```

---
<div align="center">
<sub>Built by <a href="https://github.com/rkshyamsundar">Shyam Sundar Kumar Raju (RK Shyam)</a></sub>
</div>
