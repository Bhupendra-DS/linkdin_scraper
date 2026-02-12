import { FileUploadResponse } from './types';

const API_BASE = 'http://localhost:8000';

/**
 * Upload Excel file to backend
 */
export const uploadExcel = async (file: File): Promise<FileUploadResponse> => {
  const formData = new FormData();
  formData.append('file', file);

  const response = await fetch(`${API_BASE}/api/upload`, {
    method: 'POST',
    body: formData,
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ detail: 'Upload failed' }));
    throw new Error(error.detail || 'Failed to upload file');
  }

  return response.json();
};

/**
 * Connect WebSocket for real-time scraping progress
 */
export const connectWebSocket = (
  filePath: string,
  onMessage: (data: any) => void,
  onError?: (error: Event) => void,
  onClose?: () => void
): WebSocket => {
  const ws = new WebSocket(`ws://localhost:8000/ws/scrape`);

  ws.onopen = () => {
    console.log('WebSocket connected, sending file_path...');
    // Send file_path when connection opens
    try {
      ws.send(JSON.stringify({ file_path: filePath }));
      console.log('File path sent:', filePath);
    } catch (error) {
      console.error('Error sending file_path:', error);
      if (onError) {
        onError(error as Event);
      }
    }
  };

  ws.onmessage = (event) => {
    try {
      const data = JSON.parse(event.data);
      console.log('WebSocket message received:', data);
      onMessage(data);
    } catch (error) {
      console.error('Error parsing WebSocket message:', error);
    }
  };

  ws.onerror = (error) => {
    console.error('WebSocket error:', error);
    if (onError) {
      onError(error);
    }
  };

  ws.onclose = (event) => {
    console.log('WebSocket closed', event.code, event.reason);
    if (onClose) {
      onClose();
    }
  };

  return ws;
};

/**
 * Download results CSV file
 */
export const downloadResults = (filename: string): void => {
  const url = `${API_BASE}/api/download/${filename}`;
  window.open(url, '_blank');
};

