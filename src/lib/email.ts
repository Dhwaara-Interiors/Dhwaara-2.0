import nodemailer from 'nodemailer';

const transporter = nodemailer.createTransport({
  host: 'smtp.hostinger.com',
  port: 465,
  secure: true, // SSL
  auth: {
    user: process.env.EMAIL_USER,   // e.g. contact@dhwaarainteriors.com
    pass: process.env.EMAIL_PASS,   // your Hostinger email password
  },
});

// ─── Brand colours ────────────────────────────────────────────────────────────
const NAVY = '#0A1628';
const GOLD = '#C9A84C';
const CREAM = '#F8F5EE';
const DARK = '#111827';
const MUTED = '#6B7280';

// ─── Shared email shell ───────────────────────────────────────────────────────
function emailShell(title: string, body: string): string {
  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${title}</title>
</head>
<body style="
  margin:0; padding:0;
  font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif;
  background-color: ${CREAM};
  color: ${DARK};
">
  <!-- EMAIL CONTAINER -->
  <table width="100%" cellpadding="0" cellspacing="0" style="background:${CREAM}; padding: 40px 20px;">
    <tr>
      <td align="center">
        <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px; width:100%;">

          <!-- HEADER -->
          <tr>
            <td style="
              background: linear-gradient(135deg, ${NAVY} 0%, #162544 100%);
              border-radius: 16px 16px 0 0;
              padding: 36px 40px;
              text-align: center;
            ">
              <div style="
                display:inline-block;
                background: rgba(201,168,76,0.15);
                border: 1px solid rgba(201,168,76,0.4);
                border-radius: 50px;
                padding: 4px 16px;
                margin-bottom: 16px;
              ">
                <span style="color:${GOLD}; font-size:11px; font-weight:700; letter-spacing:3px; text-transform:uppercase;">
                  Dhwaara Interiors
                </span>
              </div>

              <div style="margin-bottom:8px;">
                <span style="
                  font-family: Georgia, 'Times New Roman', serif;
                  font-size: 32px;
                  font-weight: 700;
                  color: #FFFFFF;
                  letter-spacing: -0.5px;
                ">Dhwaara</span>
                <span style="
                  font-family: Georgia, 'Times New Roman', serif;
                  font-size: 32px;
                  font-weight: 300;
                  color: ${GOLD};
                  letter-spacing: -0.5px;
                "> Interiors</span>
              </div>

              <p style="margin:0; color: rgba(255,255,255,0.55); font-size:12px; letter-spacing:1px; text-transform:uppercase;">
                Designing Dreams, Building Realities
              </p>
            </td>
          </tr>

          <!-- BODY -->
          <tr>
            <td style="
              background: #ffffff;
              padding: 40px;
              border-left: 1px solid #E5E7EB;
              border-right: 1px solid #E5E7EB;
            ">
              ${body}
            </td>
          </tr>

          <!-- FOOTER -->
          <tr>
            <td style="
              background: ${NAVY};
              border-radius: 0 0 16px 16px;
              padding: 28px 40px;
              text-align: center;
            ">
              <p style="margin:0 0 8px; color: rgba(255,255,255,0.6); font-size:12px;">
                Dhwaara Designs PVT LTD &bull; Hyderabad, Telangana, India
              </p>
              <p style="margin:0 0 8px;">
                <a href="mailto:dhwaarainteriors@gmail.com" style="color:${GOLD}; font-size:12px; text-decoration:none;">
                  dhwaarainteriors@gmail.com
                </a>
              </p>
              <p style="margin:0; color: rgba(255,255,255,0.35); font-size:11px;">
                &copy; ${new Date().getFullYear()} Dhwaara Interiors. All rights reserved.
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

// ─── Helper: info row ─────────────────────────────────────────────────────────
function infoRow(label: string, value: string): string {
  return `
    <tr>
      <td style="padding: 10px 0; border-bottom: 1px solid #F3F4F6;">
        <table width="100%" cellpadding="0" cellspacing="0">
          <tr>
            <td width="35%" style="color:${MUTED}; font-size:13px; font-weight:600; text-transform:uppercase; letter-spacing:0.5px;">${label}</td>
            <td style="color:${DARK}; font-size:14px; font-weight:500;">${value}</td>
          </tr>
        </table>
      </td>
    </tr>`;
}

// ─── 1. Applicant Confirmation Email ─────────────────────────────────────────
export function buildApplicantEmail(data: {
  name: string;
  role: string;
  email: string;
}): string {
  const body = `
    <h2 style="margin:0 0 6px; font-size:26px; color:${NAVY}; font-family: Georgia, serif;">
      Application Received! 🎉
    </h2>
    <p style="margin:0 0 28px; color:${MUTED}; font-size:15px; line-height:1.6;">
      Hi <strong style="color:${DARK};">${data.name}</strong>, thank you for applying to <strong>Dhwaara Interiors</strong>.
      We're excited to review your application!
    </p>

    <!-- Role Badge -->
    <div style="
      background: linear-gradient(135deg, ${NAVY}08, ${NAVY}14);
      border: 1px solid ${GOLD}44;
      border-left: 4px solid ${GOLD};
      border-radius: 8px;
      padding: 20px 24px;
      margin-bottom: 32px;
    ">
      <p style="margin:0 0 4px; font-size:11px; color:${MUTED}; text-transform:uppercase; letter-spacing:1px; font-weight:600;">You applied for</p>
      <p style="margin:0; font-size:20px; font-weight:700; color:${NAVY}; font-family: Georgia, serif;">${data.role}</p>
      <p style="margin:4px 0 0; font-size:13px; color:${MUTED};">Hyderabad, Telangana &bull; Full-time &bull; On-site</p>
    </div>

    <!-- What Happens Next -->
    <h3 style="margin:0 0 16px; font-size:15px; color:${NAVY}; font-weight:700; text-transform:uppercase; letter-spacing:1px;">
      What Happens Next
    </h3>

    <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:32px;">
      ${stepRow('01', 'Application Review', 'Our team will review your profile within 3–5 business days.')}
      ${stepRow('02', 'Initial Call', 'If shortlisted, we\'ll reach out to schedule an introductory call.')}
      ${stepRow('03', 'Interview Round', 'A design/technical assessment followed by an in-person interview.')}
      ${stepRow('04', 'Offer', 'Successful candidates receive an official offer letter.')}
    </table>

    <!-- CTA -->
    <div style="text-align:center; margin-bottom:32px;">
      <a href="https://portal.dhwaarainteriors.com/careers" style="
        background: linear-gradient(135deg, ${GOLD}, #B8943E);
        color: ${NAVY};
        text-decoration: none;
        padding: 14px 32px;
        border-radius: 8px;
        font-size: 14px;
        font-weight: 700;
        letter-spacing: 0.5px;
        display: inline-block;
      ">View Our Careers Page</a>
    </div>

    <p style="margin:0; font-size:13px; color:${MUTED}; line-height:1.7; border-top:1px solid #F3F4F6; padding-top:24px;">
      Have questions? Reply to this email or reach us at
      <a href="mailto:dhwaarainteriors@gmail.com" style="color:${GOLD}; text-decoration:none; font-weight:600;">dhwaarainteriors@gmail.com</a>.
      We look forward to getting to know you!
    </p>

    <p style="margin:24px 0 0; font-size:14px; color:${DARK};">
      Warm regards,<br />
      <strong>The Dhwaara Interiors Team</strong>
    </p>
  `;
  return emailShell('Application Received — Dhwaara Interiors', body);
}

function stepRow(num: string, title: string, desc: string): string {
  return `
  <tr>
    <td style="padding:10px 0;">
      <table width="100%" cellpadding="0" cellspacing="0">
        <tr>
          <td width="44" valign="top">
            <div style="
              width:36px; height:36px; border-radius:50%;
              background: linear-gradient(135deg, ${GOLD}, #B8943E);
              text-align:center; line-height:36px;
              font-size:12px; font-weight:800; color:${NAVY};
            ">${num}</div>
          </td>
          <td valign="top" style="padding-left:12px;">
            <p style="margin:0; font-size:14px; font-weight:700; color:${DARK};">${title}</p>
            <p style="margin:2px 0 0; font-size:13px; color:${MUTED}; line-height:1.5;">${desc}</p>
          </td>
        </tr>
      </table>
    </td>
  </tr>`;
}

// ─── 2. HR Notification Email ─────────────────────────────────────────────────
export function buildHrEmail(data: {
  name: string;
  email: string;
  phone: string;
  role: string;
  experience: string;
  coverLetter: string;
  linkedinUrl?: string;
  portfolioUrl?: string;
}): string {
  const body = `
    <!-- Alert Banner -->
    <div style="
      background: linear-gradient(135deg, ${GOLD}22, ${GOLD}11);
      border: 1px solid ${GOLD}55;
      border-radius: 10px;
      padding: 16px 20px;
      margin-bottom: 28px;
      display: flex;
      align-items: center;
    ">
      <span style="font-size:22px; margin-right:10px;">📋</span>
      <div>
        <p style="margin:0; font-size:16px; font-weight:700; color:${NAVY};">New Job Application Received</p>
        <p style="margin:2px 0 0; font-size:13px; color:${MUTED};">
          Submitted on ${new Date().toLocaleDateString('en-IN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
          at ${new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })} IST
        </p>
      </div>
    </div>

    <!-- Role Badge -->
    <div style="
      background: ${NAVY};
      border-radius: 8px;
      padding: 16px 20px;
      margin-bottom: 28px;
      text-align:center;
    ">
      <p style="margin:0; font-size:12px; color: rgba(255,255,255,0.5); text-transform:uppercase; letter-spacing:1px; font-weight:600;">Applied For</p>
      <p style="margin:6px 0 0; font-size:22px; font-weight:700; color:#FFFFFF; font-family: Georgia, serif;">${data.role}</p>
    </div>

    <!-- Applicant Details -->
    <h3 style="margin:0 0 16px; font-size:13px; color:${MUTED}; text-transform:uppercase; letter-spacing:1px; font-weight:700;">
      Applicant Details
    </h3>
    <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:28px;">
      ${infoRow('Full Name', data.name)}
      ${infoRow('Email', `<a href="mailto:${data.email}" style="color:${GOLD};">${data.email}</a>`)}
      ${infoRow('Phone', `<a href="tel:${data.phone}" style="color:${GOLD};">${data.phone}</a>`)}
      ${infoRow('Experience', data.experience)}
      ${data.linkedinUrl ? infoRow('LinkedIn', `<a href="${data.linkedinUrl}" style="color:${GOLD};">View Profile</a>`) : ''}
      ${data.portfolioUrl ? infoRow('Portfolio', `<a href="${data.portfolioUrl}" style="color:${GOLD};">View Portfolio</a>`) : ''}
    </table>

    <!-- Cover Letter -->
    <h3 style="margin:0 0 12px; font-size:13px; color:${MUTED}; text-transform:uppercase; letter-spacing:1px; font-weight:700;">
      Cover Letter / Message
    </h3>
    <div style="
      background: #F9FAFB;
      border: 1px solid #E5E7EB;
      border-radius: 8px;
      padding: 20px;
      margin-bottom: 28px;
    ">
      <p style="margin:0; font-size:14px; color:${DARK}; line-height:1.8; white-space:pre-wrap;">${data.coverLetter}</p>
    </div>

    <!-- Action Buttons -->
    <div style="text-align:center; margin-bottom:28px;">
      <a href="mailto:${data.email}?subject=Re: Your Application for ${encodeURIComponent(data.role)} at Dhwaara Interiors" style="
        background: linear-gradient(135deg, ${NAVY}, #162544);
        color: #FFFFFF;
        text-decoration: none;
        padding: 13px 28px;
        border-radius: 8px;
        font-size: 13px;
        font-weight: 700;
        display: inline-block;
        margin-right: 12px;
        letter-spacing: 0.3px;
      ">Reply to Applicant</a>
    </div>

    <p style="margin:0; font-size:12px; color:${MUTED}; border-top:1px solid #F3F4F6; padding-top:20px; line-height:1.6;">
      This email was automatically generated by the Dhwaara Interiors careers portal. 
      All applications are stored in the MongoDB database for review.
    </p>
  `;
  return emailShell('New Application — ' + data.name + ' for ' + data.role, body);
}

// ─── Send Functions ───────────────────────────────────────────────────────────
export async function sendApplicantConfirmation(data: {
  name: string;
  email: string;
  role: string;
}): Promise<void> {
  await transporter.sendMail({
    from: `"Dhwaara Interiors Careers" <${process.env.EMAIL_USER}>`,
    to: data.email,
    subject: `✨ Application Received — ${data.role} | Dhwaara Interiors`,
    html: buildApplicantEmail(data),
  });
}

export async function sendHrNotification(data: {
  name: string;
  email: string;
  phone: string;
  role: string;
  experience: string;
  coverLetter: string;
  linkedinUrl?: string;
  portfolioUrl?: string;
}): Promise<void> {
  await transporter.sendMail({
    from: `"Dhwaara Careers Portal" <${process.env.EMAIL_USER}>`,
    to: ['dhwaarainteriors@gmail.com', 'kranthi@dhwaarainteriors.com'],
    subject: `🔔 New Application: ${data.role} — ${data.name}`,
    html: buildHrEmail(data),
  });
}
