"use client";

import { useMemo, useState } from "react";
import { signIn } from "next-auth/react";

type Role = "DRIVER" | "FLEET_MANAGER" | "SAFETY_OFFICER" | "FINANCIAL_ANALYST";

const ROLE_OPTIONS: { label: string; value: Role }[] = [
    { label: "Driver", value: "DRIVER" },
    { label: "Fleet Manager", value: "FLEET_MANAGER" },
    { label: "Safety Officer", value: "SAFETY_OFFICER" },
    { label: "Financial Analyst", value: "FINANCIAL_ANALYST" },
];

export default function LoginPage() {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [role, setRole] = useState<Role | "">("");
    const [error, setError] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);

    const roleLabel = useMemo(
        () => ROLE_OPTIONS.find((r) => r.value === role)?.label ?? "",
        [role]
    );

    async function handleLogin() {
        setError(null);
        setLoading(true);
        try {
            const res = await fetch("/api/auth/prelogin", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email, password, role: role || null }),
            });
            const data = await res.json();

            if (!data.ok) {
                const msg =
                    data.error === "ROLE_REQUIRED"
                        ? "Please select your role."
                        : data.error === "ROLE_MISMATCH"
                            ? "Role does not match your account. Select the correct role."
                            : "Invalid email or password.";
                setError(msg);
                return;
            }

            if (data.mode === "ADMIN_OTP") {
                window.location.href = `/admin/verify?challengeId=${encodeURIComponent(
                    data.challengeId
                )}`;
                return;
            }

            // Normal users
            const callbackUrl = `/post-login?role=${encodeURIComponent(String(role))}`;
            const r = await signIn("credentials", {
                email,
                password,
                role,
                callbackUrl,
                redirect: true,
            });

            if (r?.error) setError("Login failed. Please try again.");
        } finally {
            setLoading(false);
        }
    }

    async function handleGoogle() {
        setError(null);
        if (!role) {
            setError("Select your role before continuing with Google.");
            return;
        }
        await signIn("google", {
            callbackUrl: `/post-login?role=${encodeURIComponent(String(role))}`,
        });
    }

    return (
        <div className="min-h-screen bg-[#0b0f14] text-[#e8eef6] flex items-center justify-center px-4">
            <div className="w-full max-w-md rounded-2xl border border-white/10 bg-white/5 backdrop-blur p-6 shadow-[0_20px_80px_rgba(0,0,0,0.45)]">
                <div className="mb-6">
                    <h1 className="text-2xl font-semibold tracking-tight">TransitOps</h1>
                    <p className="text-sm text-white/70 mt-1">
                        Sign in to manage transport operations.
                    </p>
                </div>

                <div className="grid gap-3">
                    <label className="text-xs text-white/70">Email</label>
                    <input
                        className="h-11 rounded-xl bg-black/20 border border-white/10 px-3 outline-none focus:border-white/30"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="name@company.com"
                        autoComplete="email"
                    />

                    <label className="text-xs text-white/70 mt-2">Password</label>
                    <input
                        className="h-11 rounded-xl bg-black/20 border border-white/10 px-3 outline-none focus:border-white/30"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••"
                        type="password"
                        autoComplete="current-password"
                    />

                    <label className="text-xs text-white/70 mt-2">Role</label>
                    <select
                        className="h-11 rounded-xl bg-black/20 border border-white/10 px-3 outline-none focus:border-white/30"
                        value={role}
                        onChange={(e) => setRole(e.target.value as any)}
                    >
                        <option value="">Select role (Admin is not selectable)</option>
                        {ROLE_OPTIONS.map((r) => (
                            <option key={r.value} value={r.value}>
                                {r.label}
                            </option>
                        ))}
                    </select>

                    {error && (
                        <div className="mt-2 rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-100">
                            {error}
                        </div>
                    )}

                    <button
                        onClick={handleLogin}
                        disabled={loading}
                        className="mt-4 h-11 rounded-xl bg-white text-black font-medium hover:bg-white/90 disabled:opacity-60"
                    >
                        {loading ? "Signing in..." : "Sign in"}
                    </button>

                    <button
                        onClick={handleGoogle}
                        className="h-11 rounded-xl border border-white/15 bg-white/0 hover:bg-white/5 font-medium"
                    >
                        Continue with Google
                    </button>

                    <div className="mt-3 flex items-center justify-between text-sm text-white/70">
                        <a href="/forgot-password" className="hover:text-white">
                            Forgot password?
                        </a>
                        <a href="/register" className="hover:text-white">
                            Create account
                        </a>
                    </div>

                    <div className="mt-2 text-xs text-white/50">
                        Tip: If you are Admin, leave Role unselected. You’ll be asked for an email code.
                    </div>
                </div>
            </div>
        </div>
    );
}