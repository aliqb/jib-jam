import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../lib/generated/prisma/client";

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

/**
 * Global institutions (userId = null), visible to every user.
 * Users can add their own institutions for anything missing here.
 * Re-running the seed only adds missing titles; it never deletes.
 */
const GLOBAL_INSTITUTIONS: { title: string; icon?: string }[] = [
  { title: "بانک ملی ایران" },
  { title: "بانک ملت" },
  { title: "بانک صادرات ایران" },
  { title: "بانک تجارت" },
  { title: "بانک سپه" },
  { title: "بانک مسکن" },
  { title: "بانک کشاورزی" },
  { title: "بانک رفاه کارگران" },
  { title: "پست بانک ایران" },
  { title: "بانک صنعت و معدن" },
  { title: "بانک توسعه تعاون" },
  { title: "بانک توسعه صادرات ایران" },
  { title: "بانک پارسیان" },
  { title: "بانک پاسارگاد" },
  { title: "بانک سامان" },
  { title: "بانک اقتصاد نوین" },
  { title: "بانک شهر" },
  { title: "بانک دی" },
  { title: "بانک سرمایه" },
  { title: "بانک کارآفرین" },
  { title: "بانک خاورمیانه" },
  { title: "بانک گردشگری" },
  { title: "بانک ایران زمین" },
  { title: "بانک قرض‌الحسنه رسالت" },
  { title: "بانک قرض‌الحسنه مهر ایران" },
];

async function main() {
  for (const institution of GLOBAL_INSTITUTIONS) {
    const exists = await prisma.institution.findFirst({
      where: { userId: null, title: institution.title },
    });
    if (!exists) await prisma.institution.create({ data: institution });
  }
  console.log(`Seeded ${GLOBAL_INSTITUTIONS.length} global institutions.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
