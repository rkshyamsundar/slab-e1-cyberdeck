import { useEffect, useLayoutEffect, useMemo, useRef, useState, type RefObject } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useGSAP } from '@gsap/react'
import Lenis from 'lenis'
import DeviceStage, { type StageControls } from './device/DeviceStage'
import TerminalDock, { useTerminal } from './TerminalDock'
import Editorial from './Editorial'
import Stamp from './Stamp'
import type { ScreenContent } from './terminal'
import type { Anchors } from './device/scene'
import { callouts as specCallouts, heroSpecs } from './specs'

gsap.registerPlugin(ScrollTrigger, useGSAP)
ScrollTrigger.config({ ignoreMobileResize: true })

const desktopGrid = [
  'M45 0V800 M1355 0V800 M620 44V756 M636 44V756',
  'M746 44V756 M756 44V756 M861 44V756 M871 44V756 M976 44V756 M986 44V756 M1091 44V756 M1101 44V756 M1206 44V756 M1216 44V756',
  'M0 44H1400 M0 756H1400',
  'M0 155H620 M636 155H1400 M0 165H620 M636 165H1400 M0 275H620 M636 275H1400 M0 285H620 M636 285H1400',
  'M0 395H620 M636 395H1400 M0 409H620 M636 409H1400 M335 409V756 M348 409V756',
  'M348 522H620 M636 522H1400 M348 532H620 M636 532H1400 M0 639H335 M348 639H620 M636 639H1400 M0 649H335 M348 649H620 M636 649H1400',
]

const mobileGrid = [
  'M20 0V800 M25 0V800 M370 0V800 M375 0V800',
  'M83 38V762 M88 38V762 M146 38V762 M151 38V762 M209 38V762 M214 38V762 M272 38V762 M277 38V762 M335 38V762 M340 38V762',
  'M0 38H400 M0 762H400',
  'M0 136H400 M0 142H400 M0 239H400 M0 245H400 M0 342H400 M0 348H400 M0 445H400 M0 451H400 M0 548H400 M0 554H400 M0 651H400 M0 657H400',
]

const shell = 'M23 0H525L550 22V429L528 450H24L0 428V22Z'
const keyboard = [
  [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1.9],
  [1.45, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1.45],
  [1.7, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2.2],
  [2.15, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1.75],
  [1.15, 1.15, 1.15, 5.45, 1.15, 1.15, 1.15, 1.15],
]

const maskSlots = 12

const railSections = ['01 HERO', '02 MANIFESTO', '03 HARDWARE', '04 WAITLIST']
const sectionIds = ['poster', 'manifesto', 'specifications', 'waitlist']
const navLinks = [
  { label: '[SPECS]', href: '#specifications' },
  { label: '[TERMINAL]', terminal: true },
  { label: '[WAITLIST]', href: '#waitlist' },
]
const navLink = 'relative uppercase underline-offset-[6px] decoration-accent after:absolute after:-inset-x-2 after:-inset-y-3 hover:underline'

