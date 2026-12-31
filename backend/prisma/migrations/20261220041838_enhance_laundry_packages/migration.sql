-- AlterTable
ALTER TABLE "LaundryPackage" ADD COLUMN     "category" TEXT NOT NULL DEFAULT 'WASHING_DRYING',
ADD COLUMN     "imageUrl" TEXT,
ADD COLUMN     "includes" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "isFeatured" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "turnaroundHours" INTEGER;

-- CreateIndex
CREATE INDEX "LaundryPackage_category_isActive_idx" ON "LaundryPackage"("category", "isActive");
