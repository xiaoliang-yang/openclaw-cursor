/**
 * FixEmptyAssistantMessages Plugin for OpenCode
 *
 * REF: https://github.com/anomalyco/opencode/issues/6056 (jukofyork's solution)
 *
 * PROBLEM:
 * Moonshot AI (Kimi) and some other providers reject API calls with empty assistant
 * messages: "Invalid request: the message at position X with role 'assistant' must not be empty"
 * This can happen when you cancel a tool call and an empty assistant message is left.
 *
 * SOLUTION:
 * Monkey-patch fetch to filter the request body: remove only "orphaned" assistant messages
 * (empty content AND no tool_calls). Keep assistant messages that have tool_calls so
 * tool call chains and tool_call_id references are not broken.
 *
 * INSTALL:
 *   cp docs/opencode-fix-empty-assistant.js ~/.config/opencode/plugins/
 *
 * Then restart OpenCode or reload plugins.
 */

export const FixEmptyAssistantMessages = async () => {
  const originalFetch = globalThis.fetch;

  globalThis.fetch = async (url, options) => {
    const urlStr = typeof url === 'string' ? url : url.toString();

    // OpenRouter and Moonshot/Kimi (widen if you use other endpoints)
    if ((urlStr.includes('openrouter') || urlStr.includes('moonshot') || urlStr.includes('api.moonshot')) && options?.body) {
      try {
        const body = JSON.parse(options.body);

        if (body.messages) {
          const before = body.messages.length;

          body.messages = body.messages.filter((msg) => {
            if (msg.role !== 'assistant') return true;

            const content = msg.content;
            const hasToolCalls = msg.tool_calls?.length > 0;

            const isEmpty =
              !content ||
              (typeof content === 'string' && content.trim() === '') ||
              (Array.isArray(content) && content.length === 0);

            // Keep if has tool_calls; remove only truly empty/orphaned
            return !(isEmpty && !hasToolCalls);
          });

          if (body.messages.length !== before) {
            options = { ...options, body: JSON.stringify(body) };
          }
        }
      } catch (e) {
        // ignore parse errors
      }
    }

    return originalFetch(url, options);
  };

  return {};
};
