import { Config, VisionRequest, VisionResponse, ContentPart, API_CONFIG, ERROR_MESSAGES } from '../types.js';
import { logger } from './logger.js';

export class OpenAIClient {
  private config: Config;

  constructor(config: Config) {
    this.config = config;
  }

  private async sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  private async makeRequest(request: VisionRequest, retryCount = 0): Promise<VisionResponse> {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), API_CONFIG.timeout);

    try {
      const response = await fetch(`${this.config.baseUrl}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.config.apiKey}`
        },
        body: JSON.stringify(request),
        signal: controller.signal
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        const errorText = await response.text();
        
        if (response.status === 429) {
          throw new Error(ERROR_MESSAGES.RATE_LIMIT({}));
        }

        if (response.status === 401) {
          throw new Error('Invalid API key. Please check your OPENAI_API_KEY.');
        }

        throw new Error(ERROR_MESSAGES.API_ERROR({ details: `${response.status}: ${errorText}` }));
      }

      const data = await response.json() as VisionResponse;

      if (!data.choices || !data.choices[0] || !data.choices[0].message) {
        throw new Error(ERROR_MESSAGES.INVALID_RESPONSE({}));
      }

      return data;
    } catch (error) {
      clearTimeout(timeoutId);

      if (error instanceof Error) {
        if (error.name === 'AbortError') {
          throw new Error(ERROR_MESSAGES.TIMEOUT({}));
        }

        if (retryCount < API_CONFIG.maxRetries && 
            (error.message.includes('rate limit') || error.message.includes('429'))) {
          logger.warn('Retrying request', { retryCount: retryCount + 1 });
          await this.sleep(API_CONFIG.retryDelay * (retryCount + 1));
          return this.makeRequest(request, retryCount + 1);
        }

        throw error;
      }

      throw new Error(ERROR_MESSAGES.API_ERROR({ details: 'Unknown error' }));
    }
  }

  async analyzeImage(
    imageDataUrl: string,
    systemPrompt: string,
    userPrompt: string,
    detail: 'low' | 'medium' | 'high' = 'medium'
  ): Promise<string> {
    const content: ContentPart[] = [
      {
        type: 'text',
        text: userPrompt
      },
      {
        type: 'image_url',
        image_url: {
          url: imageDataUrl,
          detail
        }
      }
    ];

    const request: VisionRequest = {
      model: this.config.model,
      messages: [
        {
          role: 'system',
          content: systemPrompt
        },
        {
          role: 'user',
          content
        }
      ],
      max_tokens: this.config.maxTokens
    };

    logger.info('Sending request to API', { model: this.config.model, detail });

    const response = await this.makeRequest(request);

    logger.debug('API response received', { 
      contentLength: response.choices[0].message.content.length 
    });

    return response.choices[0].message.content;
  }

  async analyzeMultipleImages(
    imageDataUrls: string[],
    systemPrompt: string,
    userPrompt: string,
    detail: 'low' | 'medium' | 'high' = 'medium'
  ): Promise<string> {
    const content: ContentPart[] = [
      {
        type: 'text',
        text: userPrompt
      },
      ...imageDataUrls.map(url => ({
        type: 'image_url' as const,
        image_url: {
          url,
          detail
        }
      }))
    ];

    const request: VisionRequest = {
      model: this.config.model,
      messages: [
        {
          role: 'system',
          content: systemPrompt
        },
        {
          role: 'user',
          content
        }
      ],
      max_tokens: this.config.maxTokens
    };

    logger.info('Sending multi-image request to API', { 
      model: this.config.model, 
      imageCount: imageDataUrls.length,
      detail 
    });

    const response = await this.makeRequest(request);

    return response.choices[0].message.content;
  }
}
