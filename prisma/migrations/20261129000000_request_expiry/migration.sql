-- Add expiry tracking for permission requests whose leave date has passed.

ALTER TYPE "RequestStatus" ADD VALUE IF NOT EXISTS 'EXPIRED';

ALTER TABLE "PermissionRequest" ADD COLUMN IF NOT EXISTS "expiredAt" TIMESTAMP(3);

CREATE INDEX IF NOT EXISTS "PermissionRequest_status_endDate_idx"
  ON "PermissionRequest"("status", "endDate");
