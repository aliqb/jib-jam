import type { CategoryType } from "@/lib/generated/prisma/enums";

type DefaultCategory = { title: string; type: CategoryType; children?: string[] };

/** Starter categories every new user gets; they can edit or delete them. */
export const DEFAULT_CATEGORIES: DefaultCategory[] = [
  { title: "Salary", type: "INCOME" },
  { title: "Gifts", type: "INCOME" },
  { title: "Other income", type: "INCOME" },
  { title: "Food", type: "EXPENSE", children: ["Groceries", "Restaurants"] },
  { title: "Transport", type: "EXPENSE", children: ["Fuel", "Public transport", "Taxi"] },
  { title: "Housing", type: "EXPENSE", children: ["Rent", "Utilities"] },
  { title: "Health", type: "EXPENSE" },
  { title: "Shopping", type: "EXPENSE" },
  { title: "Entertainment", type: "EXPENSE" },
  { title: "Other expense", type: "EXPENSE" },
];
