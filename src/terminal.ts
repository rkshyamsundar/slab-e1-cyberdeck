export const specs = [
  ['Display', '5.7-inch e-paper'],
  ['Processor', 'Quad-core ARM'],
  ['Memory', '1 GB RAM'],
  ['Storage', '16 GB'],
  ['Battery', '3000 mAh'],
  ['Connectivity', 'USB-C ×2, USB-A'],
  ['Audio', '3.5 mm audio'],
  ['Power', 'Physical power switch'],
] as const

export const commands = ['help', 'ls', 'cat', 'specs', 'theme', 'about', 'sound', 'waitlist', 'clear']
const files: Record<string, string> = {
  'readme.txt': 'SLAB // E1 is a pocket e-ink Linux cyberdeck concept.',
  'manifesto.txt': 'No notifications. No feeds. A cursor.',
  'notes.txt': 'A quiet computer for developers who hate notifications.',
}

export const boot = ['SLAB // E1', 'POCKET LINUX · CONCEPT HARDWARE', '', 'system ready — type help']
export type TerminalState = { lines: string[]; theme: 'paper' | 'glow'; sound: boolean }
export const initialTerminal: TerminalState = { lines: boot, theme: 'paper', sound: false }

export function runCommand(state: TerminalState, raw: string) {
  const input = raw.trim()
  const [command = '', ...args] = input.toLowerCase().split(/\s+/)
  const arg = args.join(' ')
  let result: string[] = []
  let next = state
  let goToWaitlist = false
  switch (command) {
    case '': return { next, result, goToWaitlist }
    case 'help':
      result = ['help · ls · cat <file> · specs · about', 'theme [paper|glow] · sound [on|off]', 'waitlist · clear', '↑ / ↓ history · Tab complete · Esc exit']
      break
    case 'ls': result = Object.keys(files); break
    case 'cat': result = [Object.hasOwn(files, arg) ? files[arg] : arg ? `No such file: ${arg}. Try ls.` : 'Usage: cat <file>']; break
    case 'specs': result = ['Concept specifications', ...specs.map(([label, value]) => `${label}: ${value}`)]; break
    case 'about': result = [files['readme.txt'], files['manifesto.txt']]; break
    case 'theme':
      if (arg === 'paper' || arg === 'glow') next = { ...state, theme: arg }
      result = [arg && arg !== 'paper' && arg !== 'glow' ? 'Usage: theme [paper|glow]' : `Theme: ${next.theme}.`]
      break
    case 'sound':
      if (arg === 'on' || arg === 'off') next = { ...state, sound: arg === 'on' }
      result = [arg && arg !== 'on' && arg !== 'off' ? 'Usage: sound [on|off]' : `Sound: ${next.sound ? 'on' : 'off'}.`]
      break
    case 'waitlist':
      result = ['Opening the demo waitlist. Nothing is sent or saved.']
      goToWaitlist = true
      break
    case 'clear': return { next: { ...state, lines: [] }, result: ['Terminal cleared.'], goToWaitlist }
    default: result = [`Unknown command: ${command}. Type help.`]
  }
  return { next: { ...next, lines: [...state.lines, `$ ${input}`, ...result].slice(-100) }, result, goToWaitlist }
}

export function complete(input: string) {
  const [head, tail = ''] = input.trimStart().toLowerCase().split(' ')
  const options = head === 'cat' ? Object.keys(files) : head === 'theme' ? ['paper', 'glow'] : head === 'sound' ? ['on', 'off'] : null
  const prefix = options ? tail : head
  const matches = (options ?? commands).filter(option => option.startsWith(prefix))
  if (matches.length !== 1) return { value: input, matches }
  const suffix = !options && ['cat', 'theme', 'sound'].includes(matches[0]) ? ' ' : ''
  return { value: options ? `${head} ${matches[0]}` : matches[0] + suffix, matches }
}

export function mobileCode(text: string) {
  if (/^[a-z]$/i.test(text)) return `Key${text.toUpperCase()}`
  if (/^\d$/.test(text)) return `Digit${text}`
  return ({ ' ': 'Space', '.': 'Period', ',': 'Comma', '-': 'Minus', '=': 'Equal', '[': 'BracketLeft', ']': 'BracketRight', ';': 'Semicolon' } as Record<string, string>)[text]
}

export type ScreenContent = { mode: 'blank' | 'refresh' | 'terminal'; terminal: TerminalState; draft: string }
