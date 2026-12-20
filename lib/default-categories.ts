import type { CategoryType } from "@/lib/generated/prisma/enums";

type DefaultCategory = { title: string; type: CategoryType; children?: string[] };

/** Starter categories every new user gets; they can edit or delete them. */
export const DEFAULT_CATEGORIES: DefaultCategory[] = [
  { title: "حقوق", type: "INCOME" },
  { title: "هدایا", type: "INCOME" },
  { title: "سایر درآمدها", type: "INCOME" },
  { title: "خوراک و غذا", type: "EXPENSE", children: ["مواد غذایی", "رستوران"] },
  { title: "حمل‌ونقل", type: "EXPENSE", children: [ "حمل‌ونقل عمومی", "تاکسی"] },
  { title: "مسکن", type: "EXPENSE", children: ["اجاره", "قبوض و خدمات"] },
  { title: "سلامت و درمان", type: "EXPENSE" },
  { title: "خرید", type: "EXPENSE" },
  { title: "تفریح و سرگرمی", type: "EXPENSE" },
  { title: "سایر هزینه‌ها", type: "EXPENSE" },
];
