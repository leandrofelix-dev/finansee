import { auth } from "../../infrastructure/auth/auth.js";
import { prisma } from "../../infrastructure/prisma/client.js";

export type AdminUserListItem = {
  id: string;
  name: string;
  email: string;
  image: string | null;
  role: string;
  banned: boolean;
  banReason: string | null;
  banExpires: Date | null;
  createdAt: Date;
};

const listSelect = {
  id: true,
  name: true,
  email: true,
  image: true,
  role: true,
  banned: true,
  banReason: true,
  banExpires: true,
  createdAt: true,
} as const;

export async function listUsers(params: { q?: string; skip: number; take: number }) {
  const where = params.q
    ? {
        OR: [
          { name: { contains: params.q, mode: "insensitive" as const } },
          { email: { contains: params.q, mode: "insensitive" as const } },
        ],
      }
    : {};

  const [items, total] = await Promise.all([
    prisma.usuario.findMany({
      where,
      select: listSelect,
      orderBy: { createdAt: "desc" },
      skip: params.skip,
      take: params.take,
    }),
    prisma.usuario.count({ where }),
  ]);

  return { items: items as AdminUserListItem[], total };
}

export async function getUserById(id: string) {
  return prisma.usuario.findUnique({ where: { id }, select: listSelect });
}

/** Remove todos os dados do usuário em uma transação, respeitando as FKs. */
export async function deleteUserCascade(userId: string) {
  await prisma.$transaction(async (tx) => {
    await tx.movimentacao.deleteMany({ where: { usuarioId: userId } });
    await tx.compraParcelada.deleteMany({ where: { usuarioId: userId } });
    await tx.faturaCartao.deleteMany({ where: { usuarioId: userId } });
    await tx.cartao.deleteMany({ where: { usuarioId: userId } });
    await tx.despesaFixa.deleteMany({ where: { usuarioId: userId } });
    await tx.divida.deleteMany({ where: { usuarioId: userId } });
    await tx.categoria.deleteMany({ where: { usuarioId: userId } });
    await tx.entrada.deleteMany({ where: { usuarioId: userId } });
    await tx.movimentoPatrimonial.deleteMany({ where: { usuarioId: userId } });
    await tx.posicaoPatrimonial.deleteMany({ where: { usuarioId: userId } });
    await tx.notificacao.deleteMany({ where: { usuarioId: userId } });
    await tx.inscricaoPush.deleteMany({ where: { usuarioId: userId } });
    await tx.session.deleteMany({ where: { userId } });
    await tx.account.deleteMany({ where: { userId } });
    await tx.usuario.delete({ where: { id: userId } });
  });
}

export async function setBan(userId: string, params: { banned: boolean; reason?: string | null }) {
  const updated = await prisma.usuario.update({
    where: { id: userId },
    data: {
      banned: params.banned,
      banReason: params.banned ? params.reason ?? null : null,
      banExpires: null,
    },
    select: listSelect,
  });

  if (params.banned) {
    // Logout forçado ao banir.
    await prisma.session.deleteMany({ where: { userId } });
  }

  return updated as AdminUserListItem;
}

export async function resetPassword(userId: string, newPassword: string) {
  const ctx = await auth.$context;
  const hash = await ctx.password.hash(newPassword);

  const result = await prisma.account.updateMany({
    where: { userId, providerId: "credential" },
    data: { password: hash },
  });

  if (result.count === 0) {
    return { updated: false };
  }

  // Revoga sessões existentes após a troca de senha.
  await prisma.session.deleteMany({ where: { userId } });
  return { updated: true };
}
