/**
 * Transactional email: verification and password reset only. Messages never contain
 * financial values.
 */

export interface EmailMessage {
  to: string;
  subject: string;
  text: string;
  html: string;
}

export type SendEmail = (message: EmailMessage) => Promise<void>;

interface EmailEnv {
  RESEND_API_KEY?: string;
  EMAIL_FROM: string;
  BETTER_AUTH_URL: string;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function linkEmail(to: string, subject: string, intro: string, action: string, url: string) {
  const outro = "If you didn't ask for this, you can ignore this email.";
  return {
    to,
    subject,
    text: `Assalamu alaykum,\n\n${intro}\n\n${action}: ${url}\n\n${outro}\n\nZakath Online`,
    html: `<p>Assalamu alaykum,</p><p>${escapeHtml(intro)}</p><p><a href="${escapeHtml(url)}">${escapeHtml(action)}</a></p><p>${escapeHtml(outro)}</p><p>Zakath Online</p>`,
  };
}

export const verificationEmail = (to: string, url: string): EmailMessage =>
  linkEmail(
    to,
    'Confirm your email for Zakath Online',
    'Please confirm your email address to finish creating your Zakath Online account.',
    'Confirm email',
    url,
  );

export const resetPasswordEmail = (to: string, url: string): EmailMessage =>
  linkEmail(
    to,
    'Reset your Zakath Online password',
    'Someone asked to reset the password for your Zakath Online account. The link expires in one hour.',
    'Choose a new password',
    url,
  );

export function createEmailSender(env: EmailEnv, fetchImpl: typeof fetch = fetch): SendEmail {
  if (env.RESEND_API_KEY) {
    const apiKey = env.RESEND_API_KEY;
    return async (message) => {
      const response = await fetchImpl('https://api.resend.com/emails', {
        method: 'POST',
        headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ from: env.EMAIL_FROM, ...message }),
      });
      if (!response.ok) throw new Error(`Email delivery failed with status ${response.status}`);
    };
  }
  if (env.BETTER_AUTH_URL.startsWith('http://localhost')) {
    return async (message) => {
      console.info(`[email] to ${message.to}: ${message.subject}\n${message.text}`);
    };
  }
  return async () => {
    throw new Error('Email delivery is not configured: set RESEND_API_KEY');
  };
}
