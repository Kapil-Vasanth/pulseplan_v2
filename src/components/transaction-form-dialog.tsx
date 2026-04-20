import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import type { ReactNode } from "react";
import type { TransactionInput } from "../lib/types";
import { Button } from "./ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "./ui/dialog";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select";

const schema = z.object({
  title: z.string().min(2),
  type: z.enum(["income", "expense"]),
  amount: z.coerce.number().positive(),
  frequency: z.enum(["one-time", "weekly", "monthly"]),
  start_date: z.string().min(1),
  end_date: z.string().optional(),
});

type FormValues = z.input<typeof schema>;

type TransactionFormDialogProps = {
  trigger?: ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  transaction?: TransactionInput | null;
  onSubmit: (values: {
    title: string;
    type: "income" | "expense";
    amount: number;
    frequency: "one-time" | "weekly" | "monthly";
    start_date: number;
    end_date?: number;
  }) => Promise<void>;
};

export function TransactionFormDialog({
  trigger,
  open,
  onOpenChange,
  transaction,
  onSubmit,
}: TransactionFormDialogProps) {
  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      title: "",
      type: "expense",
      amount: 0,
      frequency: "monthly",
      start_date: new Date().toISOString().slice(0, 10),
      end_date: "",
    },
  });

  useEffect(() => {
    if (!transaction) {
      form.reset({
        title: "",
        type: "expense",
        amount: 0,
        frequency: "monthly",
        start_date: new Date().toISOString().slice(0, 10),
        end_date: "",
      });
      return;
    }

    form.reset({
      title: transaction.title,
      type: transaction.type,
      amount: transaction.amount,
      frequency: transaction.frequency,
      start_date: new Date(transaction.start_date).toISOString().slice(0, 10),
      end_date: transaction.end_date
        ? new Date(transaction.end_date).toISOString().slice(0, 10)
        : "",
    });
  }, [form, transaction]);

  const submit = form.handleSubmit(async (values) => {
    await onSubmit({
      title: values.title,
      type: values.type,
      amount: Number(values.amount),
      frequency: values.frequency,
      start_date: new Date(values.start_date).getTime(),
      end_date: values.end_date ? new Date(values.end_date).getTime() : undefined,
    });
    onOpenChange?.(false);
    form.reset();
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {trigger ? <DialogTrigger asChild>{trigger}</DialogTrigger> : null}
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{transaction ? "Edit transaction" : "Add transaction"}</DialogTitle>
        </DialogHeader>
        <form className="grid gap-4" onSubmit={submit}>
          <div className="space-y-2">
            <Label htmlFor="title">Title</Label>
            <Input id="title" {...form.register("title")} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>Type</Label>
              <Select
                value={form.watch("type")}
                onValueChange={(value) => form.setValue("type", value as FormValues["type"])}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="income">Income</SelectItem>
                  <SelectItem value="expense">Expense</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="amount">Amount</Label>
              <Input id="amount" type="number" min="0" step="1" {...form.register("amount")} />
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>Frequency</Label>
              <Select
                value={form.watch("frequency")}
                onValueChange={(value) =>
                  form.setValue("frequency", value as FormValues["frequency"])
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="one-time">One-time</SelectItem>
                  <SelectItem value="weekly">Weekly</SelectItem>
                  <SelectItem value="monthly">Monthly</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="start_date">Start date</Label>
              <Input id="start_date" type="date" {...form.register("start_date")} />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="end_date">End date (optional)</Label>
            <Input id="end_date" type="date" {...form.register("end_date")} />
          </div>
          <Button type="submit">{transaction ? "Save changes" : "Create transaction"}</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
