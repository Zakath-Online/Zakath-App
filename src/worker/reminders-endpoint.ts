/** Path the scheduled GitHub Action calls to run the daily reminders. */
export const REMINDERS_PATH = '/internal/reminders';

const encoder = new TextEncoder();

async function digest(value: string) {
  return new Uint8Array(await crypto.subtle.digest('SHA-256', encoder.encode(value)));
}

/** Compares SHA-256 digests so the check takes the same time whatever the input. */
async function safeEqual(a: string, b: string) {
  const [x, y] = await Promise.all([digest(a), digest(b)]);
  let diff = 0;
  for (let i = 0; i < x.length; i++) diff |= x[i]! ^ y[i]!;
  return diff === 0;
}

/**
 * The free Workers plan allows only five cron triggers per account, so the daily run is
 * started by a scheduled GitHub Action instead. Only a POST with the shared secret runs it.
 */
export async function isAuthorisedReminderRun(request: Request, secret: string | undefined) {
  if (request.method !== 'POST' || !secret || secret.length < 32) return false;
  const header = request.headers.get('authorization') ?? '';
  if (!header.startsWith('Bearer ')) return false;
  return safeEqual(header.slice('Bearer '.length), secret);
}
