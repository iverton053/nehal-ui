// MIGRATED: Now using R2 storage via backend API
import { fileStorage } from './fileStorageService';

/**
 * File Upload Service for Communication Hub
 * Handles uploading files to R2 Storage via backend API with progress tracking
 */

export interface UploadProgress {
  fileName: string;
  progress: number;
  status: 'pending' | 'uploading' | 'success' | 'error';
  error?: string;
}

export interface UploadedFile {
  url: string;
  fileName: string;
  fileSize: number;
  mimeType: string;
  key: string; // R2 key (formerly "path" in Supabase)
}

/**
 * Upload a message attachment to R2 Storage
 * @param conversationId - The conversation this attachment belongs to
 * @param file - The file to upload
 * @param onProgress - Callback for upload progress
 * @returns Promise with uploaded file details
 */
export const uploadMessageAttachment = async (
  conversationId: string,
  file: File,
  onProgress?: (progress: UploadProgress) => void
): Promise<UploadedFile> => {
  try {
    // Validate file using built-in validation
    const validation = fileStorage.validateFile(file, {
      maxSize: 50 * 1024 * 1024, // 50MB
      allowedTypes: [
        'image/jpeg',
        'image/jpg',
        'image/png',
        'image/gif',
        'image/webp',
        'application/pdf',
        'application/msword',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'application/vnd.ms-excel',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'application/vnd.ms-powerpoint',
        'application/vnd.openxmlformats-officedocument.presentationml.presentation',
        'application/zip',
        'text/plain',
      ]
    });

    if (!validation.valid) {
      throw new Error(validation.error);
    }

    // Report initial progress
    if (onProgress) {
      onProgress({
        fileName: file.name,
        progress: 0,
        status: 'uploading',
      });
    }

    // Upload to R2 via backend API
    const uploadedFile = await fileStorage.uploadFile({
      file,
      folder: `message-attachments/${conversationId}`,
      onProgress: (progress) => {
        if (onProgress) {
          onProgress({
            fileName: file.name,
            progress,
            status: 'uploading',
          });
        }
      }
    });

    // Report success
    if (onProgress) {
      onProgress({
        fileName: file.name,
        progress: 100,
        status: 'success',
      });
    }

    return {
      url: uploadedFile.url,
      fileName: uploadedFile.filename,
      fileSize: uploadedFile.size,
      mimeType: uploadedFile.contentType,
      key: uploadedFile.key,
    };
  } catch (error) {
    // Report error
    if (onProgress) {
      onProgress({
        fileName: file.name,
        progress: 0,
        status: 'error',
        error: error instanceof Error ? error.message : 'Upload failed',
      });
    }
    throw error;
  }
};

/**
 * Upload meeting recording to R2 Storage
 * @param meetingId - The meeting this recording belongs to
 * @param file - The recording file to upload
 * @param onProgress - Callback for upload progress
 * @returns Promise with uploaded file details
 */
export const uploadMeetingRecording = async (
  meetingId: string,
  file: File,
  onProgress?: (progress: UploadProgress) => void
): Promise<UploadedFile> => {
  try {
    // Validate file
    const validation = fileStorage.validateFile(file, {
      maxSize: 500 * 1024 * 1024, // 500MB
      allowedTypes: [
        'video/mp4',
        'video/webm',
        'video/quicktime',
        'video/x-msvideo',
      ]
    });

    if (!validation.valid) {
      throw new Error(validation.error);
    }

    // Report initial progress
    if (onProgress) {
      onProgress({
        fileName: file.name,
        progress: 0,
        status: 'uploading',
      });
    }

    // Upload to R2 via backend API
    const uploadedFile = await fileStorage.uploadFile({
      file,
      folder: `meeting-recordings/${meetingId}`,
      onProgress: (progress) => {
        if (onProgress) {
          onProgress({
            fileName: file.name,
            progress,
            status: 'uploading',
          });
        }
      }
    });

    // Report success
    if (onProgress) {
      onProgress({
        fileName: file.name,
        progress: 100,
        status: 'success',
      });
    }

    return {
      url: uploadedFile.url,
      fileName: uploadedFile.filename,
      fileSize: uploadedFile.size,
      mimeType: uploadedFile.contentType,
      key: uploadedFile.key,
    };
  } catch (error) {
    if (onProgress) {
      onProgress({
        fileName: file.name,
        progress: 0,
        status: 'error',
        error: error instanceof Error ? error.message : 'Upload failed',
      });
    }
    throw error;
  }
};

