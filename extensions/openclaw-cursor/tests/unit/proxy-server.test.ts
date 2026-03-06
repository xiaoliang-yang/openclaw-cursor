import { describe, it, expect, vi, beforeEach } from 'vitest';
import { Proxy } from '../../src/proxy-server.js';

describe('proxy-server', () => {
  describe('Proxy', () => {
    it('should export Proxy class', () => {
      expect(Proxy).toBeDefined();
    });

    it('should have default configuration', () => {
      const proxy = new Proxy();
      expect(proxy.host).toBe('127.0.0.1');
      expect(proxy.port).toBe(32124);
      expect(proxy.status).toBe('stopped');
    });

    it('should accept custom configuration', () => {
      const proxy = new Proxy({ host: '0.0.0.0', port: 8080 });
      expect(proxy.host).toBe('0.0.0.0');
      expect(proxy.port).toBe(8080);
    });
  });
});
