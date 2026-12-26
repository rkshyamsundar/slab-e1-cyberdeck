import { useEffect, useRef, useState, type KeyboardEvent, type RefObject } from 'react'
import type { StageControls } from './device/DeviceStage'
import { complete, initialTerminal, mobileCode, runCommand } from './terminal'

export function useTerminal(ready: boolean, api: RefObject<StageControls | null>) {
  const [terminal, setTerminal] = useState(initialTerminal)
  const [draft, setDraft] = useState('')
  const [announcement, setAnnouncement] = useState({ text: '', index: 0 })
  const input = useRef<HTMLInputElement>(null)
  const history = useRef<string[]>([])
  const historyIndex = useRef(0)
  const historyDraft = useRef('')
  const physicalKey = useRef(0)
  const audio = useRef<AudioContext | null>(null)

  function announce(text: string) {
    setAnnouncement(item => ({ text, index: item.index + 1 }))
  }

  function audioContext() {
    try {
      const Audio = window.AudioContext
      if (!Audio) return null
      const context = audio.current ??= new Audio()
      if (context.state === 'suspended') void context.resume().catch(() => {})
      return context
    } catch { return null }
  }

  function press(code: string | undefined) {
    if (code) api.current?.pulse(code)
    if (!terminal.sound) return
    const context = audioContext()
    if (!context || context.state !== 'running') return
    const time = context.currentTime
    const wave = context.createOscillator()
    const gain = context.createGain()
    wave.type = 'triangle'
    wave.frequency.setValueAtTime(215 + Math.random() * 100, time)
    wave.frequency.exponentialRampToValueAtTime(95, time + .035)
    gain.gain.setValueAtTime(.1 + Math.random() * .04, time)
    gain.gain.exponentialRampToValueAtTime(.001, time + .045)
    wave.connect(gain).connect(context.destination)
    wave.start(time)
    wave.stop(time + .05)
  }

  useEffect(() => {
    if (!ready) return
    const keydown = (event: globalThis.KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey || event.isComposing || event.code === 'Unidentified') return
      const target = event.target
      if (target instanceof HTMLElement && target !== input.current &&
          (target.matches('input, textarea, select, button, [role="textbox"]') || target.isContentEditable)) return
      if (event.key.length > 1 && !['Backspace', 'Enter', 'Tab', 'Shift', 'Escape', 'CapsLock', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.key)) return
      if (!event.code) return
      physicalKey.current = performance.now()
      if (event.code !== 'KeyD' || target === input.current) press(event.code)
    }
    window.addEventListener('keydown', keydown, true)
    return () => window.removeEventListener('keydown', keydown, true)
  }, [ready, terminal.sound])

  useEffect(() => () => {
    if (audio.current) void audio.current.close().catch(() => {})
    audio.current = null
  }, [])

  function focus() { input.current?.focus({ preventScroll: true }) }

  function execute(value: string, remember = true) {
    const command = value.trim()
    if (!command) return
    if (remember) {
      if (history.current.at(-1) !== command) history.current = [...history.current, command].slice(-60)
      historyIndex.current = history.current.length
      historyDraft.current = ''
      setDraft('')
    }
    const { next, result, goToWaitlist } = runCommand(terminal, command)
    if (next.sound && !terminal.sound) audioContext()
    setTerminal(next)
    announce(result.join('\n'))
    if (goToWaitlist) document.getElementById('waitlist-email')?.focus()
    else focus()
  }

  function key(event: KeyboardEvent<HTMLInputElement>) {
    if (event.nativeEvent.isComposing) return
    if (event.key === 'Escape') {
      event.preventDefault()
      event.currentTarget.blur()
    } else if (event.key === 'Enter') {
      event.preventDefault()
      execute(draft)
    } else if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
      if (!history.current.length) return
      event.preventDefault()
      if (historyIndex.current === history.current.length) historyDraft.current = draft
      historyIndex.current = Math.min(history.current.length, Math.max(0, historyIndex.current + (event.key === 'ArrowUp' ? -1 : 1)))
      setDraft(history.current[historyIndex.current] ?? historyDraft.current)
    } else if (event.key === 'Tab' && draft.trim() && !event.shiftKey) {
      const next = complete(draft)
      if (next.value !== draft) {
        event.preventDefault()
        setDraft(next.value)
      } else if (next.matches.length > 1) announce(`Matches: ${next.matches.join(', ')}.`)
    }
  }

  return {
    terminal, draft, input, announcement, focus, execute, key,
    change(value: string, event: Event) {
      const native = event as InputEvent
      if (performance.now() - physicalKey.current > 90 && !native.isComposing) {
        if (value.length < draft.length) press('Backspace')
        else if (native.data?.length === 1 || value.length === draft.length + 1) press(mobileCode(native.data ?? value.at(-1) ?? ''))
      }
      historyIndex.current = history.current.length
      setDraft(value)
    },
  }
}

