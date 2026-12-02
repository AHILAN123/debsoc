-- AlterTable
ALTER TABLE "otp_email_sends" ADD COLUMN     "attempted" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "released" BOOLEAN NOT NULL DEFAULT false;

-- CreateIndex
CREATE INDEX "otp_email_sends_attempted_created_at_idx" ON "otp_email_sends"("attempted", "created_at");
