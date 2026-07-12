import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";

export default async function SafetyDashboardPage() {
    const session = await getServerSession(authOptions);
    if (!session) redirect("/login");

    const role = (session as any).role as string | undefined;
    if (role !== "SAFETY_OFFICER") redirect("/post-login");

    return (
        <main style={{ padding: 20 }}>
            <header style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div>
                    <h1 style={{ fontSize: 22, fontWeight: 700 }}>Safety Officer Dashboard</h1>
                    <p style={{ opacity: 0.7, marginTop: 6 }}>
                        Signed in as {(session.user?.email ?? "unknown")}
                    </p>
                </div>

                <a href="/api/auth/signout?callbackUrl=/login" style={{ textDecoration: "underline" }}>
                    Sign out
                </a>
            </header>

            <section style={{ marginTop: 20 }}>
                <div style={{ padding: 16, border: "1px solid rgba(255,255,255,0.12)", borderRadius: 12 }}>
                    <div style={{ fontWeight: 600 }}>Coming next for Safety Officer</div>
                    <ul style={{ marginTop: 10, opacity: 0.8 }}>
                        <li>• Driver management (CRUD)</li>
                        <li>• License expiry tracking</li>
                        <li>• Safety score monitoring</li>
                    </ul>
                </div>
            </section>
        </main>
    );
}