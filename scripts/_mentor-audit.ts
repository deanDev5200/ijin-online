import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";

import { PrismaClient } from "../src/generated/prisma/client";

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

async function main() {
  const mentors = await prisma.user.findMany({
    where: { isActive: true, role: { notIn: ["SISWA", "ADMIN"] } },
    orderBy: { fullName: "asc" },
    select: {
      id: true,
      fullName: true,
      role: true,
      staffProfile: { select: { canBeMentor: true } },
      positions: { select: { position: true } },
    },
  });

  const pembina = mentors;
  const matta = mentors.filter((m) =>
    m.positions.some((p) => p.position === "MATTA_PITTA"),
  );

  console.log(`Pembina candidates: ${pembina.length}`);
  console.log(`Matta Pitta candidates: ${matta.length}`);

  const guruUnverified = mentors.find(
    (m) =>
      m.role === "GURU" &&
      m.staffProfile?.canBeMentor === false &&
      m.positions.length === 0,
  );
  const guruMatta = mentors.find(
    (m) =>
      m.role === "GURU" &&
      m.positions.some((p) => p.position === "MATTA_PITTA"),
  );

  console.log(
    `Guru tanpa jabatan & canBeMentor=false: ${guruUnverified?.fullName ?? "-"} | Pembina=${Boolean(guruUnverified)} | Matta=${matta.includes(guruUnverified as never)}`,
  );
  console.log(
    `Guru dengan Matta Pitta: ${guruMatta?.fullName ?? "-"} | Pembina=${Boolean(guruMatta)} | Matta=${matta.includes(guruMatta as never)}`,
  );

  // Server-side validation predicates: Pembina = active staff; Matta = holds position.
  const guruMattaId = guruMatta?.id;
  if (guruMattaId) {
    const eligibleAsPembina = await prisma.user.count({
      where: { id: guruMattaId, isActive: true, role: { notIn: ["SISWA", "ADMIN"] } },
    });
    const eligibleAsMatta = await prisma.user.count({
      where: {
        id: guruMattaId,
        isActive: true,
        role: { notIn: ["SISWA", "ADMIN"] },
        positions: { some: { position: "MATTA_PITTA" } },
      },
    });
    console.log(
      `Validation guru Matta -> Pembina=${eligibleAsPembina === 1} Matta=${eligibleAsMatta === 1}`,
    );
  }

  await prisma.$disconnect();
}

main().catch(async (error) => {
  console.error(error);
  await prisma.$disconnect();
  process.exit(1);
});
