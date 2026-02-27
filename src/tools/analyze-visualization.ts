import * as fs from 'fs';
import * as path from 'path';
import * as url from 'url';
import { OpenAIClient } from '../utils/openai-client.js';
import { readImageAsBase64 } from '../utils/image-reader.js';
import { logger } from '../utils/logger.js';
import { ToolError } from '../types.js';

const __dirname = url.fileURLToPath(new URL('.', import.meta.url));

interface AnalyzeVisualizationInput {
  image_path: string;
  analysis_type?: 'summary' | 'insights' | 'data-extraction' | 'full';
  include_recommendations?: boolean;
}

function loadPrompt(): string {
  const promptPath = path.join(__dirname, '../../prompts/analyze-visualization.txt');
  return fs.readFileSync(promptPath, 'utf-8');
}

export const analyzeVisualizationTool = {
  name: 'analyze_data_visualization',
  description: 'Read charts and dashboards to surface insights and trends. Identifies chart types, extracts data, and provides analysis.',
  
  inputSchema: {
    type: 'object' as const,
    properties: {
      image_path: {
        type: 'string',
        description: 'Path to the local image file containing the chart or dashboard'
      },
      analysis_type: {
        type: 'string',
        enum: ['summary', 'insights', 'data-extraction', 'full'],
        description: 'Type of analysis to perform (default: full)'
      },
      include_recommendations: {
        type: 'boolean',
        description: 'Whether to include recommendations (default: true)'
      }
    },
    required: ['image_path']
  },

  async execute(input: unknown, client: OpenAIClient): Promise<{ content: { type: string; text: string }[] } | ToolError> {
    const args = input as AnalyzeVisualizationInput;
    
    if (!args.image_path || typeof args.image_path !== 'string') {
      return {
        isError: true,
        content: [{ type: 'text', text: 'Missing or invalid image_path parameter' }]
      };
    }

    const analysisType = args.analysis_type || 'full';
    const includeRecommendations = args.include_recommendations !== false;

    try {
      logger.info('Processing analyze_data_visualization', { 
        path: args.image_path, 
        analysisType 
      });

      const imageData = await readImageAsBase64(args.image_path);
      const systemPrompt = loadPrompt();

      let userPrompt = `Analyze this data visualization.\n\nAnalysis type: ${analysisType}`;
      if (includeRecommendations) {
        userPrompt += '\n\nPlease include recommendations based on the data.';
      }

      const result = await client.analyzeImage(
        imageData.dataUrl,
        systemPrompt,
        userPrompt,
        'high'
      );

      logger.info('analyze_data_visualization completed', { path: args.image_path });

      return {
        content: [{ type: 'text', text: result }]
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown error';
      logger.error('analyze_data_visualization failed', { error: message });
      
      return {
        isError: true,
        content: [{ type: 'text', text: message }]
      };
    }
  }
};
