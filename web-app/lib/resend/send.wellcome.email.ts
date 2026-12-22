import { Resend } from "resend";
import { WELCOME_EMAIL_TEMPLATE } from "@/lib/resend/email.templates/wellcome.email.template";

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export async function sendWelcomeEmail({ email, name }: WelcomeEmailData) {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    return { skipped: true as const, data: null };
  }

  const resend = new Resend(apiKey);
  const safeName = escapeHtml(name || "User");
  const html = WELCOME_EMAIL_TEMPLATE.replace("{{name}}", safeName);
  const fromAddress = process.env.RESEND_FROM_EMAIL || "EyeDoc <onboarding@resend.dev>";

  const data = await resend.emails.send({
    from: fromAddress,
    to: email,
    subject: "Welcome to EyeDoc",
    html,
  });

  return { skipped: false as const, data };
}
