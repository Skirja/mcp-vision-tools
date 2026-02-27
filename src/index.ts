#!/usr/bin/env node

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';

import { loadConfig } from './config.js';
import { logger } from './utils/logger.js';
import { OpenAIClient } from './utils/openai-client.js';
import { imageAnalysisTool } from './tools/image-analysis.js';
import { extractTextTool } from './tools/extract-text.js';
import { uiToArtifactTool } from './tools/ui-to-artifact.js';
import { diagnoseErrorTool } from './tools/diagnose-error.js';
import { understandDiagramTool } from './tools/understand-diagram.js';
import { analyzeVisualizationTool } from './tools/analyze-visualization.js';
import { uiDiffCheckTool } from './tools/ui-diff-check.js';

const tools = [
  imageAnalysisTool, 
  extractTextTool, 
  uiToArtifactTool,
  diagnoseErrorTool,
  understandDiagramTool,
  analyzeVisualizationTool,
  uiDiffCheckTool
];

async function main() {
  let config;
  try {
    config = loadConfig();
    logger.info('Configuration loaded successfully', { model: config.model });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    logger.error('Failed to load configuration', { error: message });
    process.exit(1);
  }

  const openaiClient = new OpenAIClient(config);

  const server = new Server(
    {
      name: 'mcp-vision-tools',
      version: '1.0.0',
    },
    {
      capabilities: {
        tools: {},
      },
    }
  );

  server.setRequestHandler(ListToolsRequestSchema, async () => {
    return {
      tools: tools.map(tool => ({
        name: tool.name,
        description: tool.description,
        inputSchema: tool.inputSchema
      }))
    };
  });

  server.setRequestHandler(CallToolRequestSchema, async (request) => {
    const toolName = request.params.name;
    const toolInput = request.params.arguments;
    
    logger.info('Tool called', { tool: toolName });

    const tool = tools.find(t => t.name === toolName);
    
    if (!tool) {
      return {
        isError: true,
        content: [{
          type: 'text',
          text: `Unknown tool: ${toolName}. Available tools: ${tools.map(t => t.name).join(', ')}`
        }]
      };
    }

    try {
      const result = await tool.execute(toolInput, openaiClient);
      return result;
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown error';
      logger.error('Tool execution failed', { tool: toolName, error: message });
      return {
        isError: true,
        content: [{
          type: 'text',
          text: `Tool execution failed: ${message}`
        }]
      };
    }
  });

  const transport = new StdioServerTransport();
  await server.connect(transport);

  logger.info('MCP Vision Tools server started', { 
    tools: tools.map(t => t.name).join(', ') 
  });
}

main().catch((error) => {
  logger.error('Server error', { error: error.message });
  process.exit(1);
});
