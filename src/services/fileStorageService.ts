/**
 * File Storage Service
 * Handles file uploads/downloads using backend API (Cloudflare R2)
 * Replaces Supabase storage functionality
 */

import { getAuthToken, getAuthHeaders, setAuthToken, clearAuthToken } from '../utils/authStorage';

export interface FileUploadOptions {
  file: File;
  folder?: string;
  metadata?: Record<string, string>;
  onProgress?: (progress: number) => void;
}

export interface UploadedFile {
  key: string;
  url: string;
  filename: string;
  size: number;
  contentType: string;
}

export interface FileMetadata {
  key: string;
  size: number;
  contentType: string;
  lastModified?: Date;
  metadata?: Record<string, string>;
}

class FileStorageService {
  private apiBaseUrl: string;

  constructor() {
    // Use relative URL to go through Vite proxy (avoids CORS issues)
    this.apiBaseUrl = '/api';
  }

  /**
   * Get authorization token using centralized auth utility
   */
  private getAuthToken(): string | null {
    return getAuthToken();
  }

  /**
   * Upload a single file to R2
   */
  async uploadFile(options: FileUploadOptions): Promise<UploadedFile> {
    const { file, folder, metadata, onProgress } = options;

    const formData = new FormData();
    formData.append('file', file);

    if (folder) {
      formData.append('folder', folder);
    }

    if (metadata) {
      formData.append('metadata', JSON.stringify(metadata));
    }

    const token = this.getAuthToken();
    if (!token) {
      throw new Error('Authentication required. Please log in.');
    }

    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();

      // Track upload progress
      if (onProgress) {
        xhr.upload.addEventListener('progress', (e) => {
          if (e.lengthComputable) {
            const progress = (e.loaded / e.total) * 100;
            onProgress(progress);
          }
        });
      }

      xhr.addEventListener('load', () => {
        if (xhr.status >= 200 && xhr.status < 300) {
          const response = JSON.parse(xhr.responseText);
          if (response.success) {
            resolve(response.data);
          } else {
            reject(new Error(response.error || 'Upload failed'));
          }
        } else {
          reject(new Error(`Upload failed with status ${xhr.status}`));
        }
      });

      xhr.addEventListener('error', () => {
        reject(new Error('Network error during upload'));
      });

      xhr.open('POST', `${this.apiBaseUrl}/files/upload`);
      xhr.setRequestHeader('Authorization', `Bearer ${token}`);
      xhr.send(formData);
    });
  }

  /**
   * Upload multiple files to R2
   */
  async uploadMultipleFiles(
    files: File[],
    folder?: string,
    onProgress?: (progress: number) => void
  ): Promise<UploadedFile[]> {
    const formData = new FormData();

    files.forEach(file => {
      formData.append('files', file);
    });

    if (folder) {
      formData.append('folder', folder);
    }

    const token = this.getAuthToken();
    if (!token) {
      throw new Error('Authentication required. Please log in.');
    }

    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();

      // Track upload progress
      if (onProgress) {
        xhr.upload.addEventListener('progress', (e) => {
          if (e.lengthComputable) {
            const progress = (e.loaded / e.total) * 100;
            onProgress(progress);
          }
        });
      }

      xhr.addEventListener('load', () => {
        if (xhr.status >= 200 && xhr.status < 300) {
          const response = JSON.parse(xhr.responseText);
          if (response.success) {
            resolve(response.data);
          } else {
            reject(new Error(response.error || 'Upload failed'));
          }
        } else {
          reject(new Error(`Upload failed with status ${xhr.status}`));
        }
      });

      xhr.addEventListener('error', () => {
        reject(new Error('Network error during upload'));
      });

      xhr.open('POST', `${this.apiBaseUrl}/files/upload-multiple`);
      xhr.setRequestHeader('Authorization', `Bearer ${token}`);
      xhr.send(formData);
    });
  }

  /**
   * Get a signed URL for a file
   */
  async getFileUrl(key: string, expiresIn: number = 3600): Promise<string> {
    const token = this.getAuthToken();
    if (!token) {
      throw new Error('Authentication required. Please log in.');
    }

    const response = await fetch(
      `${this.apiBaseUrl}/files/${encodeURIComponent(key)}?expiresIn=${expiresIn}`,
      {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      }
    );

    if (!response.ok) {
      throw new Error(`Failed to get file URL: ${response.statusText}`);
    }

    const data = await response.json();
    return data.data.url;
  }

  /**
   * Get file metadata
   */
  async getFileMetadata(key: string): Promise<FileMetadata> {
    const token = this.getAuthToken();
    if (!token) {
      throw new Error('Authentication required. Please log in.');
    }

    const response = await fetch(
      `${this.apiBaseUrl}/files/metadata/${encodeURIComponent(key)}`,
      {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      }
    );

    if (!response.ok) {
      throw new Error(`Failed to get file metadata: ${response.statusText}`);
    }

    const data = await response.json();
    return data.data;
  }

  /**
   * Delete a file from R2
   */
  async deleteFile(key: string): Promise<void> {
    const token = this.getAuthToken();
    if (!token) {
      throw new Error('Authentication required. Please log in.');
    }

    const response = await fetch(
      `${this.apiBaseUrl}/files/${encodeURIComponent(key)}`,
      {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      }
    );

    if (!response.ok) {
      throw new Error(`Failed to delete file: ${response.statusText}`);
    }
  }

  /**
   * Delete multiple files from R2
   */
  async deleteMultipleFiles(keys: string[]): Promise<void> {
    const token = this.getAuthToken();
    if (!token) {
      throw new Error('Authentication required. Please log in.');
    }

    const response = await fetch(`${this.apiBaseUrl}/files/delete-multiple`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({ keys })
    });

    if (!response.ok) {
      throw new Error(`Failed to delete files: ${response.statusText}`);
    }
  }

  /**
   * Get public URL for a file (if bucket allows public access)
   */
  async getPublicUrl(key: string): Promise<string> {
    const token = this.getAuthToken();
    if (!token) {
      throw new Error('Authentication required. Please log in.');
    }

    const response = await fetch(
      `${this.apiBaseUrl}/files/public-url/${encodeURIComponent(key)}`,
      {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      }
    );

    if (!response.ok) {
      throw new Error(`Failed to get public URL: ${response.statusText}`);
    }

    const data = await response.json();
    return data.data.url;
  }

  /**
   * Download a file
   */
  async downloadFile(key: string, filename?: string): Promise<void> {
    const url = await this.getFileUrl(key);

    // Create a temporary link and trigger download
    const link = document.createElement('a');
    link.href = url;
    link.download = filename || key.split('/').pop() || 'download';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  /**
   * Validate file before upload
   */
  validateFile(file: File, options?: {
    maxSize?: number;
    allowedTypes?: string[];
  }): { valid: boolean; error?: string } {
    const maxSize = options?.maxSize || 52428800; // 50MB default
    const allowedTypes = options?.allowedTypes || [
      'image/jpeg',
      'image/jpg',
      'image/png',
      'image/gif',
      'image/webp',
      'image/svg+xml',
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/vnd.ms-excel',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'video/mp4',
      'text/csv'
    ];

    if (file.size > maxSize) {
      return {
        valid: false,
        error: `File size exceeds maximum allowed size of ${Math.round(maxSize / 1024 / 1024)}MB`
      };
    }

    if (!allowedTypes.includes(file.type)) {
      return {
        valid: false,
        error: `File type ${file.type} is not allowed`
      };
    }

    return { valid: true };
  }
}

// Export singleton instance
export const fileStorage = new FileStorageService();

// Export class for testing
export default FileStorageService;
