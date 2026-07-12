import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/require-role";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { DriverStatus } from "@prisma/client";

export const dynamic = "force-dynamic";

function qs(msg: string) {
    return encodeURIComponent(msg);
}

async function createDriver(formData: FormData) {
    "use server";
    await requireRole(["SAFETY_OFFICER", "ADMIN"]);

    const name = String(formData.get("name") ?? "").trim();
    const licenseNumber = String(formData.get("licenseNumber") ?? "").trim();
    const licenseCategory = String(formData.get("licenseCategory") ?? "").trim();
    const licenseExpiryDateRaw = String(formData.get("licenseExpiryDate") ?? "").trim();
    const contactNumber = String(formData.get("contactNumber") ?? "").trim() || null;
    const safetyScore = Number(formData.get("safetyScore") ?? 100);
    const status = String(formData.get("status") ?? "AVAILABLE") as DriverStatus;

    if (!name || !licenseNumber || !licenseCategory || !licenseExpiryDateRaw) {
        redirect(`/safety/drivers?error=${qs("Please fill Name, License Number, Category, Expiry Date.")}`);
    }

    const licenseExpiryDate = new Date(licenseExpiryDateRaw);
    if (Number.isNaN(licenseExpiryDate.getTime())) {
        redirect(`/safety/drivers?error=${qs("Invalid expiry date.")}`);
    }

    try {
        await prisma.driver.create({
            data: {
                name,
                licenseNumber,
                licenseCategory,
                licenseExpiryDate,
                contactNumber,
                safetyScore: Number.isFinite(safetyScore) ? safetyScore : 100,
                status,
            },
        });
    } catch (e: any) {
        if (e?.code === "P2002") {
            redirect(`/safety/drivers?error=${qs("License Number must be unique.")}`);
        }
        redirect(`/safety/drivers?error=${qs("Failed to create driver.")}`);
    }

    revalidatePath("/safety/drivers");
    redirect(`/safety/drivers?success=${qs("Driver created.")}`);
}

async function deleteDriver(formData: FormData) {
    "use server";
    await requireRole(["SAFETY_OFFICER", "ADMIN"]);

    const id = String(formData.get("id") ?? "");
    if (!id) redirect(`/safety/drivers?error=${qs("Missing driver id.")}`);

    await prisma.driver.delete({ where: { id } });
    revalidatePath("/safety/drivers");
    redirect(`/safety/drivers?success=${qs("Driver deleted.")}`);
}

export default async function DriversPage({
    searchParams,
}: {
    searchParams?: { error?: string; success?: string };
}) {
    await requireRole(["SAFETY_OFFICER", "ADMIN"]);

    const drivers = await prisma.driver.findMany({ orderBy: { createdAt: "desc" } });

    return (
        <div>
            <h1 className="text-xl font-semibold">Drivers</h1>
            <p className="text-sm text-white/70 mt-1">Driver profiles + compliance (license expiry).</p>

            {(searchParams?.error || searchParams?.success) && (
                <div
                    className={[
                        "mt-4 rounded-xl border px-3 py-2 text-sm",
                        searchParams?.error
                            ? "border-red-500/30 bg-red-500/10 text-red-100"
                            : "border-emerald-500/30 bg-emerald-500/10 text-emerald-100",
                    ].join(" ")}
                >
                    {searchParams?.error ?? searchParams?.success}
                </div>
            )}

            <form action={createDriver} className="mt-5 grid grid-cols-2 gap-3">
                <input className="h-11 rounded-xl bg-black/20 border border-white/10 px-3" name="name" placeholder="Name" />
                <input className="h-11 rounded-xl bg-black/20 border border-white/10 px-3" name="contactNumber" placeholder="Contact (optional)" />
                <input className="h-11 rounded-xl bg-black/20 border border-white/10 px-3" name="licenseNumber" placeholder="License Number" />
                <input className="h-11 rounded-xl bg-black/20 border border-white/10 px-3" name="licenseCategory" placeholder="License Category" />
                <input className="h-11 rounded-xl bg-black/20 border border-white/10 px-3" name="licenseExpiryDate" type="date" />
                <input className="h-11 rounded-xl bg-black/20 border border-white/10 px-3" name="safetyScore" type="number" step="0.1" placeholder="Safety Score (default 100)" />
                <select className="h-11 rounded-xl bg-black/20 border border-white/10 px-3 col-span-2" name="status" defaultValue="AVAILABLE">
                    <option value="AVAILABLE">Available</option>
                    <option value="ON_TRIP">On Trip</option>
                    <option value="OFF_DUTY">Off Duty</option>
                    <option value="SUSPENDED">Suspended</option>
                </select>

                <button className="col-span-2 h-11 rounded-xl bg-white text-black font-medium hover:bg-white/90">
                    Add Driver
                </button>
            </form>

            <div className="mt-6 overflow-x-auto rounded-2xl border border-white/10">
                <table className="w-full text-sm">
                    <thead className="bg-white/5 text-white/70">
                        <tr>
                            <th className="text-left p-3">Name</th>
                            <th className="text-left p-3">License</th>
                            <th className="text-left p-3">Expiry</th>
                            <th className="text-left p-3">Status</th>
                            <th className="text-left p-3">Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {drivers.map((d) => (
                            <tr key={d.id} className="border-t border-white/10">
                                <td className="p-3">{d.name}</td>
                                <td className="p-3">{d.licenseNumber}</td>
                                <td className="p-3">{d.licenseExpiryDate.toISOString().slice(0, 10)}</td>
                                <td className="p-3">{d.status}</td>
                                <td className="p-3">
                                    <form action={deleteDriver}>
                                        <input type="hidden" name="id" value={d.id} />
                                        <button className="text-red-200 hover:underline">Delete</button>
                                    </form>
                                </td>
                            </tr>
                        ))}
                        {drivers.length === 0 && (
                            <tr>
                                <td className="p-3 text-white/70" colSpan={5}>
                                    No drivers yet.
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
}