import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { Proxy } from '../../src/proxy-server.js';

describe('proxy-server integration', () => {
  let proxy: Proxy;

  beforeEach(() => {
    proxy = new Proxy({ port: 32124 });
  });

  afterEach(async () => {
    if (proxy.status === 'running') {
      await proxy.stop();
    }
  });

  it('should export Proxy class', () => {
    expect(Proxy).toBeDefined();
  });
});
