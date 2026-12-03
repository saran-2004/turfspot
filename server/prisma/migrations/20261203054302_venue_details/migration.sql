-- AlterTable
ALTER TABLE "Court" ADD COLUMN     "size" TEXT,
ADD COLUMN     "surface" TEXT;

-- AlterTable
ALTER TABLE "Venue" ADD COLUMN     "rules" TEXT[] DEFAULT ARRAY[]::TEXT[];
