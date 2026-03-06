import { describe, it, expect } from 'vitest';
import { resolveModelMetadata, isReasoningModel, hasThinkingSuffix } from '../../src/model-metadata.js';

describe('model-metadata', () => {
  describe('resolveModelMetadata', () => {
    it('should resolve auto model', () => {
      const metadata = resolveModelMetadata('auto');
      expect(metadata.contextWindow).toBe(200000);
      expect(metadata.maxTokens).toBe(8192);
      expect(metadata.reasoning).toBe(false);
      expect(metadata.input).toContain('text');
      expect(metadata.input).toContain('image');
    });

    it('should resolve composer models', () => {
      const metadata = resolveModelMetadata('composer-1.5');
      expect(metadata.contextWindow).toBe(200000);
      expect(metadata.maxTokens).toBe(8192);
      expect(metadata.reasoning).toBe(true);
    });

    it('should resolve GPT-5.3 models', () => {
      const metadata = resolveModelMetadata('gpt-5.3-codex');
      expect(metadata.contextWindow).toBe(200000);
      expect(metadata.maxTokens).toBe(8192);
      expect(metadata.reasoning).toBe(true);
    });

    it('should resolve GPT-5.2 models', () => {
      const metadata = resolveModelMetadata('gpt-5.2-codex');
      expect(metadata.contextWindow).toBe(128000);
      expect(metadata.maxTokens).toBe(4096);
      expect(metadata.reasoning).toBe(false);
    });

    it('should resolve Claude Opus models', () => {
      const metadata = resolveModelMetadata('opus-4.6');
      expect(metadata.contextWindow).toBe(200000);
      expect(metadata.maxTokens).toBe(8192);
      expect(metadata.reasoning).toBe(true);
    });

    it('should resolve Claude Sonnet models', () => {
      const metadata = resolveModelMetadata('sonnet-4.6');
      expect(metadata.contextWindow).toBe(200000);
      expect(metadata.maxTokens).toBe(8192);
      expect(metadata.reasoning).toBe(false);
    });

    it('should resolve Gemini models', () => {
      const metadata = resolveModelMetadata('gemini-3.1-pro');
      expect(metadata.contextWindow).toBe(1000000);
      expect(metadata.maxTokens).toBe(8192);
    });

    it('should resolve Grok models', () => {
      const metadata = resolveModelMetadata('grok');
      expect(metadata.contextWindow).toBe(128000);
      expect(metadata.maxTokens).toBe(4096);
    });

    it('should resolve Kimi models', () => {
      const metadata = resolveModelMetadata('kimi-k2.5');
      expect(metadata.contextWindow).toBe(256000);
      expect(metadata.maxTokens).toBe(8192);
      expect(metadata.reasoning).toBe(true);
    });

    it('should use defaults for unknown models', () => {
      const metadata = resolveModelMetadata('unknown-model');
      expect(metadata.contextWindow).toBe(128000);
      expect(metadata.maxTokens).toBe(4096);
      expect(metadata.reasoning).toBe(false);
      expect(metadata.input).toEqual(['text']);
    });
  });

  describe('isReasoningModel', () => {
    it('should return true for thinking models', () => {
      expect(isReasoningModel('opus-4.6-thinking')).toBe(true);
      expect(isReasoningModel('sonnet-4.6-thinking')).toBe(true);
    });

    it('should return true for reasoning-capable models', () => {
      expect(isReasoningModel('gpt-5.3-codex')).toBe(true);
      expect(isReasoningModel('composer-1.5')).toBe(true);
      expect(isReasoningModel('kimi-k2.5')).toBe(true);
    });

    it('should return false for non-reasoning models', () => {
      expect(isReasoningModel('gpt-5.2')).toBe(false);
      expect(isReasoningModel('sonnet-4.6')).toBe(false);
    });
  });

  describe('hasThinkingSuffix', () => {
    it('should return true for thinking models', () => {
      expect(hasThinkingSuffix('opus-4.6-thinking')).toBe(true);
      expect(hasThinkingSuffix('sonnet-4.5-thinking')).toBe(true);
    });

    it('should return false for non-thinking models', () => {
      expect(hasThinkingSuffix('opus-4.6')).toBe(false);
      expect(hasThinkingSuffix('gpt-5.3')).toBe(false);
    });
  });
});
