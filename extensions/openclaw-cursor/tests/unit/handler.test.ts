import { describe, it, expect } from 'vitest';
import { stripModelPrefix } from '../../src/handler.js';

describe('handler', () => {
  describe('stripModelPrefix', () => {
    it('should strip cursor/cursor- prefix', () => {
      expect(stripModelPrefix('cursor/cursor-auto')).toBe('auto');
      expect(stripModelPrefix('cursor/cursor-opus-4.6-thinking')).toBe('opus-4.6-thinking');
      expect(stripModelPrefix('cursor/cursor-gpt-5.3-codex')).toBe('gpt-5.3-codex');
    });

    it('should strip legacy cursor-acp/ prefix', () => {
      expect(stripModelPrefix('cursor-acp/auto')).toBe('auto');
      expect(stripModelPrefix('cursor-acp/gpt-4')).toBe('gpt-4');
    });

    it('should return original if no prefix', () => {
      expect(stripModelPrefix('auto')).toBe('auto');
      expect(stripModelPrefix('gpt-4')).toBe('gpt-4');
    });
  });
});
