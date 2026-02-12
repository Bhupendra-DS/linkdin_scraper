import { create } from 'zustand';
import { ProfileData, ScraperProgress, LogEntry, Profile } from '@/lib/types';

export type ProfileStatus = 'pending' | 'processing' | 'success' | 'failed';

interface ScraperState {
  // File upload state
  uploadedFile: File | null;
  filePath: string | null;
  fileInfo: { filename: string; rows: number; columns: string[] } | null;
  profiles: Profile[];
  
  // Configuration
  headlessMode: boolean;
  rateLimit: boolean;
  rateLimitDelay: number;
  
  // Scraping state
  isScrapingActive: boolean;
  isPaused: boolean;
  loginTimerActive: boolean;
  loginTimeRemaining: number;
  currentProfileIndex: number;
  currentProgress: ScraperProgress | null;
  
  // Results
  results: ProfileData[];
  completedCount: number;
  failedCount: number;
  totalCount: number;
  logs: LogEntry[];
  
  // WebSocket
  ws: WebSocket | null;
  
  // Actions
  setUploadedFile: (file: File | null) => void;
  setFilePath: (path: string | null) => void;
  setFileInfo: (info: { filename: string; rows: number; columns: string[] } | null) => void;
  setProfiles: (profiles: Profile[]) => void;
  toggleProfileSelection: (id: string) => void;
  selectAllProfiles: () => void;
  deselectAllProfiles: () => void;
  setHeadlessMode: (enabled: boolean) => void;
  setRateLimit: (enabled: boolean) => void;
  setRateLimitDelay: (delay: number) => void;
  startScraping: () => void;
  pauseScraping: () => void;
  resumeScraping: () => void;
  stopScraping: () => void;
  setLoginTimeRemaining: (time: number) => void;
  setLoginTimerActive: (active: boolean) => void;
  updateProfileStatus: (id: string, status: ProfileStatus) => void;
  updateProgress: (progress: ScraperProgress) => void;
  addResult: (result: ProfileData) => void;
  setResults: (results: ProfileData[]) => void;
  addLog: (log: Omit<LogEntry, 'id' | 'timestamp'>) => void;
  clearLogs: () => void;
  setWebSocket: (ws: WebSocket | null) => void;
  resetScraper: () => void;
}

