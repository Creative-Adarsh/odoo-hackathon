import { requireRole } from "@/lib/require-role";

export default async function SafetyLayout({ children }: { children: React.ReactNode }) {
    await requireRole(["SAFETY_OFFICER", "ADMIN"]);

    return (
        <div className="min-h-screen bg-[#0b0f14] text-[#e8eef6]">
            <div className="mx-auto max-w-6xl px-4 py-6">
                <div className="flex gap-6">
                    <aside className="w-64 shrink-0 rounded-2xl border border-white/10 bg-white/5 p-4 h-fit">
                        <div className="text-lg font-semibold">Safety</div>
                        <nav className="mt-4 grid gap-2 text-sm text-white/80">
                            <a className="rounded-xl px-3 py-2 hover:bg-white/5" href="/safety/dashboard">Dashboard</a>
                            <a className="rounded-xl px-3 py-2 hover:bg-white/5" href="/safety/drivers">Drivers</a>
                            <a className="rounded-xl px-3 py-2 hover:bg-white/5" href="/api/auth/signout?callbackUrl=/login">Sign out</a>
                        </nav>
                    </aside>

                    <main className="flex-1 rounded-2xl border border-white/10 bg-white/5 p-5">
                        {children}
                    </main>
                </div>
            </div>
        </div>
    );
}