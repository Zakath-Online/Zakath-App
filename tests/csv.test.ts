import { describe, expect, it } from 'vitest';
import { toCsv } from '@/features/export/csv';

describe('toCsv', () => {
  it('quotes commas, quotes and newlines', () => {
    expect(toCsv([['a', 'b,c', 'say "hi"', 'x\ny', undefined, 5]])).toBe(
      'a,"b,c","say ""hi""","x\ny",,5\r\n',
    );
  });

  it('neutralises spreadsheet formulas', () => {
    expect(toCsv([['=SUM(A1)', '+1', '-2', '@x', 'ok']])).toBe("'=SUM(A1),'+1,'-2,'@x,ok\r\n");
  });
});
