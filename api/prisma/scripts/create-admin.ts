import "../../src/config/load-root-env.js";
import { auth } from "../../src/infrastructure/auth/auth.js";
import { prisma } from "../../src/infrastructure/prisma/client.js";

/**
 * Cria (se necessário) e promove um usuário a admin.
 *
 * Uso:
 *   npm run create-admin -- <email>                     (promove usuário já cadastrado)
 *   npm run create-admin -- <email> <senha> [nome]      (cria a conta e promove)
 */
async function main() {
  const email = process.argv[2]?.trim();
  const password = process.argv[3]?.trim();
  const name = process.argv[4]?.trim() || email?.split("@")[0] || "Administrador";

  if (!email) {
    console.error("Uso: npm run create-admin -- <email> [senha] [nome]");
    process.exit(1);
  }

  let user = await prisma.usuario.findUnique({ where: { email } });

  if (!user) {
    if (!password) {
      console.error(
        `Usuário com email "${email}" não encontrado.\n` +
          "Cadastre-o pelo app, ou informe uma senha para criá-lo agora:\n" +
          `  npm run create-admin -- ${email} <senha> [nome]`
      );
      process.exit(1);
    }

    if (password.length < 8) {
      console.error("A senha deve ter ao menos 8 caracteres.");
      process.exit(1);
    }

    await auth.api.signUpEmail({ body: { email, password, name } });
    user = await prisma.usuario.findUnique({ where: { email } });

    if (!user) {
      console.error("Falha ao criar o usuário.");
      process.exit(1);
    }

    console.log(`Usuário "${email}" criado.`);
  }

  if (user.role === "admin") {
    console.log(`Usuário "${email}" já é admin.`);
    return;
  }

  await prisma.usuario.update({ where: { email }, data: { role: "admin" } });
  console.log(`Usuário "${email}" promovido a admin com sucesso.`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(() => {
    void prisma.$disconnect();
  });
