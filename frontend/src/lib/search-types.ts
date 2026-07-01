export type SearchCategoryMeta = {
  name: string;
  color: string;
  icon?: string;
};

export type SearchCardMeta = {
  name: string;
  color: string;
};

export type SearchResultMeta = {
  category?: SearchCategoryMeta | null;
  card?: SearchCardMeta | null;
  invoiceMonth?: { month: number; year: number };
  invoiceStatus?: "ABERTA" | "FECHADA" | "PAGA";
  debtPaid?: boolean;
  transactionType?: "ENTRADA" | "COMPRA";
  paymentMethod?: string;
};
