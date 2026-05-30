import nodemailer from "nodemailer";

export type EmailOptions = {
  to: string[];
  subject: string;
  body: string;
  attachments?: { filename: string; path: string }[];
};

function createTransport() {
  if (process.env.SMTP_HOST) {
    return nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT ?? 587),
      secure: process.env.SMTP_SECURE === "true",
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });
  }
  // Fallback: ethereal (dev/test)
  return null;
}

export async function sendEmail(options: EmailOptions): Promise<{ success: boolean; error?: string }> {
  try {
    let transport = createTransport();

    if (!transport) {
      const testAccount = await nodemailer.createTestAccount();
      transport = nodemailer.createTransport({
        host: "smtp.ethereal.email",
        port: 587,
        secure: false,
        auth: { user: testAccount.user, pass: testAccount.pass },
      });
    }

    const fromName = process.env.EMAIL_FROM_NAME ?? "Froebel Enrollment System";
    const fromEmail = process.env.EMAIL_FROM ?? "enrollment@froebel.test";

    const info = await transport.sendMail({
      from: `"${fromName}" <${fromEmail}>`,
      to: options.to.join(", "),
      subject: options.subject,
      text: options.body,
      html: `<div style="font-family:sans-serif;max-width:600px">${options.body.replace(/\n/g, "<br>")}</div>`,
      attachments: options.attachments,
    });

    console.log("Email sent:", info.messageId);
    return { success: true };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error("Email error:", msg);
    return { success: false, error: msg };
  }
}
