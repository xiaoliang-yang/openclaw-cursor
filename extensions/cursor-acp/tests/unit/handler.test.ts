import { describe, it, expect, vi, beforeEach } from 'vitest';
import { stripModelPrefix } from '../../src/handler.js';

describe('handler', () => {
  describe('stripModelPrefix', () => {
    it('should strip cursor-acp/ prefix', () => {
      expect(stripModelPrefix('cursor-acp/auto')).toBe('auto');
      expect(stripModelPrefix('cursor-acp/claude-sonnet-4-20250514')).toBe('claude-sonnet-4-20250514');
    });

    it('should return original if no prefix', () => {
      expect(stripModelPrefix('auto')).toBe('auto');
      expect(stripModelPrefix('gpt-4')).toBe('gpt-4');
    });
  });
});
