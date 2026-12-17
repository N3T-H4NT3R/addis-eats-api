import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { FakeAiService } from './ai/fake-ai.service';
import type { TriageCategory } from './triage.types';

type TriageCase = { message: string; expected: TriageCategory };

describe('support triage case score', () => {
  it('prints the measured score across all twenty cases', async () => {
    const cases = JSON.parse(
      readFileSync(join(process.cwd(), 'triage.cases.json'), 'utf8'),
    ) as TriageCase[];
    const ai = new FakeAiService();
    let correct = 0;
    const misses: string[] = [];

    for (const testCase of cases) {
      const reply = await ai.classify(testCase.message, '');
      const actual = JSON.parse(reply.content) as { category: TriageCategory };
      if (actual.category === testCase.expected) {
        correct += 1;
      } else {
        misses.push(`${actual.category} (expected ${testCase.expected}): ${testCase.message}`);
      }
    }

    const percentage = Math.round((correct / cases.length) * 100);
    console.info(`Triage score: ${correct}/${cases.length} (${percentage}%)`);
    if (misses.length > 0) console.info(`Triage misses: ${misses.join(' | ')}`);
    expect(cases).toHaveLength(20);
    expect(cases.filter(({ message }) => /[\u1200-\u137f]/u.test(message))).toHaveLength(5);
    expect(percentage).toBeGreaterThan(80);
  });
});