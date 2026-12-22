import { inngest } from "@/lib/inngest/client";
import { sendWelcomeEmail } from "@/lib/resend/send.wellcome.email";

export const signUpEmail = inngest.createFunction(
  { id: "sign-up-email" },
  { event: "app/user.created" },

  async ({ event, step }) => {
    return await step.run("send-welcome-email", async () => {
      if (!process.env.RESEND_API_KEY) {
        return {
          success: false,
          skipped: true,
          message: "RESEND_API_KEY is not configured; welcome email skipped.",
        };
      }

      const appUrl = process.env.NEXT_PUBLIC_APP_URL;
      if (!appUrl) {
        return {
          success: false,
          skipped: true,
          message: "NEXT_PUBLIC_APP_URL is not configured; welcome email skipped.",
        };
      }

      const {
        data: { email, name },
      } = event;

      const introText =
        "EyeDoc provides AI-assisted retinal OCT screening support and consultation workflows. Upload a grayscale OCT scan to receive a screening prediction and consult a qualified ophthalmologist for clinical evaluation.";

      const result = await sendWelcomeEmail({
        email,
        name,
        intro: introText,
      });

      if (result.skipped) {
        return {
          success: false,
          skipped: true,
          message: "Email service unavailable; skipped gracefully.",
        };
      }

      return {
        success: true,
        message: "Welcome email sent successfully.",
      };
    });
  },
);
