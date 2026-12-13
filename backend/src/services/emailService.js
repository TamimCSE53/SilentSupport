import nodemailer from 'nodemailer';
import { config } from '../config/env.js';

function buildTwoFactorHtml({ pseudonym, code, purposeLabel }) {
  return `
    <div style="font-family: Inter, Arial, sans-serif; max-width: 520px; margin: 0 auto; background: #0f172a; color: #f1f5f9; padding: 32px; border-radius: 16px; border: 1px solid #1e293b;">
      <h2 style="margin: 0 0 8px; color: #818cf8;">SilentSupport Security</h2>
      <p style="margin: 0 0 20px; color: #cbd5e1; font-size: 14px;">${purposeLabel} for <strong>${pseudonym}</strong></p>
      <div style="background: #1e293b; border: 1px solid #334155; border-radius: 12px; padding: 20px; text-align: center; margin-bottom: 20px;">
        <span style="font-size: 32px; font-weight: 700; letter-spacing: 8px; color: #2dd4bf;">${code}</span>
      </div>
      <p style="margin: 0; color: #94a3b8; font-size: 13px;">This 6-digit verification code expires in 10 minutes. If you did not request this, you can safely ignore this email.</p>
    </div>
  `;
}

async function sendViaBrevoApi({ toEmail, pseudonym, subject, htmlContent }) {
  const response = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: {
      accept: 'application/json',
      'content-type': 'application/json',
      'api-key': config.brevoApiKey,
    },
    body: JSON.stringify({
      sender: {
        name: config.brevoSenderName,
        email: config.brevoSenderEmail,
      },
      to: [{ email: toEmail, name: pseudonym }],
      subject,
      htmlContent,
    }),
  });

  if (!response.ok) {
    const errorBody = await response.text();
    throw new Error(`Brevo API error (${response.status}): ${errorBody}`);
  }

  const result = await response.json();
  return {
    delivered: true,
    mode: 'brevo',
    messageId: result.messageId || null,
  };
}

async function sendViaSmtp({ toEmail, pseudonym, subject, htmlContent, textContent }) {
  const transporter = nodemailer.createTransport({
    host: config.smtp.host,
    port: config.smtp.port,
    secure: config.smtp.secure,
    auth: {
      user: config.smtp.user,
      pass: config.smtp.pass,
    },
  });

  const info = await transporter.sendMail({
    from: `"${config.smtp.fromName}" <${config.smtp.fromEmail}>`,
    to: `"${pseudonym}" <${toEmail}>`,
    subject,
    text: textContent,
    html: htmlContent,
  });

  return {
    delivered: true,
    mode: 'smtp',
    messageId: info.messageId || null,
  };
}

function hasBrevoConfigured() {
  return Boolean(config.brevoApiKey);
}

function hasSmtpConfigured() {
  return Boolean(config.smtp.host && config.smtp.user && config.smtp.pass);
}

/**
 * Sends a 2FA verification OTP email.
 * Uses Brevo HTTPS REST API by default (recommended for Render where SMTP ports are blocked),
 * while supporting optional Nodemailer SMTP transport for future/VPS deployments.
 */
export async function sendTwoFactorEmail({ toEmail, pseudonym, code, purpose }) {
  const purposeLabel =
    purpose === 'admin-login'
      ? 'Admin Portal Sign-In'
      : purpose === 'register'
        ? 'Account Verification'
        : 'Two-Factor Login';

  const subject = `Your SilentSupport ${purposeLabel} Code: ${code}`;
  const htmlContent = buildTwoFactorHtml({ pseudonym, code, purposeLabel });
  const textContent = `${purposeLabel} for ${pseudonym}\nYour 6-digit verification code is: ${code}\nIt expires in 10 minutes.`;

  const mode = config.emailProvider; // 'brevo' | 'smtp' | 'auto'

  if (mode === 'smtp') {
    if (hasSmtpConfigured()) {
      return sendViaSmtp({ toEmail, pseudonym, subject, htmlContent, textContent });
    }
    if (hasBrevoConfigured()) {
      return sendViaBrevoApi({ toEmail, pseudonym, subject, htmlContent });
    }
  } else if (mode === 'auto') {
    if (hasBrevoConfigured()) {
      return sendViaBrevoApi({ toEmail, pseudonym, subject, htmlContent });
    }
    if (hasSmtpConfigured()) {
      return sendViaSmtp({ toEmail, pseudonym, subject, htmlContent, textContent });
    }
  } else {
    // Default 'brevo' mode (Render-friendly HTTPS API)
    if (hasBrevoConfigured()) {
      return sendViaBrevoApi({ toEmail, pseudonym, subject, htmlContent });
    }
    if (hasSmtpConfigured()) {
      return sendViaSmtp({ toEmail, pseudonym, subject, htmlContent, textContent });
    }
  }

  if (config.nodeEnv === 'production') {
    throw new Error(
      'No 2FA email provider configured in production. Set BREVO_API_KEY (recommended for Render) or SMTP_HOST/SMTP_USER/SMTP_PASS.'
    );
  }

  console.log(`[Email Dev Fallback] 2FA Code for ${toEmail} (${purposeLabel}): ${code}`);
  return {
    delivered: false,
    mode: 'dev-preview',
    devCode: code,
  };
}
