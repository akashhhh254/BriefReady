export interface ProviderAnalyzeRequest {
  input: string;
  /** Set on the single retry after malformed structured output. */
  correction?: string;
}

export interface AiProvider {
  readonly name: string;
  readonly model: string;
  analyze(request: ProviderAnalyzeRequest): Promise<unknown>;
}

export interface ProviderMeta {
  mode: 'rules' | 'ai';
  provider: string;
  model: string;
  generatedAt: string;
  durationMs: number;
  disclaimer: string;
}

export interface AnalysisRunResult {
  analysis: unknown;
  meta: ProviderMeta;
}
