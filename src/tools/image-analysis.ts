import * as fs from 'fs';
import * as path from 'path';
import * as url from 'url';
import { OpenAIClient } from '../utils/openai-client.js';
import { readImageAsBase64 } from '../utils/image-reader.js';
import { logger } from '../utils/logger.js';
import { ToolError } from '../types.js';

const __dirname = url.fileURLToPath(new URL('.', import.meta.url));

interface ImageAnalysisInput {
  image_path: string;
  analysis_prompt: string;
  detail_level?: 'low' | 'medium' | 'high';
}

function loadPrompt(): string {
  const promptPath = path.join(__dirname, '../../prompts/image-analysis.txt');
  return fs.readFileSync(promptPath, 'utf-8');
}

export const imageAnalysisTool = {
  name: 'image_analysis',
  description: 'General-purpose image understanding when other tools don\'t fit. Use for custom analysis questions about images.',
  
  inputSchema: {
    type: 'object' as const,
    properties: {
      image_path: {
        type: 'string',
        description: 'Path to the local image file'
      },
      analysis_prompt: {
        type: 'string',
        description: 'Custom question or instruction for analyzing the image'
      },
      detail_level: {
        type: 'string',
        enum: ['low', 'medium', 'high'],
        description: 'Level of detail for analysis (default: medium)'
      }
    },
    required: ['image_path', 'analysis_prompt']
  },

  async execute(input: unknown, client: OpenAIClient): Promise<{ content: { type: string; text: string }[] } | ToolError> {
    const args = input as ImageAnalysisInput;
    
    if (!args.image_path || typeof args.image_path !== 'string') {
      return {
        isError: true,
        content: [{ type: 'text', text: 'Missing or invalid image_path parameter' }]
      };
    }

    if (!args.analysis_prompt || typeof args.analysis_prompt !== 'string') {
      return {
        isError: true,
        content: [{ type: 'text', text: 'Missing or invalid analysis_prompt parameter' }]
      };
    }

    if (args.analysis_prompt.length > 10000) {
      return {
        isError: true,
        content: [{ type: 'text', text: 'Analysis prompt exceeds maximum length of 10000 characters' }]
      };
    }

    const detailLevel = args.detail_level || 'medium';

    try {
      logger.info('Processing image_analysis', { path: args.image_path, detailLevel });

      const imageData = await readImageAsBase64(args.image_path);
      const systemPrompt = loadPrompt();

      const result = await client.analyzeImage(
        imageData.dataUrl,
        systemPrompt,
        args.analysis_prompt,
        detailLevel
      );

      logger.info('image_analysis completed', { path: args.image_path });

      return {
        content: [{ type: 'text', text: result }]
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown error';
      logger.error('image_analysis failed', { error: message });
      
      return {
        isError: true,
        content: [{ type: 'text', text: message }]
      };
    }
  }
};
