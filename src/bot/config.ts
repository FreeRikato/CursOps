import path from 'node:path';

export type BotConfig = {
  cursorApiKey: string;
  telegramBotToken: string;
  cursorModelId: string;
  targetDir: string;
};

export const loadBotConfig = (): BotConfig => {
  const telegramBotToken = process.env.TELEGRAM_BOT_TOKEN;
  if (!telegramBotToken) throw new Error('Missing TELEGRAM_BOT_TOKEN in environment.');

  const cursorApiKey = process.env.CURSOR_API_KEY;
  if (!cursorApiKey) throw new Error('Missing CURSOR_API_KEY in environment.');

  return {
    cursorApiKey,
    telegramBotToken,
    cursorModelId: process.env.CURSOR_MODEL_ID ?? 'default',
    targetDir: path.resolve('./sample-code'),
  };
};

