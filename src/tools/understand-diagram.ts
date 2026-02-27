import * as fs from 'fs';
import * as path from 'path';
import * as url from 'url';
import { OpenAIClient } from '../utils/openai-client.js';
import { readImageAsBase64 } from '../utils/image-reader.js';
import { logger } from '../utils/logger.js';
import { ToolError } from '../types.js';

const __dirname = url.fileURLToPath(new URL('.', import.meta.url));

interface UnderstandDiagramInput {
  image_path: string;
  diagram_type?: 'uml' | 'er' | 'architecture' | 'flow' | 'network' | 'auto';
  output_format?: 'description' | 'mermaid' | 'json-spec';
  detail_level?: 'overview' | 'detailed';
}

function loadPrompt(): string {
  const promptPath = path.join(__dirname, '../../prompts/understand-diagram.txt');
  return fs.readFileSync(promptPath, 'utf-8');
}

export const understandDiagramTool = {
  name: 'understand_technical_diagram',
  description: 'Interpret architecture, flow, UML, ER, and system diagrams. Can generate descriptions, Mermaid code, or JSON specifications.',
  
  inputSchema: {
    type: 'object' as const,
    properties: {
      image_path: {
        type: 'string',
        description: 'Path to the local image file containing the diagram'
      },
      diagram_type: {
        type: 'string',
        enum: ['uml', 'er', 'architecture', 'flow', 'network', 'auto'],
        description: 'Type of diagram (default: auto)'
      },
      output_format: {
        type: 'string',
        enum: ['description', 'mermaid', 'json-spec'],
        description: 'Output format (default: description)'
      },
      detail_level: {
        type: 'string',
        enum: ['overview', 'detailed'],
        description: 'Level of detail (default: detailed)'
      }
    },
    required: ['image_path']
  },

  async execute(input: unknown, client: OpenAIClient): Promise<{ content: { type: string; text: string }[] } | ToolError> {
    const args = input as UnderstandDiagramInput;
    
    if (!args.image_path || typeof args.image_path !== 'string') {
      return {
        isError: true,
        content: [{ type: 'text', text: 'Missing or invalid image_path parameter' }]
      };
    }

    const diagramType = args.diagram_type || 'auto';
    const outputFormat = args.output_format || 'description';
    const detailLevel = args.detail_level || 'detailed';

    try {
      logger.info('Processing understand_technical_diagram', { 
        path: args.image_path, 
        diagramType, 
        outputFormat 
      });

      const imageData = await readImageAsBase64(args.image_path);
      const systemPrompt = loadPrompt();

      let userPrompt = `Analyze this technical diagram.\n\nDiagram type: ${diagramType}\nOutput format: ${outputFormat}\nDetail level: ${detailLevel}`;

      const result = await client.analyzeImage(
        imageData.dataUrl,
        systemPrompt,
        userPrompt,
        'high'
      );

      logger.info('understand_technical_diagram completed', { path: args.image_path });

      return {
        content: [{ type: 'text', text: result }]
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown error';
      logger.error('understand_technical_diagram failed', { error: message });
      
      return {
        isError: true,
        content: [{ type: 'text', text: message }]
      };
    }
  }
};