function PosterGrid({ ready }: { ready: boolean }) {
  const mobileSvg = useRef<SVGSVGElement>(null)
  const desktopSvg = useRef<SVGSVGElement>(null)
  const mobileRects = useRef<(SVGRectElement | null)[]>([])
  const desktopRects = useRef<(SVGRectElement | null)[]>([])

  useEffect(() => {
    const update = () => {
      const hero = document.getElementById('poster')
      if (!hero) return
      const holes = Array.from(hero.querySelectorAll<HTMLElement>('[data-grid-hole]'))
      for (const [svg, rects, vbWidth, vbHeight] of [
        [mobileSvg.current, mobileRects.current, 400, 800],
        [desktopSvg.current, desktopRects.current, 1400, 800],
      ] as const) {
        if (!svg) continue
        const bounds = svg.getBoundingClientRect()
        if (!bounds.width || !bounds.height) continue
        rects.forEach((rect, index) => {
          if (!rect) return
          const hole = holes[index]
          if (!hole) {
            rect.setAttribute('width', '0')
            return
          }
          const r = hole.getBoundingClientRect()
          const pad = 6
          rect.setAttribute('x', String((r.left - bounds.left) / bounds.width * vbWidth - pad))
          rect.setAttribute('y', String((r.top - bounds.top) / bounds.height * vbHeight - pad))
          rect.setAttribute('width', String(Math.max(0, r.width / bounds.width * vbWidth + pad * 2)))
          rect.setAttribute('height', String(Math.max(0, r.height / bounds.height * vbHeight + pad * 2)))
        })
      }
    }
    update()
    window.addEventListener('resize', update)
    window.addEventListener('scroll', update, { passive: true })
    const hero = document.getElementById('poster')
    const observer = new ResizeObserver(update)
    if (hero) observer.observe(hero)
    document.fonts?.ready.then(update)
    return () => {
      observer.disconnect()
      window.removeEventListener('resize', update)
      window.removeEventListener('scroll', update)
    }
  }, [ready])

  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0">
      <svg ref={mobileSvg} className="size-full md:hidden" viewBox="0 0 400 800" preserveAspectRatio="none">
        <defs>
          <mask id="grid-mask-mobile" maskUnits="userSpaceOnUse" x="0" y="0" width="400" height="800">
            <rect width="400" height="800" fill="white" />
            {Array.from({ length: maskSlots }, (_, index) => (
              <rect key={index} ref={el => { mobileRects.current[index] = el }} fill="black" />
            ))}
          </mask>
        </defs>
        <g mask="url(#grid-mask-mobile)">
          {mobileGrid.map((d, index) => (
            <path key={d} data-grid-line d={d} pathLength={1} fill="none" stroke="currentColor" strokeOpacity={index === 0 || index === 2 ? .42 : .16} vectorEffect="non-scaling-stroke" />
          ))}
        </g>
      </svg>
      <svg ref={desktopSvg} className="hidden size-full md:block" viewBox="0 0 1400 800" preserveAspectRatio="none">
        <defs>
          <mask id="grid-mask-desktop" maskUnits="userSpaceOnUse" x="0" y="0" width="1400" height="800">
            <rect width="1400" height="800" fill="white" />
            {Array.from({ length: maskSlots }, (_, index) => (
              <rect key={index} ref={el => { desktopRects.current[index] = el }} fill="black" />
            ))}
          </mask>
        </defs>
        <g mask="url(#grid-mask-desktop)">
          {desktopGrid.map((d, index) => (
            <path key={d} data-grid-line d={d} pathLength={1} fill="none" stroke="currentColor" strokeOpacity={index === 0 || index === 2 ? .43 : .19} vectorEffect="non-scaling-stroke" />
          ))}
        </g>
      </svg>
    </div>
  )
}

function KeyRow({ widths, row }: { widths: number[]; row: number }) {
  const total = widths.reduce((sum, width) => sum + width, 0)
  const span = row === 4 ? 444 : 473
  const pitch = span / total
  return widths.map((units, index) => {
    const x = widths.slice(0, index).reduce((sum, width) => sum + width, row === 4 ? 53 / pitch : 38 / pitch) * pitch
    const w = units * pitch - 4
    const y = 285 + row * 27
    const cap = `M3 0H${w - 3}L${w} 3V17L${w - 3} 20H3L0 17V3Z`
    const darkKey = row === 4 && index !== 3 || index === 0 || index === widths.length - 1
    return (
      <g key={x} transform={`translate(${x} ${y})`}>
        <path d={cap} transform="translate(.7 4)" fill="#686660" />
        <path d={cap} fill={darkKey ? '#c3c0b5' : '#e6e3d9'} />
        {(row === 2 && (index === 4 || index === 7) || row === 4 && index === 3) && (
          <path d={`M${w / 2 - 4} 15h8`} stroke="#77746d" />
        )}
      </g>
    )
  })
}

