export interface Source {
  title: string;
  url: string;
}

export interface DetectionResult {
  id: string;
  headline: string;
  verdict: 'True' | 'Fake' | 'Misleading' | 'Unverified';
  score: number; // 0 to 100
  confidence: number; // 0 to 100
  summary: string;
  explanation: string;
  keyCheckpoints: string[];
  sources: Source[];
  timestamp: number;
}
