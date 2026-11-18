-- AlterTable
ALTER TABLE "Order" ADD COLUMN     "merchantAccountId" TEXT,
ADD COLUMN     "merchantSnapshot" JSONB;

-- AlterTable
ALTER TABLE "PaymentRecord" ADD COLUMN     "merchantAccountId" TEXT;

-- AlterTable
ALTER TABLE "RefundRequest" ADD COLUMN     "merchantAccountId" TEXT;

-- CreateTable
CREATE TABLE "MerchantAccount" (
    "id" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "displayName" TEXT NOT NULL,
    "environment" TEXT NOT NULL DEFAULT 'sandbox',
    "merchantId" TEXT,
    "credentialRef" TEXT,
    "state" TEXT NOT NULL DEFAULT 'VERIFICATION_REQUIRED',
    "isDefault" BOOLEAN NOT NULL DEFAULT false,
    "onboardingReference" TEXT,
    "verifiedAt" TIMESTAMP(3),
    "sandboxTestedAt" TIMESTAMP(3),
    "removedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MerchantAccount_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "MerchantAccount_provider_label_key" ON "MerchantAccount"("provider", "label");

-- CreateIndex
CREATE UNIQUE INDEX "MerchantAccount_provider_environment_merchantId_key" ON "MerchantAccount"("provider", "environment", "merchantId");

-- AddForeignKey
ALTER TABLE "Order" ADD CONSTRAINT "Order_merchantAccountId_fkey" FOREIGN KEY ("merchantAccountId") REFERENCES "MerchantAccount"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
