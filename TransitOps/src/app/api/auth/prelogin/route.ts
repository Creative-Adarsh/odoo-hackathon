import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { sendAdminOtpEmail } from "@/lib/mailer";

function sixDigitCode() {
  return String(Math.floor(100000 + Math.random() * 900000));
}

export async function POST(req: Request) {
  const { email, password, role } = await req.json();

  const normEmail = String(email ?? "").toLowerCase().trim();
  const pw = String(password ?? "");

  if (!normEmail || !pw) {
    return NextResponse.json({ ok: false, error: "MISSING_FIELDS" }, { status: 400 });
  }

  const user = await prisma.user.findUnique({ where: { email: normEmail } });
  if (!user) {
    return NextResponse.json({ ok: false, error: "INVALID_CREDENTIALS" }, { status: 401 });
  }

  const okPw = await bcrypt.compare(pw, user.passwordHash);
  if (!okPw) {
    return NextResponse.json({ ok: false, error: "INVALID_CREDENTIALS" }, { status: 401 });
  }

  // Admin flow: role must be empty on UI
  if (user.role === "ADMIN") {
    const code = sixDigitCode();
    const codeHash = await bcrypt.hash(code, 10);

    const challenge = await prisma.adminOtpChallenge.create({
      data: {
        userId: user.id,
        codeHash,
        expiresAt: new Date(Date.now() + 10 * 60 * 1000),
      },
    });

    await sendAdminOtpEmail(user.email, code);

    return NextResponse.json({
      ok: true,
      mode: "ADMIN_OTP",
      challengeId: challenge.id,
    });
  }

  // Non-admin must select role
  if (!role) {
    return NextResponse.json({ ok: false, error: "ROLE_REQUIRED" }, { status: 400 });
  }

  if (role !== user.role) {
    return NextResponse.json({ ok: false, error: "ROLE_MISMATCH" }, { status: 403 });
  }

  return NextResponse.json({ ok: true, mode: "NORMAL" });
}