/*
  Warnings:

  - Added the required column `workspaceId` to the `TransactionRequest` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE `transactionrequest` ADD COLUMN `workspaceId` INTEGER NOT NULL;

-- CreateIndex
CREATE INDEX `TransactionRequest_workspaceId_status_idx` ON `TransactionRequest`(`workspaceId`, `status`);

-- AddForeignKey
ALTER TABLE `TransactionRequest` ADD CONSTRAINT `TransactionRequest_workspaceId_fkey` FOREIGN KEY (`workspaceId`) REFERENCES `Workspace`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
