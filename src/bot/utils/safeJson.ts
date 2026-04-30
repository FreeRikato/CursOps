export const safeJson = (value: unknown, maxLen = 4000): string => {
  const seen = new WeakSet<object>();
  const json = JSON.stringify(
    value,
    (_key, v) => {
      if (typeof v === 'bigint') return v.toString();
      if (typeof v === 'object' && v !== null) {
        if (seen.has(v)) return '[Circular]';
        seen.add(v);
      }
      return v;
    },
    2,
  );

  if (typeof json !== 'string') return String(value);
  if (json.length <= maxLen) return json;
  return `${json.slice(0, maxLen)}\n... truncated (${json.length} chars) ...`;
};

