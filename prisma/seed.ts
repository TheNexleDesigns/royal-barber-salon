import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const location = await prisma.location.upsert({
    where: { id: "00000000-0000-0000-0000-000000000001" },
    update: {},
    create: {
      id: "00000000-0000-0000-0000-000000000001",
      name: "Royal Barber Salon",
      address: "Update with your real address",
      phone: "+1 (868) 000-0000",
      isPrimary: true,
      openTime: "09:00",
      closeTime: "18:00",
    },
  });

  const services = [
    { name: "Haircut", description: "Classic precision cut.", price: 60, durationMin: 20, category: "Haircuts" },
    { name: "Kids Haircut", description: "For our youngest clients.", price: 50, durationMin: 20, category: "Haircuts" },
    { name: "Beard Trim", description: "Clean lines, sharp shape-up.", price: 30, durationMin: 20, category: "Grooming" },
    { name: "Haircut & Beard", description: "Full cut plus beard shape-up.", price: 85, durationMin: 40, category: "Combos" },
    { name: "Premium Grooming", description: "Cut, beard, and hot towel finish.", price: 120, durationMin: 60, category: "Combos" },
    { name: "Hair Wash", description: "Wash and style.", price: 20, durationMin: 20, category: "Add-ons" },
  ];

  for (const service of services) {
    const existing = await prisma.service.findFirst({ where: { name: service.name } });
    if (!existing) await prisma.service.create({ data: service });
  }

  console.log("Seed complete:", { location: location.name });
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
