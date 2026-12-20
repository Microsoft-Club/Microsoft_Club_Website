-- CreateEnum
CREATE TYPE "BlogStatus" AS ENUM ('Pending', 'Published', 'Rejected');

-- AlterTable: existing posts stay public
ALTER TABLE "Blog" ADD COLUMN     "status" "BlogStatus" NOT NULL DEFAULT 'Published',
ADD COLUMN     "submitterEmail" TEXT,
ADD COLUMN     "reviewedAt" TIMESTAMP(3);

-- CreateIndex
CREATE INDEX "Blog_status_idx" ON "Blog"("status");
