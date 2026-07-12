import {
  CardTag,
  ColumnHead,
  DateCell,
  DescriptionCell,
  EmptyTableState,
  MoneyCell,
  TableMoneyFooter,
  TextCell,
} from "@/components/moleculas/TableColumns";
import type { TableSortBinding } from "@/lib/table-sort";
import { Table, TableBody, TableHeader, TableRow } from "@/components/atoms/table";

type Category = {
  nome: string;
  cor: string;
};

type Card = {
  nome: string;
  cor?: string | null;
};

type Transaction = {
  id: string;
  descricao: string;
  valor: number;
  tipo: "ENTRADA" | "SAIDA";
  data: string;
  categoria?: Category | null;
  cartao?: Card | null;
};

type RecentTransactionsTableProps = {
  transactions: Transaction[];
  onEdit?: (transaction: Transaction) => void;
  sort?: TableSortBinding;
};

export function RecentTransactionsTable({ transactions, onEdit, sort }: RecentTransactionsTableProps) {
  if (!transactions.length) {
    return <EmptyTableState message="Nenhuma movimentação registrada ainda." />;
  }

  const total = transactions.reduce((sum, transaction) => {
    const amount = Math.abs(transaction.valor);
    return sum + (transaction.tipo === "ENTRADA" ? amount : -amount);
  }, 0);

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <ColumnHead kind="description" label="Transação" sort={sort} sortKey="description" />
          <ColumnHead kind="card" label="Conta" />
          <ColumnHead kind="date" sort={sort} sortKey="date" />
          <ColumnHead kind="money" sort={sort} sortKey="money" />
        </TableRow>
      </TableHeader>
      <TableBody>
        {transactions.map((transaction) => (
          <TableRow
            key={transaction.id}
            className={onEdit ? "cursor-pointer" : undefined}
            onClick={() => onEdit?.(transaction)}
          >
            <DescriptionCell
              subtitle={transaction.categoria?.nome ?? "Sem categoria"}
              title={transaction.descricao}
            />
            <TextCell>
              {transaction.cartao ? (
                <CardTag color={transaction.cartao.cor} name={transaction.cartao.nome} />
              ) : (
                transaction.tipo === "ENTRADA" ? "Entrada" : "Conta"
              )}
            </TextCell>
            <DateCell value={transaction.data} />
            <MoneyCell
              tone={transaction.tipo === "ENTRADA" ? "positive" : "negative"}
              value={transaction.valor}
            />
          </TableRow>
        ))}
      </TableBody>
      <TableMoneyFooter
        countLabel={`${transactions.length} ${transactions.length === 1 ? "movimentação" : "movimentações"}`}
        labelColSpan={3}
        tone={total >= 0 ? "positive" : "negative"}
        total={Math.abs(total)}
      />
    </Table>
  );
}
