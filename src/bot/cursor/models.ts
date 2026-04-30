import { Cursor } from '@cursor/sdk';
import { log } from '@src/bot/utils/log';

export const logAvailableModels = async (apiKey: string) => {
  try {
    log('Fetching available Cursor models');
    const models = await Cursor.models.list({ apiKey });
    log('Available Models', { count: models.length });

    for (const model of models) {
      // eslint-disable-next-line no-console
      console.log(`- ID: ${model.id}${model.displayName ? ` (${model.displayName})` : ''}`);
    }
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    const stack = error instanceof Error ? (error.stack ?? '') : '';
    log('Failed to fetch models (non-fatal)', { message, stack });
  }
};

