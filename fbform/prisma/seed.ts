import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import bcrypt from "bcryptjs";

const adapter = new PrismaPg({ connectionString: "postgresql://fbform_user:fbform123@localhost:5432/fbform?schema=public" });
const prisma = new PrismaClient({ adapter });

async function main() {
  // Create default admin user
  const existing = await prisma.user.findUnique({ where: { email: "admin@froebel.edu" } });
  if (!existing) {
    await prisma.user.create({
      data: {
        email: "admin@froebel.edu",
        name: "Admin Froebel",
        passwordHash: await bcrypt.hash("admin123", 10),
        role: "ADMIN",
      },
    });
    console.log("Admin user created: admin@froebel.edu / admin123");
  } else {
    console.log("Admin user already exists");
  }
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
