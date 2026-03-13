-- CreateTable
CREATE TABLE "Plant" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "name" TEXT NOT NULL,
    "country" TEXT NOT NULL
);

-- CreateTable
CREATE TABLE "Operation" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "name" TEXT NOT NULL,
    "order" INTEGER NOT NULL
);

-- CreateTable
CREATE TABLE "CustomerType" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "name" TEXT NOT NULL,
    "clientCount" INTEGER NOT NULL DEFAULT 0,
    "basePrice" REAL NOT NULL
);

-- CreateTable
CREATE TABLE "VolumeRange" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "label" TEXT NOT NULL,
    "valueKg" REAL NOT NULL,
    "sortOrder" INTEGER NOT NULL
);

-- CreateTable
CREATE TABLE "OperationConfig" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "margin" REAL NOT NULL,
    "plantId" INTEGER NOT NULL,
    "operationId" INTEGER NOT NULL,
    "customerTypeId" INTEGER NOT NULL,
    "volumeRangeId" INTEGER NOT NULL,
    CONSTRAINT "OperationConfig_plantId_fkey" FOREIGN KEY ("plantId") REFERENCES "Plant" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "OperationConfig_operationId_fkey" FOREIGN KEY ("operationId") REFERENCES "Operation" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "OperationConfig_customerTypeId_fkey" FOREIGN KEY ("customerTypeId") REFERENCES "CustomerType" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "OperationConfig_volumeRangeId_fkey" FOREIGN KEY ("volumeRangeId") REFERENCES "VolumeRange" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "OperationConfig_plantId_operationId_customerTypeId_volumeRangeId_key" ON "OperationConfig"("plantId", "operationId", "customerTypeId", "volumeRangeId");
