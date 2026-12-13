import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactElement,
  type ReactNode,
} from 'react';
import { buildBriefDraft } from '../utils/brief.js';
import { buildReportDraft } from '../utils/reportDefaults.js';
import type {
  AnalysisRecord,
  AnalyzeResponse,
  BriefDraft,
} from '../types/analysis.js';
import type { ReportDraft } from '../types/report.js';
import {
  createRecordId,
  loadAnalyses,
  MAX_STORED_ANALYSES,
  saveAnalyses,
} from '../services/storage.js';

interface AnalysisContextValue {
  records: AnalysisRecord[];
  getRecord: (id: string) => AnalysisRecord | undefined;
  addAnalysis: (input: string, response: AnalyzeResponse) => AnalysisRecord;
  updateBrief: (id: string, draft: BriefDraft) => void;
  updateReport: (id: string, draft: ReportDraft) => void;
  removeRecord: (id: string) => void;
  clearAll: () => void;
}

const AnalysisContext = createContext<AnalysisContextValue | null>(null);

export function AnalysisProvider({ children }: { children: ReactNode }): ReactElement {
  const [records, setRecords] = useState<AnalysisRecord[]>(() => loadAnalyses());

  useEffect(() => {
    saveAnalyses(records);
  }, [records]);

  const getRecord = useCallback(
    (id: string) => records.find((record) => record.id === id),
    [records],
  );

  const addAnalysis = useCallback((input: string, response: AnalyzeResponse): AnalysisRecord => {
    const record: AnalysisRecord = {
      id: createRecordId(),
      createdAt: new Date().toISOString(),
      input,
      analysis: response.analysis,
      validation: response.validation,
      meta: response.meta,
      briefDraft: buildBriefDraft(response.analysis),
      reportDraft: buildReportDraft(response.analysis),
    };

    setRecords((current) => [record, ...current].slice(0, MAX_STORED_ANALYSES));
    return record;
  }, []);

  const updateBrief = useCallback((id: string, draft: BriefDraft) => {
    setRecords((current) =>
      current.map((record) => (record.id === id ? { ...record, briefDraft: draft } : record)),
    );
  }, []);

  const updateReport = useCallback((id: string, draft: ReportDraft) => {
    setRecords((current) =>
      current.map((record) => (record.id === id ? { ...record, reportDraft: draft } : record)),
    );
  }, []);

  const removeRecord = useCallback((id: string) => {
    setRecords((current) => current.filter((record) => record.id !== id));
  }, []);

  const clearAll = useCallback(() => setRecords([]), []);

  const value = useMemo(
    () => ({ records, getRecord, addAnalysis, updateBrief, updateReport, removeRecord, clearAll }),
    [records, getRecord, addAnalysis, updateBrief, updateReport, removeRecord, clearAll],
  );

  return <AnalysisContext.Provider value={value}>{children}</AnalysisContext.Provider>;
}

export function useAnalyses(): AnalysisContextValue {
  const context = useContext(AnalysisContext);
  if (!context) throw new Error('useAnalyses must be used inside AnalysisProvider.');
  return context;
}
