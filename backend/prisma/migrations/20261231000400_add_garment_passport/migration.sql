ALTER TABLE "LaundryOrder" ADD COLUMN "passportToken" TEXT;

UPDATE "LaundryOrder"
SET "passportToken" = gen_random_uuid()::text
WHERE "passportToken" IS NULL;

ALTER TABLE "LaundryOrder" ALTER COLUMN "passportToken" SET NOT NULL;

CREATE UNIQUE INDEX "LaundryOrder_passportToken_key" ON "LaundryOrder"("passportToken");
