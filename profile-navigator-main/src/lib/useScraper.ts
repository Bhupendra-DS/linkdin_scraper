import { useScraperStore } from '@/store/scraperStore';
import { uploadExcel, connectWebSocket } from './api';
import { useToast } from '@/hooks/use-toast';
import { ScraperProgress, Profile } from './types';
import { useCallback } from 'react';

export const useScraper = () => {
  const { toast } = useToast();
  const store = useScraperStore();

  const handleFileUpload = async (file: File) => {
    try {
      store.addLog({ type: 'info', message: `Uploading ${file.name}...` });
      
      const response = await uploadExcel(file);
      
      // Update store with file info
      store.setFilePath(response.file_path);
      store.setFileInfo({
        filename: response.filename,
        rows: response.rows,
        columns: response.columns,
      });
      
      // Create profiles from Excel data
      // Read the file locally to extract profile URLs
      const arrayBuffer = await file.arrayBuffer();
      const XLSX = await import('xlsx');
      const workbook = XLSX.read(arrayBuffer);
      const sheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[sheetName];
      const jsonData: unknown[][] = XLSX.utils.sheet_to_json(worksheet, { header: 1 });
      
      if (jsonData.length < 2) {
        throw new Error('Excel file must have at least a header row and one data row');
      }
      
      const headerRow = jsonData[0] as string[];
      const headers = headerRow.map((h) => String(h || '').toLowerCase().trim());
      const urlColumnIndex = headers.findIndex((h) => 
        h.includes('profile_url') || h.includes('linkedin') || h.includes('url')
      );
      const driveColumnIndex = headers.findIndex((h) => 
        h.includes('drive_link') || h.includes('resume_link') || h.includes('drive')
      );
      
      const profiles: Profile[] = [];
      for (let i = 1; i < jsonData.length; i++) {
        const row = jsonData[i] as unknown[];
        const url = urlColumnIndex !== -1 ? String(row[urlColumnIndex] || '') : undefined;
        const driveLink = driveColumnIndex !== -1 ? String(row[driveColumnIndex] || '') : undefined;
        
        if (url || driveLink) {
          profiles.push({
            id: crypto.randomUUID(),
            url: url || '',
            driveLink,
            selected: true,
            status: 'pending',
            source: url ? 'direct' : 'drive',
          });
        }
      }
      
      store.setProfiles(profiles);
      
      store.addLog({ 
        type: 'success', 
        message: `Successfully uploaded ${response.filename} (${response.rows} rows)` 
      });
      
      toast({
        title: 'File uploaded',
        description: `${response.filename} uploaded successfully`,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to upload file';
      store.addLog({ type: 'error', message });
      toast({
        title: 'Upload failed',
        description: message,
        variant: 'destructive',
      });
    }
  };

  const startScraping = useCallback(async () => {
    const { filePath, profiles } = store;
    
    if (!filePath) {
      toast({
        title: 'No file uploaded',
        description: 'Please upload an Excel file first',
        variant: 'destructive',
      });
      return;
    }
    
    const selectedProfiles = profiles.filter(p => p.selected);
    if (selectedProfiles.length === 0) {
      toast({
        title: 'No profiles selected',
        description: 'Please select at least one profile to scrape',
        variant: 'destructive',
      });
      return;
    }
    
    // Check if backend is running
    try {
      const healthCheck = await fetch('http://localhost:8000/');
      if (!healthCheck.ok) {
        throw new Error('Backend not responding');
      }
    } catch (error) {
      store.addLog({ type: 'error', message: 'Backend server is not running. Please start it first.' });
      store.stopScraping();
      toast({
        title: 'Backend not running',
        description: 'Please start the backend server on http://localhost:8000',
        variant: 'destructive',
      });
      return;
    }
    
    // Start scraping
    store.startScraping();
    store.addLog({ type: 'info', message: 'Connecting to scraper...' });
    
    // Connect WebSocket
    const ws = connectWebSocket(
      filePath,
      (data: ScraperProgress) => {
        store.updateProgress(data);
      },
      (error) => {
        store.addLog({ type: 'error', message: 'WebSocket connection error. Is the backend running?' });
        store.stopScraping();
        toast({
          title: 'Connection error',
          description: 'Failed to connect to scraper. Make sure the backend is running on port 8000.',
          variant: 'destructive',
        });
      },
      () => {
        store.addLog({ type: 'info', message: 'WebSocket disconnected' });
        store.stopScraping();
      }
    );
    
    store.setWebSocket(ws);
    
    toast({
      title: 'Scraping started',
      description: 'Browser will open for LinkedIn login',
    });
  }, [store, toast]);

  const stopScraping = useCallback(() => {
    store.stopScraping();
    toast({
      title: 'Scraping stopped',
      description: 'Scraping has been stopped',
    });
  }, [store, toast]);

  return {
    // State
    uploadedFile: store.uploadedFile,
    filePath: store.filePath,
    fileInfo: store.fileInfo,
    profiles: store.profiles,
    selectedProfiles: store.profiles.filter(p => p.selected),
    config: {
      headless: store.headlessMode,
      rateLimit: store.rateLimit,
    },
    isScraperRunning: store.isScrapingActive,
    loginTimerActive: store.loginTimerActive,
    loginTimeRemaining: store.loginTimeRemaining,
    currentProgress: store.currentProgress,
    logs: store.logs,
    results: store.results,
    completedCount: store.completedCount,
    failedCount: store.failedCount,
    totalCount: store.totalCount,
    
    // Actions
    setUploadedFile: store.setUploadedFile,
    setFilePath: store.setFilePath,
    setFileInfo: store.setFileInfo,
    setProfiles: store.setProfiles,
    toggleProfileSelection: store.toggleProfileSelection,
    selectAllProfiles: store.selectAllProfiles,
    deselectAllProfiles: store.deselectAllProfiles,
    setConfig: (config: Partial<typeof store.config>) => {
      if (config.headless !== undefined) {
        store.setHeadlessMode(config.headless);
      }
      if (config.rateLimit !== undefined) {
        store.setRateLimit(config.rateLimit);
      }
    },
    setIsScraperRunning: store.startScraping,
    setLoginTimerActive: store.setLoginTimerActive,
    addLog: store.addLog,
    clearLogs: store.clearLogs,
    updateProgress: store.updateProgress,
    addResult: store.addResult,
    setResults: store.setResults,
    resetScraper: store.resetScraper,
    
    // Methods
    handleFileUpload,
    startScraping,
    stopScraping,
  };
};

