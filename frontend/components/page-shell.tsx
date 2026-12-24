import type { ReactNode } from "react"
import Link from "next/link"
import { Shield } from "lucide-react"

const COLUMN = "mx-auto w-full max-w-3xl px-5 sm:px-8"
const LINK = "inline-flex min-h-11 items-center rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"

export function PageShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="border-b">
        <div className={`${COLUMN} flex h-14 items-center justify-between`}>
          <Link href="/" className={`${LINK} gap-2 font-medium`}>
            <Shield className="h-5 w-5 text-primary" aria-hidden />
            GovWatch
          </Link>
          <nav>
            <Link href="/about" className={`${LINK} text-sm text-muted-foreground transition-colors hover:text-foreground`}>
              About
            </Link>
          </nav>
        </div>
      </header>
      <main className={`${COLUMN} flex-1 py-12 sm:py-20`}>{children}</main>
      <footer className="border-t">
        <p className={`${COLUMN} py-6 text-pretty text-sm text-muted-foreground`}>
          GovWatch: making Department of Defense spending transparent and accessible.
        </p>
      </footer>
    </div>
  )
}
