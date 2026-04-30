import { Telegraf } from 'telegraf';
import 'dotenv/config';

import { loadBotConfig } from '@src/bot/config';
import { registerTestCommand } from '@src/bot/commands/test';
import { logAvailableModels } from '@src/bot/cursor/models';
import { log } from '@src/bot/utils/log';

const config = loadBotConfig();
const bot = new Telegraf(config.telegramBotToken);

process.on('unhandledRejection', (reason) => {
  log('Unhandled promise rejection', { reason: String(reason) });
});

process.on('uncaughtException', (err) => {
  log('Uncaught exception', { message: err.message, stack: err.stack ?? '' });
});

bot.catch((err: unknown) => {
  const message = err instanceof Error ? err.message : String(err);
  const stack = err instanceof Error ? (err.stack ?? '') : '';
  log('Telegraf caught an error', { message, stack });
});

log('Starting up', {
  node: process.version,
  targetDir: config.targetDir,
  modelId: config.cursorModelId,
  hasTelegramToken: Boolean(config.telegramBotToken),
  hasCursorKey: Boolean(config.cursorApiKey),
});

registerTestCommand({
  bot,
  cursorApiKey: config.cursorApiKey,
  cursorModelId: config.cursorModelId,
  targetDir: config.targetDir,
});

log('Launching Telegram bot (getMe)');
await logAvailableModels(config.cursorApiKey);
await bot.launch();
log('Telegram bot launched; listening for updates');

// Enable graceful stop
process.once('SIGINT', () => bot.stop('SIGINT'));
process.once('SIGTERM', () => bot.stop('SIGTERM'));
