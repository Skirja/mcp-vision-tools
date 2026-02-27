import * as fs from 'fs';
import * as path from 'path';
import * as url from 'url';
import { OpenAIClient } from '../utils/openai-client.js';
import { readImageAsBase64 } from '../utils/image-reader.js';
import { logger } from '../utils/logger.js';
import { ToolError } from '../types.js';

const __dirname = url.fileURLToPath(new URL('.', import.meta.url));

interface UIToArtifactInput {
  image_path: string;
  output_type?: 'code' | 'specs' | 'description';
  framework?: 'html-css' | 'tailwind' | 'react';
  detail_level?: 'minimal' | 'standard' | 'detailed';
}

function loadPrompt(): string {
  const promptPath = path.join(__dirname, '../../prompts/ui-to-artifact.txt');
  return fs.readFileSync(promptPath, 'utf-8');
}

export const uiToArtifactTool = {
  name: 'ui_to_artifact',
  description: 'Turn UI screenshots into code, prompts, specs, or descriptions. Converts visual designs to production-ready code.',
  
  inputSchema: {
    type: 'object' as const,
    properties: {
      image_path: {
        type: 'string',
        description: 'Path to the local image file'
      },
      output_type: {
        type: 'string',
        enum: ['code', 'specs', 'description'],
        description: 'Type of output to generate (default: code)'
      },
      framework: {
        type: 'string',
        enum: ['html-css', 'tailwind', 'react'],
        description: 'Framework for code generation (default: tailwind)'
      },
      detail_level: {
        type: 'string',
        enum: ['minimal', 'standard', 'detailed'],
        description: 'Level of detail for output (default: standard)'
      }
    },
    required: ['image_path']
  },

  async execute(input: unknown, client: OpenAIClient): Promise<{ content: { type: string; text: string }[] } | ToolError> {
    const args = input as UIToArtifactInput;
    
    if (!args.image_path || typeof args.image_path !== 'string') {
      return {
        isError: true,
        content: [{ type: 'text', text: 'Missing or invalid image_path parameter' }]
      };
    }

    const outputType = args.output_type || 'code';
    const framework = args.framework || 'tailwind';
    const detailLevel = args.detail_level || 'standard';

    try {
      logger.info('Processing ui_to_artifact', { 
        path: args.image_path, 
        outputType, 
        framework, 
        detailLevel 
      });

      const imageData = await readImageAsBase64(args.image_path);
      const systemPrompt = loadPrompt();

      const userPrompt = `Convert this UI screenshot to ${outputType}.
Framework: ${framework}
Detail level: ${detailLevel}

Please generate the appropriate output based on these settings.`;

      const result = await client.analyzeImage(
        imageData.dataUrl,
        systemPrompt,
        userPrompt,
        'high'
      );

      logger.info('ui_to_artifact completed', { path: args.image_path });

      return {
        content: [{ type: 'text', text: result }]
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown error';
      logger.error('ui_to_artifact failed', { error: message });
      
      return {
        isError: true,
        content: [{ type: 'text', text: message }]
      };
    }
  }
};
