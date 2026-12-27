import type { ReactNode } from 'react'

export default function Stamp({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <span data-stamp className={`pointer-events-none absolute hidden border border-current px-1.5 py-1 font-mono text-[10px] leading-none tracking-[.08em] uppercase md:block ${className}`}>{children}</span>
}
