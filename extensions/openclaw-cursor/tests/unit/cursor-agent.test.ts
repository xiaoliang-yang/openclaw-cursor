import { describe, it, expect } from 'vitest';
import { parseModelsOutput } from '../../src/cursor-agent.js';

describe('cursor-agent', () => {
  describe('parseModelsOutput', () => {
    it('should parse actual cursor-agent output format', () => {
      const output = `Available models

auto - Auto  (current)
composer-1.5 - Composer 1.5
composer-1 - Composer 1
gpt-5.3-codex-low - GPT-5.3 Codex Low
gpt-5.3-codex-low-fast - GPT-5.3 Codex Low Fast
gpt-5.3-codex - GPT-5.3 Codex
opus-4.6-thinking - Claude 4.6 Opus (Thinking)  (default)
sonnet-4.6 - Claude 4.6 Sonnet
kimi-k2.5 - Kimi K2.5

Tip: use --model <id> (or /model <id> in interactive mode) to switch.`;

      const result = parseModelsOutput(output);

      expect(result.models).toHaveLength(10);
      expect(result.models[0]).toEqual({ id: 'auto', displayName: 'Auto' });
      expect(result.models[1]).toEqual({ id: 'composer-1.5', displayName: 'Composer 1.5' });
      expect(result.models[5]).toEqual({ id: 'gpt-5.3-codex', displayName: 'GPT-5.3 Codex' });
      expect(result.models[6]).toEqual({ id: 'opus-4.6-thinking', displayName: 'Claude 4.6 Opus (Thinking)' });
      expect(result.models[9]).toEqual({ id: 'kimi-k2.5', displayName: 'Kimi K2.5' });
    });

    it('should handle empty output', () => {
      const result = parseModelsOutput('');
      expect(result.models).toHaveLength(0);
    });

    it('should handle output with only header and tip', () => {
      const output = `Available models

Tip: use --model <id>`;

      const result = parseModelsOutput(output);
      expect(result.models).toHaveLength(0);
    });

    it('should handle model with multiple markers', () => {
      const output = `Available models

model-1 - Model One  (current)  (default)
model-2 - Model Two`;

      const result = parseModelsOutput(output);
      expect(result.models).toHaveLength(2);
      expect(result.models[0]).toEqual({ id: 'model-1', displayName: 'Model One' });
      expect(result.models[1]).toEqual({ id: 'model-2', displayName: 'Model Two' });
    });
  });
});
