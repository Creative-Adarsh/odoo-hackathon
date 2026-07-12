"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";
import { useSearchParams } from "next/navigation";

export default function AdminVerifyPage() {
    const sp = useSearchParams();
    const challengeId = sp.get("challengeId") ?? "";

    const [code, setCode] = useState("");
    const [error, setError] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);

    return (
        <div className="min-h-screen bg-[#0b0f14] text-[#e8eef6] flex items-center justify-center px-4">
            <div className="w-full max-w-md rounded-2xl border border-white/10 bg-white/5 backdrop-blur p-6">
                <h1 className="text-xl font-semibold">Admin Verification</h1>
                <p className="text-sm text-white/70 mt-1">
                    Enter the 6-digit code sent to the admin email.
                </p>

                <div className="grid gap-3 mt-6">
                    <label className="text-xs text-white/70">Verification code</label>
                    <input
                        className="h-11 rounded-xl bg-black/20 border border-white/10 px-3 outline-none focus:border-white/30 tracking-widest"
                        value={code}
                        onChange={(e) => setCode(e.target.value)}
                        placeholder="123456"
                        inputMode="numeric"
                    />

                    {error && (
                        <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-100">
                            {error}
                        </div>
                    )}

                    <button
                        disabled={!challengeId || loading}
                        onClick={async () => {
                            setError(null);
                            setLoading(true);
                            const res = await signIn("admin-otp", {
                                challengeId,
                                code,
                                callbackUrl: "/admin/dashboard",
                                redirect: false,
                            });
                            setLoading(false);

                            if (res?.ok) window.location.href = "/admin/dashboard";
                            else setError("Invalid or expired code. Please try again.");
                        }}
                        className="mt-2 h-11 rounded-xl bg-white text-black font-medium hover:bg-white/90 disabled:opacity-60"
                    >
                        {loading ? "Verifying..." : "Verify & Continue"}
                    </button>

                    <a href="/login" className="text-sm text-white/70 hover:text-white mt-2">
                        Back to login
                    </a>
                </div>
            </div>
        </div>
    );
}