import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { EXAMPLE_CONTRACTS } from "@/lib/example-contracts"
import { formatDate } from "@/lib/format-date"

// On a phone each contract becomes a small block: contractor and value, then description and date.
// Changing how a row is laid out makes browsers forget it is a table row, hence the roles.
export function ContractsTable() {
  return (
    <section>
      <h2 className="heading-serif text-2xl">Example contracts</h2>
      <p className="mt-1 text-pretty text-sm text-muted-foreground">
        Sample rows, not checked against real announcements. Search for real awards.
      </p>
      <Table role="table" className="mt-4 block border-y sm:table">
        <TableHeader role="rowgroup" className="sr-only sm:not-sr-only sm:table-header-group">
          <TableRow role="row" className="hover:bg-transparent">
            <TableHead role="columnheader" className="h-10 pl-0 font-normal">Contractor</TableHead>
            <TableHead role="columnheader" className="h-10 font-normal">Description</TableHead>
            <TableHead role="columnheader" className="h-10 font-normal">Date</TableHead>
            <TableHead role="columnheader" className="h-10 pr-0 text-right font-normal">Value</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody role="rowgroup" className="block sm:table-row-group">
          {EXAMPLE_CONTRACTS.map((contract) => (
            <TableRow
              role="row"
              key={contract.contractor}
              className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-1 py-3 hover:bg-transparent sm:table-row sm:p-0"
            >
              <TableCell role="cell" className="p-0 font-medium sm:py-3 sm:pr-4">{contract.contractor}</TableCell>
              <TableCell role="cell" className="row-start-2 p-0 text-muted-foreground sm:px-4 sm:py-3">{contract.description}</TableCell>
              <TableCell role="cell" className="row-start-2 whitespace-nowrap p-0 text-right tabular-nums text-muted-foreground sm:px-4 sm:py-3 sm:text-left">
                {formatDate(contract.date)}
              </TableCell>
              <TableCell role="cell" className="col-start-2 row-start-1 p-0 text-right font-medium tabular-nums text-primary sm:py-3 sm:pl-4">
                {contract.value}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </section>
  )
}
