import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import Papa from 'papaparse';
import { REQUIRED_COLUMNS, validateAndNormalizeRows } from '../utils/dataUtils';

const DataContext = createContext(null);

const STORAGE_KEY_ROWS = 'retailpulse_dataset_rows_v1';
const STORAGE_KEY_META = 'retailpulse_dataset_meta_v1';
const STORAGE_KEY_CLEARED = 'retailpulse_dataset_cleared_v1';
const STORAGE_KEY_PBI_URL = 'retailpulse_powerbi_url_override_v1';

export function isValidPowerBiUrl(rawUrl) {
  const value = String(rawUrl || '').trim();
  if (!value || value === 'YOUR_POWERBI_EMBED_URL') return false;
  try {
    const parsed = new URL(value);
    const validPath = parsed.pathname === '/view' || parsed.pathname === '/reportEmbed';
    const hasReportReference = Boolean(
      parsed.searchParams.get('r') || parsed.searchParams.get('reportId')
    );
    return (
      parsed.protocol === 'https:' &&
      parsed.hostname === 'app.powerbi.com' &&
      validPath &&
      hasReportReference
    );
  } catch {
    return false;
  }
}

export function isOfficialPowerBiHost(rawUrl) {
  try {
    const parsed = new URL(String(rawUrl || '').trim());
    return (
      parsed.protocol === 'https:' &&
      parsed.hostname === 'app.powerbi.com'
    );
  } catch {
    return false;
  }
}

function includeParserErrors(validation, parserErrors = []) {
  if (parserErrors.length === 0) return validation;
  return {
    ...validation,
    errors: [
      ...validation.errors,
      ...parserErrors.map((error) => ({
        row: Number.isInteger(error.row) ? error.row + 2 : 0,
        message: `CSV parse error: ${error.message || error.code || 'Invalid CSV format.'}`,
      })),
    ],
  };
}

