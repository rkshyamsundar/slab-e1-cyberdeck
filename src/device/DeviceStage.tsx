import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent, type ReactNode, type RefObject } from 'react'
import { posterPose, type Pose } from './pose'
import type { ScreenContent } from '../terminal'
import type { Anchors, Framing } from './scene'
const controls = [
  { name: 'tilt', min: -65, max: 18, step: 1 },
  { name: 'yaw', min: -45, max: 55, step: 1 },
  { name: 'roll', min: -45, max: 45, step: 1 },
  { name: 'zoom', min: .75, max: 1.12, step: .01 },
] as const

export type StageControls = {
  lift: (progress: number) => void
  pulse: (code: string) => void
  settle: (progress: number) => void
  setKey: (code: string, down: boolean) => void
  releaseAll: () => void
  wave: () => void
}
const clamp = (value: number, limit: number) => Math.max(-limit, Math.min(limit, value))

export default function DeviceStage({ illustration, screen, ready, focusTerminal, api, reduced, onLive, onAnchors, posterRef }: {
  illustration: ReactNode
  screen: ScreenContent
  ready: boolean
  focusTerminal: () => void
  api: RefObject<StageControls | null>
  reduced: boolean
  onLive: (live: boolean) => void
  onAnchors?: (anchors: Anchors) => void
  posterRef: RefObject<HTMLDivElement | null>
}) {
  const stage = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const poseRef = useRef(posterPose)
  const progress = useRef(reduced ? 1 : 0)
  const entry = useRef(1)
  const invalidateRef = useRef<() => void>(() => {})
  const viewRef = useRef<Awaited<ReturnType<typeof import('./scene')['createDeviceScene']>> | undefined>(undefined)
  const latest = useRef(screen)
  const drag = useRef({ x: 0, y: 0, held: false })
  const pointer = useRef<{ id: number; x: number; y: number; moved: boolean } | null>(null)
  const suppressClick = useRef(false)
  const wake = useRef<() => void>(() => {})
  const anchorsRef = useRef(onAnchors)
  anchorsRef.current = onAnchors
  const reducedRef = useRef(reduced)
  reducedRef.current = reduced
  const lastAnchors = useRef('')
  const [pose, setPose] = useState(posterPose)
  const [status, setStatus] = useState<'pending' | 'live' | 'fallback'>('pending')
  const [backend, setBackend] = useState('')
  const [imageFailed, setImageFailed] = useState(false)
  const [dev, setDev] = useState(false)
  const stat = useRef<HTMLOutputElement>(null)
  const showPose = new URLSearchParams(window.location.search).has('pose')
  const base = import.meta.env.BASE_URL

  useEffect(() => { onLive(status === 'live') }, [status, onLive])

  useLayoutEffect(() => {
    api.current = {
      lift(next) {
        progress.current = next
        if (next < .99) {
          drag.current = { x: 0, y: 0, held: false }
          pointer.current = null
        }
        invalidateRef.current()
      },
      pulse(code) {
        viewRef.current?.pulse(code, performance.now())
        invalidateRef.current()
      },
      settle(next) {
        entry.current = next
        invalidateRef.current()
      },
      setKey(code, down) {
        viewRef.current?.setKey(code, down)
        invalidateRef.current()
      },
      releaseAll() {
        viewRef.current?.releaseAll()
        invalidateRef.current()
      },
      wave() {
        viewRef.current?.wave(performance.now())
        invalidateRef.current()
      },
    }
    return () => { api.current = null }
  }, [api])

  useEffect(() => {
    latest.current = screen
    wake.current()
  }, [screen])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.repeat || event.code !== 'KeyD' || event.ctrlKey || event.altKey || event.metaKey) return
      if (event.composedPath().some(node => node instanceof HTMLElement &&
        (node.matches('input, textarea, select, [role="textbox"]') || node.isContentEditable))) return
      setDev(value => !value)
      wake.current()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  useEffect(() => {
    const wrapper = stage.current!
    const surface = canvas.current!
    const aborter = new AbortController()
    let frame = 0
    let startFrame = 0
    let started = false
    let visible = false
    let failed = false
    let live = false
    let width = 0
    let height = 0
    let startDeadline = 0
    let idleTimer = 0
    let lastFrame = 0
    let lastMetrics = 0

    function fail(error?: unknown) {
      if (failed || aborter.signal.aborted) return
      failed = true
      if (error) console.warn('[SLAB] Using the static device illustration.', error)
      setStatus('fallback')
      setBackend('Static illustration')
      aborter.abort()
      cancelAnimationFrame(frame)
      clearTimeout(startDeadline)
    }

    function invalidate() {
      if (!viewRef.current || failed || !visible || document.hidden || frame) return
      frame = requestAnimationFrame(at => {
        frame = 0
        if (!viewRef.current || failed || !visible || document.hidden) return
        const nextWidth = wrapper.clientWidth
        const nextHeight = wrapper.clientHeight
        if (!nextWidth || !nextHeight) return
        try {
          const view = viewRef.current
          if (width !== nextWidth || height !== nextHeight) {
            width = nextWidth
            height = nextHeight
            view.resize(width, height)
          }
          const offset = drag.current
          if (!offset.held) {
            const damping = Math.exp(-Math.min(at - lastFrame, 48) / 68)
            offset.x = Math.abs(offset.x) < .08 ? 0 : offset.x * damping
            offset.y = Math.abs(offset.y) < .08 ? 0 : offset.y * damping
          }
          const boxEl = posterRef.current
          let targets: Framing | undefined
          if (window.innerWidth >= 768 && boxEl) {
            const bx = boxEl.offsetLeft, by = boxEl.offsetTop, bw = boxEl.offsetWidth, bh = boxEl.offsetHeight
            const canvasRect = surface.getBoundingClientRect()
            const section = wrapper.closest('section')
            const navRect = section?.querySelector<HTMLElement>('[data-nav-row]')?.getBoundingClientRect()
            const dockRect = section?.querySelector<HTMLElement>('[data-terminal-dock]')?.getBoundingClientRect()
            const navBottom = navRect ? navRect.bottom - canvasRect.top : nextHeight * .18
            const dockTop = dockRect ? dockRect.top - canvasRect.top : nextHeight - (112 + .01 * nextHeight) - 46
            const poster: Framing['poster'] = [bx + .046 * bw, by + .02 * bh, .908 * bw, .915 * bh]
            targets = {
              poster,
              terminal: reducedRef.current ? poster : [0, navBottom + 24, nextWidth, Math.max(1, dockTop - navBottom - 48)],
            }
          }
          view.present(poseRef.current, progress.current, offset.x, offset.y, entry.current, targets)
          view.screen(latest.current)
          const movingKeys = view.render(at)
          if (anchorsRef.current) {
            let next = view.anchors()
            const boxRect = boxEl?.getBoundingClientRect()
            const canvasRect = surface.getBoundingClientRect()
            if (boxRect?.width && boxRect.height && canvasRect.width && canvasRect.height) {
              const mapped = {} as Anchors
              for (const id of Object.keys(next) as (keyof Anchors)[]) {
                const [ax, ay] = next[id]
                mapped[id] = [
                  Math.round(((canvasRect.left + ax * canvasRect.width - boxRect.left) / boxRect.width) * 1000) / 1000,
                  Math.round(((canvasRect.top + ay * canvasRect.height - boxRect.top) / boxRect.height) * 1000) / 1000,
                ]
              }
              next = mapped
            }
            const key = JSON.stringify(next)
            if (key !== lastAnchors.current) {
              lastAnchors.current = key
              anchorsRef.current(next)
            }
          }
          if (stat.current && (at - lastMetrics > 140 || !stat.current.textContent)) {
            const { draws, triangles } = view.info()
            const fps = lastFrame && at - lastFrame < 150 ? Math.round(1000 / Math.max(1, at - lastFrame)) : 0
            stat.current.textContent = `${fps} FPS · ${draws} draws · ${triangles} tris`
            lastMetrics = at
            clearTimeout(idleTimer)
            idleTimer = window.setTimeout(() => {
              if (stat.current) stat.current.textContent = `0 FPS (idle) · ${draws} draws · ${triangles} tris`
            }, 220)
          }
          lastFrame = at
          if (!live) {
            live = true
            setStatus('live')
          }
          if (movingKeys || entry.current < 1 || !offset.held && (offset.x || offset.y)) invalidate()
        } catch (error) {
          fail(error)
        }
      })
    }

    const resize = new ResizeObserver(invalidate)
    resize.observe(wrapper)
    const intersection = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      invalidate()
    })
    intersection.observe(wrapper)
    document.addEventListener('visibilitychange', invalidate)
    wake.current = invalidate
    invalidateRef.current = invalidate
    async function start() {
      if (started || aborter.signal.aborted) return
      started = true
      clearTimeout(startTimer)
      if (new URLSearchParams(window.location.search).has('static')) {
        fail()
        return
      }
      startDeadline = window.setTimeout(() => fail(new Error('3D initialization timed out.')), 15000)
      try {
        const { createDeviceScene } = await import('./scene')
        if (aborter.signal.aborted) return
        viewRef.current = await createDeviceScene(surface, {
          signal: aborter.signal,
          forceWebGL: new URLSearchParams(window.location.search).has('webgl'),
          onLost: () => fail(),
        })
        if (aborter.signal.aborted) return
        clearTimeout(startDeadline)
        setBackend(viewRef.current.backend)
        invalidate()
      } catch (error) {
        fail(error)
      }
    }
    // Give the HTML poster a paint before downloading Three.js and the GLB.
    const first = requestAnimationFrame(() => { startFrame = requestAnimationFrame(start) })
    const startTimer = window.setTimeout(start, 500)

    return () => {
      cancelAnimationFrame(first)
      cancelAnimationFrame(startFrame)
      clearTimeout(startTimer)
      clearTimeout(startDeadline)
      clearTimeout(idleTimer)
      cancelAnimationFrame(frame)
      aborter.abort()
      viewRef.current?.dispose()
      viewRef.current = undefined
      invalidateRef.current = () => {}
      resize.disconnect()
      intersection.disconnect()
      document.removeEventListener('visibilitychange', invalidate)
      wake.current = () => {}
    }
  }, [api])

  function changePose(next: Pose) {
    poseRef.current = next
    setPose(next)
    wake.current()
  }

  function dragStart(event: PointerEvent<HTMLButtonElement>) {
    suppressClick.current = false
    if (!ready || reduced || status !== 'live' || event.button !== 0 || !event.isPrimary) return
    pointer.current = { id: event.pointerId, x: event.clientX, y: event.clientY, moved: false }
  }

  function dragMove(event: PointerEvent<HTMLButtonElement>) {
    const start = pointer.current
    if (!start || start.id !== event.pointerId) return
    const dx = event.clientX - start.x
    const dy = event.clientY - start.y
    if (!start.moved) {
      if (Math.abs(dx) < 7) return
      if (event.pointerType === 'touch' && Math.abs(dx) < Math.abs(dy)) return
      start.moved = true
      drag.current.held = true
      suppressClick.current = true
      event.currentTarget.setPointerCapture(event.pointerId)
    }
    drag.current.x = clamp(dx * .16, 15)
    drag.current.y = event.pointerType === 'touch' ? 0 : clamp(-dy * .12, 9)
    wake.current()
  }

  function dragEnd() {
    pointer.current = null
    drag.current.held = false
    wake.current()
  }

  return (
    <>
      <div ref={stage} className="pointer-events-none relative md:absolute md:inset-0">
        <canvas
          ref={canvas}
          aria-hidden={status !== 'live'}
          role="img"
          aria-label="SLAB E1 model with an e-paper display, keyboard, and side ports"
          className={`pointer-events-none absolute inset-0 block size-full ${status !== 'live' ? 'invisible' : ''}`}
        />
        <div ref={posterRef} className="relative aspect-[816/600] md:absolute md:top-[18%] md:left-[46%] md:w-[min(48vw,98svh)]" data-device-status={status} data-device-backend={backend || undefined}>
          {status !== 'live' && <div className="absolute inset-0">
            {status === 'fallback' && !imageFailed ? (
              <picture>
                <source media="(max-width: 767px)" srcSet={`${base}images/fallback-mobile.webp`} />
                <img className="size-full object-contain" src={`${base}images/fallback-desktop.webp`} onError={() => setImageFailed(true)} alt="SLAB E1 concept, rendered from the device model" />
              </picture>
            ) : illustration}
          </div>}
          {ready && <button type="button" aria-label="Focus the SLAB terminal" className="pointer-events-auto absolute inset-x-[10%] inset-y-[6%] touch-pan-y cursor-pointer focus-visible:outline-accent" onPointerDown={dragStart} onPointerMove={dragMove} onPointerUp={dragEnd} onPointerLeave={() => { if (!pointer.current?.moved) dragEnd() }} onPointerCancel={dragEnd} onLostPointerCapture={dragEnd} onClick={event => {
            if (event.detail === 0 || !suppressClick.current) focusTerminal()
            suppressClick.current = false
          }} />}
          {dev && <div className="pointer-events-none absolute top-0 right-0 grid gap-1 border border-ink bg-paper p-2 font-mono text-sm">
            <strong>{backend || '3D pending'}</strong>
            <output ref={stat} aria-live="off">{status !== 'live' ? 'No active render' : ''}</output>
          </div>}
        </div>
      </div>
      {ready && <button type="button" aria-label="Toggle developer statistics" aria-pressed={dev} onClick={() => { setDev(!dev); wake.current() }} className="pointer-events-auto absolute bottom-0 left-0 z-10 min-h-11 min-w-11 cursor-pointer border border-ink px-2 font-mono text-sm hover:bg-ink hover:text-paper md:bottom-[3.4%] md:left-[var(--hero-x)]">DEV</button>}
      {showPose && (
        <fieldset className="pointer-events-auto relative z-10 mt-3 border border-ink bg-paper px-3 pb-3 font-mono text-sm">
          <legend className="px-1 uppercase">Poster pose</legend>
          <div className="grid grid-cols-2 gap-x-4 sm:grid-cols-4">
            {controls.map(({ name, min, max, step }) => (
              <label key={name} className="grid min-w-0 gap-1 pt-2 capitalize">
                {name} {pose[name]}{name === 'zoom' ? '×' : '°'}
                <input type="range" min={min} max={max} step={step} value={pose[name]} className="h-11 w-full min-w-0 accent-ink" onChange={e => changePose({ ...pose, [name]: e.currentTarget.valueAsNumber })} />
              </label>
            ))}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <output className="text-muted">{status === 'live' ? backend : status === 'fallback' ? '3D unavailable' : 'Preparing 3D'}</output>
            <button type="button" onClick={() => changePose(posterPose)} className="min-h-11 border border-ink px-3 uppercase hover:bg-ink hover:text-paper">Reset pose</button>
          </div>
        </fieldset>
      )}
    </>
  )
}
