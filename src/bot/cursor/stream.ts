export const extractAssistantTextFromStreamEvent = (event: unknown): string | undefined => {
  if (!event || typeof event !== 'object') return undefined;
  const record = event as Record<string, unknown>;

  // Follow the documented streaming shape: event.type === "assistant"
  if (record.type !== 'assistant') return undefined;

  const message = record.message;
  if (!message || typeof message !== 'object') return undefined;
  const messageRecord = message as Record<string, unknown>;

  const content = messageRecord.content;
  if (!Array.isArray(content)) return undefined;

  const parts = content
    .map((block) => {
      if (!block || typeof block !== 'object') return undefined;
      const blockRecord = block as Record<string, unknown>;
      if (blockRecord.type !== 'text') return undefined;
      return typeof blockRecord.text === 'string' ? blockRecord.text : undefined;
    })
    .filter((t): t is string => typeof t === 'string' && t.length > 0);

  if (parts.length === 0) return undefined;
  return parts.join('');
};

