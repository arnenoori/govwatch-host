import Link from "next/link"
import { PageShell } from "@/components/page-shell"

export default function NotFound() {
  return (
    <PageShell>
      <h1 className="heading-serif text-4xl sm:text-5xl">This page does not exist</h1>
      <p className="mt-3 text-muted-foreground">The link may be old or mistyped.</p>
      <Link href="/" className="mt-4 inline-flex min-h-11 items-center text-primary underline-offset-4 hover:underline">
        Search contracts
      </Link>
    </PageShell>
  )
}
