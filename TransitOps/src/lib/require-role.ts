import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";

export async function requireRole(roles: string[]) {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login");

  const role = (session as any).role as string | undefined;
  if (!role || !roles.includes(role)) redirect("/post-login");

  return { session, role };
}
