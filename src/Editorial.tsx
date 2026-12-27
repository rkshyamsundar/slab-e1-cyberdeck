import { Fragment, useState, type FormEvent } from 'react'
import { specs } from './terminal'

const statement = ['No notifications.', 'No feeds.', 'A cursor.']
const rail = 'flex items-center justify-between gap-4 border-y border-current py-3 font-mono text-sm uppercase tracking-[.07em]'
const title = 'font-display text-[clamp(3rem,9vw,9rem)] leading-[.98] tracking-[-.025em] uppercase'

export default function Editorial() {
  const [email, setEmail] = useState('')
  const [submitted, setSubmitted] = useState(false)

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!event.currentTarget.reportValidity()) return
    setSubmitted(true)
    setEmail('')
  }

  return (
    <>
      <section id="manifesto" aria-labelledby="manifesto-title" className="bg-ink px-[7%] py-11 text-paper md:px-[5.1%] md:py-16">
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

      <section id="specifications" aria-labelledby="specs-title" className="px-[7%] py-11 md:px-[5.1%] md:py-16">
        <div className={rail}><p>03 / Hardware</p><p>Concept</p></div>
        <div className="grid gap-10 py-14 md:grid-cols-[minmax(0,.9fr)_minmax(0,1fr)] md:py-20">
          <h2 id="specs-title" className="font-display text-[clamp(2.45rem,5.4vw,6rem)] leading-[1.02] tracking-[-.02em] uppercase">Concept<br />specifications</h2>
          <div>
            <div data-spec-rule className="h-px origin-left bg-ink" />
            <table className="w-full table-fixed text-left">
              <caption className="sr-only">SLAB E1 concept specifications</caption>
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
          <form onSubmit={submit} className="min-w-0">
            <label htmlFor="waitlist-email" className="mb-2 block font-mono text-sm uppercase">Email address</label>
            <div className="flex flex-wrap gap-2">
              <input autoComplete="email" required id="waitlist-email" type="email" aria-describedby="waitlist-note" value={email} onChange={event => { setEmail(event.currentTarget.value); setSubmitted(false) }} placeholder="you@example.com" className="min-h-12 min-w-0 flex-1 border border-ink bg-paper px-3 text-base placeholder:text-muted" />
              <button type="submit" className="min-h-12 border border-ink bg-accent px-4 font-mono text-sm uppercase text-ink shadow-[4px_4px_0_#111111] transition-[translate,box-shadow] hover:translate-0.5 hover:shadow-[2px_2px_0_#111111]">Join demo →</button>
            </div>
            <p id="waitlist-note" className="mt-3 text-sm text-muted">Demo only. Your email is not sent or stored.</p>
            <p role="status" className="mt-2 min-h-6 text-sm font-medium">{submitted ? 'Demo complete. Nothing was sent or saved.' : ''}</p>
          </form>
        </div>
        <p aria-label="SLAB E1" className="overflow-hidden whitespace-nowrap border-t border-ink pt-5 font-display text-[clamp(3rem,19.7vw,23rem)] leading-[.94] tracking-[-.034em]">
          <span data-footer-wordmark className="block pb-[.06em]">SLAB // E1</span>
        </p>
      </footer>
    </>
  )
}
