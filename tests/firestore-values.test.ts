import { describe, expect, it } from 'vitest';
import { decodeFields, encodeFields, encodeValue } from '@/firebase/values';

describe('Firestore values', () => {
  it('encodes each type', () => {
    expect(encodeValue(null)).toEqual({ nullValue: null });
    expect(encodeValue(true)).toEqual({ booleanValue: true });
    expect(encodeValue(7)).toEqual({ integerValue: '7' });
    expect(encodeValue(1.5)).toEqual({ doubleValue: 1.5 });
    expect(encodeValue('x')).toEqual({ stringValue: 'x' });
    expect(encodeValue(new Date('2026-01-02T03:04:05.000Z'))).toEqual({
      timestampValue: '2026-01-02T03:04:05.000Z',
    });
    expect(encodeValue([1, 'a'])).toEqual({
      arrayValue: { values: [{ integerValue: '1' }, { stringValue: 'a' }] },
    });
  });

  it('skips undefined fields and rejects functions', () => {
    expect(encodeFields({ a: 1, b: undefined })).toEqual({ a: { integerValue: '1' } });
    expect(() => encodeValue(() => 1)).toThrow(TypeError);
  });

  it('round-trips nested data', () => {
    const data = {
      name: 'Aisha',
      count: 3,
      ratio: 0.25,
      on: false,
      none: null,
      when: new Date('2026-12-11T00:00:00.000Z'),
      tags: ['a', 'b'],
      nested: { deep: { value: 'x' } },
    };
    expect(decodeFields(encodeFields(data))).toEqual(data);
  });

  it('decodes missing fields as an empty object', () => {
    expect(decodeFields(undefined)).toEqual({});
  });
});
