import { Model, ModelCache } from './types.js';
import { spawnCursorAgentModels, parseModelsOutput } from './cursor-agent.js';

const DEFAULT_TTL = 5 * 60 * 1000; // 5 minutes

export class ModelManager {
  private cache: ModelCache | null = null;

  async getModels(): Promise<Model[]> {
    if (this.isCacheValid()) {
      return this.cache!.models;
    }
    return this.refreshModels();
  }

  async refreshModels(): Promise<Model[]> {
    const proc = spawnCursorAgentModels();
    
    return new Promise((resolve, reject) => {
      let stdout = '';
      let stderr = '';

      proc.stdout?.on('data', (data) => {
        stdout += data.toString();
      });

      proc.stderr?.on('data', (data) => {
        stderr += data.toString();
      });

      proc.on('close', (code) => {
        if (code !== 0) {
          reject(new Error(`cursor-agent models failed: ${stderr}`));
          return;
        }
        try {
          const result = parseModelsOutput(stdout);
          this.cache = {
            models: result.models.map(m => ({
              id: m.id,
              displayName: m.displayName,
              ownedBy: 'cursor' as const
            })),
            cachedAt: Date.now(),
            ttl: DEFAULT_TTL
          };
          resolve(this.cache.models);
        } catch (err) {
          reject(err);
        }
      });

      proc.on('error', (err) => {
        reject(err);
      });
    });
  }

  private isCacheValid(): boolean {
    if (!this.cache) return false;
    return Date.now() - this.cache.cachedAt < this.cache.ttl;
  }

  clearCache(): void {
    this.cache = null;
  }
}

export const modelManager = new ModelManager();
