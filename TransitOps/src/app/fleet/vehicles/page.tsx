import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/require-role";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { VehicleStatus } from "@prisma/client";

export const dynamic = "force-dynamic";

function qs(msg: string) {
    return encodeURIComponent(msg);
}

async function createVehicle(formData: FormData) {
    "use server";
    await requireRole(["FLEET_MANAGER", "ADMIN"]);

    const registrationNumber = String(formData.get("registrationNumber") ?? "").trim();
    const nameModel = String(formData.get("nameModel") ?? "").trim();
    const type = String(formData.get("type") ?? "").trim();
    const region = String(formData.get("region") ?? "").trim() || null;

    const maxLoadKg = Number(formData.get("maxLoadKg") ?? 0);
    const odometerKm = Number(formData.get("odometerKm") ?? 0);
    const acquisitionCost = String(formData.get("acquisitionCost") ?? "0");
    const status = String(formData.get("status") ?? "AVAILABLE") as VehicleStatus;

    if (!registrationNumber || !nameModel || !type) {
        redirect(`/fleet/vehicles?error=${qs("Please fill Registration Number, Model and Type.")}`);
    }
    if (!Number.isFinite(maxLoadKg) || maxLoadKg <= 0) {
        redirect(`/fleet/vehicles?error=${qs("Max Load must be a positive number.")}`);
    }
    if (!Number.isFinite(odometerKm) || odometerKm < 0) {
        redirect(`/fleet/vehicles?error=${qs("Odometer must be 0 or more.")}`);
    }

    try {
        await prisma.vehicle.create({
            data: {
                registrationNumber,
                nameModel,
                type,
                region,
                maxLoadKg,
                odometerKm,
                acquisitionCost: acquisitionCost as any,
                status,
            },
        });
    } catch (e: any) {
        // Unique constraint for registrationNumber
        if (e?.code === "P2002") {
            redirect(`/fleet/vehicles?error=${qs("Registration Number must be unique.")}`);
        }
        redirect(`/fleet/vehicles?error=${qs("Failed to create vehicle.")}`);
    }

    revalidatePath("/fleet/vehicles");
    redirect(`/fleet/vehicles?success=${qs("Vehicle created.")}`);
}

async function deleteVehicle(formData: FormData) {
    "use server";
    await requireRole(["FLEET_MANAGER", "ADMIN"]);

    const id = String(formData.get("id") ?? "");
    if (!id) redirect(`/fleet/vehicles?error=${qs("Missing vehicle id.")}`);

    await prisma.vehicle.delete({ where: { id } });
    revalidatePath("/fleet/vehicles");
    redirect(`/fleet/vehicles?success=${qs("Vehicle deleted.")}`);
}

export default async function VehiclesPage({
    searchParams,
}: {
    searchParams?: { error?: string; success?: string };
}) {
    await requireRole(["FLEET_MANAGER", "ADMIN"]);

    const vehicles = await prisma.vehicle.findMany({ orderBy: { createdAt: "desc" } });

    return (
        <div>
            <div className="flex items-start justify-between gap-4">
                <div>
                    <h1 className="text-xl font-semibold">Vehicles</h1>
                    <p className="text-sm text-white/70 mt-1">Vehicle registry (unique registration number).</p>
                </div>
            </div>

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

            <form action={createVehicle} className="mt-5 grid grid-cols-2 gap-3">
                <input className="h-11 rounded-xl bg-black/20 border border-white/10 px-3"
                    name="registrationNumber" placeholder="Registration Number (e.g. VAN-05)" />
                <input className="h-11 rounded-xl bg-black/20 border border-white/10 px-3"
                    name="nameModel" placeholder="Vehicle Model / Name" />
                <input className="h-11 rounded-xl bg-black/20 border border-white/10 px-3"
                    name="type" placeholder="Type (Van/Truck/...)" />
                <input className="h-11 rounded-xl bg-black/20 border border-white/10 px-3"
                    name="region" placeholder="Region (optional)" />
                <input className="h-11 rounded-xl bg-black/20 border border-white/10 px-3"
                    name="maxLoadKg" placeholder="Max Load (kg)" type="number" step="0.01" />
                <input className="h-11 rounded-xl bg-black/20 border border-white/10 px-3"
                    name="odometerKm" placeholder="Odometer (km)" type="number" />
                <input className="h-11 rounded-xl bg-black/20 border border-white/10 px-3"
                    name="acquisitionCost" placeholder="Acquisition Cost" />
                <select className="h-11 rounded-xl bg-black/20 border border-white/10 px-3" name="status" defaultValue="AVAILABLE">
                    <option value="AVAILABLE">Available</option>
                    <option value="ON_TRIP">On Trip</option>
                    <option value="IN_SHOP">In Shop</option>
                    <option value="RETIRED">Retired</option>
                </select>

                <button className="col-span-2 h-11 rounded-xl bg-white text-black font-medium hover:bg-white/90">
                    Add Vehicle
                </button>
            </form>

            <div className="mt-6 overflow-x-auto rounded-2xl border border-white/10">
                <table className="w-full text-sm">
                    <thead className="bg-white/5 text-white/70">
                        <tr>
                            <th className="text-left p-3">Reg No.</th>
                            <th className="text-left p-3">Model</th>
                            <th className="text-left p-3">Type</th>
                            <th className="text-left p-3">Max Load</th>
                            <th className="text-left p-3">Odometer</th>
                            <th className="text-left p-3">Status</th>
                            <th className="text-left p-3">Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {vehicles.map((v) => (
                            <tr key={v.id} className="border-t border-white/10">
                                <td className="p-3">{v.registrationNumber}</td>
                                <td className="p-3">{v.nameModel}</td>
                                <td className="p-3">{v.type}</td>
                                <td className="p-3">{v.maxLoadKg} kg</td>
                                <td className="p-3">{v.odometerKm} km</td>
                                <td className="p-3">{v.status}</td>
                                <td className="p-3">
                                    <form action={deleteVehicle}>
                                        <input type="hidden" name="id" value={v.id} />
                                        <button className="text-red-200 hover:underline">Delete</button>
                                    </form>
                                </td>
                            </tr>
                        ))}
                        {vehicles.length === 0 && (
                            <tr>
                                <td className="p-3 text-white/70" colSpan={7}>
                                    No vehicles yet.
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
}