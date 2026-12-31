// oxlint-disable t3code/no-untranslated-copy -- Dev-only gallery copy stays English.
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "~/components/ui/table";

export function Default() {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Model</TableHead>
          <TableHead>Cost</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        <TableRow>
          <TableCell>Sonnet</TableCell>
          <TableCell>$1.20</TableCell>
        </TableRow>
        <TableRow>
          <TableCell>Haiku</TableCell>
          <TableCell>$0.20</TableCell>
        </TableRow>
      </TableBody>
    </Table>
  );
}
