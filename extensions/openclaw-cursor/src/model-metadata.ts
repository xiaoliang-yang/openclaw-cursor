// 模型元数据映射规则
// 通过模式匹配为每个模型分配合理的元数据

export interface ModelMetadata {
  contextWindow: number;
  maxTokens: number;
  reasoning: boolean;
  input: Array<"text" | "image">;
}

// 模式匹配规则（按优先级排序）
const MODEL_METADATA_RULES: Array<{
  pattern: RegExp;
  metadata: ModelMetadata;
}> = [
  // Auto 特殊处理 - 使用最大值以兼容所有模型
  {
    pattern: /^auto$/,
    metadata: {
      contextWindow: 200000,
      maxTokens: 8192,
      reasoning: false,
      input: ["text", "image"],
    },
  },

  // Composer 系列
  {
    pattern: /^composer/,
    metadata: {
      contextWindow: 200000,
      maxTokens: 8192,
      reasoning: true,
      input: ["text", "image"],
    },
  },

  // GPT-5.3 系列 (最新，高规格)
  {
    pattern: /^gpt-5\.3/,
    metadata: {
      contextWindow: 200000,
      maxTokens: 8192,
      reasoning: true,
      input: ["text", "image"],
    },
  },

  // GPT-5.2 系列
  {
    pattern: /^gpt-5\.2/,
    metadata: {
      contextWindow: 128000,
      maxTokens: 4096,
      reasoning: false,
      input: ["text", "image"],
    },
  },

  // GPT-5.1 系列
  {
    pattern: /^gpt-5\.1/,
    metadata: {
      contextWindow: 128000,
      maxTokens: 4096,
      reasoning: false,
      input: ["text", "image"],
    },
  },

  // Claude Opus 4.6 (最高级)
  {
    pattern: /^opus-4\.6/,
    metadata: {
      contextWindow: 200000,
      maxTokens: 8192,
      reasoning: true,
      input: ["text", "image"],
    },
  },

  // Claude Opus 4.5
  {
    pattern: /^opus-4\.5/,
    metadata: {
      contextWindow: 200000,
      maxTokens: 8192,
      reasoning: true,
      input: ["text", "image"],
    },
  },

  // Claude Sonnet 4.6
  {
    pattern: /^sonnet-4\.6/,
    metadata: {
      contextWindow: 200000,
      maxTokens: 8192,
      reasoning: false,
      input: ["text", "image"],
    },
  },

  // Claude Sonnet 4.5
  {
    pattern: /^sonnet-4\.5/,
    metadata: {
      contextWindow: 200000,
      maxTokens: 8192,
      reasoning: false,
      input: ["text", "image"],
    },
  },

  // Gemini 3.1 Pro
  {
    pattern: /^gemini-3\.1/,
    metadata: {
      contextWindow: 1000000,
      maxTokens: 8192,
      reasoning: false,
      input: ["text", "image"],
    },
  },

  // Gemini 3 系列
  {
    pattern: /^gemini-3/,
    metadata: {
      contextWindow: 1000000,
      maxTokens: 8192,
      reasoning: false,
      input: ["text", "image"],
    },
  },

  // Grok
  {
    pattern: /^grok/,
    metadata: {
      contextWindow: 128000,
      maxTokens: 4096,
      reasoning: false,
      input: ["text", "image"],
    },
  },

  // Kimi
  {
    pattern: /^kimi/,
    metadata: {
      contextWindow: 256000,
      maxTokens: 8192,
      reasoning: true,
      input: ["text", "image"],
    },
  },

  // 默认规则（兜底）
  {
    pattern: /.*/,
    metadata: {
      contextWindow: 128000,
      maxTokens: 4096,
      reasoning: false,
      input: ["text"],
    },
  },
];

/**
 * 根据模型 ID 解析元数据
 * @param modelId 原始模型 ID（不含 cursor- 前缀）
 * @returns 模型元数据
 */
export function resolveModelMetadata(modelId: string): ModelMetadata {
  for (const rule of MODEL_METADATA_RULES) {
    if (rule.pattern.test(modelId)) {
      return { ...rule.metadata };
    }
  }

  // 理论上不会执行到这里，因为 /.*/ 会匹配所有
  return {
    contextWindow: 128000,
    maxTokens: 4096,
    reasoning: false,
    input: ["text"],
  };
}

/**
 * 判断模型是否支持 reasoning
 * @param modelId 模型 ID
 */
export function isReasoningModel(modelId: string): boolean {
  // 包含 thinking 关键词的模型
  if (modelId.includes("thinking")) {
    return true;
  }

  // 检查元数据
  const metadata = resolveModelMetadata(modelId);
  return metadata.reasoning;
}

/**
 * 判断是否包含 "thinking" 关键词（用于标记）
 * @param modelId 模型 ID
 */
export function hasThinkingSuffix(modelId: string): boolean {
  return modelId.includes("thinking");
}