function DeviceIllustration() {
  return (
    <svg role="img" aria-label="Technical illustration of the SLAB E1, showing its e-paper display, compact keyboard, and side ports" viewBox="0 0 816 600" className="block h-auto w-full">
      {/* The shadow is an offset print silhouette, separate from the device. */}
      <path d={shell} transform="matrix(.79 -.39 .66 .62 49.5 290)" fill="#5b584e" fillOpacity=".3" />
      <g transform="translate(74 270)" stroke="#292824" strokeWidth="1.55" strokeLinejoin="round">
        <g transform="matrix(.79 -.39 .66 .62 0 32)">
          <path d={shell} fill="#77756d" />
        </g>
        <path d="M14.5 13.6 282.5 265.4 300.5 269.6 698.8 72.6 702.4 69.8V101.8L698.8 104.6 300.5 301.6 282.5 297.4 14.5 45.6Z" fill="#a6a398" />
        <path d="M14.5 26 282.5 278 300.5 282 698.8 85 702.4 82 M14.5 39 282.5 291 300.5 295 698.8 98 702.4 95" fill="none" />
        <path d="M282.5 266v31 M300.5 269v32 M686 79v32 M45 42v32" fill="none" />
        <g transform="matrix(.66 .62 0 1 0 0)" fill="#33322e">
          <ellipse cx="66" cy="18" rx="8" ry="8" />
          <path d="M98 11h34v15H98z M150 13h22l3 3v6l-3 3h-22l-3-3v-6z M302 13h24l3 3v6l-3 3h-24l-3-3v-6z M346 12h18v14h-18z" />
          <path d="M102 16h26 M153 19h16 M305 19h18 M352 13v12" fill="none" stroke="#b4b0a5" />
          <circle cx="391" cy="20" r="4" />
        </g>
        <g transform="matrix(.79 -.39 .66 .62 0 0)">
          <path d={shell} fill="#d3d0c5" />
          <path d="M26 6H521L543 25V426L525 443H27L7 425V25Z" fill="#e5e2d8" />
          <path d="M25 269H525 M7 259l18 10-18 10m536-20-18 10 18 10 M110 7l15 11h301l16-11 M67 1v10m416-10v10 M67 437v12m416-12v12" fill="none" stroke="#5c5a55" />
          <path d="M14 84h7l5 9v143l-5 10h-7m522-162h-7l-5 9v143l5 10h7" fill="#c6c3b8" />
          <path d="M41 31H509L515 37V244L509 250H41L35 244V37Z" fill="#57554f" />
          <path d="M45 38H505L508 41V240L505 243H45L42 240V41Z" fill="#c9c7bd" />
          <path d="M48 42H502 M46 45V238" fill="none" stroke="#969387" />
          <path d="M36 281H514L521 288V385L517 391H506V418L501 424H49L44 418V391H34L29 385V288Z" fill="#54524c" />
          {keyboard.map((widths, row) => <KeyRow key={row} widths={widths} row={row} />)}
          {[[22, 23], [528, 23], [22, 256], [528, 256], [23, 427], [527, 427]].map(([x, y]) => (
            <g key={`${x}-${y}`} transform={`translate(${x} ${y})`}>
              <circle r="6.1" fill="#9a978d" />
              <circle r="3.7" fill="#d4d1c6" />
              <path d="M-2 0h4M0-2v4" strokeWidth="1.35" />
            </g>
          ))}
        </g>
      </g>
    </svg>
  )
}

function RegistrationMark({ className }: { className?: string }) {
  return (
    <svg aria-hidden="true" width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" className={className}>
      <path d="M10 1v18M1 10h18" />
      <circle cx="10" cy="10" r="4" />
    </svg>
  )
}

const fallbackAnchors: Anchors = { screen: [.467, .307], keys: [.576, .577], ports: [.149, .528], edge: [.692, .734] }

const callouts = [
  { id: 'screen', lines: specCallouts.screen, className: 'right-[5.1%] top-[21.5%] text-right', start: 'left' },
  { id: 'keys', lines: specCallouts.keys, className: 'left-[47%] top-[27.5%]', start: 'right' },
  { id: 'ports', lines: specCallouts.ports, className: 'left-[46.3%] top-[80%]', start: 'topRight' },
  { id: 'edge', lines: specCallouts.edge, className: 'right-[5.1%] top-[81.5%] text-right', start: 'topLeft' },
] as const

