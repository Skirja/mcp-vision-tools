import * as fs from 'fs';
import * as path from 'path';
import { ValidationResult, VALIDATION_RULES, ERROR_MESSAGES } from '../types.js';
import { logger } from './logger.js';

const MAGIC_BYTES: Record<string, { bytes: number[], mime: string }> = {
  png: { bytes: [0x89, 0x50, 0x4E, 0x47], mime: 'image/png' },
  jpeg: { bytes: [0xFF, 0xD8, 0xFF], mime: 'image/jpeg' },
  gif: { bytes: [0x47, 0x49, 0x46, 0x38], mime: 'image/gif' },
  webp: { bytes: [0x52, 0x49, 0x46, 0x46], mime: 'image/webp' }
};

function detectMimeType(filePath: string): string | null {
  const fd = fs.openSync(filePath, 'r');
  const buffer = Buffer.alloc(12);
  fs.readSync(fd, buffer, 0, 12, 0);
  fs.closeSync(fd);

  for (const [, info] of Object.entries(MAGIC_BYTES)) {
    const matches = info.bytes.every((byte, index) => buffer[index] === byte);
    if (matches) {
      if (info.mime === 'image/webp') {
        const webpCheck = buffer.slice(8, 12).toString('ascii');
        if (webpCheck === 'WEBP') return info.mime;
        continue;
      }
      return info.mime;
    }
  }

  return null;
}

function getImageDimensions(filePath: string): { width: number; height: number } | null {
  try {
    const fd = fs.openSync(filePath, 'r');
    const buffer = Buffer.alloc(24);
    fs.readSync(fd, buffer, 0, 24, 0);
    fs.closeSync(fd);

    if (buffer[0] === 0x89 && buffer[1] === 0x50) {
      const width = buffer.readUInt32BE(16);
      const height = buffer.readUInt32BE(20);
      return { width, height };
    }

    if (buffer[0] === 0xFF && buffer[1] === 0xD8) {
      return { width: 0, height: 0 };
    }

    return null;
  } catch {
    return null;
  }
}

function sanitizePath(filePath: string): string {
  const resolved = path.resolve(filePath);
  if (resolved.includes('..')) {
    throw new Error('Path traversal not allowed');
  }
  return resolved;
}

export async function validateImage(filePath: string): Promise<ValidationResult> {
  try {
    const sanitizedPath = sanitizePath(filePath);

    if (!fs.existsSync(sanitizedPath)) {
      return {
        valid: false,
        error: ERROR_MESSAGES.FILE_NOT_FOUND({ path: sanitizedPath }),
        errorCode: 'FILE_NOT_FOUND'
      };
    }

    try {
      fs.accessSync(sanitizedPath, fs.constants.R_OK);
    } catch {
      return {
        valid: false,
        error: ERROR_MESSAGES.FILE_NOT_READABLE({ path: sanitizedPath }),
        errorCode: 'FILE_NOT_READABLE'
      };
    }

    const stats = fs.statSync(sanitizedPath);
    if (stats.size > VALIDATION_RULES.maxFileSize) {
      const sizeMB = (stats.size / (1024 * 1024)).toFixed(2);
      return {
        valid: false,
        error: ERROR_MESSAGES.FILE_TOO_LARGE({ size: sizeMB }),
        errorCode: 'FILE_TOO_LARGE'
      };
    }

    const mimeType = detectMimeType(sanitizedPath);
    if (!mimeType || !VALIDATION_RULES.allowedMimeTypes.includes(mimeType as typeof VALIDATION_RULES.allowedMimeTypes[number])) {
      return {
        valid: false,
        error: ERROR_MESSAGES.INVALID_FORMAT({}),
        errorCode: 'INVALID_FORMAT'
      };
    }

    const dimensions = getImageDimensions(sanitizedPath);
    if (dimensions) {
      if (dimensions.width < VALIDATION_RULES.minDimensions.width ||
          dimensions.height < VALIDATION_RULES.minDimensions.height) {
        return {
          valid: false,
          error: 'Image dimensions are too small. Minimum: 10x10 pixels.',
          errorCode: 'INVALID_FORMAT'
        };
      }

      if (dimensions.width > VALIDATION_RULES.maxDimensions.width ||
          dimensions.height > VALIDATION_RULES.maxDimensions.height) {
        return {
          valid: false,
          error: 'Image dimensions exceed maximum allowed (20000x20000).',
          errorCode: 'INVALID_FORMAT'
        };
      }
    }

    logger.info('Image validated', { path: sanitizedPath, mimeType, size: stats.size });

    return {
      valid: true,
      mimeType,
      dimensions: dimensions || undefined,
      fileSize: stats.size
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    logger.error('Image validation failed', { error: message });
    return {
      valid: false,
      error: message,
      errorCode: 'VALIDATION_ERROR'
    };
  }
}
