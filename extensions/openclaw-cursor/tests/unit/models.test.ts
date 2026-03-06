import { describe, it, expect, vi, beforeEach } from 'vitest';
import { ModelManager } from '../../src/models.js';

describe('models', () => {
  describe('ModelManager', () => {
    it('should export ModelManager class', () => {
      expect(ModelManager).toBeDefined();
    });
  });
});
