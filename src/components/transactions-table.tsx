import { Pencil, Trash2 } from "lucide-react";
import { formatCurrency, formatDate } from "../lib/utils";
import type { TransactionInput } from "../lib/types";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "./ui/table";

type TransactionsTableProps = {
  transactions: TransactionInput[];
  onEdit: (transaction: TransactionInput) => void;
  onDelete: (id: string) => Promise<void>;
};

export function TransactionsTable({
  transactions,
  onEdit,
  onDelete,
}: TransactionsTableProps) {
  if (transactions.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-border/70 p-10 text-center text-sm text-muted-foreground">
        No transactions yet. Add your first recurring income or expense to unlock the forecast.
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white dark:border-white/10 dark:bg-white/5">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Title</TableHead>
            <TableHead>Type</TableHead>
            <TableHead>Amount</TableHead>
            <TableHead>Frequency</TableHead>
            <TableHead>Start</TableHead>
            <TableHead>End</TableHead>
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {transactions.map((transaction) => (
            <TableRow key={transaction._id}>
              <TableCell className="font-medium">{transaction.title}</TableCell>
              <TableCell>
                <Badge variant={transaction.type === "income" ? "secondary" : "destructive"}>
                  {transaction.type}
                </Badge>
              </TableCell>
              <TableCell>{formatCurrency(transaction.amount)}</TableCell>
              <TableCell>{transaction.frequency}</TableCell>
              <TableCell>{formatDate(transaction.start_date)}</TableCell>
              <TableCell>{transaction.end_date ? formatDate(transaction.end_date) : "Open-ended"}</TableCell>
              <TableCell className="text-right">
                <div className="flex justify-end gap-2">
                  <Button variant="outline" size="icon" onClick={() => onEdit(transaction)}>
                    <Pencil className="size-4" />
                  </Button>
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={() => transaction._id && onDelete(transaction._id)}
                  >
                    <Trash2 className="size-4" />
                  </Button>
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
