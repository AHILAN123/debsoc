-- AlterTable
ALTER TABLE "otp_verifications" ADD COLUMN     "attempts" INTEGER NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE "password_reset_otps" ADD COLUMN     "attempts" INTEGER NOT NULL DEFAULT 0;

-- CreateTable
CREATE TABLE "otp_email_sends" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "otp_email_sends_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "otp_email_sends_email_created_at_idx" ON "otp_email_sends"("email", "created_at");

-- CreateIndex
CREATE INDEX "otp_email_sends_created_at_idx" ON "otp_email_sends"("created_at");
