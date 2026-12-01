/*
  Warnings:

  - You are about to drop the column `composition` on the `Fabric` table. All the data in the column will be lost.
  - You are about to drop the column `image` on the `Fabric` table. All the data in the column will be lost.
  - You are about to drop the column `imageKitId` on the `Fabric` table. All the data in the column will be lost.
  - You are about to drop the column `weight` on the `Fabric` table. All the data in the column will be lost.
  - You are about to drop the column `width` on the `Fabric` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "Fabric" DROP COLUMN "composition",
DROP COLUMN "image",
DROP COLUMN "imageKitId",
DROP COLUMN "weight",
DROP COLUMN "width";
