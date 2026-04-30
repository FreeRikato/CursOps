const chunkString = (value: string, maxLen: number): string[] => {
  if (maxLen <= 0) return [value];
  if (value.length <= maxLen) return [value];

  const chunks: string[] = [];
  for (let i = 0; i < value.length; i += maxLen) {
    chunks.push(value.slice(i, i + maxLen));
  }
  return chunks;
};

export const normalizeAgentText = (raw: string): string => {
  // Ensure headings start on a fresh line (models sometimes emit "...text.## Heading").
  let s = raw.replaceAll(/([^\n])(\n?)(#{1,6}\s+)/g, (_m, prev: string, _maybeNl: string, hashes: string) => {
    if (prev === '\n') return `${prev}${hashes}`;
    return `${prev}\n\n${hashes}`;
  });

  // Streaming can occasionally lose whitespace between sentence boundaries and the next token,
  // producing glue like ").Found" or ".console.log". Fix the most common cases by inserting
  // a space or newline before "word-like" tokens and common code starters.
  //
  // - Sentence end followed by a capitalized word → add a space.
  s = s.replaceAll(/([.!?])([A-Z])/g, '$1 $2');
  s = s.replaceAll(/(\))([A-Z])/g, '$1 $2');

  // - Sentence end followed by a codey identifier (e.g. ".console.log") → start a new paragraph.
  s = s.replaceAll(/([.!?])([a-zA-Z_$][\w$]*\.)/g, '$1\n\n$2');
  s = s.replaceAll(/(\))([a-zA-Z_$][\w$]*\.)/g, '$1\n\n$2');

  return s;
};

const escapeTelegramMarkdownV2 = (value: string): string =>
  // Telegram MarkdownV2 reserved characters:
  // _ * [ ] ( ) ~ ` > # + - = | { } . !
  value.replaceAll(/[_*[\]()~`>#+\-=|{}.!]/g, '\\$&');

const escapeTelegramCodeSpan = (value: string): string =>
  // Inside backticks, the main hazards are ` and \.
  value.replaceAll(/\\/g, '\\\\').replaceAll(/`/g, '\\`');

export const markdownishToTelegramMarkdownV2 = (value: string): string => {
  // Pragmatic conversion for LLM output → Telegram MarkdownV2.
  // Preserves:
  // - headings: "## Title" => *Title*
  // - bold: **text** => *text*
  // - inline code: `code` => `code`
  // - code fences: ```...``` => ```\n...\n```
  //
  // Everything else is escaped to avoid “can’t parse entities”.
  const normalized = normalizeAgentText(value);
  const parts = normalized.split('```');

  const formatTextPart = (raw: string): string => {
    const tokens: Array<
      | { kind: 'text'; value: string }
      | { kind: 'bold'; value: string }
      | { kind: 'code'; value: string }
      | { kind: 'heading'; value: string }
    > = [];

    // Convert headings early (line-based).
    const lines = raw.split('\n');
    const rebuiltLines: string[] = [];
    for (const line of lines) {
      const m = line.match(/^(#{1,6})\s+(.+)\s*$/);
      if (m) rebuiltLines.push(`\u0000HEADING\u0000${m[2] ?? ''}\u0000`);
      else rebuiltLines.push(line);
    }
    const preprocessed = rebuiltLines.join('\n');

    // Tokenize inline code (`...`) and bold (**...**) and heading placeholders.
    // This is deliberately simple and biased toward typical agent outputs.
    const pattern = /(\u0000HEADING\u0000[\s\S]*?\u0000)|(\*\*[\s\S]+?\*\*)|(`[^`\n]+`)/g;
    let lastIndex = 0;
    let match: RegExpExecArray | null;
    // eslint-disable-next-line no-cond-assign
    while ((match = pattern.exec(preprocessed)) !== null) {
      const start = match.index;
      const end = start + match[0].length;
      if (start > lastIndex) tokens.push({ kind: 'text', value: preprocessed.slice(lastIndex, start) });

      const full = match[0];
      if (full.startsWith('\u0000HEADING\u0000')) {
        const inner = full.replaceAll('\u0000HEADING\u0000', '').replaceAll('\u0000', '');
        tokens.push({ kind: 'heading', value: inner });
      } else if (full.startsWith('**')) {
        tokens.push({ kind: 'bold', value: full.slice(2, -2) });
      } else if (full.startsWith('`')) {
        tokens.push({ kind: 'code', value: full.slice(1, -1) });
      } else {
        tokens.push({ kind: 'text', value: full });
      }

      lastIndex = end;
    }
    if (lastIndex < preprocessed.length) tokens.push({ kind: 'text', value: preprocessed.slice(lastIndex) });

    let out = '';
    for (const t of tokens) {
      if (t.kind === 'text') out += escapeTelegramMarkdownV2(t.value);
      else if (t.kind === 'heading') out += `*${escapeTelegramMarkdownV2(t.value)}*`;
      else if (t.kind === 'bold') out += `*${escapeTelegramMarkdownV2(t.value)}*`;
      else if (t.kind === 'code') out += `\`${escapeTelegramCodeSpan(t.value)}\``;
    }

    return out;
  };

  const out: string[] = [];
  for (let i = 0; i < parts.length; i += 1) {
    const seg = parts[i] ?? '';
    const isCodeFence = i % 2 === 1;
    if (isCodeFence) {
      const code = seg.trim();
      // In fenced code blocks, Telegram is less strict; still avoid accidental fence termination.
      const safe = code.replaceAll('```', '\\`\\`\\`');
      out.push(`\`\`\`\n${safe}\n\`\`\``);
    } else {
      out.push(formatTextPart(seg));
    }
  }

  return out.join('');
};

export const buildTelegramMarkdownV2ReplyChunks = (agentText: string): string[] => {
  const payload = `✅ Agent Response:\n\n${markdownishToTelegramMarkdownV2(agentText)}`;
  // Keep below Telegram's 4096 char limit with a buffer.
  return chunkString(payload, 3900);
};

