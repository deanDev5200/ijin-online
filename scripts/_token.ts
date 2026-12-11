import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { SignJWT } from "jose";

import { PrismaClient } from "../src/generated/prisma/client";

const secret = process.env.AUTH_SECRET;

if (!secret || secret.length < 32) {
  throw new Error("AUTH_SECRET is missing or too short");
}

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

async function main() {
  const admin = await prisma.user.findFirst({
    where: { role: "ADMIN", isActive: true, mustChangePassword: false },
    select: {
      id: true,
      username: true,
      role: true,
      sessionVersion: true,
      mustChangePassword: true,
    },
  });

  if (!admin) {
    throw new Error("No usable admin account");
  }

  const token = await new SignJWT({
    role: admin.role,
    sv: admin.sessionVersion,
    mcp: admin.mustChangePassword,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(admin.id)
    .setIssuer("ijin-online")
    .setAudience("ijin-online-app")
    .setIssuedAt()
    .setExpirationTime("1h")
    .sign(new TextEncoder().encode(secret));

  console.log(token);
  await prisma.$disconnect();
}

main().catch(async (error) => {
  console.error(error);
  await prisma.$disconnect();
  process.exit(1);
});
