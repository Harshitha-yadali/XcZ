import { describe, expect, it } from 'vitest';
import { fallbackReply, toPlainText } from './chatbotService';

describe('chatbot', () => {
  it('fallback gives real prices, never the old fake plans', () => {
    const r = fallbackReply('how much does it cost?');
    expect(r).toContain('Rs.9');
    expect(r).toContain('Rs.19');
    expect(r).not.toMatch(/16,400|Leader Plan/);
  });

  it('fallback matches the topic and has a default', () => {
    expect(fallbackReply('mock interview practice')).toContain('/mock-interview');
    expect(fallbackReply('xyz')).toContain('rephrase');
  });

  it('strips markdown the model adds', () => {
    expect(toPlainText('**Quick:** Rs.19\n* Smart\n## Deep')).toBe('Quick: Rs.19\n- Smart\nDeep');
  });
});
