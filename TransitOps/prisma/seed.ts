import { PrismaClient, Role } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const email = "admin@transitops.com";
  const password = "Admin@123";

  const passwordHash = await bcrypt.hash(password, 10);

  await prisma.user.upsert({
    where: { email },
    update: {},
    create: {
      email,
      name: "Admin",
      role: Role.ADMIN,
      passwordHash,
    },
  });

  console.log("Seeded user:", email, "password:", password);
}

main()
  .finally(async () => {
    await prisma.$disconnect();
  });