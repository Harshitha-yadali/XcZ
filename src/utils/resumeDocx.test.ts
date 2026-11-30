// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { strFromU8, unzipSync } from 'fflate';
import { buildCoverLetterDocx } from './resumeDocx';

describe('buildCoverLetterDocx', () => {
  it('puts every line of the letter in the Word file', () => {
    const doc = strFromU8(unzipSync(buildCoverLetterDocx('Dear Hiring Team,\n\nI build React apps & APIs.\n\nSincerely,\nRavi'))['word/document.xml']);
    expect(doc).toContain('Dear Hiring Team,');
    expect(doc).toContain('I build React apps &amp; APIs.');
    expect(doc).toContain('Ravi');
  });
});
