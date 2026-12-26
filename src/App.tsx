import { useEffect, useMemo, useRef, useState } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useGSAP } from '@gsap/react'
import Lenis from 'lenis'
import DeviceStage, { type StageControls } from './device/DeviceStage'
import TerminalDock, { useTerminal } from './TerminalDock'
import Editorial from './Editorial'
import type { ScreenContent } from './terminal'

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

const maskSlots = 6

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
    return () => {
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

function RegistrationMark() {
  return (
    <svg aria-hidden="true" width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor">
      <path d="M10 1v18M1 10h18" />
      <circle cx="10" cy="10" r="4" />
    </svg>
  )
}

export default function App() {
  const scope = useRef<HTMLElement>(null)
  const hero = useRef<HTMLElement>(null)
  const copy = useRef<HTMLDivElement>(null)
  const figure = useRef<HTMLElement>(null)
  const stage = useRef<StageControls | null>(null)
  const trigger = useRef<ScrollTrigger | null>(null)
  const lenisRef = useRef<Lenis | null>(null)
  const tuning = new URLSearchParams(window.location.search).has('pose')
  const [reduced, setReduced] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [introDone, setIntroDone] = useState(() => reduced || tuning)
  const [mode, setMode] = useState<ScreenContent['mode']>(() => reduced && !tuning ? 'terminal' : 'blank')
  const [isLive, setLive] = useState(false)
  const ready = mode === 'terminal'
  const terminal = useTerminal(ready, stage)
  const screen = useMemo<ScreenContent>(() => ({ mode, terminal: terminal.terminal, draft: terminal.draft }), [mode, terminal.terminal, terminal.draft])
  const soundClick = useRef(terminal.soundClick)
  soundClick.current = terminal.soundClick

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
      const timeline = gsap.timeline()
      timeline
        .to({}, { duration: 1 }, 0)
        .to(copy.current, { x: () => window.innerWidth >= 768 ? -64 : 0, y: () => window.innerWidth < 768 ? -27 : 0, autoAlpha: 0, ease: 'power2.out', duration: .36 }, .22)
        .to(figure.current, {
          xPercent: () => window.innerWidth >= 768 ? -39.3 : 0,
          y: () => window.innerWidth < 768 ? -Math.min(86, (figure.current?.offsetHeight ?? 300) * .26) : -19,
          ease: 'sine.inOut', duration: .45,
        }, .20)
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
          stage.current?.lift(lift)
          if (self.progress < .68) {
            window.clearTimeout(flashTimer)
            flashTimer = 0
            if (self.progress < .61) flashDone = false
            change('blank')
          } else if (!flashDone && self.direction > 0) {
            flashDone = true
            change('refresh')
            flashTimer = window.setTimeout(() => {
              flashTimer = 0
              if (currentProgress >= .68) change('terminal')
            }, 105)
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

      const progressNums = gsap.utils.toArray<HTMLElement>('[data-progress-num]', scope.current)
      const sectionIds = ['poster', 'manifesto', 'specifications', 'waitlist']
      gsap.to('[data-scroll-progress]', {
        scaleX: 1, ease: 'none',
        scrollTrigger: {
          trigger: scope.current, start: 'top top', end: 'bottom bottom', scrub: true,
          onUpdate() {
            const y = window.scrollY + window.innerHeight * .5
            let active = 0
            sectionIds.forEach((id, index) => {
              const el = document.getElementById(id)
              if (el && el.offsetTop <= y) active = index
            })
            progressNums.forEach((el, index) => { el.style.opacity = index === active ? '1' : '.4' })
          },
        },
      })

      return () => {
        window.removeEventListener('wheel', onEarly)
        window.removeEventListener('touchstart', onEarly)
        window.removeEventListener('scroll', onEarly)
        window.clearTimeout(introTimer)
        intro?.kill()
        gsap.set(gridLines, { clearProps: 'strokeDasharray,strokeDashoffset' })
        gsap.set(copyLines, { clearProps: 'clipPath' })
        window.clearTimeout(flashTimer)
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
    if (!marker) return
    const target = marker.start + (marker.end - marker.start) * .82
    if (lenisRef.current) lenisRef.current.scrollTo(target, { duration: 1.35 })
    else window.scrollTo({ top: target, behavior: 'smooth' })
  }

  return (
    <main ref={scope} data-intro={introDone ? 'done' : 'pending'} className="isolate">
      <div aria-hidden="true" className="pointer-events-none fixed inset-x-0 top-0 z-50">
        <div className="h-px w-full bg-ink/15" />
        <div data-scroll-progress className="-mt-px h-px w-full origin-left bg-ink" style={{ transform: 'scaleX(0)' }} />
        <div className="flex justify-between px-[7%] pt-1 font-mono text-[10px] uppercase tracking-[.08em] text-muted md:px-[5.1%]">
          {['01', '02', '03', '04'].map((num, index) => (
            <span key={num} data-progress-num={index} className="opacity-90">{num}</span>
          ))}
        </div>
        <div data-status-tag className="absolute inset-x-0 bottom-0 z-10 text-[10px] uppercase tracking-[.1em] text-[text-muted] opacity-0 transition-opacity[200ms] md:bottom-2">
          <span>SLAB // E1</span>
        </div>
      </div>
      <section id="poster" ref={hero} aria-labelledby="poster-title" className={`relative isolate flex min-h-svh flex-col justify-between px-[7%] py-7 md:px-[5.1%] md:py-[5.5svh] ${reduced || tuning ? 'gap-4' : ''}`}>
      <PosterGrid ready={ready} />
      <header className="relative flex min-h-12 items-center justify-between gap-3 border-y border-ink font-mono text-sm uppercase tracking-[.07em]">
        <p className="flex items-center gap-3"><RegistrationMark /> SLAB / E1</p>
        <p className="text-right">Concept hardware</p>
      </header>

      <div className="relative grid min-w-0 flex-1 content-center gap-7 py-9 md:grid-cols-[44%_56%] md:items-center md:gap-0 md:py-5">
        <div ref={copy} data-grid-hole className="relative z-10 w-fit pt-[19px] pr-[14px] md:py-5">
          <p data-copy-line className="mb-5 flex items-center gap-2.5 font-mono text-sm uppercase tracking-[.07em] md:mb-7">
            <span aria-hidden="true" className="inline-block size-2 bg-ink" />
            Pocket e-ink computer
          </p>
          <h1 data-copy-line id="poster-title" className="whitespace-nowrap font-display text-[clamp(2.5rem,17.2vw,8.5rem)] leading-[.96] tracking-[-.034em] md:text-[clamp(3.25rem,8.3vw,12rem)]">SLAB // E1</h1>
          <p data-copy-line className="mt-5 max-w-[29ch] text-[clamp(1rem,1.6vw,1.45rem)] leading-[1.28] font-medium md:mt-7 md:max-w-none md:pr-3 lg:whitespace-nowrap">
            A quiet computer for developers who hate notifications.
          </p>
          <a href="#waitlist" className="mt-4 inline-flex items-center rounded-[0px] bg-[#FF4F00] text-black font-medium px-4 py-2 shadow-[4px_4px_0_#111111] hover:bg-[#FF6E00] transition-colors">
            JOIN WAITLIST // DEMO
          </a>
        </div>

        <figure ref={figure} className="relative z-10 min-w-0 md:-ml-[3%] md:-mr-[1%]">
          <DeviceStage illustration={<DeviceIllustration />} screen={screen} ready={ready} focusTerminal={terminal.focus} api={stage} reduced={reduced} onLive={setLive} />
          <figcaption className="mt-3 flex items-center justify-end gap-2.5 text-right font-mono text-sm uppercase text-muted md:mt-1">
            <span aria-hidden="true" className="h-px w-6 bg-muted" />
            <span data-grid-hole>Fig. 01 / {ready ? 'Terminal' : 'Device study'}</span>
          </figcaption>
        </figure>
      </div>

      {ready && (
        <div className={reduced ? 'relative z-20 mx-auto w-full max-w-[48rem]' : 'absolute inset-x-[7%] bottom-[calc(5rem+1svh)] z-20 mx-auto max-w-[48rem] md:bottom-[calc(6rem+1svh)]'}>
          <TerminalDock key="terminal" model={terminal} fallback={!isLive} />
        </div>
      )}

      <div className="relative flex min-h-12 items-center justify-between gap-3 border-y border-ink font-mono text-sm uppercase tracking-[.04em]">
        <p>01 / {ready ? 'Terminal' : 'Poster'}</p>
        {!ready && !tuning && !reduced ? (
          <button type="button" data-grid-hole onClick={scrollToBoot} className="min-h-11 px-1 text-right uppercase underline-offset-4 hover:underline">Scroll to boot ↓</button>
        ) : (
          <a data-grid-hole className="inline-flex min-h-11 items-center px-1 text-right uppercase underline-offset-4 hover:underline" href="#manifesto">Manifesto ↓</a>
        )}
      </div>
      </section>
      <Editorial />
    </main>
  )
}
