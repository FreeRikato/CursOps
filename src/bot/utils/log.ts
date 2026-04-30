export const log = (message: string, data?: Record<string, unknown>) => {
  const prefix = `[bot ${new Date().toISOString()}]`;
  // eslint-disable-next-line no-console
  console.log(prefix, message, data ? JSON.stringify(data) : '');
};