export function DataProvider({ children }) {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [sourceInfo, setSourceInfo] = useState({
    type: 'sample', // 'sample' | 'uploaded' | 'cleared'
    fileName: 'sample-sales.csv',
    totalRows: 0,
    validRows: 0,
    errors: [],
    warnings: [],
    missingColumns: [],
    updatedAt: null,
  });

  // Power BI configuration: .env value with optional local demo override
  const envPowerBiUrl = String(import.meta.env.VITE_POWERBI_EMBED_URL || '').trim();
  const [powerBiOverride, setPowerBiOverrideState] = useState(() => {
    try {
      return localStorage.getItem(STORAGE_KEY_PBI_URL) || '';
    } catch {
      return '';
    }
  });

  const activePowerBiUrl = isValidPowerBiUrl(powerBiOverride)
    ? powerBiOverride.trim()
    : isValidPowerBiUrl(envPowerBiUrl)
      ? envPowerBiUrl
      : '';

  const powerBiSource = isValidPowerBiUrl(powerBiOverride)
    ? 'local'
    : isValidPowerBiUrl(envPowerBiUrl)
      ? 'env'
      : 'none';

  const setPowerBiOverride = useCallback((url) => {
    const trimmed = String(url || '').trim();
    setPowerBiOverrideState(trimmed);
    try {
      if (trimmed) {
        localStorage.setItem(STORAGE_KEY_PBI_URL, trimmed);
      } else {
        localStorage.removeItem(STORAGE_KEY_PBI_URL);
      }
    } catch {
      // Ignore storage quota errors
    }
  }, []);

  const persistUploaded = useCallback((normalizedRows, meta) => {
    try {
      localStorage.removeItem(STORAGE_KEY_CLEARED);
      localStorage.setItem(STORAGE_KEY_ROWS, JSON.stringify(normalizedRows));
      localStorage.setItem(STORAGE_KEY_META, JSON.stringify(meta));
    } catch {
      // Large CSV files may exceed localStorage quota; keep in memory
    }
  }, []);

  const loadSampleDataset = useCallback(async ({ clearStorage = true } = {}) => {
    setLoading(true);
    setLoadError('');
    try {
      const response = await fetch(`${import.meta.env.BASE_URL}sample-sales.csv`);
      if (!response.ok) {
        throw new Error(`Could not load sample-sales.csv (HTTP ${response.status}).`);
      }
      const csvText = await response.text();
      const parsed = Papa.parse(csvText, {
        header: true,
        skipEmptyLines: true,
      });

      const result = includeParserErrors(
        validateAndNormalizeRows(parsed.data, parsed.meta.fields || []),
        parsed.errors
      );
      const meta = {
        type: 'sample',
        fileName: 'sample-sales.csv',
        totalRows: result.totalRows,
        validRows: result.validRows.length,
        errors: result.errors,
        warnings: result.warnings,
        missingColumns: result.missingColumns,
        updatedAt: new Date().toISOString(),
      };

      setRows(result.validRows);
      setSourceInfo(meta);

      if (clearStorage) {
        try {
          localStorage.removeItem(STORAGE_KEY_ROWS);
          localStorage.removeItem(STORAGE_KEY_META);
          localStorage.removeItem(STORAGE_KEY_CLEARED);
        } catch {
          // ignore
        }
      }
      return { ok: true, rows: result.validRows.length };
    } catch (err) {
      const message = err.message || 'Failed to load default retail dataset.';
      setLoadError(message);
      return { ok: false, message };
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // Check if user intentionally cleared dataset or uploaded a custom CSV
    try {
      if (localStorage.getItem(STORAGE_KEY_CLEARED) === 'true') {
        setRows([]);
        setSourceInfo({
          type: 'cleared',
          fileName: 'None',
          totalRows: 0,
          validRows: 0,
          errors: [],
          warnings: [],
          missingColumns: [],
          updatedAt: new Date().toISOString(),
        });
        setLoading(false);
        return;
      }

      const savedRowsRaw = localStorage.getItem(STORAGE_KEY_ROWS);
      const savedMetaRaw = localStorage.getItem(STORAGE_KEY_META);
      if (savedRowsRaw && savedMetaRaw) {
        const parsedRows = JSON.parse(savedRowsRaw);
        const parsedMeta = JSON.parse(savedMetaRaw);
        if (Array.isArray(parsedRows) && parsedRows.length > 0 && parsedMeta && typeof parsedMeta === 'object') {
          const validation = validateAndNormalizeRows(parsedRows, REQUIRED_COLUMNS);
          if (validation.validRows.length > 0) {
            setRows(validation.validRows);
            setSourceInfo({
              type: parsedMeta.type === 'uploaded' ? 'uploaded' : 'sample',
              fileName: typeof parsedMeta.fileName === 'string' ? parsedMeta.fileName : 'Saved dataset',
              totalRows: validation.totalRows,
              validRows: validation.validRows.length,
              errors: Array.isArray(parsedMeta.errors) ? parsedMeta.errors : validation.errors,
              warnings: Array.isArray(parsedMeta.warnings) ? parsedMeta.warnings : [],
              missingColumns: Array.isArray(parsedMeta.missingColumns) ? parsedMeta.missingColumns : [],
              updatedAt: typeof parsedMeta.updatedAt === 'string' ? parsedMeta.updatedAt : null,
            });
            setLoading(false);
            return;
          }
        }
      }
    } catch {
      // Fall back to sample CSV if storage is corrupted
    }

    loadSampleDataset({ clearStorage: false });
  }, [loadSampleDataset]);

  const uploadCsvFile = useCallback(
    (file) =>
      new Promise((resolve) => {
        if (!file) {
          resolve({ ok: false, message: 'No file selected.' });
          return;
        }
        if (!file.name.toLowerCase().endsWith('.csv')) {
          resolve({ ok: false, message: 'Please upload a valid .csv file.' });
          return;
        }

        Papa.parse(file, {
          header: true,
          skipEmptyLines: true,
          complete: (parsed) => {
            const result = includeParserErrors(
              validateAndNormalizeRows(parsed.data || [], parsed.meta?.fields || []),
              parsed.errors
            );

            if (result.validRows.length === 0) {
              resolve({
                ok: false,
                message:
                  result.errors[0]?.message ||
                  'No valid sales rows were found in the uploaded CSV file.',
                validation: result,
              });
              return;
            }

            const meta = {
              type: 'uploaded',
              fileName: file.name,
              totalRows: result.totalRows,
              validRows: result.validRows.length,
              errors: result.errors,
              warnings: result.warnings,
              missingColumns: result.missingColumns,
              updatedAt: new Date().toISOString(),
            };

            setRows(result.validRows);
            setSourceInfo(meta);
            setLoadError('');
            persistUploaded(result.validRows, meta);

            resolve({
              ok: true,
              message: `Loaded ${result.validRows.length} valid row${result.validRows.length === 1 ? '' : 's'} from ${file.name}.`,
              validation: result,
            });
          },
          error: (err) => {
            resolve({
              ok: false,
              message: err?.message || 'Failed to parse CSV file.',
            });
          },
        });
      }),
    [persistUploaded]
  );

  const clearDataset = useCallback(() => {
    setRows([]);
    setLoadError('');
    setSourceInfo({
      type: 'cleared',
      fileName: 'None',
      totalRows: 0,
      validRows: 0,
      errors: [],
      warnings: [],
      missingColumns: [],
      updatedAt: new Date().toISOString(),
    });
    try {
      localStorage.removeItem(STORAGE_KEY_ROWS);
      localStorage.removeItem(STORAGE_KEY_META);
      localStorage.setItem(STORAGE_KEY_CLEARED, 'true');
    } catch {
      // ignore
    }
  }, []);

  return (
    <DataContext.Provider
      value={{
        rows,
        loading,
        loadError,
        sourceInfo,
        loadSampleDataset,
        uploadCsvFile,
        clearDataset,
        activePowerBiUrl,
        powerBiSource,
        envPowerBiUrl,
        powerBiOverride,
        setPowerBiOverride,
      }}
    >
      {children}
    </DataContext.Provider>
  );
}

export function useData() {
  const ctx = useContext(DataContext);
  if (!ctx) {
    throw new Error('useData must be used inside a DataProvider.');
  }
  return ctx;
}
