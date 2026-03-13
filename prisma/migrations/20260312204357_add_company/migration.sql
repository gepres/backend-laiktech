-- CreateTable
CREATE TABLE "Company" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "name" TEXT NOT NULL,
    "classColor" TEXT,
    "priceLink" TEXT,
    "customerTypeId" INTEGER NOT NULL,
    CONSTRAINT "Company_customerTypeId_fkey" FOREIGN KEY ("customerTypeId") REFERENCES "CustomerType" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_OperationConfig" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "margin" REAL NOT NULL,
    "plantId" INTEGER NOT NULL,
    "operationId" INTEGER NOT NULL,
    "customerTypeId" INTEGER NOT NULL,
    "companyId" INTEGER,
    "volumeRangeId" INTEGER NOT NULL,
    CONSTRAINT "OperationConfig_plantId_fkey" FOREIGN KEY ("plantId") REFERENCES "Plant" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "OperationConfig_operationId_fkey" FOREIGN KEY ("operationId") REFERENCES "Operation" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "OperationConfig_customerTypeId_fkey" FOREIGN KEY ("customerTypeId") REFERENCES "CustomerType" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "OperationConfig_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "OperationConfig_volumeRangeId_fkey" FOREIGN KEY ("volumeRangeId") REFERENCES "VolumeRange" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
INSERT INTO "new_OperationConfig" ("customerTypeId", "id", "margin", "operationId", "plantId", "volumeRangeId") SELECT "customerTypeId", "id", "margin", "operationId", "plantId", "volumeRangeId" FROM "OperationConfig";
DROP TABLE "OperationConfig";
ALTER TABLE "new_OperationConfig" RENAME TO "OperationConfig";
CREATE UNIQUE INDEX "OperationConfig_plantId_operationId_customerTypeId_companyId_volumeRangeId_key" ON "OperationConfig"("plantId", "operationId", "customerTypeId", "companyId", "volumeRangeId");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
