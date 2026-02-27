import * as fs from 'fs';
import * as path from 'path';
import { ImageData, ERROR_MESSAGES } from '../types.js';
import { logger } from './logger.js';
import { validateImage } from './image-validator.js';

function getMimeTypeFromPath(filePath: string): string {
  const ext = path.extname(filePath).toLowerCase();
  const mimeTypes: Record<string, string> = {
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.webp': 'image/webp',
    '.gif': 'image/gif'
  };
  return mimeTypes[ext] || 'image/png';
}

export async function readImageAsBase64(filePath: string): Promise<ImageData> {
  const validation = await validateImage(filePath);

  if (!validation.valid) {
    throw new Error(validation.error);
  }

  try {
    const fileBuffer = fs.readFileSync(filePath);
    const base64 = fileBuffer.toString('base64');
    const mimeType = validation.mimeType || getMimeTypeFromPath(filePath);
    const dataUrl = `data:${mimeType};base64,${base64}`;

    logger.debug('Image converted to base64', { 
      path: filePath, 
      mimeType, 
      base64Length: base64.length 
    });

    return {
      base64,
      mimeType,
      dataUrl
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    logger.error('Failed to read image', { path: filePath, error: message });
    
    if (message.includes('ENOENT')) {
      throw new Error(ERROR_MESSAGES.FILE_NOT_FOUND({ path: filePath }));
    }
    if (message.includes('EACCES')) {
      throw new Error(ERROR_MESSAGES.FILE_NOT_READABLE({ path: filePath }));
    }
    
    throw new Error(ERROR_MESSAGES.IMAGE_CORRUPTED({}));
  }
}
