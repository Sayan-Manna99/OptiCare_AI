export const WELCOME_EMAIL_TEMPLATE = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Welcome to EyeDoc</title>
</head>
<body style="margin:0; padding:0; background-color:#f4f6f8; font-family:Arial, Helvetica, sans-serif;">

  <table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="background-color:#f4f6f8; padding:40px 20px;">
    <tr>
      <td align="center">

        <table width="100%" cellpadding="0" cellspacing="0" role="presentation"
          style="max-width:600px; background:#ffffff; border-radius:8px; padding:40px; border:1px solid #e5e7eb;">

          <tr>
            <td style="padding-bottom:20px;">
              <h1 style="margin:0; font-size:24px; color:#111827;">
                Welcome to EyeDoc, {{name}}
              </h1>
            </td>
          </tr>

          <tr>
            <td style="padding-bottom:20px;">
              <p style="margin:0; font-size:16px; line-height:1.6; color:#374151;">
                Your account has been created on <strong>EyeDoc – AI-Based Retinal Disease Detection and Online Doctor Consultation Platform</strong>.
              </p>
            </td>
          </tr>

          <tr>
            <td style="padding-bottom:20px;">
              <p style="margin:0; font-size:16px; line-height:1.6; color:#374151;">
                You can upload grayscale retinal OCT scans to receive AI-assisted screening predictions across four categories: CNV, DME, DRUSEN, and NORMAL.
              </p>
            </td>
          </tr>

          <tr>
            <td style="padding-bottom:25px;">
              <p style="margin:0 0 10px 0; font-weight:600; color:#111827;">
                Important note:
              </p>
              <p style="margin:0; color:#4b5563; font-size:14px; line-height:1.6;">
                EyeDoc provides AI-assisted screening support for informational purposes only. Results are not clinically confirmed diagnoses. Always consult a qualified ophthalmologist for medical decisions.
              </p>
            </td>
          </tr>

          <tr>
            <td style="padding-top:20px; border-top:1px solid #e5e7eb;">
              <p style="margin:0; font-size:12px; color:#9ca3af; line-height:1.5;">
                © ${new Date().getFullYear()} EyeDoc. All rights reserved.
              </p>
            </td>
          </tr>

        </table>

      </td>
    </tr>
  </table>

</body>
</html>
`;
