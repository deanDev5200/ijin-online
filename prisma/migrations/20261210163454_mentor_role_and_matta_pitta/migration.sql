-- Per-type required companion (Pembina or Matta Pitta) and admin-designated Matta Pitta.
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'MentorRole') THEN
    CREATE TYPE "MentorRole" AS ENUM ('PEMBINA', 'MATTA_PITTA');
  END IF;
END $$;

ALTER TABLE "PermissionType"
  ADD COLUMN IF NOT EXISTS "mentorRole" "MentorRole" NOT NULL DEFAULT 'PEMBINA';

ALTER TABLE "StaffProfile"
  ADD COLUMN IF NOT EXISTS "isMattaPitta" BOOLEAN NOT NULL DEFAULT false;

CREATE INDEX IF NOT EXISTS "StaffProfile_isMattaPitta_idx" ON "StaffProfile"("isMattaPitta");

-- Types whose forms are signed by Matta Pitta.
UPDATE "PermissionType"
SET "mentorRole" = 'MATTA_PITTA'
WHERE "name" IN (
  'Dispensasi Kegiatan Asrama',
  'Jam Malam Asrama',
  'Kunjungan Keluarga',
  'Izin Pulang',
  'Titipan Siswa'
);

-- Dorm staff are the default Matta Pitta; admin can change this per account.
UPDATE "StaffProfile"
SET "isMattaPitta" = true
WHERE "userId" IN (
  SELECT "id" FROM "User" WHERE "role" IN ('STAFF_ASRAMA', 'STAFF_ASRAMA_TAMBAHAN')
);
