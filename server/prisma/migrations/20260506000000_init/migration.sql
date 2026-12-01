-- CreateInitialTables
CREATE TYPE "DepartmentStatus" AS ENUM ('active', 'inactive');
CREATE TYPE "DesignationStatus" AS ENUM ('active', 'inactive');
CREATE TYPE "EmployeeStatus" AS ENUM ('active', 'inactive', 'resigned');

CREATE TABLE "Department" (
    "id" UUID NOT NULL PRIMARY KEY DEFAULT gen_random_uuid(),
    "name" TEXT NOT NULL UNIQUE,
    "code" TEXT NOT NULL UNIQUE,
    "description" TEXT,
    "status" "DepartmentStatus" NOT NULL DEFAULT 'active',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE "Designation" (
    "id" UUID NOT NULL PRIMARY KEY DEFAULT gen_random_uuid(),
    "title" TEXT NOT NULL,
    "code" TEXT NOT NULL UNIQUE,
    "departmentId" UUID NOT NULL,
    "level" TEXT NOT NULL,
    "description" TEXT,
    "minSalary" DOUBLE PRECISION,
    "maxSalary" DOUBLE PRECISION,
    "status" "DesignationStatus" NOT NULL DEFAULT 'active',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Designation_departmentId_fkey" FOREIGN KEY ("departmentId") REFERENCES "Department"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Designation_title_departmentId_key" UNIQUE ("title", "departmentId")
);

CREATE TABLE "Employee" (
    "id" UUID NOT NULL PRIMARY KEY DEFAULT gen_random_uuid(),
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL UNIQUE,
    "phone" TEXT,
    "password" TEXT NOT NULL,
    "status" "EmployeeStatus" NOT NULL DEFAULT 'active',
    "designationId" UUID,
    "departmentId" UUID,
    "joinDate" TIMESTAMP(3),
    "salary" DOUBLE PRECISION,
    "address" TEXT,
    "emergencyContact" TEXT,
    "image" TEXT,
    "imageKitId" TEXT,
    "notes" TEXT,
    "mustChangePassword" BOOLEAN NOT NULL DEFAULT true,
    "lastLoginAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Employee_designationId_fkey" FOREIGN KEY ("designationId") REFERENCES "Designation"("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "Employee_departmentId_fkey" FOREIGN KEY ("departmentId") REFERENCES "Department"("id") ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE INDEX "Department_name_idx" ON "Department"("name");
CREATE INDEX "Department_code_idx" ON "Department"("code");
CREATE INDEX "Designation_departmentId_idx" ON "Designation"("departmentId");
CREATE INDEX "Designation_code_idx" ON "Designation"("code");
CREATE INDEX "Employee_email_idx" ON "Employee"("email");
CREATE INDEX "Employee_designationId_idx" ON "Employee"("designationId");
CREATE INDEX "Employee_departmentId_idx" ON "Employee"("departmentId");