function CalloutLayer({ anchors, layer }: { anchors: Anchors; layer: RefObject<HTMLDivElement | null> }) {
  const [points, setPoints] = useState<Record<string, number[]>>({})
  useLayoutEffect(() => {
    const root = layer.current
    if (!root) return
    const measure = () => {
      const heroRect = root.getBoundingClientRect()
      const stageRect = root.parentElement?.querySelector<HTMLElement>('[data-device-status]')?.getBoundingClientRect()
      if (!heroRect.width || !heroRect.height || !stageRect) return
      const next: Record<string, number[]> = {}
      for (const callout of callouts) {
        const box = root.querySelector<HTMLElement>(`[data-callout="${callout.id}"]`)?.getBoundingClientRect()
        if (!box) continue
        const l = (box.left - heroRect.left) / heroRect.width * 100
        const r = (box.right - heroRect.left) / heroRect.width * 100
        const t = (box.top - heroRect.top) / heroRect.height * 100
        const b = (box.bottom - heroRect.top) / heroRect.height * 100
        const sx = callout.start === 'left' || callout.start === 'topLeft' ? l : r
        const sy = callout.start === 'left' || callout.start === 'right' ? (t + b) / 2 : t
        const [ax, ay] = anchors[callout.id]
        const px = (stageRect.left - heroRect.left + ax * stageRect.width) / heroRect.width * 100
        const py = (stageRect.top - heroRect.top + ay * stageRect.height) / heroRect.height * 100
        const horizontal = callout.start === 'left' || callout.start === 'right'
        next[callout.id] = [sx, sy, horizontal ? px : sx, horizontal ? sy : py, px, py]
      }
      setPoints(next)
    }
    measure()
    const observer = new ResizeObserver(measure)
    if (root.parentElement) observer.observe(root.parentElement)
    return () => observer.disconnect()
  }, [anchors, layer])
  return (
    <div ref={layer} className="pointer-events-none absolute inset-0 z-30 hidden md:block">
      <svg aria-hidden="true" className="absolute inset-0 size-full text-ink" viewBox="0 0 100 100" preserveAspectRatio="none" fill="none">
        {callouts.map(callout => points[callout.id] && (
          <polyline key={callout.id} points={points[callout.id].join(' ')} stroke="currentColor" strokeWidth="1" vectorEffect="non-scaling-stroke" />
        ))}
      </svg>
      {callouts.map(callout => (
        <p key={callout.id} data-callout={callout.id} className={`absolute font-mono text-xs leading-[1.5] tracking-[.04em] whitespace-nowrap uppercase ${callout.className}`}>
          {callout.lines.map(line => <span key={line} className="block">{line}</span>)}
        </p>
      ))}
      {callouts.map(callout => points[callout.id] && (
        <span key={callout.id} aria-hidden="true" className="absolute size-[7px] -translate-x-1/2 -translate-y-1/2 bg-accent" style={{ left: `${points[callout.id][4]}%`, top: `${points[callout.id][5]}%` }} />
      ))}
    </div>
  )
}

