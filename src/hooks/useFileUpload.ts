import { useCallback, useState } from 'react';
import RNBlobUtil from 'react-native-blob-util';
import { apiClient } from '../services/api/client';

interface UploadResult {
  url: string | null;
  uploading: boolean;
  error: string | null;
  uploadProgress: number;
  uploadFile: (
    filePath: string,
    folder?: string,
    bucket?: string,
    mimeType?: string,
  ) => Promise<string | null>;
  reset: () => void;
}

interface PresignedUrlResponse {
  message: string;
  data: { uploadUrl: string; key: string };
}

const MIME_TO_EXT: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/png': 'png',
  'image/gif': 'gif',
  'image/webp': 'webp',
  'application/pdf': 'pdf',
  'application/msword': 'doc',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document':
    'docx',
  'application/vnd.ms-excel': 'xls',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': 'xlsx',
};

const EXT_TO_MIME: Record<string, string> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  gif: 'image/gif',
  webp: 'image/webp',
  pdf: 'application/pdf',
  doc: 'application/msword',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  xls: 'application/vnd.ms-excel',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
};

const mimeToExt = (mime: string): string =>
  MIME_TO_EXT[mime.toLowerCase()] ?? 'bin';

const detectMimeType = (filePath: string, mimeType?: string): string => {
  if (
    mimeType &&
    mimeType !== 'application/octet-stream' &&
    MIME_TO_EXT[mimeType.toLowerCase()]
  ) {
    return mimeType.toLowerCase();
  }
  const ext = filePath.split('.').pop()?.toLowerCase() ?? '';
  return EXT_TO_MIME[ext] ?? 'application/octet-stream';
};

const isContentUri = (filePath: string): boolean =>
  filePath.startsWith('content://') || filePath.startsWith('file://');

export function useFileUpload(): UploadResult {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [url, setUrl] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [fileKey, setFileKey] = useState<string | null>(null);

  const uploadFile = useCallback(
    async (
      filePath: string,
      folder = 'documents',
      bucket?: string,
      mimeType?: string,
    ): Promise<string | null> => {
      try {
        setUploading(true);
        setError(null);
        setUploadProgress(0);

        const type = detectMimeType(filePath, mimeType);
        const ext = mimeToExt(type);

        let fileName: string;

        if (isContentUri(filePath)) {
          fileName = `file-${Date.now()}.${ext}`;
        } else {
          try {
            const stat = await RNBlobUtil.fs.stat(filePath);
            const raw = stat.filename || `file-${Date.now()}`;
            const dotIndex = raw.lastIndexOf('.');
            const namePart = dotIndex !== -1 ? raw.slice(0, dotIndex) : raw;
            const rawExt = dotIndex !== -1 ? raw.slice(dotIndex + 1) : ext;
            const safeName = namePart.replace(/[^a-zA-Z0-9._-]/g, '_');
            fileName = `${safeName}.${rawExt}`;
          } catch {
            fileName = `file-${Date.now()}.${ext}`;
          }
        }

        const payload: Record<string, string> = {
          type,
          folder,
          filename: fileName,
          ...(bucket ? { bucket } : {}),
        };

        const presignedResponse = await apiClient.post<PresignedUrlResponse>(
          '/signed-url',
          payload,
        );
        const { uploadUrl, key } = presignedResponse.data.data;

        let targetUrl = uploadUrl;

        let uploadResponse = await RNBlobUtil.fetch(
          'PUT',
          targetUrl,
          { 'Content-Type': type },
          RNBlobUtil.wrap(filePath),
        );
        console.log('✅ Upload response status:', uploadResponse.info().status,uploadResponse);

        if (
          uploadResponse.info().status === 301 ||
          uploadResponse.info().status === 302
        ) {
          const headers = uploadResponse.info().headers as Record<
            string,
            string
          >;
          const location = headers?.Location ?? headers?.location;
          if (location) {
            targetUrl = location;
            uploadResponse = await RNBlobUtil.fetch(
              'PUT',
              targetUrl,
              { 'Content-Type': type },
              RNBlobUtil.wrap(filePath),
            );
          }
        }

        if (uploadResponse.info().status === 200) {
          const [fileUrl] = targetUrl.split('?');
          setUrl(fileUrl);
          setUploadProgress(100);
          setFileKey(key);
          return fileUrl;
        }

        throw new Error(
          `Upload failed with status: ${uploadResponse.info().status}`,
        );
      } catch (err: any) {
        console.error('❌ Error during upload:', err);
        console.error('❌ Upload failed:', err.response?.data || err.message);
        setError(err.response?.data ?? err.message ?? 'Failed to upload file');
        return null;
      } finally {
        setUploading(false);
      }
    },
    [],
  );

  const reset = useCallback(async () => {
    if (fileKey) {
      try {
        await apiClient.post('/delete', { key: fileKey });
      } catch (err: any) {
        console.error(
          '❌ Failed to delete file during reset:',
          err.response?.data,
        );
        setError(err.response?.data ?? 'Failed to delete file during reset');
      }
    }
    setUrl(null);
    setError(null);
    setUploadProgress(0);
    setFileKey(null);
  }, [fileKey]);

  return { url, uploading, error, uploadProgress, uploadFile, reset };
}
