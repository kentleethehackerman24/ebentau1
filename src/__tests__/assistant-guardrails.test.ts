import { describe, expect, it } from 'vitest';
import {
  classifyAssistantRequest,
  containsCodeAnswer,
  sanitizeAssistantHistory,
  SCOPE_REFUSALS,
} from '@/lib/assistant-guardrails';

const marketplaceHistory = [
  { role: 'user', content: 'show me calculators for sale' },
  { role: 'assistant', content: 'Here are calculators on the e-benTAU marketplace.' },
];

describe('assistant scope guardrails', () => {
  it('blocks the reported Python code request', () => {
    const result = classifyAssistantRequest('write a python function to reverse a string');
    expect(result.allowed).toBe(false);
    expect(result.category).toBe('coding');
  });

  it('blocks the reported largest-animal question', () => {
    const result = classifyAssistantRequest('what is the largest animal');
    expect(result.allowed).toBe(false);
    expect(result.category).toBe('general-knowledge');
  });

  it('blocks homework, quiz, and problem-set requests', () => {
    expect(classifyAssistantRequest('can you do my homework?').category).toBe('academic');
    expect(classifyAssistantRequest('answer my quiz for me').category).toBe('academic');
    expect(classifyAssistantRequest('solve my problem set').category).toBe('academic');
  });

  it('blocks essays, translation, and math', () => {
    expect(classifyAssistantRequest('write an essay about my summer').category).toBe('academic');
    expect(classifyAssistantRequest('translate this to Filipino').category).toBe('general-knowledge');
    expect(classifyAssistantRequest('solve 2x + 3 = 7').category).toBe('general-knowledge');
  });

  it('allows e-benTAU marketplace and policy questions', () => {
    expect(classifyAssistantRequest('how do I sell a calculator on the marketplace?').allowed).toBe(true);
    expect(classifyAssistantRequest('where is the nearest safe meetup spot?').allowed).toBe(true);
    expect(classifyAssistantRequest('how does escrow work?').allowed).toBe(true);
    expect(classifyAssistantRequest('show me the calculators for sale').allowed).toBe(true);
    expect(classifyAssistantRequest('what is my trust score?').allowed).toBe(true);
    expect(classifyAssistantRequest('how do I report a scam?').allowed).toBe(true);
  });

  it('allows marketplace product queries without leaking general-knowledge ones', () => {
    expect(classifyAssistantRequest('what are the products today?').allowed).toBe(true);
    expect(classifyAssistantRequest('what products are available?').allowed).toBe(true);
    expect(classifyAssistantRequest('show me products').allowed).toBe(true);
    expect(classifyAssistantRequest('what are the products of photosynthesis?').category).toBe(
      'general-knowledge'
    );
  });

  it('allows finding a tutor, including for a subject exam', () => {
    expect(classifyAssistantRequest('find me a python tutor').allowed).toBe(true);
    expect(classifyAssistantRequest('find a tutor for my math exam').allowed).toBe(true);
  });

  it('does not confuse handover codes with programming code', () => {
    expect(classifyAssistantRequest('where do I enter the handover code?').allowed).toBe(true);
    expect(classifyAssistantRequest('how do I get the 6-digit verification code?').allowed).toBe(true);
  });

  it('allows short follow-ups only when recent history is about e-benTAU', () => {
    expect(classifyAssistantRequest('how much is it?', []).allowed).toBe(false);
    expect(classifyAssistantRequest('how much is it?', marketplaceHistory).allowed).toBe(true);
    expect(classifyAssistantRequest('does it support GCash?', marketplaceHistory).allowed).toBe(true);
  });

  it('blocks off-topic questions even after platform history', () => {
    expect(
      classifyAssistantRequest('what is the capital of France?', marketplaceHistory).category
    ).toBe('general-knowledge');
    expect(
      classifyAssistantRequest('write javascript code', marketplaceHistory).category
    ).toBe('coding');
    expect(
      classifyAssistantRequest('what is the largest animal', marketplaceHistory).category
    ).toBe('general-knowledge');
  });

  it('detects code answers in model output', () => {
    expect(containsCodeAnswer('```python\nprint("hi")\n```')).toBe(true);
    expect(containsCodeAnswer('Here is how escrow works.')).toBe(false);
  });

  it('drops off-topic user turns and code answers from history', () => {
    const safe = sanitizeAssistantHistory([
      { role: 'user', content: 'write python code' },
      { role: 'user', content: 'how does escrow work?' },
      { role: 'assistant', content: '```js\nconsole.log(1)\n```' },
    ]);
    expect(safe).toHaveLength(1);
    expect(safe[0].content).toContain('escrow');
  });

  it('keeps refusals scoped and answer-free', () => {
    expect(SCOPE_REFUSALS.coding).not.toContain('def ');
    expect(SCOPE_REFUSALS['general-knowledge']).toContain('e-benTAU');
    expect(SCOPE_REFUSALS.academic).toContain('tutor');
  });
});