export default function App() {
  const scope = useRef<HTMLElement>(null)
  const hero = useRef<HTMLElement>(null)
  const copy = useRef<HTMLDivElement>(null)
  const figure = useRef<HTMLElement>(null)
  const poster = useRef<HTMLDivElement>(null)
  const calloutLayer = useRef<HTMLDivElement>(null)
  const stage = useRef<StageControls | null>(null)
  const trigger = useRef<ScrollTrigger | null>(null)
  const lenisRef = useRef<Lenis | null>(null)
  const tuning = new URLSearchParams(window.location.search).has('pose')
  const [reduced, setReduced] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [introDone, setIntroDone] = useState(() => reduced || tuning)
  const [mode, setMode] = useState<ScreenContent['mode']>(() => reduced && !tuning ? 'terminal' : 'blank')
  const [isLive, setLive] = useState(false)
  const [anchors, setAnchors] = useState<Anchors>(fallbackAnchors)
  const ready = mode === 'terminal'
  const terminal = useTerminal(ready, stage)
  const screen = useMemo<ScreenContent>(() => ({ mode, terminal: terminal.terminal, draft: terminal.draft }), [mode, terminal.terminal, terminal.draft])
  const soundClick = useRef(terminal.soundClick)
  soundClick.current = terminal.soundClick

  useEffect(() => {
    const root = scope.current
    if (!root) return
    const update = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight
      const progress = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0
      const bar = root.querySelector<HTMLElement>('[data-scroll-progress]')
      if (bar) bar.style.transform = `scaleX(${progress})`
      const percent = root.querySelector<HTMLElement>('[data-scroll-percent]')
      if (percent) percent.textContent = String(Math.round(progress * 100)).padStart(2, '0')
      const y = window.scrollY + window.innerHeight * .5
      let active = 0
      sectionIds.forEach((id, index) => {
        const el = document.getElementById(id)
        if (el && el.offsetTop <= y) active = index
      })
      root.querySelectorAll<HTMLElement>('[data-progress-num]').forEach((el, index) => { el.style.opacity = index === active ? '1' : '.55' })
    }
    update()
    window.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update)
    document.fonts?.ready.then(update)
    return () => {
      window.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
    }
  }, [])

  useEffect(() => {
    if (reduced) return
    const typing = (target: EventTarget | null) =>
      target instanceof HTMLElement && target !== terminal.input.current &&
      (target.matches('input, textarea, select, [role="textbox"]') || target.isContentEditable)
    const down = (event: KeyboardEvent) => {
      if (event.repeat || event.metaKey || event.ctrlKey || event.altKey || event.isComposing || !event.code) return
      if (typing(event.target)) return
      stage.current?.setKey(event.code, true)
      soundClick.current()
    }
    const up = (event: KeyboardEvent) => {
      if (!typing(event.target)) stage.current?.setKey(event.code, false)
    }
    const blur = () => stage.current?.releaseAll()
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    window.addEventListener('blur', blur)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
      window.removeEventListener('blur', blur)
      stage.current?.releaseAll()
    }
  }, [reduced, terminal.input])

  useGSAP(() => {
    const media = gsap.matchMedia()
    media.add({ active: '(min-width: 0px)', quiet: '(prefers-reduced-motion: reduce)' }, context => {
      const quiet = Boolean(context.conditions?.quiet)
      setReduced(quiet)
      if (quiet || tuning) {
        stage.current?.lift(tuning ? 0 : 1)
        setMode(tuning ? 'blank' : 'terminal')
        return
      }
      const lenis = new Lenis({ syncTouch: false, anchors: true, autoRaf: false })
      lenisRef.current = lenis
      lenis.on('scroll', ScrollTrigger.update)
      const tick = (time: number) => lenis.raf(time * 1000)
      gsap.ticker.lagSmoothing(0)
      gsap.ticker.add(tick)

      let skipIntro = () => {}
      let intro: gsap.core.Timeline | undefined
      let introTimer = 0
      const gridLines = gsap.utils.toArray<SVGPathElement>('[data-grid-line]', scope.current)
      const copyLines = gsap.utils.toArray<HTMLElement>('[data-copy-line]', scope.current)
      const arrival = { value: 0 }
      stage.current?.settle(0)
      const startIntro = () => {
        intro = gsap.timeline({ onComplete: () => { setIntroDone(true); stage.current?.wave() } })
        intro
          .fromTo(gridLines,
            { strokeDasharray: 1, strokeDashoffset: 1 },
            { strokeDashoffset: 0, duration: .5, stagger: .03, ease: 'power2.out' }, 0)
          .fromTo(copyLines,
            { clipPath: 'inset(0% -2% 100% -2%)' },
            { clipPath: 'inset(-8% -2% -8% -2%)', duration: .3, stagger: .05, ease: 'power2.out' }, .15)
          .to(arrival, { value: 1, duration: .8, ease: 'power2.out', onUpdate: () => stage.current?.settle(arrival.value) }, .55)
      }
      // ponytail: dev-only defer cancels StrictMode's first doomed effect before the intro paints
      if (import.meta.env.DEV) introTimer = window.setTimeout(startIntro, 120)
      else startIntro()
      skipIntro = () => {
        if (intro?.progress() === 1) return
        intro?.kill()
        intro = undefined
        gsap.set(gridLines, { strokeDashoffset: 0 })
        gsap.set(copyLines, { clipPath: 'inset(-12% -4% -12% -4%)' })
        stage.current?.settle(1)
        setIntroDone(true)
      }
      const onEarly = () => skipIntro()
      window.addEventListener('wheel', onEarly, { passive: true, once: true })
      window.addEventListener('touchstart', onEarly, { passive: true, once: true })
      window.addEventListener('scroll', onEarly, { passive: true, once: true })

      let lastMode: ScreenContent['mode'] = 'blank'
      let flashDone = false
      let flashTimer = 0
      let currentProgress = 0
      const change = (next: ScreenContent['mode']) => {
        if (next !== lastMode) {
          lastMode = next
          setMode(next)
        }
      }
      setMode('blank')
      const place = (lift: number) => {
        const wide = window.innerWidth >= 768
        if (poster.current) gsap.set(poster.current, wide ? { xPercent: -41.7 * lift, yPercent: -11 * lift, scale: 1 + .15 * lift } : { clearProps: 'transform' })
        if (figure.current) gsap.set(figure.current, wide ? { clearProps: 'transform' } : { y: -Math.min(86, figure.current.offsetHeight * .26) * lift })
      }
      const timeline = gsap.timeline()
      timeline
        .to({}, { duration: 1 }, 0)
        .to(copy.current, { x: () => window.innerWidth >= 768 ? -64 : 0, y: () => window.innerWidth < 768 ? -27 : 0, autoAlpha: 0, ease: 'power2.out', duration: .36 }, .22)
        .to(calloutLayer.current, { autoAlpha: 0, ease: 'power1.out', duration: .06 }, 0)
      trigger.current = ScrollTrigger.create({
        animation: timeline,
        trigger: hero.current,
        start: 'top top',
        end: () => `+=${(hero.current?.clientHeight ?? window.innerHeight) * 2}`,
        scrub: true,
        pin: true,
        anticipatePin: 1,
        invalidateOnRefresh: true,
        onUpdate(self) {
          if (self.progress > .001) skipIntro()
          currentProgress = self.progress
          const lift = gsap.parseEase('sine.inOut')(gsap.utils.clamp(0, 1, (self.progress - .2) / .45))
          place(lift)
          stage.current?.lift(lift)
          if (self.progress < .68) {
            window.clearInterval(flashTimer)
            flashTimer = 0
            if (self.progress < .61) flashDone = false
            change('blank')
          } else if (!flashDone && self.direction > 0) {
            flashDone = true
            let step = 0
            change('refresh')
            flashTimer = window.setInterval(() => {
              step += 1
              if (step < 4 && currentProgress >= .68) change(step % 2 ? 'blank' : 'refresh')
              else {
                window.clearInterval(flashTimer)
                flashTimer = 0
                if (currentProgress >= .68) change('terminal')
              }
            }, 30)
          } else if (!flashTimer) change('terminal')
        },
      })

      const manifesto = gsap.utils.toArray<HTMLElement>('[data-manifesto-line]', scope.current)
      gsap.from(manifesto, {
        yPercent: 105, opacity: 0, duration: .56, stagger: .075, ease: 'power3.out',
        scrollTrigger: { trigger: '#manifesto-title', start: 'top 86%', once: true },
      })

      const words = gsap.utils.toArray<HTMLElement>('[data-manifesto-word]', scope.current)
      gsap.fromTo(words, { opacity: .32 }, {
        opacity: 1, stagger: .05, ease: 'none',
        scrollTrigger: { trigger: '#manifesto-title', start: 'top 85%', end: 'bottom 35%', scrub: true },
      })

      const specRules = gsap.utils.toArray<HTMLElement>('[data-spec-rule]', scope.current)
      const specRows = gsap.utils.toArray<HTMLElement>('[data-spec-row]', scope.current)
      gsap.set(specRules, { scaleX: 0 })
      gsap.set(specRows, { opacity: 0, y: 10 })
      gsap.timeline({ scrollTrigger: { trigger: '#specifications', start: 'top 72%', once: true } })
        .to(specRules, { scaleX: 1, duration: .38, stagger: .05, ease: 'power2.out' })
        .to(specRows, { opacity: 1, y: 0, duration: .28, stagger: .06, ease: 'power2.out' }, '-=0.05')

      gsap.from('[data-footer-wordmark]', {
        yPercent: 105, duration: .7, ease: 'power3.out',
        scrollTrigger: { trigger: '#waitlist', start: 'top 78%', once: true },
      })

      return () => {
        window.removeEventListener('wheel', onEarly)
        window.removeEventListener('touchstart', onEarly)
        window.removeEventListener('scroll', onEarly)
        window.clearTimeout(introTimer)
        intro?.kill()
        gsap.set(gridLines, { clearProps: 'strokeDasharray,strokeDashoffset' })
        gsap.set(copyLines, { clearProps: 'clipPath' })
        gsap.set([poster.current, figure.current].filter(Boolean), { clearProps: 'transform' })
        window.clearInterval(flashTimer)
        trigger.current = null
        lenisRef.current = null
        gsap.ticker.remove(tick)
        lenis.destroy()
      }
    }, scope.current!)
    return () => media.revert()
  }, { scope, dependencies: [tuning] })

  function scrollToBoot() {
    const marker = trigger.current
    if (!marker) {
      document.querySelector('[data-terminal-dock]')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      return
    }
    const target = marker.start + (marker.end - marker.start) * .82
    if (lenisRef.current) lenisRef.current.scrollTo(target, { duration: 1.35 })
    else window.scrollTo({ top: target, behavior: 'smooth' })
  }

  return (
    <main ref={scope} data-intro={introDone ? 'done' : 'pending'} className="isolate [--hero-x:7%] md:[--hero-x:5.1%]">
      <div aria-hidden="true" className="paper-grain pointer-events-none fixed inset-0 z-[60] opacity-[.02]" />
      <div aria-hidden="true" className="pointer-events-none fixed inset-x-0 top-0 z-50">
        <div className="h-px w-full bg-ink/15" />
        <div data-scroll-progress className="-mt-px h-px w-full origin-left bg-accent" style={{ transform: 'scaleX(0)' }} />
      </div>
      <div aria-hidden="true" className="pointer-events-none fixed inset-x-0 top-0 z-50 mix-blend-difference">
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-0.5 px-[7%] pt-1.5 font-mono text-[10px] uppercase tracking-[.08em] text-white md:px-[var(--hero-x)]">
          <ol className="flex w-full items-center justify-between gap-3 sm:w-auto sm:justify-start md:gap-6">
            {railSections.map((label, index) => (
              <li key={label} data-progress-num={index} className="whitespace-nowrap opacity-55 transition-opacity duration-200">{label}</li>
            ))}
          </ol>
          <p className="ml-auto shrink-0 whitespace-nowrap tabular-nums">SCROLL: <span data-scroll-percent>00</span>%</p>
        </div>
      </div>
      <section id="poster" ref={hero} aria-labelledby="poster-title" className="relative isolate flex min-h-svh flex-col overflow-hidden bg-paper pt-10 pb-7 md:block md:h-svh md:min-h-0 md:pt-0 md:pb-0">
      <PosterGrid ready={ready} />

      <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-30 hidden md:block">
        <RegistrationMark className="absolute top-[2.2%] left-[2%]" />
        <RegistrationMark className="absolute top-[2.2%] right-[2%]" />
        <RegistrationMark className="absolute bottom-[2.4%] left-[2%]" />
        <RegistrationMark className="absolute right-[2%] bottom-[2.4%]" />
      </div>

      <header className="relative z-20 mx-[7%] flex h-12 shrink-0 items-center justify-between gap-3 border-y border-ink font-mono text-[11px] uppercase tracking-[.07em] md:absolute md:top-[6%] md:right-[var(--hero-x)] md:left-[var(--hero-x)] md:mx-0 md:h-[6%] md:text-sm">
        <p data-grid-hole>SLAB / E1</p>
        <p data-grid-hole className="text-right">CONCEPT HARDWARE</p>
      </header>

      <div data-nav-row className="relative z-20 mt-4 flex items-center justify-end px-[7%] md:absolute md:top-[15%] md:right-[var(--hero-x)] md:left-[var(--hero-x)] md:mt-0 md:justify-between md:px-0">
        <nav aria-label="Poster sections" className="hidden items-center gap-5 font-mono text-sm tracking-[.07em] md:flex">
          {navLinks.map(link => link.terminal ? (
            <button key={link.label} type="button" data-grid-hole onClick={scrollToBoot} className={`${navLink} cursor-pointer`}>{link.label}</button>
          ) : (
            <a key={link.label} data-grid-hole href={link.href} className={navLink}>{link.label}</a>
          ))}
        </nav>
        <p className="flex items-center gap-2 font-mono text-[11px] tracking-[.07em] uppercase md:text-sm">
          <span aria-hidden="true" className="inline-block size-2 shrink-0 bg-accent" />
          <span data-grid-hole>STATUS: IN DEVELOPMENT // CONCEPT</span>
        </p>
      </div>

      <div ref={copy} className="pointer-events-none relative z-10 flex flex-col items-start px-[7%] pt-5 md:absolute md:inset-0 md:block md:p-0">
        <p data-copy-line className="relative flex items-center gap-2.5 font-mono text-xs uppercase tracking-[.07em] md:absolute md:top-[42%] md:left-[var(--hero-x)] md:text-sm">
          <span aria-hidden="true" className="inline-block size-2 shrink-0 bg-ink" />
          <span data-grid-hole>POCKET E-INK COMPUTER</span>
        </p>
        <h1 data-copy-line id="poster-title" data-grid-hole className="relative mt-3 font-display text-[clamp(2.9rem,16.4vw,5rem)] leading-[.95] tracking-[-.03em] whitespace-nowrap md:absolute md:top-[48.2%] md:left-[var(--hero-x)] md:mt-0 md:pl-0.5 md:text-[clamp(3rem,min(8.55vw,15.6svh),11rem)] md:leading-[1]">
          SLAB // E1
        </h1>
        <p data-copy-line data-grid-hole className="relative mt-4 max-w-[30ch] text-[clamp(1.05rem,4.4vw,1.3rem)] leading-[1.3] font-medium md:absolute md:top-[69%] md:left-[var(--hero-x)] md:mt-0 md:max-w-[29ch] md:text-[clamp(1.05rem,1.35vw,1.35rem)] xl:max-w-none xl:whitespace-nowrap">
          A quiet computer for developers who hate notifications.
        </p>
        <div className="pointer-events-auto relative mt-6 flex flex-wrap items-center gap-x-[14px] gap-y-4 md:absolute md:top-[77%] md:left-[var(--hero-x)] md:mt-0 md:flex-nowrap md:items-stretch md:gap-x-6">
          <button type="button" onClick={scrollToBoot} className="btn-offset inline-flex h-14 w-[260px] shrink-0 cursor-pointer items-center justify-center bg-accent font-mono text-sm font-medium tracking-[.06em] text-ink uppercase md:h-auto md:w-[min(260px,18.5vw)]">
            BOOT TERMINAL // DEMO
          </button>
          <div role="group" aria-label="Key specifications" className="w-[270px] border border-ink bg-paper font-mono text-xs leading-none tracking-[.02em] uppercase md:w-[min(270px,19.2vw)]">
            {heroSpecs.map((row, index) => (
              <p key={row} className={`flex h-[22px] items-center px-3 ${index < heroSpecs.length - 1 ? 'border-b border-ink' : ''}`}>{row}</p>
            ))}
          </div>
        </div>
      </div>

      <figure ref={figure} className="pointer-events-none relative z-10 mx-[7%] mt-5 md:absolute md:inset-0 md:mx-0 md:mt-0">
        <DeviceStage illustration={<DeviceIllustration />} screen={screen} ready={ready} focusTerminal={terminal.focus} api={stage} reduced={reduced} onLive={setLive} onAnchors={setAnchors} posterRef={poster} />
      </figure>

      <Stamp className="bottom-[calc(3.4%+56px)] left-[var(--hero-x)]">REV.03</Stamp>

      <div className="relative z-10 mt-3 mr-[7%] self-end text-right font-mono text-xs leading-[1.5] tracking-[.04em] text-muted uppercase md:absolute md:right-[var(--hero-x)] md:bottom-[3.4%] md:mt-0 md:mr-0">
        <p data-grid-hole>FIG. 01 / DEVICE STUDY</p>
        <p data-grid-hole>MODEL: SLAB-E1-REV3 // 2026</p>
      </div>

      {!reduced && <CalloutLayer anchors={anchors} layer={calloutLayer} />}

      {ready && (
        <div data-terminal-dock className={reduced ? 'relative z-20 mx-auto w-full max-w-[48rem] px-[7%] md:absolute md:inset-x-0 md:bottom-6 md:px-0' : 'absolute inset-x-[7%] bottom-[calc(5rem+1svh)] z-20 mx-auto max-w-[48rem] md:bottom-[calc(7rem+1svh)]'}>
          <TerminalDock key="terminal" model={terminal} fallback={!isLive} />
        </div>
      )}
      </section>
      <Editorial />
    </main>
  )
}
