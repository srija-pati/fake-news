export type PredictedLabel =
  | "Likely Real"
  | "Likely Fake"
  | "Misleading"
  | "Partially True"
  | "Satire"
  | "Unverified"
  | "Insufficient Evidence";

export type ConfidenceLevel = "low" | "moderate" | "high";

export interface EvidenceItem {
  title: string;
  source_name: string;
  source_url: string;
  publication_date?: string;
  evidence_type?: string;
  stance: "supports" | "contradicts" | "related";
  relevance_score: number;
  credibility_score: number;
  summary: string;
}

export interface AnalysisResult {
  verdict?: "TRUE" | "FALSE" | "MISLEADING" | "PARTIALLY_TRUE" | "SATIRE" | "UNVERIFIED";
  predicted_label: PredictedLabel;
  confidence_score: number; // 0-100
  confidence_level: ConfidenceLevel;
  misinformation_risk_score?: number;
  summary?: string;
  authenticity_score: number;
  evidence_score: number;
  source_credibility_score: number;
  clickbait_score: number;
  manipulation_score: number;
  sentiment: string;
  bias_indicators: string[];
  claims: string[];
  keywords: string[];
  entities: string[];
  red_flags?: string[];
  missing_information?: string[];
  recommendation?: string;
  explanation: string;
  limitations: string;
  evidence: EvidenceItem[];
  model_name: string;
  model_version: string;
  headline?: string;
  extracted_text?: string;
  source_url?: string;
  source_name?: string;
}

export type InputType = "text" | "url" | "image" | "document";

export interface AnalyzeInput {
  input_type: InputType;
  headline?: string;
  content?: string;
  source_url?: string;
  source_name?: string;
  language?: string;
  // For image/document: base64 data URL and mime
  file_data_url?: string;
  file_mime?: string;
  file_name?: string;
}

export const LABEL_STYLES: Record<PredictedLabel, { color: string; icon: string }> = {
  "Likely Real": { color: "success", icon: "check" },
  "Likely Fake": { color: "destructive", icon: "x" },
  Misleading: { color: "warning", icon: "alert" },
  "Partially True": { color: "warning", icon: "alert" },
  Satire: { color: "satire", icon: "smile" },
  Unverified: { color: "muted", icon: "help" },
  "Insufficient Evidence": { color: "muted", icon: "help" },
};
