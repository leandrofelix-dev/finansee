-- Drop legacy percentage-based category allocation; meta is only limite_maximo (R$).
ALTER TABLE "categoria" DROP COLUMN IF EXISTS "percentual_alocacao";
