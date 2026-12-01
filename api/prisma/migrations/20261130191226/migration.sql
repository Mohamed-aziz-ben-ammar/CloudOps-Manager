/*
  Warnings:

  - A unique constraint covering the columns `[userId,projectId]` on the table `TeamAssignment` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateIndex
CREATE UNIQUE INDEX "TeamAssignment_userId_projectId_key" ON "TeamAssignment"("userId", "projectId");
