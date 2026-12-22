export type ApiErrorCode =
  | 'UNAUTHENTICATED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'INVALID_REQUEST'
  | 'RATE_LIMITED'
  | 'AI_UNAVAILABLE'
  | 'AI_QUOTA_EXHAUSTED'
  | 'DATA_STALE'
  | 'SOURCE_UNCONFIGURED'
  | 'INTERNAL_ERROR';

export interface ApiError {
  error: {
    code: ApiErrorCode;
    message_fa: string;
    request_id: string;
  };
}

export interface HealthResponse {
  status: 'ok';
  version: string;
}

export interface LocalPreviewStatus {
  mode: 'read-only';
  data_state: 'unconfigured';
  message_fa: string;
  configured_sources: 0;
  connected_market_relays: 0;
}

export interface CursorPage<T> {
  items: T[];
  next_cursor: string | null;
}

export type AlertLevel = 'info' | 'warning' | 'critical';
export type ImpactDirection = 'bullish' | 'bearish' | 'neutral' | 'unknown';
export type AnalysisHorizon = 'immediate' | 'multi_day' | 'both' | 'unknown';

export interface NewsItemSummary {
  news_id: string;
  source_id: string;
  canonical_url: string;
  title_original: string;
  title_fa: string | null;
  summary_fa: string | null;
  published_at: number | null;
  fetched_at: number;
  relevance_bp: number | null;
}

export interface StorySummary {
  story_id: string;
  title_fa: string;
  state: 'active' | 'quiet' | 'closed';
  first_seen_at: number;
  last_updated_at: number;
  article_count: number;
  assets: Array<{ symbol: string; impact: ImpactDirection; horizon: AnalysisHorizon }>;
}

export interface EconomicEventSummary {
  event_id: string;
  source_id: string;
  event_name_original: string;
  country_code: string | null;
  currency_code: 'USD' | 'EUR' | 'JPY' | null;
  importance: 'low' | 'medium' | 'high' | 'unknown';
  scheduled_at: number;
  actual_value: string | null;
  forecast_value: string | null;
  previous_value: string | null;
  source_url: string | null;
}

export interface MarketAssetSummary {
  symbol: string;
  asset_class: 'forex' | 'index' | 'metal' | 'energy' | 'indicator';
  enabled: boolean;
  has_broker_mapping: boolean;
  latest_quote_at: number | null;
  freshness: 'missing' | 'fresh' | 'stale';
  last_price: number | null;
}

export interface AlertSummary {
  alert_id: string;
  level: AlertLevel;
  alert_type: string;
  title_fa: string;
  body_fa: string;
  created_at: number;
  acknowledged_at: number | null;
  expires_at: number;
}

export interface AppSettings {
  timezone: 'Asia/Tehran';
  quiet_start_local: string;
  quiet_end_local: string;
  alert_info_enabled: boolean;
  alert_warning_enabled: boolean;
  alert_critical_enabled: boolean;
}

export interface AuthSession {
  authenticated: boolean;
  csrf_token?: string;
  expires_at?: number;
}

export interface QuoteInput {
  symbol: string;
  broker_symbol: string;
  source_ts_ms: number;
  bid: number;
  ask: number;
  last: number | null;
}

export interface QuoteBatch {
  relay_id: string;
  sequence: number;
  quotes: QuoteInput[];
}

export interface AnalyzeStoryRequest {
  horizon: AnalysisHorizon;
  language: 'fa';
  news_ids: string[];
}

export interface ConditionalScenario {
  label_fa: string;
  direction: ImpactDirection;
  conditions_fa: string[];
  evidence_news_ids: string[];
  evidence_event_ids: string[];
  catalysts_fa: string[];
  invalidations_fa: string[];
  uncertainty_fa: string;
}

export interface OnDemandAnalysis {
  story_id: string;
  generated_at: number;
  horizon: AnalysisHorizon;
  confidence_label: 'low' | 'medium' | 'high' | 'unknown';
  confidence_calibrated: false;
  uncertainty_fa: string;
  scenarios: [ConditionalScenario, ConditionalScenario, ConditionalScenario];
  persisted: false;
}
