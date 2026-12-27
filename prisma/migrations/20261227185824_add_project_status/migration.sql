-- CreateEnum
CREATE TYPE "ProjectStatus" AS ENUM ('IN_DEVELOPMENT', 'DEPLOYED');

-- AlterTable
ALTER TABLE "Project"
ADD COLUMN "status" "ProjectStatus" NOT NULL DEFAULT 'DEPLOYED';
