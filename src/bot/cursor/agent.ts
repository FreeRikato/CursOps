import { Agent } from '@cursor/sdk';

export type CreateLocalAgentArgs = {
  apiKey: string;
  modelId: string;
  cwd: string;
};

export const createLocalAgent = async ({ apiKey, modelId, cwd }: CreateLocalAgentArgs) =>
  Agent.create({
    apiKey,
    model: { id: modelId },
    local: { cwd },
  });

