export interface Config {
  apiKey: string;
  model: string;
  baseUrl: string;
  maxTokens: number;
}

export interface ValidationResult {
  valid: boolean;
  error?: string;
  errorCode?: string;
  mimeType?: string;
  dimensions?: { width: number; height: number };
  fileSize?: number;
}

export interface ImageData {
  base64: string;
  mimeType: string;
  dataUrl: string;
}

export interface VisionRequest {
  model: string;
  messages: VisionMessage[];
  max_tokens: number;
}

export interface VisionMessage {
  role: "system" | "user";
  content: string | ContentPart[];
}

export interface ContentPart {
  type: "text" | "image_url";
  text?: string;
  image_url?: {
    url: string;
    detail?: "low" | "medium" | "high";
  };
}

export interface VisionResponse {
  choices: {
    message: {
      content: string;
    };
  }[];
}

export interface ToolError {
  isError: true;
  content: {
    type: "text";
    text: string;
  }[];
}

export const VALIDATION_RULES = {
  maxFileSize: 20 * 1024 * 1024,
  minDimensions: { width: 10, height: 10 },
  maxDimensions: { width: 20000, height: 20000 },
  allowedMimeTypes: ['image/png', 'image/jpeg', 'image/jpg', 'image/webp', 'image/gif'] as const
};

export const API_CONFIG = {
  timeout: 60000,
  maxRetries: 2,
  retryDelay: 1000
};

export const ERROR_MESSAGES: Record<string, (params: Record<string, string | number>) => string> = {
  FILE_NOT_FOUND: (p) => `Image file not found: ${p.path}. Please verify the file path.`,
  FILE_NOT_READABLE: (p) => `Cannot read file: ${p.path}. Check file permissions.`,
  INVALID_FORMAT: () => `Unsupported image format. Supported formats: PNG, JPEG, WebP, GIF.`,
  FILE_TOO_LARGE: (p) => `Image exceeds 20MB limit. Current size: ${p.size}MB. Please compress the image.`,
  IMAGE_CORRUPTED: () => `Image file appears to be corrupted and cannot be processed.`,
  API_KEY_MISSING: () => `OPENAI_API_KEY environment variable is not set. Please configure your API key.`,
  MODEL_NOT_SET: () => `OPENAI_MODEL environment variable is not set. Please specify a model.`,
  API_ERROR: (p) => `API request failed: ${p.details}. Please try again.`,
  RATE_LIMIT: () => `Rate limit exceeded. Please wait before making more requests.`,
  TIMEOUT: () => `Request timed out. The image may be too complex or the service is slow.`,
  INVALID_RESPONSE: () => `Received invalid response from API. Please try again.`,
  INVALID_INPUT: (p) => `Invalid input: ${p.details}. Please check your parameters.`,
  MISSING_PARAMETER: (p) => `Missing required parameter: ${p.param}.`,
  INVALID_IMAGE_COUNT: (p) => `Expected ${p.expected} images, but received ${p.received}.`,
  PROMPT_TOO_LONG: (p) => `Prompt exceeds maximum length of ${p.max} characters. Current length: ${p.current}.`,
  PATH_TRAVERSAL: () => `Path traversal not allowed. Please provide a valid file path.`
};
