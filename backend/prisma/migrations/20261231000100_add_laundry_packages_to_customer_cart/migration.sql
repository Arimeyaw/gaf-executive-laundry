ALTER TABLE "CartItem" ALTER COLUMN "productId" DROP NOT NULL;

ALTER TABLE "CartItem"
ADD COLUMN "laundryPackageId" TEXT;

CREATE UNIQUE INDEX "CartItem_cartId_laundryPackageId_key"
ON "CartItem"("cartId", "laundryPackageId");

CREATE INDEX "CartItem_laundryPackageId_idx"
ON "CartItem"("laundryPackageId");

ALTER TABLE "CartItem"
ADD CONSTRAINT "CartItem_laundryPackageId_fkey"
FOREIGN KEY ("laundryPackageId") REFERENCES "LaundryPackage"("id")
ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "CartItem"
ADD CONSTRAINT "CartItem_exactly_one_item_type_check"
CHECK (("productId" IS NOT NULL) <> ("laundryPackageId" IS NOT NULL));