/**
 * Delete a file from R2 Storage
 * @param bucket - The storage bucket name (ignored, kept for compatibility)
 * @param fileKey - The file key to delete
 */
export const deleteFile = async (
  bucket: 'message-attachments' | 'meeting-recordings',
  fileKey: string
): Promise<void> => {
  try {
    await fileStorage.deleteFile(fileKey);
  } catch (error) {
    console.error('Error deleting file:', error);
    throw error;
  }
};

/**
 * Get download URL for a file (creates signed URL for private files)
 * @param bucket - The storage bucket name (ignored, kept for compatibility)
 * @param fileKey - The file key
 * @param expiresIn - URL expiration time in seconds (default 1 hour)
 */
export const getDownloadUrl = async (
  bucket: 'message-attachments' | 'meeting-recordings',
  fileKey: string,
  expiresIn: number = 3600
): Promise<string> => {
  try {
    return await fileStorage.getFileUrl(fileKey, expiresIn);
  } catch (error) {
    console.error('Error getting download URL:', error);
    throw error;
  }
};

/**
 * Format file size for display
 * @param bytes - File size in bytes
 * @returns Formatted string (e.g., "1.5 MB")
 */
export const formatFileSize = (bytes: number): string => {
  if (bytes === 0) return '0 Bytes';

  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));

  return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
};

/**
 * Get file icon based on file type
 * @param mimeType - The file's MIME type
 * @returns Icon name (for use with icon library)
 */
export const getFileIcon = (mimeType: string): string => {
  if (mimeType.startsWith('image/')) return 'image';
  if (mimeType.startsWith('video/')) return 'video';
  if (mimeType.startsWith('audio/')) return 'audio';
  if (mimeType === 'application/pdf') return 'file-text';
  if (
    mimeType === 'application/msword' ||
    mimeType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  )
    return 'file-text';
  if (
    mimeType === 'application/vnd.ms-excel' ||
    mimeType === 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  )
    return 'table';
  if (
    mimeType === 'application/vnd.ms-powerpoint' ||
    mimeType === 'application/vnd.openxmlformats-officedocument.presentationml.presentation'
  )
    return 'presentation';
  if (mimeType === 'application/zip') return 'archive';

  return 'file';
};

/**
 * Validate file before upload
 * @param file - The file to validate
 * @param maxSize - Maximum file size in bytes
 * @param allowedTypes - Array of allowed MIME types
 * @returns Validation result
 */
export const validateFile = (
  file: File,
  maxSize: number,
  allowedTypes: string[]
): { valid: boolean; error?: string } => {
  if (file.size > maxSize) {
    return {
      valid: false,
      error: `File size exceeds ${formatFileSize(maxSize)} limit`,
    };
  }

  if (!allowedTypes.includes(file.type)) {
    return {
      valid: false,
      error: 'File type not allowed',
    };
  }

  return { valid: true };
};

/**
 * Upload multiple files with progress tracking
 * @param conversationId - The conversation ID
 * @param files - Array of files to upload
 * @param onProgress - Callback for overall progress
 * @returns Promise with array of uploaded file details
 */
export const uploadMultipleAttachments = async (
  conversationId: string,
  files: File[],
  onProgress?: (fileName: string, progress: UploadProgress) => void
): Promise<UploadedFile[]> => {
  const uploadPromises = files.map((file) =>
    uploadMessageAttachment(
      conversationId,
      file,
      onProgress ? (progress) => onProgress(file.name, progress) : undefined
    )
  );

  try {
    const results = await Promise.all(uploadPromises);
    return results;
  } catch (error) {
    console.error('Multiple upload error:', error);
    throw error;
  }
};

/**
 * Generate thumbnail for image files
 * @param file - The image file
 * @param maxWidth - Maximum thumbnail width
 * @param maxHeight - Maximum thumbnail height
 * @returns Promise with thumbnail data URL
 */
export const generateThumbnail = async (
  file: File,
  maxWidth: number = 200,
  maxHeight: number = 200
): Promise<string> => {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error('File is not an image'));
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let width = img.width;
        let height = img.height;

        if (width > height) {
          if (width > maxWidth) {
            height *= maxWidth / width;
            width = maxWidth;
          }
        } else {
          if (height > maxHeight) {
            width *= maxHeight / height;
            height = maxHeight;
          }
        }

        canvas.width = width;
        canvas.height = height;

        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Failed to get canvas context'));
          return;
        }

        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL(file.type));
      };
      img.onerror = () => reject(new Error('Failed to load image'));
      img.src = e.target?.result as string;
    };
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsDataURL(file);
  });
};
