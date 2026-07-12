import nodemailer from "nodemailer";

export async function sendAdminOtpEmail(to: string, code: string) {
  const host = process.env.SMTP_HOST;
  const port = process.env.SMTP_PORT ? Number(process.env.SMTP_PORT) : undefined;
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  const from = process.env.SMTP_FROM || "no-reply@transitops";

  // Hackathon fallback: if SMTP not configured, print OTP in server terminal
  if (!host || !port || !user || !pass) {
    console.log(`\n[ADMIN OTP] To: ${to}  Code: ${code}\n`);
    return;
  }

  const transporter = nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: { user, pass },
  });

  await transporter.sendMail({
    from,
    to,
    subject: "TransitOps Admin Verification Code",
    text: `Your TransitOps admin verification code is: ${code}\n\nThis code expires in 10 minutes.`,
  });
}