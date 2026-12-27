import { Fragment, useRef, useState, type FormEvent } from 'react'
import { specTitle, specs } from './specs'
import Stamp from './Stamp'

const statement = ['No notifications.', 'No feeds.', 'A cursor.']
const rail = 'flex items-center justify-between gap-4 border-y border-current py-3 font-mono text-sm uppercase tracking-[.07em]'
const title = 'font-display text-[clamp(3rem,9vw,9rem)] leading-[.98] tracking-[-.025em] uppercase'

function makeToken() {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  const bytes = new Uint8Array(6)
  if (globalThis.crypto?.getRandomValues) crypto.getRandomValues(bytes)
  else for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256)
  return `DEMO-${Array.from(bytes, byte => alphabet[byte % alphabet.length]).join('')}`
}

export default function Editorial() {
  const [email, setEmail] = useState('')
  const [slip, setSlip] = useState<{ token: string; email: string; issued: string } | null>(null)
  const [copied, setCopied] = useState<'idle' | 'done' | 'failed'>('idle')
  const emailInput = useRef<HTMLInputElement>(null)

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!event.currentTarget.reportValidity()) return
    setSlip({ token: makeToken(), email: email.trim(), issued: new Date().toISOString().slice(0, 10) })
    setCopied('idle')
    setEmail('')
  }

  async function copy() {
    if (!slip) return
    try {
      await navigator.clipboard.writeText(slip.token)
      setCopied('done')
    } catch {
      setCopied('failed')
    }
  }

  function reset() {
    setSlip(null)
    setCopied('idle')
    window.setTimeout(() => emailInput.current?.focus(), 0)
  }

  return (
    <>
      <section id="manifesto" aria-labelledby="manifesto-title" className="relative bg-ink px-[7%] py-11 text-paper md:px-[5.1%] md:py-16">
        <Stamp className="right-[7%] bottom-4 md:right-[5.1%] md:bottom-6">NO-IRQ</Stamp>
        <div className={rail}><p>02 / Manifesto</p><p>SLAB / E1</p></div>
        <div className="grid items-end gap-10 py-16 md:grid-cols-[1fr_minmax(14rem,24%)] md:py-24">
          <h2 id="manifesto-title" className={`${title} text-[clamp(2.35rem,7.75vw,8.5rem)]`}>
            {statement.map(line => (
              <span key={line} className="block overflow-hidden pb-[.09em]">
                <span data-manifesto-line className="block">
                  {line.split(' ').map((word, index, words) => <Fragment key={word}><span data-manifesto-word className="inline-block">{word}</span>{index < words.length - 1 ? ' ' : ''}</Fragment>)}
                </span>
              </span>
            ))}
          </h2>
          <p className="max-w-[25ch] border-t border-paper pt-4 text-lg leading-snug md:mb-2 md:text-xl">A pocket computer for the things you sit down to do on purpose.</p>
        </div>
      </section>

      <section id="specifications" aria-labelledby="specs-title" className="relative px-[7%] py-11 md:px-[5.1%] md:py-16">
        <Stamp className="bottom-4 left-[7%] md:bottom-6 md:left-[5.1%]">TOLERANCE ±0.05MM</Stamp>
        <div className={rail}><p>03 / Hardware</p><p>Concept</p></div>
        <div className="grid gap-10 py-14 md:grid-cols-[minmax(0,.9fr)_minmax(0,1fr)] md:py-20">
          <h2 id="specs-title" className="font-display text-[clamp(2.45rem,5.4vw,6rem)] leading-[1.02] tracking-[-.02em] uppercase">
            {specTitle.split(' ').map((word, index) => <Fragment key={word}>{index > 0 && <br />}{word}</Fragment>)}
          </h2>
          <div>
            <div data-spec-rule className="h-px origin-left bg-ink" />
            <table className="w-full table-fixed text-left">
              <caption className="sr-only">SLAB E1 {specTitle.toLowerCase()}</caption>
              <tbody>
                {specs.map(([label, value]) => (
                  <Fragment key={label}>
                    <tr data-spec-row className="group hover:bg-accent">
                      <th scope="row" className="w-[41%] py-4 pr-2 font-mono text-sm font-normal uppercase text-muted group-hover:text-ink">{label}</th>
                      <td className="py-4 text-base font-medium md:text-lg group-hover:text-ink">{value}</td>
                    </tr>
                    <tr aria-hidden="true" className="h-px">
                      <td colSpan={2} className="p-0"><div data-spec-rule className="h-px origin-left bg-ink/35" /></td>
                    </tr>
                  </Fragment>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <footer id="waitlist" aria-labelledby="waitlist-title" className="border-t border-ink px-[7%] pt-9 pb-6 md:px-[5.1%] md:pt-12">
        <div className={rail}><p>04 / Waitlist demo</p><a className="inline-flex min-h-11 items-center underline-offset-4 decoration-accent hover:underline" href="#poster">Back to top ↑</a></div>
        <div className="grid gap-6 py-12 md:grid-cols-2 md:py-16">
          <h2 id="waitlist-title" className="font-display text-[clamp(2.3rem,4.4vw,4.5rem)] leading-none uppercase">Try the waitlist</h2>
          {slip ? (
            <div data-demo-slip className="min-w-0">
              <p className="sr-only" role="status">Demo slip issued. Token {slip.token}. Nothing was sent or saved.</p>
              <div className="relative border border-ink bg-paper">
                <div className="flex items-center justify-between gap-4 px-4 py-3 font-mono text-xs uppercase tracking-[.07em]">
                  <span className="flex items-center gap-2"><span aria-hidden="true" className="inline-block size-2 bg-accent" />Waitlist demo slip</span>
                  <span>No. 01</span>
                </div>
                <div aria-hidden="true" className="relative h-4">
                  <div className="absolute inset-x-0 top-1/2 border-t border-dashed border-ink" />
                  <span className="absolute top-1/2 left-0 size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border border-ink bg-paper" />
                  <span className="absolute top-1/2 right-0 size-4 translate-x-1/2 -translate-y-1/2 rounded-full border border-ink bg-paper" />
                </div>
                <div className="grid gap-4 px-4 py-5 sm:grid-cols-[minmax(0,1fr)_minmax(0,42%)] sm:items-end">
                  <div>
                    <p className="font-mono text-xs uppercase tracking-[.07em] text-muted">Demo token</p>
                    <output data-demo-token className="mt-1 block font-mono text-[clamp(1.5rem,4vw,2.25rem)] leading-none font-medium tracking-[.04em] select-all">{slip.token}</output>
                  </div>
                  <div className="min-w-0 font-mono text-xs uppercase tracking-[.06em] text-muted sm:text-right">
                    <p className="break-all text-sm tracking-normal normal-case text-ink">{slip.email}</p>
                    <p className="mt-1">Issued {slip.issued}</p>
                  </div>
                </div>
                <div aria-hidden="true" className="barcode mx-4 h-7" />
                <div className="flex flex-wrap items-center justify-between gap-3 px-4 pt-4 pb-4">
                  <p className="text-sm text-muted">Demo only. Nothing was sent or saved.</p>
                  <div className="flex flex-wrap items-center gap-2">
                    <button type="button" onClick={copy} className="min-h-11 cursor-pointer border border-ink px-3 font-mono text-sm uppercase hover:bg-ink hover:text-paper">{copied === 'done' ? 'Copied ✓' : 'Copy token'}</button>
                    <button type="button" onClick={reset} className="min-h-11 cursor-pointer px-2 font-mono text-sm uppercase underline underline-offset-4 hover:no-underline">Another email</button>
                  </div>
                </div>
              </div>
              <p className="mt-2 min-h-6 text-sm text-muted" aria-live="polite">{copied === 'done' ? 'Token copied.' : copied === 'failed' ? 'Copy blocked by this browser. Select the token to copy.' : ''}</p>
            </div>
          ) : (
            <form onSubmit={submit} className="min-w-0">
              <label htmlFor="waitlist-email" className="mb-2 block font-mono text-sm uppercase">Email address</label>
              <div className="flex flex-wrap gap-2">
                <input ref={emailInput} autoComplete="email" required id="waitlist-email" type="email" aria-describedby="waitlist-note" value={email} onChange={event => setEmail(event.currentTarget.value)} placeholder="you@example.com" className="min-h-12 min-w-0 flex-1 border border-ink bg-paper px-3 text-base placeholder:text-muted" />
                <button type="submit" className="btn-offset min-h-12 cursor-pointer border border-ink bg-accent px-4 font-mono text-sm uppercase text-ink">Join demo →</button>
              </div>
              <p id="waitlist-note" className="mt-3 text-sm text-muted">Demo only. Your email is not sent or stored.</p>
              <p role="status" className="mt-2 min-h-6 text-sm font-medium" />
            </form>
          )}
        </div>
        <p aria-label="SLAB E1" className="overflow-hidden whitespace-nowrap border-t border-ink pt-5 font-display text-[clamp(3rem,19.7vw,23rem)] leading-[.94] tracking-[-.034em]">
          <span data-footer-wordmark className="block pb-[.06em]">SLAB // E1</span>
        </p>
      </footer>
    </>
  )
}
