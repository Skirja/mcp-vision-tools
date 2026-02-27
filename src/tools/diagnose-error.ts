import * as fs from 'fs';
import * as path from 'path';
import * as url from 'url';
import { OpenAIClient } from '../utils/openai-client.js';
import { readImageAsBase64 } from '../utils/image-reader.js';
import { logger } from '../utils/logger.js';
import { ToolError } from '../types.js';

const __dirname = url.fileURLToPath(new URL('.', import.meta.url));

interface DiagnoseErrorInput {
  image_path: string;
  error_context?: 'console' | 'browser' | 'ide' | 'app-ui' | 'auto';
  include_fix?: boolean;
  codebase_context?: string;
}

function loadPrompt(): string {
  const promptPath = path.join(__dirname, '../../prompts/diagnose-error.txt');
  return fs.readFileSync(promptPath, 'utf-8');
}

export const diagnoseErrorTool = {
  name: 'diagnose_error_screenshot',
  description: 'Analyze error screenshots and propose actionable fixes. Identifies error types, provides root cause analysis, and suggests solutions.',
  
  inputSchema: {
    type: 'object' as const,
    properties: {
      image_path: {
        type: 'string',
        description: 'Path to the local image file containing the error screenshot'
      },
      error_context: {
        type: 'string',
        enum: ['console', 'browser', 'ide', 'app-ui', 'auto'],
        description: 'Context where the error appears (default: auto)'
      },
      include_fix: {
        type: 'boolean',
        description: 'Whether to include proposed fix (default: true)'
      },
      codebase_context: {
        type: 'string',
        description: 'Optional context about the codebase for better analysis'
      }
    },
    required: ['image_path']
  },

  async execute(input: unknown, client: OpenAIClient): Promise<{ content: { type: string; text: string }[] } | ToolError> {
    const args = input as DiagnoseErrorInput;
    
    if (!args.image_path || typeof args.image_path !== 'string') {
      return {
        isError: true,
        content: [{ type: 'text', text: 'Missing or invalid image_path parameter' }]
      };
    }

    const errorContext = args.error_context || 'auto';
    const includeFix = args.include_fix !== false;

    try {
      logger.info('Processing diagnose_error_screenshot', { path: args.image_path, errorContext });

      const imageData = await readImageAsBase64(args.image_path);
      const systemPrompt = loadPrompt();

      let userPrompt = `Analyze this error screenshot.\n\nContext: ${errorContext}`;
      if (includeFix) {
        userPrompt += '\n\nPlease include a proposed fix.';
      }
      if (args.codebase_context) {
        userPrompt += `\n\nCodebase context: ${args.codebase_context}`;
      }

      const result = await client.analyzeImage(
        imageData.dataUrl,
        systemPrompt,
        userPrompt,
        'high'
      );

      logger.info('diagnose_error_screenshot completed', { path: args.image_path });

      return {
        content: [{ type: 'text', text: result }]
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown error';
      logger.error('diagnose_error_screenshot failed', { error: message });
      
      return {
        isError: true,
        content: [{ type: 'text', text: message }]
      };
    }
  }
};
