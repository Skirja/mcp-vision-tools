import * as fs from 'fs';
import * as path from 'path';
import * as url from 'url';
import { OpenAIClient } from '../utils/openai-client.js';
import { readImageAsBase64 } from '../utils/image-reader.js';
import { logger } from '../utils/logger.js';
import { ToolError } from '../types.js';

const __dirname = url.fileURLToPath(new URL('.', import.meta.url));

interface ExtractTextInput {
  image_path: string;
  text_type?: 'code' | 'terminal' | 'document' | 'general';
  preserve_formatting?: boolean;
  language_hint?: string;
}

function loadPrompt(): string {
  const promptPath = path.join(__dirname, '../../prompts/extract-text.txt');
  return fs.readFileSync(promptPath, 'utf-8');
}

export const extractTextTool = {
  name: 'extract_text_from_screenshot',
  description: 'OCR screenshots for code, terminals, docs, and general text. Extracts text while preserving formatting.',
  
  inputSchema: {
    type: 'object' as const,
    properties: {
      image_path: {
        type: 'string',
        description: 'Path to the local image file'
      },
      text_type: {
        type: 'string',
        enum: ['code', 'terminal', 'document', 'general'],
        description: 'Type of text to extract (default: general)'
      },
      preserve_formatting: {
        type: 'boolean',
        description: 'Whether to preserve formatting (default: true)'
      },
      language_hint: {
        type: 'string',
        description: 'Language hint for code (e.g., "python", "javascript")'
      }
    },
    required: ['image_path']
  },

  async execute(input: unknown, client: OpenAIClient): Promise<{ content: { type: string; text: string }[] } | ToolError> {
    const args = input as ExtractTextInput;
    
    if (!args.image_path || typeof args.image_path !== 'string') {
      return {
        isError: true,
        content: [{ type: 'text', text: 'Missing or invalid image_path parameter' }]
      };
    }

    const textType = args.text_type || 'general';
    const preserveFormatting = args.preserve_formatting !== false;

    try {
      logger.info('Processing extract_text_from_screenshot', { 
        path: args.image_path, 
        textType, 
        preserveFormatting 
      });

      const imageData = await readImageAsBase64(args.image_path);
      const systemPrompt = loadPrompt();

      let userPrompt = `Extract text from this ${textType} screenshot.`;
      
      if (!preserveFormatting) {
        userPrompt += ' Focus on content, formatting is not critical.';
      }
      
      if (args.language_hint) {
        userPrompt += ` The code appears to be ${args.language_hint}.`;
      }

      const result = await client.analyzeImage(
        imageData.dataUrl,
        systemPrompt,
        userPrompt,
        'high'
      );

      logger.info('extract_text_from_screenshot completed', { path: args.image_path });

      return {
        content: [{ type: 'text', text: result }]
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown error';
      logger.error('extract_text_from_screenshot failed', { error: message });
      
      return {
        isError: true,
        content: [{ type: 'text', text: message }]
      };
    }
  }
};
