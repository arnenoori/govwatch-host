import { ContractsTable } from "@/components/contracts-table"
import { PageShell } from "@/components/page-shell"
import { Search } from "@/components/search"

export default function Home() {
  return (
    <PageShell>
      <h1 className="heading-serif text-4xl sm:text-5xl">Search DoD Contract Spending</h1>
      <p className="mt-3 text-pretty text-muted-foreground">
        Ask questions in plain English about Department of Defense contracts and spending
      </p>
      <div className="mt-8">
        <Search />
      </div>
      <div className="mt-16 sm:mt-20">
        <ContractsTable />
      </div>
    </PageShell>
  )
}
