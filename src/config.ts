import { z } from 'zod';
import { Config } from './types.js';

const configSchema = z.object({
  apiKey: z.string().min(1, 'OPENAI_API_KEY is required'),
  model: z.string().min(1, 'OPENAI_MODEL is required'),
  baseUrl: z.string().url().default('https://api.openai.com/v1'),
  maxTokens: z.coerce.number().int().positive().default(4096)
});

export function loadConfig(): Config {
  const rawConfig = {
    apiKey: process.env.OPENAI_API_KEY,
    model: process.env.OPENAI_MODEL,
    baseUrl: process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1',
    maxTokens: process.env.OPENAI_MAX_TOKENS || 4096
  };

  const result = configSchema.safeParse(rawConfig);

  if (!result.success) {
    const errors = result.error.issues.map(i => i.message).join('; ');
    throw new Error(`Configuration error: ${errors}`);
  }

  return result.data;
}

export function validateApiKeyFormat(apiKey: string): boolean {
  if (!apiKey || apiKey.length < 10) return false;
  return true;
}
