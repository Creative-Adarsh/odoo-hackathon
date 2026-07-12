import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";

export default async function PostLoginPage({
    searchParams,
}: {
    searchParams: { role?: string };
}) {
    const session = await getServerSession(authOptions);
    if (!session) redirect("/login");

    const actualRole = (session as any).role as string | undefined;
    const selectedRole = searchParams.role;

    // If user selected role on login, enforce it strictly
    if (selectedRole && actualRole && selectedRole !== actualRole) {
        redirect(`/api/auth/signout?callbackUrl=${encodeURIComponent("/login?error=role")}`);
    }

    switch (actualRole) {
        case "DRIVER":
            redirect("/driver/dashboard");
        case "FLEET_MANAGER":
            redirect("/fleet/dashboard");
        case "SAFETY_OFFICER":
            redirect("/safety/dashboard");
        case "FINANCIAL_ANALYST":
            redirect("/finance/dashboard");
        case "ADMIN":
            redirect("/admin/dashboard");
        default:
            redirect("/login");
    }
}