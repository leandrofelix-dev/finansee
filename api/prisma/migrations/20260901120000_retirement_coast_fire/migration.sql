-- AlterTable
ALTER TABLE "user" ADD COLUMN "birth_date" DATE,
ADD COLUMN "retirement_age" INTEGER NOT NULL DEFAULT 60,
ADD COLUMN "planned_monthly_contribution" DOUBLE PRECISION NOT NULL DEFAULT 0,
ADD COLUMN "desired_monthly_income" DOUBLE PRECISION NOT NULL DEFAULT 0,
ADD COLUMN "real_return_rate_percent" DOUBLE PRECISION NOT NULL DEFAULT 4,
ADD COLUMN "withdrawal_rate_percent" DOUBLE PRECISION NOT NULL DEFAULT 4,
ADD COLUMN "target_coast_age" INTEGER;
