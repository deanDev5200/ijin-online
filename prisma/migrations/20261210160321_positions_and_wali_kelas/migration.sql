-- Add WALI_KELAS role
ALTER TYPE "Role" ADD VALUE IF NOT EXISTS 'WALI_KELAS';

-- Staff positions (jabatan) managed by admin
CREATE TABLE IF NOT EXISTS "StaffPosition" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "StaffPosition_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "StaffPosition_name_key" ON "StaffPosition"("name");
CREATE INDEX IF NOT EXISTS "StaffPosition_isActive_sortOrder_idx" ON "StaffPosition"("isActive", "sortOrder");

ALTER TABLE "StaffProfile" ADD COLUMN IF NOT EXISTS "positionId" TEXT;
CREATE INDEX IF NOT EXISTS "StaffProfile_positionId_idx" ON "StaffProfile"("positionId");

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'StaffProfile_positionId_fkey'
  ) THEN
    ALTER TABLE "StaffProfile"
      ADD CONSTRAINT "StaffProfile_positionId_fkey"
      FOREIGN KEY ("positionId") REFERENCES "StaffPosition"("id")
      ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
END $$;

INSERT INTO "StaffPosition" ("id", "name", "isActive", "sortOrder", "updatedAt")
VALUES
  ('pos_wakasek_akademik', 'Wakasek Akademik', true, 10, CURRENT_TIMESTAMP),
  ('pos_wakasek_kesiswaan', 'Wakasek Kesiswaan', true, 20, CURRENT_TIMESTAMP),
  ('pos_matta_pitta', 'Matta Pitta', true, 30, CURRENT_TIMESTAMP),
  ('pos_wali_kelas', 'Wali Kelas', true, 40, CURRENT_TIMESTAMP),
  ('pos_guru_pegawai', 'Guru Pegawai', true, 50, CURRENT_TIMESTAMP)
ON CONFLICT ("name") DO NOTHING;
