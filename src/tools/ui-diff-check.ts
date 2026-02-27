import * as fs from 'fs';
import * as path from 'path';
import * as url from 'url';
import { OpenAIClient } from '../utils/openai-client.js';
import { readImageAsBase64 } from '../utils/image-reader.js';
import { logger } from '../utils/logger.js';
import { ToolError } from '../types.js';

const __dirname = url.fileURLToPath(new URL('.', import.meta.url));

interface ImageInput {
  path: string;
  label?: string;
}

interface UIDiffCheckInput {
  images: ImageInput[];
  comparison_mode?: 'visual' | 'semantic' | 'both';
  sensitivity?: 'low' | 'medium' | 'high';
}

function loadPrompt(): string {
  const promptPath = path.join(__dirname, '../../prompts/ui-diff-check.txt');
  return fs.readFileSync(promptPath, 'utf-8');
}

export const uiDiffCheckTool = {
  name: 'ui_diff_check',
  description: 'Compare two UI screenshots to flag visual or implementation drift. Identifies differences in layout, styling, and functionality.',
  
  inputSchema: {
    type: 'object' as const,
    properties: {
      images: {
        type: 'array',
        description: 'Array of exactly 2 images to compare',
        items: {
          type: 'object',
          properties: {
            path: {
              type: 'string',
              description: 'Path to the local image file'
            },
            label: {
              type: 'string',
              description: 'Optional label for the image (e.g., "before", "after")'
            }
          },
          required: ['path']
        },
        minItems: 2,
        maxItems: 2
      },
      comparison_mode: {
        type: 'string',
        enum: ['visual', 'semantic', 'both'],
        description: 'Type of comparison to perform (default: both)'
      },
      sensitivity: {
        type: 'string',
        enum: ['low', 'medium', 'high'],
        description: 'Sensitivity level for detecting differences (default: medium)'
      }
    },
    required: ['images']
  },

  async execute(input: unknown, client: OpenAIClient): Promise<{ content: { type: string; text: string }[] } | ToolError> {
    const args = input as UIDiffCheckInput;
    
    if (!args.images || !Array.isArray(args.images)) {
      return {
        isError: true,
        content: [{ type: 'text', text: 'Missing or invalid images parameter. Expected an array of 2 images.' }]
      };
    }

    if (args.images.length !== 2) {
      return {
        isError: true,
        content: [{ type: 'text', text: `Expected exactly 2 images, but received ${args.images.length}.` }]
      };
    }

    const image1 = args.images[0];
    const image2 = args.images[1];

    if (!image1.path || typeof image1.path !== 'string') {
      return {
        isError: true,
        content: [{ type: 'text', text: 'First image is missing required "path" field.' }]
      };
    }

    if (!image2.path || typeof image2.path !== 'string') {
      return {
        isError: true,
        content: [{ type: 'text', text: 'Second image is missing required "path" field.' }]
      };
    }

    const comparisonMode = args.comparison_mode || 'both';
    const sensitivity = args.sensitivity || 'medium';

    try {
      logger.info('Processing ui_diff_check', { 
        image1Path: image1.path, 
        image2Path: image2.path,
        comparisonMode, 
        sensitivity 
      });

      const [imageData1, imageData2] = await Promise.all([
        readImageAsBase64(image1.path),
        readImageAsBase64(image2.path)
      ]);

      const systemPrompt = loadPrompt();

      const label1 = image1.label || 'Image 1';
      const label2 = image2.label || 'Image 2';

      const userPrompt = `Compare these two UI screenshots:

**${label1}**: First image (typically "before" or "expected" state)
**${label2}**: Second image (typically "after" or "actual" state)

Comparison Mode: ${comparisonMode}
Sensitivity: ${sensitivity}

Please analyze and report all differences between these two UI screenshots.`;

      const result = await client.analyzeMultipleImages(
        [imageData1.dataUrl, imageData2.dataUrl],
        systemPrompt,
        userPrompt,
        'high'
      );

      logger.info('ui_diff_check completed', { 
        image1Path: image1.path, 
        image2Path: image2.path 
      });

      return {
        content: [{ type: 'text', text: result }]
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown error';
      logger.error('ui_diff_check failed', { error: message });
      
      return {
        isError: true,
        content: [{ type: 'text', text: message }]
      };
    }
  }
};
