import type { Telegraf } from 'telegraf';

import { createLocalAgent } from '@src/bot/cursor/agent';
import { extractAssistantTextFromStreamEvent } from '@src/bot/cursor/stream';
import { buildTelegramMarkdownV2ReplyChunks } from '@src/bot/telegram/markdownv2';
import { log } from '@src/bot/utils/log';
import { extractText } from '@src/bot/utils/extractText';
import { safeJson } from '@src/bot/utils/safeJson';

export type RegisterTestCommandArgs = {
  bot: Telegraf;
  cursorApiKey: string;
  cursorModelId: string;
  targetDir: string;
};

export const registerTestCommand = ({ bot, cursorApiKey, cursorModelId, targetDir }: RegisterTestCommandArgs) => {
  bot.command('test', async (ctx) => {
    log('Received /test', {
      fromId: ctx.from?.id,
      username: ctx.from?.username,
      chatId: ctx.chat?.id,
    });

    const prompt = ctx.message.text.replace('/test', '').trim();
    log('Parsed prompt', { promptLength: prompt.length, promptPreview: prompt.slice(0, 200) });

    if (!prompt) {
      return ctx.reply('Please provide a prompt. Example: /test What files are here?');
    }

    await ctx.reply('🚀 Cursor Agent is thinking...');

    try {
      log('Creating Cursor Agent', { model: cursorModelId });

      const agent = await createLocalAgent({
        apiKey: cursorApiKey,
        modelId: cursorModelId,
        cwd: targetDir,
      });

      try {
        log('Agent created; sending prompt');

        const instructionPrefix = [
          'Reply concisely.',
          'Prefer simple Markdown (headings, bullets).',
          'If asked for "exact code", paste only the file contents.',
        ].join(' ');

        const run = await agent.send(`${instructionPrefix}\n\n${prompt}`);
        log('Run started', { runId: run.id });

        const unsubscribe = run.onDidChangeStatus((status) => {
          log('Run status changed', { runId: run.id, status });
        });

        let streamedText = '';
        const streamTask = (async () => {
          try {
            for await (const msg of run.stream()) {
              const record = msg as unknown as Record<string, unknown>;
              const type = typeof record.type === 'string' ? record.type : undefined;
              const role = typeof record.role === 'string' ? record.role : undefined;

              const text = extractAssistantTextFromStreamEvent(msg);
              // Append streamed chunks as-is (no newline join).
              if (text) streamedText += text;

              log('Run stream message', {
                runId: run.id,
                type,
                role,
                hasText: Boolean(text),
                textPreview: text ? text.slice(0, 200) : undefined,
              });
            }
          } catch (error: unknown) {
            const message = error instanceof Error ? error.message : String(error);
            const stack = error instanceof Error ? (error.stack ?? '') : '';
            log('Run stream failed (non-fatal)', { runId: run.id, message, stack });
          }
        })();

        const waitResult = await run.wait();
        await streamTask;
        unsubscribe();

        log('Run finished', {
          runId: run.id,
          status: waitResult.status,
          hasResult: typeof waitResult.result === 'string' && waitResult.result.trim().length > 0,
          streamedTextLength: streamedText.length,
          durationMs: waitResult.durationMs,
        });

        if (waitResult.status === 'finished') {
          const direct = extractText(waitResult.result) ?? extractText(run.result);
          const responseText = direct ?? (streamedText.trim().length > 0 ? streamedText : undefined);

          if (responseText) {
            const chunks = buildTelegramMarkdownV2ReplyChunks(responseText);
            for (const chunk of chunks) {
              // eslint-disable-next-line no-await-in-loop
              await ctx.reply(chunk, { parse_mode: 'MarkdownV2' });
            }
            return;
          }

          log('No direct result; falling back to conversation()');
          const turns = await run.conversation();
          log('Conversation loaded', { turns: turns.length });
          log('Conversation raw (debug)', { turns: safeJson(turns) });
          const lastAssistant = [...turns]
            .reverse()
            .find((t) => (t as { role?: unknown }).role === 'assistant');
          const fromConversation = extractText(lastAssistant) ?? '(No textual result returned by the agent.)';

          const chunks = buildTelegramMarkdownV2ReplyChunks(fromConversation);
          for (const chunk of chunks) {
            // eslint-disable-next-line no-await-in-loop
            await ctx.reply(chunk, { parse_mode: 'MarkdownV2' });
          }

          return;
        }

        await ctx.reply(`❌ Agent ended with status: ${waitResult.status}`);
      } finally {
        log('Disposing agent session');
        await agent[Symbol.asyncDispose]();
      }
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : String(error);
      const stack = error instanceof Error ? (error.stack ?? '') : '';
      log('Command handler error', { message, stack });
      await ctx.reply(`⚠️ Error: ${message}`);
    }
  });
};

