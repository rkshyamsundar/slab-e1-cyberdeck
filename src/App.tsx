import { useMemo, useRef, useState } from 'react'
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

function PosterGrid() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0">
      <svg className="size-full md:hidden" viewBox="0 0 400 800" preserveAspectRatio="none">
        {mobileGrid.map((d, index) => (
          <path key={d} d={d} fill="none" stroke="currentColor" strokeOpacity={index === 0 || index === 2 ? .42 : .16} vectorEffect="non-scaling-stroke" />
        ))}
      </svg>
      <svg className="hidden size-full md:block" viewBox="0 0 1400 800" preserveAspectRatio="none">
        {desktopGrid.map((d, index) => (
          <path key={d} d={d} fill="none" stroke="currentColor" strokeOpacity={index === 0 || index === 2 ? .43 : .19} vectorEffect="non-scaling-stroke" />
        ))}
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
      <path d={shell} transform="matrix(.79 -.39 .66 .62 25 310)" fill="#7c7a72" />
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
  const [mode, setMode] = useState<ScreenContent['mode']>(() => reduced && !tuning ? 'terminal' : 'blank')
  const [isLive, setLive] = useState(false)
  const ready = mode === 'terminal'
  const terminal = useTerminal(ready, stage)
  const screen = useMemo<ScreenContent>(() => ({ mode, terminal: terminal.terminal, draft: terminal.draft }), [mode, terminal.terminal, terminal.draft])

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

      return () => {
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
    <main ref={scope} className="isolate">
      <section id="poster" ref={hero} aria-labelledby="poster-title" className={`relative isolate flex min-h-svh flex-col justify-between px-[7%] py-7 md:px-[5.1%] md:py-[5.5svh] ${reduced || tuning ? 'gap-4' : ''}`}>
      <PosterGrid />
      <header className="relative flex min-h-12 items-center justify-between gap-3 border-y border-ink font-mono text-sm uppercase tracking-[.07em]">
        <p className="flex items-center gap-3"><RegistrationMark /> SLAB / E1</p>
        <p className="text-right">Concept hardware</p>
      </header>

      <div className="relative grid min-w-0 flex-1 content-center gap-7 py-9 md:grid-cols-[44%_56%] md:items-center md:gap-0 md:py-5">
        <div ref={copy} className="relative z-10 w-fit bg-paper pt-[19px] pr-[14px] md:py-5">
          <p className="mb-5 flex items-center gap-2.5 font-mono text-sm uppercase tracking-[.07em] md:mb-7">
            <span aria-hidden="true" className="inline-block size-2 bg-ink" />
            Pocket e-ink computer
          </p>
          <h1 id="poster-title" className="whitespace-nowrap font-display text-[clamp(2.5rem,17.2vw,8.5rem)] leading-[.96] tracking-[-.034em] md:text-[clamp(3.25rem,8.3vw,12rem)]">SLAB // E1</h1>
          <p className="mt-5 max-w-[29ch] text-[clamp(1rem,1.6vw,1.45rem)] leading-[1.28] font-medium md:mt-7 md:max-w-none md:pr-3 lg:whitespace-nowrap">
            A quiet computer for developers who hate notifications.
          </p>
        </div>

        <figure ref={figure} className="relative min-w-0 md:-ml-[3%] md:-mr-[1%]">
          <DeviceStage illustration={<DeviceIllustration />} screen={screen} ready={ready} focusTerminal={terminal.focus} api={stage} reduced={reduced} onLive={setLive} />
          <figcaption className="mt-3 flex items-center justify-end gap-2.5 text-right font-mono text-sm uppercase text-muted md:mt-1">
            <span aria-hidden="true" className="h-px w-6 bg-muted" />
            <span className="bg-paper">Fig. 01 / {ready ? 'Terminal' : 'Device study'}</span>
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
          <button type="button" onClick={scrollToBoot} className="min-h-11 bg-paper px-1 text-right uppercase underline-offset-4 hover:underline">Scroll to boot ↓</button>
        ) : (
          <a className="inline-flex min-h-11 items-center bg-paper px-1 text-right uppercase underline-offset-4 hover:underline" href="#manifesto">Manifesto ↓</a>
        )}
      </div>
      </section>
      <Editorial />
    </main>
  )
}
