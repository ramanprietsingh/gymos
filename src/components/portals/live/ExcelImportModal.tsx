import React, { useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Loader2,
  Upload,
} from 'lucide-react';
import type { BranchRecord, LeadRecord, MemberRecord } from '../../../types/gymos.ts';
import {
  bulkImportDocuments,
  type BulkImportCollection,
} from '../../../services/gymAdminService.ts';
import {
  autoMapHeaders,
  downloadSampleTemplate,
  IMPORT_SCHEMAS,
  parseSpreadsheetFile,
  validateAndNormalizeImportRows,
} from '../../../utils/excelImport.ts';
import { LiveModal } from './liveUi.tsx';

interface ExcelImportModalProps {
  organizationId: string;
  createdByUid: string;
  branches: BranchRecord[];
  existingMembers: MemberRecord[];
  existingLeads: LeadRecord[];
  initialEntity?: BulkImportCollection;
  onClose: () => void;
  onImported: (summary: string) => Promise<void>;
}

const ENTITY_OPTIONS: BulkImportCollection[] = [
  'members',
  'leads',
  'membership_plans',
  'expenses',
  'staff',
  'equipment',
];

export function ExcelImportModal({
  organizationId,
  createdByUid,
  branches,
  existingMembers,
  existingLeads,
  initialEntity = 'members',
  onClose,
  onImported,
}: ExcelImportModalProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [entityType, setEntityType] = useState<BulkImportCollection>(initialEntity);
  const [defaultBranchId, setDefaultBranchId] = useState<string>(branches[0]?.id ?? '');
  const [skipDuplicates, setSkipDuplicates] = useState(true);

  const [fileName, setFileName] = useState<string | null>(null);
  const [sheetName, setSheetName] = useState<string | null>(null);
  const [headers, setHeaders] = useState<string[]>([]);
  const [rawRows, setRawRows] = useState<Array<Record<string, unknown>>>([]);
  const [mapping, setMapping] = useState<Record<string, string>>({});

  const [parseError, setParseError] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const schema = IMPORT_SCHEMAS[entityType];

  const existingPhones = useMemo(() => {
    const s = new Set<string>();
    if (entityType === 'members') {
      for (const m of existingMembers) {
        const key = m.phone.replace(/\D/g, '').slice(-10);
        if (key) s.add(key);
      }
    } else if (entityType === 'leads') {
      for (const l of existingLeads) {
        const key = l.phone.replace(/\D/g, '').slice(-10);
        if (key) s.add(key);
      }
    }
    return s;
  }, [entityType, existingMembers, existingLeads]);

  const existingCodes = useMemo(() => {
    const s = new Set<string>();
    if (entityType === 'members') {
      for (const m of existingMembers) {
        if (m.memberCode) s.add(m.memberCode.trim().toLowerCase());
      }
    }
    return s;
  }, [entityType, existingMembers]);

  const validation = useMemo(() => {
    if (rawRows.length === 0 || !defaultBranchId) {
      return { validRows: [], errorRows: [], duplicateCount: 0 };
    }
    return validateAndNormalizeImportRows({
      entityType,
      rows: rawRows,
      mapping,
      defaultBranchId,
      branches,
      existingPhones,
      existingCodes,
      skipDuplicates,
    });
  }, [entityType, rawRows, mapping, defaultBranchId, branches, existingPhones, existingCodes, skipDuplicates]);

  const handleEntityChange = (next: BulkImportCollection) => {
    setEntityType(next);
    if (headers.length > 0) {
      setMapping(autoMapHeaders(headers, next));
    } else {
      setMapping({});
    }
  };

  const handleFile = async (file: File) => {
    setParseError(null);
    const lower = file.name.toLowerCase();
    if (!lower.endsWith('.xlsx') && !lower.endsWith('.xls') && !lower.endsWith('.csv')) {
      setParseError('Please upload an Excel (.xlsx, .xls) or CSV (.csv) file.');
      return;
    }
    try {
      const parsed = await parseSpreadsheetFile(file);
      if (parsed.rows.length === 0) {
        setParseError('The file contains headers only — no data rows were found.');
        return;
      }
      setFileName(file.name);
      setSheetName(parsed.sheetName);
      setHeaders(parsed.headers);
      setRawRows(parsed.rows);
      setMapping(autoMapHeaders(parsed.headers, entityType));
    } catch (err) {
      setParseError(err instanceof Error ? err.message : 'Unable to read this spreadsheet.');
    }
  };

  const handleCommit = async () => {
    if (!defaultBranchId) {
      setParseError('Create at least one branch before importing data.');
      return;
    }
    if (validation.validRows.length === 0) {
      setParseError('No valid rows ready to import. Check column mapping below.');
      return;
    }

    setImporting(true);
    setParseError(null);
    setProgress({ done: 0, total: validation.validRows.length });

    try {
      const { committed } = await bulkImportDocuments({
        organizationId,
        collectionName: entityType,
        records: validation.validRows.map((r) => r.data),
        createdByUid,
        onProgress: (done, total) => setProgress({ done, total }),
      });

      const skipped = validation.errorRows.length;
      const summary =
        skipped > 0
          ? `Imported ${committed} ${schema.shortLabel.toLowerCase()} (${skipped} row${skipped === 1 ? '' : 's'} skipped).`
          : `Successfully imported ${committed} ${schema.shortLabel.toLowerCase()}!`;
      await onImported(summary);
      onClose();
    } catch (err) {
      setParseError(
        err instanceof Error
          ? err.message
          : 'Import failed. Please verify your columns and try again.'
      );
    } finally {
      setImporting(false);
    }
  };

  const missingRequired = schema.fields.filter((f) => f.required && !mapping[f.key]);

  return (
    <LiveModal
      title="Import Data from Excel / CSV"
      subtitle="Upload .xlsx, .xls, or .csv — columns map automatically and save directly to your live gym database."
      onClose={() => {
        if (!importing) onClose();
      }}
      maxWidthClass="max-w-3xl"
    >
      <div className="space-y-5">
        {branches.length === 0 && (
          <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-800 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>
              Please create at least one branch in the <strong>Branches</strong> tab before
              importing data.
            </span>
          </div>
        )}

        {/* Step 1: Data Type & Branch */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              What are you importing?
            </label>
            <select
              value={entityType}
              onChange={(e) => handleEntityChange(e.target.value as BulkImportCollection)}
              disabled={importing}
              className="w-full h-9 px-3 rounded-lg border border-slate-200 bg-white text-sm text-slate-900"
            >
              {ENTITY_OPTIONS.map((key) => (
                <option key={key} value={key}>
                  {IMPORT_SCHEMAS[key].label}
                </option>
              ))}
            </select>
            <p className="text-[11px] text-slate-500 mt-1">{schema.description}</p>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Default Branch
            </label>
            <select
              value={defaultBranchId}
              onChange={(e) => setDefaultBranchId(e.target.value)}
              disabled={importing || branches.length === 0}
              className="w-full h-9 px-3 rounded-lg border border-slate-200 bg-white text-sm text-slate-900"
            >
              {branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name} ({b.code})
                </option>
              ))}
            </select>
            <div className="mt-1.5">
              <button
                type="button"
                onClick={() => downloadSampleTemplate(entityType)}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-700 hover:text-blue-800 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download sample {schema.shortLabel} template (.xlsx)</span>
              </button>
            </div>
          </div>
        </div>

        {/* Step 2: File Dropzone */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragging(false);
            const file = e.dataTransfer.files?.[0];
            if (file) void handleFile(file);
          }}
          onClick={() => fileInputRef.current?.click()}
          className={`rounded-xl border-2 border-dashed p-6 text-center transition-colors cursor-pointer ${
            isDragging
              ? 'border-blue-600 bg-blue-50/70'
              : 'border-slate-300 bg-slate-50 hover:border-blue-400 hover:bg-blue-50/30'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".xlsx,.xls,.csv"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void handleFile(file);
              e.target.value = '';
            }}
          />
          <div className="w-10 h-10 mx-auto rounded-xl bg-white border border-slate-200 flex items-center justify-center text-blue-700 mb-2">
            {fileName ? (
              <FileSpreadsheet className="w-5 h-5" />
            ) : (
              <Upload className="w-5 h-5" />
            )}
          </div>
          {fileName ? (
            <div>
              <p className="text-sm font-semibold text-slate-900">{fileName}</p>
              <p className="text-xs text-slate-500 mt-0.5">
                Sheet: {sheetName} · {rawRows.length} rows detected · Click to replace file
              </p>
            </div>
          ) : (
            <div>
              <p className="text-sm font-medium text-slate-900">
                Drop your Excel or CSV file here, or click to browse
              </p>
              <p className="text-xs text-slate-500 mt-0.5">
                Supports .xlsx, .xls, and .csv files · Processed privately in your browser
              </p>
            </div>
          )}
        </div>

        {parseError && (
          <div
            role="alert"
            className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800 flex items-start gap-2"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{parseError}</span>
          </div>
        )}

        {/* Step 3: Column Mapping */}
        {headers.length > 0 && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="text-xs font-semibold text-slate-900 uppercase tracking-wider">
                Column Mapping
              </h4>
              {(entityType === 'members' || entityType === 'leads') && (
                <label className="inline-flex items-center gap-2 text-xs text-slate-600 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={skipDuplicates}
                    onChange={(e) => setSkipDuplicates(e.target.checked)}
                    className="rounded border-slate-300"
                  />
                  Skip duplicate phone numbers / codes
                </label>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {schema.fields.map((field) => (
                <div key={field.key} className="p-2.5 rounded-lg border border-slate-200 bg-white">
                  <label className="block text-[11px] font-medium text-slate-700 mb-1">
                    {field.label}{' '}
                    {field.required && <span className="text-rose-600">*</span>}
                  </label>
                  <select
                    value={mapping[field.key] ?? ''}
                    onChange={(e) =>
                      setMapping((prev) => ({
                        ...prev,
                        [field.key]: e.target.value,
                      }))
                    }
                    className="w-full h-8 px-2 rounded-md border border-slate-200 bg-slate-50 text-xs text-slate-900"
                  >
                    <option value="">— Not mapped —</option>
                    {headers.map((h) => (
                      <option key={h} value={h}>
                        {h}
                      </option>
                    ))}
                  </select>
                </div>
              ))}
            </div>

            {missingRequired.length > 0 && (
              <div className="text-xs text-amber-700">
                Please map required field{missingRequired.length > 1 ? 's' : ''}:{' '}
                <strong>{missingRequired.map((f) => f.label).join(', ')}</strong>
              </div>
            )}

            {/* Step 4: Validation Summary & Preview */}
            <div className="grid grid-cols-3 gap-3">
              <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200">
                <div className="text-[11px] font-medium text-emerald-700">Ready to Import</div>
                <div className="text-xl font-bold text-emerald-900 tabular-nums mt-0.5">
                  {validation.validRows.length}
                </div>
              </div>
              <div className="p-3 rounded-lg bg-amber-50 border border-amber-200">
                <div className="text-[11px] font-medium text-amber-700">Skipped / Issues</div>
                <div className="text-xl font-bold text-amber-900 tabular-nums mt-0.5">
                  {validation.errorRows.length}
                </div>
              </div>
              <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                <div className="text-[11px] font-medium text-slate-600">Duplicates Skipped</div>
                <div className="text-xl font-bold text-slate-900 tabular-nums mt-0.5">
                  {validation.duplicateCount}
                </div>
              </div>
            </div>

            {validation.validRows.length > 0 && (
              <div className="border border-slate-200 rounded-lg overflow-hidden">
                <div className="px-3 py-2 bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-600">
                  Preview (first {Math.min(5, validation.validRows.length)} valid rows)
                </div>
                <ul className="divide-y divide-slate-100 text-xs">
                  {validation.validRows.slice(0, 5).map((r) => (
                    <li key={r.rowIndex} className="px-3 py-2 flex items-center gap-2">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      <span className="font-mono text-slate-400">Row {r.rowIndex}</span>
                      <span className="text-slate-800 truncate">{r.displaySummary}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {validation.errorRows.length > 0 && (
              <div className="border border-amber-200 rounded-lg overflow-hidden">
                <div className="px-3 py-2 bg-amber-50 border-b border-amber-200 text-[11px] font-semibold text-amber-800">
                  Skipped rows (showing first {Math.min(5, validation.errorRows.length)})
                </div>
                <ul className="divide-y divide-amber-100 text-xs">
                  {validation.errorRows.slice(0, 5).map((e) => (
                    <li key={`${e.rowIndex}-${e.reason}`} className="px-3 py-2 flex items-center gap-2">
                      <AlertCircle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                      <span className="font-mono text-amber-700">Row {e.rowIndex}</span>
                      <span className="text-amber-900">{e.reason}</span>
                      {e.preview && (
                        <span className="text-amber-700/80 truncate ml-auto">{e.preview}</span>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}

        {/* Footer Actions */}
        <div className="pt-3 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs text-slate-500">
            {importing && progress ? (
              <span className="inline-flex items-center gap-2 text-blue-700 font-medium">
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                Uploading {progress.done} of {progress.total} records...
              </span>
            ) : (
              <span>All records save directly to your isolated gym database.</span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              disabled={importing}
              className="h-9 px-4 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => void handleCommit()}
              disabled={
                importing ||
                branches.length === 0 ||
                validation.validRows.length === 0 ||
                missingRequired.length > 0
              }
              className="h-9 px-4 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {importing ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Upload className="w-3.5 h-3.5" />
              )}
              <span>Import {validation.validRows.length} Records</span>
            </button>
          </div>
        </div>
      </div>
    </LiveModal>
  );
}
