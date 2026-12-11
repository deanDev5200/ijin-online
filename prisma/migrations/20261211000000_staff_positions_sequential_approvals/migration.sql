-- Multi-jabatan for staff accounts and the fixed sequential approval chain.
-- Jabatan are modelled as a many-to-many relation so one teacher can hold
-- more than one position (e.g. Matta Pitta and Wakasek Akademik).

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'Position') THEN
    CREATE TYPE "Position" AS ENUM (
      'WAKASEK_AKADEMIK',
      'WAKASEK_KESISWAAN',
      'MATTA_PITTA',
      'KEPALA_ASRAMA',
      'STAF_ASRAMA'
    );
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS "StaffPosition" (
  "userId" TEXT NOT NULL,
  "position" "Position" NOT NULL,

  CONSTRAINT "StaffPosition_pkey" PRIMARY KEY ("userId", "position")
);

CREATE INDEX IF NOT EXISTS "StaffPosition_position_idx"
  ON "StaffPosition"("position");

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'StaffPosition_userId_fkey'
  ) THEN
    ALTER TABLE "StaffPosition"
      ADD CONSTRAINT "StaffPosition_userId_fkey"
      FOREIGN KEY ("userId") REFERENCES "User"("id")
      ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;

-- Carry the previous admin-designated Matta Pitta flag into Jabatan.
INSERT INTO "StaffPosition" ("userId", "position")
SELECT "userId", 'MATTA_PITTA'::"Position"
FROM "StaffProfile"
WHERE "isMattaPitta" = true
ON CONFLICT ("userId", "position") DO NOTHING;

-- Seed Jabatan from the existing account roles so current approvers keep
-- working immediately after the migration.
INSERT INTO "StaffPosition" ("userId", "position")
SELECT
  u."id",
  CASE u."role"
    WHEN 'WAKASEK_AKADEMIK' THEN 'WAKASEK_AKADEMIK'::"Position"
    WHEN 'WAKASEK_KESISWAAN' THEN 'WAKASEK_KESISWAAN'::"Position"
    WHEN 'KEPALA_ASRAMA' THEN 'KEPALA_ASRAMA'::"Position"
    ELSE 'STAF_ASRAMA'::"Position"
  END
FROM "User" u
WHERE u."role" IN (
  'WAKASEK_AKADEMIK',
  'WAKASEK_KESISWAAN',
  'KEPALA_ASRAMA',
  'STAFF_ASRAMA',
  'STAFF_ASRAMA_TAMBAHAN'
)
ON CONFLICT ("userId", "position") DO NOTHING;

ALTER TABLE "StaffProfile" DROP COLUMN IF EXISTS "isMattaPitta";

-- The approval chain now starts with the selected mentor, followed by dorm
-- staff, dorm head, and finally the wakasek. Reset stored approver lists that
-- only referenced the removed Guru/Staff Pegawai options so they fall back to
-- the new defaults in the application layer.
UPDATE "PermissionType"
SET "approvalRoles" = '["STAFF_ASRAMA_TAMBAHAN","KEPALA_ASRAMA","WAKASEK_AKADEMIK"]'
WHERE "approvalRoles" IN ('["PEMBINA","STAFF_ASRAMA"]', '["PEMBINA"]', '["STAFF_ASRAMA"]');
