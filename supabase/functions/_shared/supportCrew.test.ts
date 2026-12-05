import { describe, expect, it } from 'vitest';
import { parseDoctor, scrub } from './supportCrew';

describe('parseDoctor', () => {
  it('reads Doctor JSON, even with text around it', () => {
    const v = parseDoctor('Here:\n{"side":"customer","reply":"Upload a text PDF.","diagnosis":"scanned PDF","bug":null}');
    expect(v).toEqual({ side: 'customer', reply: 'Upload a text PDF.', diagnosis: 'scanned PDF', bug: null });
  });

  it('anything unusable goes to the founder', () => {
    expect(parseDoctor('sorry').side).toBe('unclear');
    expect(parseDoctor('{"side":"refund_now","reply":"ok"}').side).toBe('unclear');
  });
});

describe('scrub', () => {
  it('keeps emails and numbers out of the public repo', () => {
    expect(scrub('user a.b@gmail.com paid 499 on 9876543210')).toBe('user [email] paid N on N');
  });
});
