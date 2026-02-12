import { useCallback, useState } from 'react';
import { useDropzone } from 'react-dropzone';
import { motion, AnimatePresence } from 'framer-motion';
import { Upload, FileSpreadsheet, X, CheckCircle, AlertCircle } from 'lucide-react';
import * as XLSX from 'xlsx';
import { useScraper } from '@/lib/useScraper';
import { Profile } from '@/lib/types';

export const FileUpload = () => {
  const { uploadedFile, setUploadedFile, fileInfo, handleFileUpload, isScraperRunning } = useScraper();
  const [isProcessing, setIsProcessing] = useState(false);
  const [previewData, setPreviewData] = useState<{ columns: string[]; rows: string[][] } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const processExcelFile = useCallback(async (file: File) => {
    setIsProcessing(true);
    setError(null);

    try {
      // First upload to backend
      await handleFileUpload(file);
      
      // Also read locally for preview
      const arrayBuffer = await file.arrayBuffer();
      const workbook = XLSX.read(arrayBuffer);
      const sheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[sheetName];
      const jsonData: unknown[][] = XLSX.utils.sheet_to_json(worksheet, { header: 1 });

      if (jsonData.length < 2) {
        throw new Error('Excel file must have at least a header row and one data row');
      }

      const headerRow = jsonData[0] as string[];
      const dataRows = jsonData.slice(1, 6).map(row => (row as unknown[]).map(cell => String(cell || '')));

      setPreviewData({
        columns: headerRow,
        rows: dataRows,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to process Excel file';
      setError(message);
    } finally {
      setIsProcessing(false);
    }
  }, [handleFileUpload]);

  const onDrop = useCallback((acceptedFiles: File[]) => {
    const file = acceptedFiles[0];
    if (file) {
      setUploadedFile(file);
      processExcelFile(file);
    }
  }, [setUploadedFile, processExcelFile]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx'],
      'application/vnd.ms-excel': ['.xls'],
    },
    maxFiles: 1,
    disabled: isScraperRunning,
  });

  const removeFile = () => {
    setUploadedFile(null);
    setPreviewData(null);
    setProfiles([]);
    setError(null);
  };

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.1 }}
      className="glass-card p-6"
    >
      <h2 className="mb-4 text-lg font-semibold text-foreground">Upload Data</h2>

      <AnimatePresence mode="wait">
        {!uploadedFile ? (
          <div
            key="dropzone"
            {...getRootProps()}
            className={`drag-zone ${isDragActive ? 'drag-zone-active' : ''} ${isScraperRunning ? 'opacity-50 cursor-not-allowed' : ''}`}
          >
            <input {...getInputProps()} disabled={isScraperRunning} />
            <motion.div
              animate={{ y: isDragActive ? -5 : 0 }}
              transition={{ duration: 0.2 }}
              className="flex flex-col items-center gap-4"
            >
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-accent/20">
                <Upload className="h-8 w-8 text-accent" />
              </div>
              <div>
                <p className="text-base font-medium text-foreground">
                  {isDragActive ? 'Drop your file here' : 'Drag & drop your Excel file'}
                </p>
                <p className="mt-1 text-sm text-muted-foreground">
                  or click to browse • Supports .xlsx files
                </p>
              </div>
            </motion.div>
          </div>
        ) : (
          <motion.div
            key="file-info"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            className="space-y-4"
          >
            {/* File info card */}
            <div className="flex items-center justify-between rounded-lg bg-success/10 p-4">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-success/20">
                  <FileSpreadsheet className="h-6 w-6 text-success" />
                </div>
                <div>
                  <p className="font-medium text-foreground">{uploadedFile.name}</p>
                  <p className="text-sm text-muted-foreground">
                    {formatFileSize(uploadedFile.size)}
                    {fileInfo && ` • ${fileInfo.rows} profiles`}
                  </p>
                </div>
              </div>
              <button
                onClick={removeFile}
                disabled={isScraperRunning}
                className="rounded-full p-2 transition-colors hover:bg-white/10 disabled:opacity-50"
              >
                <X className="h-5 w-5 text-muted-foreground" />
              </button>
            </div>

            {/* Processing state */}
            {isProcessing && (
              <div className="flex items-center justify-center gap-2 py-4">
                <motion.div
                  animate={{ rotate: 360 }}
                  transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                  className="h-5 w-5 rounded-full border-2 border-accent border-t-transparent"
                />
                <span className="text-sm text-muted-foreground">Processing file...</span>
              </div>
            )}

            {/* Error state */}
            {error && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex items-center gap-2 rounded-lg bg-destructive/10 p-4"
              >
                <AlertCircle className="h-5 w-5 text-destructive" />
                <span className="text-sm text-destructive">{error}</span>
              </motion.div>
            )}

            {/* Data preview */}
            {previewData && !isProcessing && fileInfo && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.2 }}
              >
                <div className="mb-2 flex items-center gap-2">
                  <CheckCircle className="h-4 w-4 text-success" />
                  <span className="text-sm font-medium text-foreground">
                    {fileInfo.rows} profiles found • {fileInfo.columns.length} columns
                  </span>
                </div>
                <div className="scrollbar-thin max-h-48 overflow-auto rounded-lg bg-background/50 p-3">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-white/10">
                        {previewData.columns.slice(0, 4).map((col, i) => (
                          <th key={i} className="px-3 py-2 text-left font-medium text-muted-foreground">
                            {col}
                          </th>
                        ))}
                        {previewData.columns.length > 4 && (
                          <th className="px-3 py-2 text-left font-medium text-muted-foreground">
                            +{previewData.columns.length - 4} more
                          </th>
                        )}
                      </tr>
                    </thead>
                    <tbody>
                      {previewData.rows.slice(0, 3).map((row, i) => (
                        <tr key={i} className="border-b border-white/5">
                          {row.slice(0, 4).map((cell, j) => (
                            <td key={j} className="max-w-[150px] truncate px-3 py-2 text-foreground">
                              {cell || '-'}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </motion.div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};