export const useScraperStore = create<ScraperState>((set, get) => ({
  // Initial state
  uploadedFile: null,
  filePath: null,
  fileInfo: null,
  profiles: [],
  headlessMode: false,
  rateLimit: true,
  rateLimitDelay: 2,
  isScrapingActive: false,
  isPaused: false,
  loginTimerActive: false,
  loginTimeRemaining: 60,
  currentProfileIndex: 0,
  currentProgress: null,
  results: [],
  completedCount: 0,
  failedCount: 0,
  totalCount: 0,
  logs: [],
  ws: null,

  // Actions
  setUploadedFile: (file) => set({ uploadedFile: file }),
  
  setFilePath: (path) => set({ filePath: path }),
  
  setFileInfo: (info) => set({ fileInfo: info }),
  
  setProfiles: (profiles) => {
    set({ profiles, totalCount: profiles.length });
  },
  
  toggleProfileSelection: (id) => set((state) => ({
    profiles: state.profiles.map((p) =>
      p.id === id ? { ...p, selected: !p.selected } : p
    ),
  })),
  
  selectAllProfiles: () => set((state) => ({
    profiles: state.profiles.map((p) => ({ ...p, selected: true })),
  })),
  
  deselectAllProfiles: () => set((state) => ({
    profiles: state.profiles.map((p) => ({ ...p, selected: false })),
  })),
  
  setHeadlessMode: (enabled) => set({ headlessMode: enabled }),
  
  setRateLimit: (enabled) => set({ rateLimit: enabled }),
  
  setRateLimitDelay: (delay) => set({ rateLimitDelay: delay }),
  
  startScraping: () => {
    set({ isScrapingActive: true, isPaused: false, currentProfileIndex: 0 });
    get().addLog({ type: 'info', message: 'Starting scraping session...' });
  },
  
  pauseScraping: () => {
    set({ isPaused: true });
    get().addLog({ type: 'warning', message: 'Scraping paused' });
  },
  
  resumeScraping: () => {
    set({ isPaused: false });
    get().addLog({ type: 'info', message: 'Scraping resumed' });
  },
  
  stopScraping: () => {
    const { ws } = get();
    if (ws) {
      ws.close();
    }
    set({ 
      isScrapingActive: false, 
      isPaused: false,
      loginTimerActive: false,
      ws: null
    });
    get().addLog({ type: 'warning', message: 'Scraping stopped' });
  },
  
  setLoginTimeRemaining: (time) => set({ loginTimeRemaining: time }),
  
  setLoginTimerActive: (active) => set({ loginTimerActive: active }),
  
  updateProfileStatus: (id, status) => set((state) => ({
    profiles: state.profiles.map((p) =>
      p.id === id ? { ...p, status } : p
    ),
  })),
  
  updateProgress: (progress) => {
    set({ currentProgress: progress });
    
    // Update login timer state
    if (progress.status === 'waiting_for_login') {
      set({ 
        loginTimerActive: true,
        loginTimeRemaining: progress.login_time_remaining || 60
      });
    } else if (progress.status !== 'waiting_for_login') {
      set({ loginTimerActive: false });
    }
    
    // Update counts
    if (progress.total) {
      set({ totalCount: progress.total });
    }
    if (progress.total_scraped !== undefined) {
      set({ completedCount: progress.total_scraped });
    }
    if (progress.total_failed !== undefined) {
      set({ failedCount: progress.total_failed });
    }
    
    // Update profile status
    if (progress.profile_url && progress.status === 'processing') {
      const profile = get().profiles.find(p => p.url === progress.profile_url);
      if (profile) {
        get().updateProfileStatus(profile.id, 'processing');
      }
    } else if (progress.profile_url && progress.status === 'success') {
      const profile = get().profiles.find(p => p.url === progress.profile_url);
      if (profile) {
        get().updateProfileStatus(profile.id, 'success');
      }
    } else if (progress.profile_url && progress.status === 'error') {
      const profile = get().profiles.find(p => p.url === progress.profile_url);
      if (profile) {
        get().updateProfileStatus(profile.id, 'failed');
      }
    }
    
    // Add log entry
    const logType = progress.status === 'success' ? 'success' :
                   progress.status === 'error' ? 'error' :
                   progress.status === 'waiting_for_login' ? 'warning' : 'info';
    get().addLog({
      type: logType,
      message: progress.message || '',
      profileUrl: progress.profile_url
    });
    
    // Add result if success
    if (progress.status === 'success' && progress.data) {
      get().addResult(progress.data);
    }
    
    // Set all results on completion
    if (progress.status === 'complete' && progress.results) {
      set({ results: progress.results });
    }
  },
  
  addResult: (result) => set((state) => ({
    results: [...state.results, result],
    completedCount: state.completedCount + 1,
  })),
  
  setResults: (results) => set({ results }),
  
  addLog: (log) => set((state) => ({
    logs: [
      ...state.logs,
      {
        id: crypto.randomUUID(),
        timestamp: new Date(),
        ...log,
      },
    ],
  })),
  
  clearLogs: () => set({ logs: [] }),
  
  setWebSocket: (ws) => set({ ws }),
  
  resetScraper: () => {
    const { ws } = get();
    if (ws) {
      ws.close();
    }
    set({
      isScrapingActive: false,
      isPaused: false,
      loginTimerActive: false,
      loginTimeRemaining: 60,
      currentProfileIndex: 0,
      currentProgress: null,
      completedCount: 0,
      failedCount: 0,
      ws: null,
    });
  },
}));
