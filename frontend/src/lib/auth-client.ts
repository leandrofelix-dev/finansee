import { createAuthClient } from "better-auth/react";
import { apiBaseUrl } from "@/config/env";

export const authClient = createAuthClient({
  baseURL: apiBaseUrl(),
  basePath: "/api/v1/auth",
});

export const { useSession, signIn, signUp, signOut, updateUser } = authClient;
