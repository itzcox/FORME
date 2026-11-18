ALTER TABLE "Order" ADD COLUMN "invoiceData" JSONB;
CREATE TABLE "CheckoutQuote" (
 "id" TEXT NOT NULL PRIMARY KEY,
 "ownerHash" TEXT NOT NULL,
 "payload" JSONB NOT NULL,
 "expiresAt" TIMESTAMP(3) NOT NULL,
 "orderId" TEXT,
 "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE UNIQUE INDEX "CheckoutQuote_orderId_key" ON "CheckoutQuote"("orderId");
CREATE INDEX "CheckoutQuote_expiresAt_idx" ON "CheckoutQuote"("expiresAt");
