import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { EXAMPLE_CONTRACTS } from "@/lib/example-contracts"

// On a phone each contract becomes a small block: contractor and value, then description and date.
// Changing how a row is laid out makes browsers forget it is a table row, hence the roles.
export function ContractsTable() {
  return (
    <div className="mx-auto overflow-hidden rounded-2xl border border-muted bg-secondary/30 shadow-md card-glow">
      <div className="border-b border-muted bg-secondary/60 px-4 py-5 sm:px-6">
        <h2 className="text-xl font-semibold text-primary">Example contracts</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Sample rows, not checked against real announcements. Search for real awards.
        </p>
      </div>
      <Table role="table" className="block sm:table">
        <TableHeader role="rowgroup" className="sr-only sm:not-sr-only sm:table-header-group">
          <TableRow role="row" className="hover:bg-transparent">
            <TableHead role="columnheader" className="px-6">Contractor</TableHead>
            <TableHead role="columnheader">Description</TableHead>
            <TableHead role="columnheader">Date</TableHead>
            <TableHead role="columnheader" className="px-6 text-right">Value</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody role="rowgroup" className="block sm:table-row-group">
          {EXAMPLE_CONTRACTS.map((contract) => (
            <TableRow
              role="row"
              key={contract.contractor}
              className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-1 px-4 py-4 hover:bg-transparent sm:table-row sm:p-0"
            >
              <TableCell role="cell" className="p-0 text-base font-medium text-primary sm:px-6 sm:py-4">{contract.contractor}</TableCell>
              <TableCell role="cell" className="row-start-2 p-0 text-foreground sm:p-4">{contract.description}</TableCell>
              <TableCell role="cell" className="row-start-2 whitespace-nowrap p-0 text-right tabular-nums text-muted-foreground sm:p-4 sm:text-left">
                {contract.date}
              </TableCell>
              <TableCell role="cell" className="col-start-2 row-start-1 p-0 text-right font-semibold tabular-nums text-primary sm:px-6 sm:py-4">
                {contract.value}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}
