import { describe, expect, it } from 'vitest';
import { parseBody, parseNewTicket, statusAfterUserReply } from '@/features/support/tickets';

const form = (fields: Record<string, string>) => {
  const f = new FormData();
  for (const [k, v] of Object.entries(fields)) f.set(k, v);
  return f;
};

describe('parseNewTicket', () => {
  it('accepts a complete request', () => {
    expect(
      parseNewTicket(
        form({ category: 'bug', subject: '  Review  page fails ', body: ' It errors. ' }),
      ),
    ).toEqual({
      ok: true,
      value: { category: 'bug', subject: 'Review page fails', body: 'It errors.' },
    });
  });

  it('reports each missing part', () => {
    const r = parseNewTicket(form({ category: 'nope', subject: '', body: '' }));
    expect(r.ok).toBe(false);
    if (!r.ok) expect(Object.keys(r.errors).sort()).toEqual(['body', 'category', 'subject']);
  });

  it('limits message length', () => {
    expect(parseBody(form({ body: 'x'.repeat(5001) })).ok).toBe(false);
  });
});

describe('statusAfterUserReply', () => {
  it('reopens waiting and resolved tickets and leaves new ones new', () => {
    expect(statusAfterUserReply('waiting')).toBe('open');
    expect(statusAfterUserReply('resolved')).toBe('open');
    expect(statusAfterUserReply('new')).toBe('new');
  });
});
