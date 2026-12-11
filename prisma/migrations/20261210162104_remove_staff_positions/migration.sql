-- Remove staff position (jabatan) feature.
ALTER TABLE "StaffProfile" DROP CONSTRAINT IF EXISTS "StaffProfile_positionId_fkey";
DROP INDEX IF EXISTS "StaffProfile_positionId_idx";
ALTER TABLE "StaffProfile" DROP COLUMN IF EXISTS "positionId";
DROP TABLE IF EXISTS "StaffPosition";