export default function TerminalDock({ model, fallback }: { model: ReturnType<typeof useTerminal>; fallback: boolean }) {
  const [textView, setTextView] = useState(false)
  const [focused, setFocused] = useState(false)
  const output = useRef<HTMLPreElement>(null)
  const expanded = textView || fallback
  const { terminal, draft, execute, announcement, input, focus, change, key } = model
  const shortcuts = ['help', 'ls', 'specs', `theme ${terminal.theme === 'paper' ? 'glow' : 'paper'}`]

  useEffect(() => { if (output.current) output.current.scrollTop = output.current.scrollHeight }, [terminal.lines, expanded])

  return (
    <section aria-label="SLAB terminal" className="relative border border-ink bg-paper">
      {expanded && (
        <pre id="terminal-transcript" ref={output} tabIndex={0} aria-label="Terminal transcript" data-lenis-prevent className="max-h-28 overflow-auto overscroll-contain border-b border-ink px-3 py-2 font-mono text-sm leading-snug whitespace-pre-wrap break-words">
          {terminal.lines.join('\n') || 'Terminal cleared.'}
        </pre>
      )}
      <form onSubmit={event => { event.preventDefault(); execute(draft) }} className={expanded ? 'flex min-h-11 items-center gap-2 border-b border-ink px-3' : ''}>
        {expanded && <span aria-hidden="true" className="font-mono font-medium">$</span>}
        <input ref={input} value={draft} onChange={event => change(event.currentTarget.value, event.nativeEvent)} onKeyDown={key} onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
          aria-label="Terminal command" autoCapitalize="off" autoComplete="off" autoCorrect="off" spellCheck={false} enterKeyHint="send" maxLength={160}
          className={expanded ? 'min-h-11 min-w-0 flex-1 font-mono text-base' : 'pointer-events-none absolute bottom-0 left-0 h-11 w-28 text-base opacity-0'} />
        {expanded && <button className="min-h-11 shrink-0 px-1 font-mono text-sm uppercase underline hover:no-underline">Run ↵</button>}
      </form>
      <div className="flex flex-wrap items-center gap-px bg-ink font-mono text-sm">
        {!expanded && <button type="button" onClick={focus} className={`min-h-11 grow px-2 ${focused ? 'bg-ink text-paper outline-2 -outline-offset-2 outline-paper' : 'bg-paper hover:bg-ink hover:text-paper'}`}>{focused ? 'Typing ▪' : 'Type ▸'}</button>}
        {shortcuts.map(command => <button key={command} type="button" onClick={() => execute(command)} className="min-h-11 grow bg-paper px-2 hover:bg-ink hover:text-paper">{command}</button>)}
        <button type="button" aria-pressed={terminal.sound} onClick={() => execute(`sound ${terminal.sound ? 'off' : 'on'}`, false)} className="min-h-11 grow bg-paper px-2 hover:bg-ink hover:text-paper">Sound {terminal.sound ? 'on' : 'off'}</button>
        {!fallback && <button type="button" aria-expanded={expanded} aria-controls={expanded ? 'terminal-transcript' : undefined} onClick={() => setTextView(!textView)} className="min-h-11 grow bg-paper px-2 hover:bg-ink hover:text-paper">Text view</button>}
      </div>
      <div className="sr-only" aria-live="polite" aria-atomic="true"><span key={announcement.index}>{announcement.text}</span></div>
    </section>
  )
}
