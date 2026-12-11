import { describe, expect, it } from 'vitest';
import { isAuthorisedReminderRun } from '@/worker/reminders-endpoint';

const secret = 'a'.repeat(44);
const request = (method: string, auth?: string) =>
  new Request('https://app.zakath.online/internal/reminders', {
    method,
    headers: auth ? { authorization: auth } : {},
  });

describe('isAuthorisedReminderRun', () => {
  it('accepts a POST with the shared secret', async () => {
    expect(await isAuthorisedReminderRun(request('POST', `Bearer ${secret}`), secret)).toBe(true);
  });

  it('refuses a wrong or missing secret, or another method', async () => {
    expect(await isAuthorisedReminderRun(request('POST', 'Bearer nope'), secret)).toBe(false);
    expect(await isAuthorisedReminderRun(request('POST'), secret)).toBe(false);
    expect(await isAuthorisedReminderRun(request('GET', `Bearer ${secret}`), secret)).toBe(false);
  });

  it('stays closed when the secret is unset or too short', async () => {
    expect(await isAuthorisedReminderRun(request('POST', 'Bearer '), undefined)).toBe(false);
    expect(await isAuthorisedReminderRun(request('POST', 'Bearer short'), 'short')).toBe(false);
  });
});
