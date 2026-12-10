// @vitest-environment node
import { describe, expect, it, vi } from 'vitest';
import { createEmailSender, linkEmail } from '@/server/email';

const message = linkEmail(
  'a@example.com',
  'Subject',
  'Intro',
  'Open',
  'https://app.zakath.online/x?token="x"<y>',
);

describe('email', () => {
  it('escapes the link in HTML', () => {
    expect(message.html).toContain('&quot;x&quot;&lt;y&gt;');
    expect(message.html).not.toContain('<y>');
  });

  it('sends through Resend when a key is set', async () => {
    const fetchImpl = vi.fn().mockResolvedValue(new Response('{}', { status: 200 }));
    const send = createEmailSender(
      {
        RESEND_API_KEY: 'k',
        EMAIL_FROM: 'Z <no-reply@zakath.online>',
        APP_URL: 'https://app.zakath.online',
      },
      fetchImpl,
    );
    await send(message);
    const [url, init] = fetchImpl.mock.calls[0];
    expect(url).toBe('https://api.resend.com/emails');
    expect(JSON.parse(init.body)).toMatchObject({
      from: 'Z <no-reply@zakath.online>',
      to: 'a@example.com',
    });
  });

  it('fails when delivery fails', async () => {
    const fetchImpl = vi.fn().mockResolvedValue(new Response('', { status: 500 }));
    const send = createEmailSender(
      { RESEND_API_KEY: 'k', EMAIL_FROM: 'x', APP_URL: 'https://app.zakath.online' },
      fetchImpl,
    );
    await expect(send(message)).rejects.toThrow(/500/);
  });

  it('refuses to send in production without a provider', async () => {
    const send = createEmailSender({
      EMAIL_FROM: 'x',
      APP_URL: 'https://app.zakath.online',
    });
    await expect(send(message)).rejects.toThrow(/not configured/);
  });
});
