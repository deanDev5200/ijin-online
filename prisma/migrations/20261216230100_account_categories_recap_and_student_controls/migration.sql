CREATE TYPE "ApprovalRole" AS ENUM (
  'PEMBINA',
  'STAFF_ASRAMA_TAMBAHAN',
  'KEPALA_ASRAMA',
  'WAKASEK_AKADEMIK',
  'WAKASEK_KESISWAAN'
);

ALTER TABLE "Approval"
  ALTER COLUMN "role" TYPE "ApprovalRole"
  USING (
    CASE "role"::text
      WHEN 'STAFF_ASRAMA' THEN 'STAFF_ASRAMA_TAMBAHAN'
      ELSE "role"::text
    END
  )::"ApprovalRole";

ALTER TABLE "StaffProfile"
  ADD COLUMN "homeroomClass" TEXT;
CREATE INDEX "StaffProfile_homeroomClass_idx"
  ON "StaffProfile"("homeroomClass");

UPDATE "StaffProfile" profile
SET "canBeMentor" = true
FROM "User" user_account
WHERE user_account."id" = profile."userId"
  AND user_account."role"::text IN ('PEMBINA', 'GURU', 'STAFF_ASRAMA');

INSERT INTO "StaffPosition" ("userId", "position")
SELECT "id", 'WALI_KELAS'::"Position"
FROM "User"
WHERE "role"::text = 'WALI_KELAS'
ON CONFLICT ("userId", "position") DO NOTHING;

INSERT INTO "StaffPosition" ("userId", "position")
SELECT "id", 'KEPALA_SEKOLAH'::"Position"
FROM "User"
WHERE "role"::text = 'KEPALA_SEKOLAH'
ON CONFLICT ("userId", "position") DO NOTHING;

CREATE TYPE "Role_new" AS ENUM ('SISWA', 'GURU', 'PEGAWAI', 'ADMIN');

ALTER TABLE "User"
  ALTER COLUMN "role" TYPE "Role_new"
  USING (
    CASE "role"::text
      WHEN 'SISWA' THEN 'SISWA'
      WHEN 'ADMIN' THEN 'ADMIN'
      WHEN 'STAFF_ASRAMA' THEN 'PEGAWAI'
      WHEN 'STAFF_ASRAMA_TAMBAHAN' THEN 'PEGAWAI'
      WHEN 'KEPALA_ASRAMA' THEN 'PEGAWAI'
      WHEN 'WAKASEK_KESISWAAN' THEN 'PEGAWAI'
      ELSE 'GURU'
    END
  )::"Role_new";

DROP TYPE "Role";
ALTER TYPE "Role_new" RENAME TO "Role";

ALTER TABLE "PermissionRequestStudent"
  ADD COLUMN "endedAt" TIMESTAMP(3);

CREATE TABLE "OneTimeAdminOperation" (
  "id" TEXT NOT NULL,
  "completedAt" TIMESTAMP(3),
  CONSTRAINT "OneTimeAdminOperation_pkey" PRIMARY KEY ("id")
);

INSERT INTO "OneTimeAdminOperation" ("id") VALUES ('bulk-account-delete');

ALTER TABLE "PermissionRequest"
  ADD COLUMN "extensionOfId" TEXT;
CREATE INDEX "PermissionRequest_extensionOfId_status_idx"
  ON "PermissionRequest"("extensionOfId", "status");
ALTER TABLE "PermissionRequest"
  ADD CONSTRAINT "PermissionRequest_extensionOfId_fkey"
  FOREIGN KEY ("extensionOfId") REFERENCES "PermissionRequest"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;
