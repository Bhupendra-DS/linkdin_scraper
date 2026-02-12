export interface ProfileData {
  Profile_URL: string;
  Title: string;
  Company: string;
  Duration: string;
  Start_Date: string | null;
  End_Date: string | null;
  Is_Present: boolean;
  Status?: string;
  Student_Name?: string;
  Row_Number?: number;
  Batch_Start_Date?: string | null;
  Batch_End_Date?: string | null;
}

export interface ScraperProgress {
  status: 'waiting_for_login' | 'processing' | 'success' | 'error' | 'complete';
  message?: string;
  current?: number;
  total?: number;
  profile_url?: string;
  data?: ProfileData;
  results?: ProfileData[];
  output_file?: string;
  total_scraped?: number;
  total_failed?: number;
  login_time_remaining?: number;
}

export interface LogEntry {
  id: string;
  timestamp: Date;
  type: 'info' | 'success' | 'error' | 'warning';
  message: string;
  profileUrl?: string;
}

export interface FileUploadResponse {
  success: boolean;
  filename: string;
  rows: number;
  columns: string[];
  file_path: string;
}

export interface Profile {
  id: string;
  url: string;
  driveLink?: string;
  selected: boolean;
  status: 'pending' | 'processing' | 'success' | 'failed';
  name?: string;
  source?: 'direct' | 'drive';
}


















