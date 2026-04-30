export const extractText = (value: unknown): string | undefined => {
  if (typeof value === 'string' && value.trim().length > 0) return value;

  if (Array.isArray(value)) {
    const parts = value
      .map((item) => extractText(item))
      .filter((part): part is string => typeof part === 'string' && part.trim().length > 0);
    if (parts.length > 0) return parts.join('\n');
  }

  if (value && typeof value === 'object') {
    const record = value as Record<string, unknown>;

    // Common shapes for “message parts” in LLM SDKs.
    const direct =
      extractText(record.text) ??
      extractText(record.content) ??
      extractText(record.message) ??
      extractText(record.result);
    if (direct) return direct;
  }

  return undefined;
};

