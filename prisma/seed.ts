import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../lib/generated/prisma/client";
import type { AccountType } from "../lib/generated/prisma/enums";

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

/**
 * Global institutions (userId = null), visible to every user.
 * Users can add their own institutions for anything missing here.
 * `icon` is a public URL (files live in public/icons/Banks).
 * `type` defaults to BANK; neo banks are NEO_BANK.
 * Re-running the seed adds missing titles and syncs type and icon; it never deletes.
 */
const GLOBAL_INSTITUTIONS: { title: string; type?: AccountType; icon?: string }[] = [
  { title: "بانک ملی ایران", icon: "/icons/Banks/Melli.svg" },
  { title: "بانک ملت", icon: "/icons/Banks/Mellat.svg" },
  { title: "بانک صادرات ایران", icon: "/icons/Banks/Saderat.svg" },
  { title: "بانک تجارت", icon: "/icons/Banks/Tejarat.svg" },
  { title: "بانک سپه", icon: "/icons/Banks/Sepah.svg" },
  { title: "بانک مسکن", icon: "/icons/Banks/Maskan.svg" },
  { title: "بانک کشاورزی", icon: "/icons/Banks/Keshavarzi.svg" },
  { title: "بانک رفاه کارگران", icon: "/icons/Banks/Refah.svg" },
  { title: "پست بانک ایران", icon: "/icons/Banks/Postbank.svg" },
  { title: "بانک صنعت و معدن", icon: "/icons/Banks/Sanat_Madan.svg" },
  { title: "بانک توسعه تعاون", icon: "/icons/Banks/Tosee_Taavon.svg" },
  { title: "بانک توسعه صادرات ایران", icon: "/icons/Banks/Tosee_Saderat.svg" },
  { title: "بانک پارسیان", icon: "/icons/Banks/Parsian.svg" },
  { title: "بانک پاسارگاد", icon: "/icons/Banks/Pasargad.svg" },
  { title: "بانک سامان", icon: "/icons/Banks/Saman.svg" },
  { title: "بانک اقتصاد نوین", icon: "/icons/Banks/Eghtesad_Novin.svg" },
  { title: "بانک شهر", icon: "/icons/Banks/Shahr.svg" },
  { title: "بانک دی", icon: "/icons/Banks/Dey.svg" },
  { title: "بانک سرمایه", icon: "/icons/Banks/Sarmayeh.svg" },
  { title: "بانک کارآفرین", icon: "/icons/Banks/Karafarin.svg" },
  { title: "بانک خاورمیانه", icon: "/icons/Banks/Khavar_Mianeh.svg" },
  { title: "بانک گردشگری", icon: "/icons/Banks/Gardeshgari.svg" },
  { title: "بانک ایران زمین", icon: "/icons/Banks/Iran_Zamin.svg" },
  { title: "بانک قرض‌الحسنه رسالت", icon: "/icons/Banks/Resalat.svg" },
  { title: "بانک قرض‌الحسنه مهر ایران", icon: "/icons/Banks/Mehr_Iran.svg" },
  // Credit institutions
  { title: "موسسه اعتباری ملل", icon: "/icons/Banks/Melall.svg" },
  { title: "موسسه اعتباری توسعه", icon: "/icons/Banks/Tosee.svg" },
  // Joint banks
  { title: "بانک تجارت ایران و اروپا", icon: "/icons/Banks/Iran_Europe.svg" },
  { title: "بانک مشترک ایران و ونزوئلا", icon: "/icons/Banks/Iran_Venezuela.svg" },
  // Neo banks
  { title: "باجت", type: "NEO_BANK", icon: "/icons/Banks/Bajet.svg" },
  { title: "بانکینو", type: "NEO_BANK", icon: "/icons/Banks/Bankino.svg" },
  { title: "بلو", type: "NEO_BANK", icon: "/icons/Banks/Blu.svg" },
  { title: "فراز بانک", type: "NEO_BANK", icon: "/icons/Banks/Faraz_Bank.svg" },
  { title: "متابانک", type: "NEO_BANK", icon: "/icons/Banks/Meta_Bank.svg" },
  { title: "امید بانک", type: "NEO_BANK", icon: "/icons/Banks/Omid_Bank.svg" },
  { title: "کیو بانک", type: "NEO_BANK", icon: "/icons/Banks/Q_Bank.svg" },
  { title: "رد بانک", type: "NEO_BANK", icon: "/icons/Banks/Red_Bank.svg" },
  { title: "سپینو", type: "NEO_BANK", icon: "/icons/Banks/Sepino.svg" },
  { title: "توبانک", type: "NEO_BANK", icon: "/icons/Banks/Tu-Bank.svg" },
  { title: "ویپاد", type: "NEO_BANK", icon: "/icons/Banks/Wepod.svg" },
];

async function main() {
  for (const { title, type = "BANK", icon = null } of GLOBAL_INSTITUTIONS) {
    const exists = await prisma.institution.findFirst({ where: { userId: null, title } });
    if (!exists) await prisma.institution.create({ data: { title, type, icon } });
    else if (exists.type !== type || exists.icon !== icon)
      await prisma.institution.update({ where: { id: exists.id }, data: { type, icon } });
  }
  console.log(`Seeded ${GLOBAL_INSTITUTIONS.length} global institutions.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
