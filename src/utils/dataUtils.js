import { formatMonthLabel } from './formatUtils';

export const REQUIRED_COLUMNS = [
  'Order_ID',
  'Order_Date',
  'Product_Name',
  'Category',
  'Quantity',
  'Unit_Price',
  'Total_Sales',
  'Region',
];

export const CHART_COLORS = [
  '#2563eb', // Royal Blue
  '#7c3aed', // Indigo-Purple
  '#0ea5e9', // Sky Blue
  '#10b981', // Emerald
  '#f59e0b', // Amber
  '#ec4899', // Rose
  '#6366f1', // Indigo
];

function normalizeHeader(header) {
  return String(header || '')
    .replace(/^\uFEFF/, '')
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, '_');
}

function parseNumeric(val) {
  if (val === null || val === undefined) return NaN;
  const cleaned = String(val).replace(/[$,\s]/g, '');
  if (cleaned === '') return NaN;
  return Number(cleaned);
}

export function normalizeDate(raw) {
  const value = String(raw || '').trim();
  if (!value) return null;

  // ISO format YYYY-MM-DD (or YYYY/MM/DD)
  let match = value.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
  if (match) {
    const y = Number(match[1]);
    const m = Number(match[2]);
    const d = Number(match[3]);
    const check = new Date(Date.UTC(y, m - 1, d));
    if (
      check.getUTCFullYear() === y &&
      check.getUTCMonth() === m - 1 &&
      check.getUTCDate() === d
    ) {
      return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    }
    return null;
  }

  // Fallback for standard parseable date strings (e.g., MM/DD/YYYY)
  const parsed = new Date(value);
  if (!Number.isNaN(parsed.getTime())) {
    const y = parsed.getFullYear();
    const m = String(parsed.getMonth() + 1).padStart(2, '0');
    const d = String(parsed.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  return null;
}

/**
 * Validates and normalizes parsed CSV rows from PapaParse.
 * Returns { validRows, errors, warnings, missingColumns, totalRows }.
 */
export function validateAndNormalizeRows(rawRows, headers = []) {
  const rows = Array.isArray(rawRows) ? rawRows : [];
  const headerMap = {};
  const sourceHeaders =
    headers.length > 0 ? headers : rows.length > 0 ? Object.keys(rows[0]) : [];

  sourceHeaders.forEach((h) => {
    headerMap[normalizeHeader(h)] = h;
  });

  const missingColumns = REQUIRED_COLUMNS.filter(
    (col) => !headerMap[normalizeHeader(col)]
  );

  // Total_Sales and Region can be gracefully derived/defaulted only if we flag them
  const criticalMissing = missingColumns.filter(
    (col) => col !== 'Total_Sales' && col !== 'Region'
  );

  if (criticalMissing.length > 0) {
    return {
      validRows: [],
      errors: [
        {
          row: 0,
          message: `Missing required column(s): ${criticalMissing.join(', ')}`,
        },
      ],
      warnings: [],
      missingColumns,
      totalRows: rows.length,
    };
  }

  const getField = (row, colName) => {
    const key = headerMap[normalizeHeader(colName)];
    return key ? row[key] : undefined;
  };

  const validRows = [];
  const errors = [];
  const warnings = [];
  const seenIds = new Set();

  if (missingColumns.includes('Total_Sales')) {
    warnings.push('Column "Total_Sales" was missing; values were auto-calculated from Quantity × Unit_Price.');
  }
  if (missingColumns.includes('Region')) {
    warnings.push('Column "Region" was missing; defaulted to "Unspecified".');
  }

  rows.forEach((row, index) => {
    const rowNum = index + 2; // 1-indexed including header row
    const orderId = String(getField(row, 'Order_ID') || '').trim();
    const rawDate = getField(row, 'Order_Date');
    const orderDate = normalizeDate(rawDate);
    const productName = String(getField(row, 'Product_Name') || '').trim();
    const category = String(getField(row, 'Category') || '').trim();
    const quantity = parseNumeric(getField(row, 'Quantity'));
    const unitPrice = parseNumeric(getField(row, 'Unit_Price'));
    const rawTotal = parseNumeric(getField(row, 'Total_Sales'));
    const region = String(getField(row, 'Region') || '').trim() || 'Unspecified';

    if (!orderId) {
      errors.push({ row: rowNum, message: 'Order_ID is empty.' });
      return;
    }
    if (!orderDate) {
      errors.push({ row: rowNum, message: `Invalid Order_Date "${rawDate || ''}".` });
      return;
    }
    if (!productName) {
      errors.push({ row: rowNum, message: 'Product_Name is empty.' });
      return;
    }
    if (!category) {
      errors.push({ row: rowNum, message: 'Category is empty.' });
      return;
    }
    if (!Number.isFinite(quantity) || quantity <= 0) {
      errors.push({ row: rowNum, message: `Quantity must be positive (got "${getField(row, 'Quantity')}").` });
      return;
    }
    if (!Number.isFinite(unitPrice) || unitPrice <= 0) {
      errors.push({ row: rowNum, message: `Unit_Price must be positive (got "${getField(row, 'Unit_Price')}").` });
      return;
    }

    const expectedTotal = Math.round(quantity * unitPrice * 100) / 100;
    let totalSales = Number.isFinite(rawTotal) && rawTotal >= 0 ? Math.round(rawTotal * 100) / 100 : expectedTotal;

    if (Number.isFinite(rawTotal) && Math.abs(rawTotal - expectedTotal) > 0.05) {
      warnings.push(
        `Row ${rowNum} (${orderId}): Total_Sales (${rawTotal.toFixed(2)}) differed from Quantity × Unit_Price (${expectedTotal.toFixed(2)}); corrected to ${expectedTotal.toFixed(2)}.`
      );
      totalSales = expectedTotal;
    }

    if (seenIds.has(orderId)) {
      warnings.push(`Row ${rowNum}: Duplicate Order_ID "${orderId}" detected.`);
    }
    seenIds.add(orderId);

    validRows.push({
      Order_ID: orderId,
      Order_Date: orderDate,
      Product_Name: productName,
      Category: category,
      Quantity: quantity,
      Unit_Price: Math.round(unitPrice * 100) / 100,
      Total_Sales: totalSales,
      Region: region,
    });
  });

  // Sort chronologically ascending by default
  validRows.sort((a, b) => a.Order_Date.localeCompare(b.Order_Date) || a.Order_ID.localeCompare(b.Order_ID));

  return {
    validRows,
    errors,
    warnings,
    missingColumns,
    totalRows: rows.length,
  };
}

export function computeKpis(rows) {
  if (!rows || rows.length === 0) {
    return {
      totalRevenue: 0,
      totalOrders: 0,
      totalProducts: 0,
      totalUnits: 0,
      averageOrderValue: 0,
      revenueGrowthPct: null,
      orderGrowthPct: null,
      latestMonthLabel: '',
      previousMonthLabel: '',
      dateRange: { start: '', end: '' },
    };
  }

  const totalRevenue = rows.reduce((sum, r) => sum + r.Total_Sales, 0);
  const totalUnits = rows.reduce((sum, r) => sum + r.Quantity, 0);
  const uniqueOrders = new Set(rows.map((r) => r.Order_ID)).size;
  const uniqueProducts = new Set(rows.map((r) => r.Product_Name)).size;
  const averageOrderValue = uniqueOrders > 0 ? totalRevenue / uniqueOrders : 0;

  const monthly = aggregateByMonth(rows);
  let revenueGrowthPct = null;
  let orderGrowthPct = null;
  let latestMonthLabel = '';
  let previousMonthLabel = '';

  if (monthly.length >= 2) {
    const latest = monthly[monthly.length - 1];
    const prev = monthly[monthly.length - 2];
    latestMonthLabel = latest.label;
    previousMonthLabel = prev.label;
    if (prev.revenue > 0) {
      revenueGrowthPct = ((latest.revenue - prev.revenue) / prev.revenue) * 100;
    }
    if (prev.orders > 0) {
      orderGrowthPct = ((latest.orders - prev.orders) / prev.orders) * 100;
    }
  }

  const dates = rows.map((r) => r.Order_Date).sort();

  return {
    totalRevenue: Math.round(totalRevenue * 100) / 100,
    totalOrders: uniqueOrders,
    totalProducts: uniqueProducts,
    totalUnits,
    averageOrderValue: Math.round(averageOrderValue * 100) / 100,
    revenueGrowthPct,
    orderGrowthPct,
    latestMonthLabel,
    previousMonthLabel,
    dateRange: { start: dates[0], end: dates[dates.length - 1] },
  };
}

export function aggregateByDay(rows) {
  const map = new Map();
  rows.forEach((r) => {
    const entry = map.get(r.Order_Date) || {
      date: r.Order_Date,
      revenue: 0,
      orders: 0,
      quantity: 0,
    };
    entry.revenue += r.Total_Sales;
    entry.orders += 1;
    entry.quantity += r.Quantity;
    map.set(r.Order_Date, entry);
  });

  return Array.from(map.values())
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((d) => ({ ...d, revenue: Math.round(d.revenue * 100) / 100 }));
}

export function aggregateByMonth(rows) {
  const map = new Map();
  rows.forEach((r) => {
    const key = r.Order_Date.slice(0, 7);
    const entry = map.get(key) || {
      month: key,
      label: formatMonthLabel(key),
      revenue: 0,
      orders: 0,
      quantity: 0,
    };
    entry.revenue += r.Total_Sales;
    entry.orders += 1;
    entry.quantity += r.Quantity;
    map.set(key, entry);
  });

  const grouped = new Map(Array.from(map.values()).map((entry) => [entry.month, entry]));
  const months = Array.from(grouped.keys()).sort();
  if (months.length === 0) return [];

  const [startYear, startMonth] = months[0].split('-').map(Number);
  const [endYear, endMonth] = months[months.length - 1].split('-').map(Number);
  const sorted = [];
  let year = startYear;
  let month = startMonth;

  while (year < endYear || (year === endYear && month <= endMonth)) {
    const key = `${year}-${String(month).padStart(2, '0')}`;
    sorted.push(
      grouped.get(key) || {
        month: key,
        label: formatMonthLabel(key),
        revenue: 0,
        orders: 0,
        quantity: 0,
      }
    );
    month += 1;
    if (month > 12) {
      year += 1;
      month = 1;
    }
  }

  let cumulative = 0;

  return sorted.map((item, idx) => {
    const rev = Math.round(item.revenue * 100) / 100;
    cumulative = Math.round((cumulative + rev) * 100) / 100;
    let growthPct = null;
    if (idx > 0 && sorted[idx - 1].revenue > 0) {
      growthPct = ((rev - sorted[idx - 1].revenue) / sorted[idx - 1].revenue) * 100;
    }
    return {
      ...item,
      revenue: rev,
      cumulativeRevenue: cumulative,
      growthPct: growthPct === null ? null : Math.round(growthPct * 10) / 10,
    };
  });
}

export function aggregateByYear(rows) {
  const map = new Map();
  rows.forEach((r) => {
    const year = r.Order_Date.slice(0, 4);
    const entry = map.get(year) || {
      year,
      revenue: 0,
      orders: 0,
      quantity: 0,
    };
    entry.revenue += r.Total_Sales;
    entry.orders += 1;
    entry.quantity += r.Quantity;
    map.set(year, entry);
  });

  return Array.from(map.values())
    .sort((a, b) => a.year.localeCompare(b.year))
    .map((y) => ({
      ...y,
      revenue: Math.round(y.revenue * 100) / 100,
      avgOrderValue: y.orders > 0 ? Math.round((y.revenue / y.orders) * 100) / 100 : 0,
    }));
}

export function aggregateByCategory(rows) {
  const map = new Map();
  const totalRevenue = rows.reduce((s, r) => s + r.Total_Sales, 0) || 1;

  rows.forEach((r) => {
    const entry = map.get(r.Category) || {
      category: r.Category,
      revenue: 0,
      orders: 0,
      quantity: 0,
    };
    entry.revenue += r.Total_Sales;
    entry.orders += 1;
    entry.quantity += r.Quantity;
    map.set(r.Category, entry);
  });

  return Array.from(map.values())
    .map((c) => ({
      ...c,
      revenue: Math.round(c.revenue * 100) / 100,
      share: Math.round((c.revenue / totalRevenue) * 1000) / 10,
    }))
    .sort((a, b) => b.revenue - a.revenue);
}

export function aggregateByProduct(rows) {
  const map = new Map();
  const totalRevenue = rows.reduce((s, r) => s + r.Total_Sales, 0) || 1;

  rows.forEach((r) => {
    const entry = map.get(r.Product_Name) || {
      product: r.Product_Name,
      category: r.Category,
      revenue: 0,
      orders: 0,
      quantity: 0,
      unitPriceSum: 0,
    };
    entry.revenue += r.Total_Sales;
    entry.orders += 1;
    entry.quantity += r.Quantity;
    entry.unitPriceSum += r.Unit_Price;
    map.set(r.Product_Name, entry);
  });

  return Array.from(map.values())
    .map((p) => ({
      product: p.product,
      shortName: p.product.length > 22 ? `${p.product.slice(0, 21)}…` : p.product,
      category: p.category,
      revenue: Math.round(p.revenue * 100) / 100,
      orders: p.orders,
      quantity: p.quantity,
      avgUnitPrice: p.orders > 0 ? Math.round((p.unitPriceSum / p.orders) * 100) / 100 : 0,
      share: Math.round((p.revenue / totalRevenue) * 1000) / 10,
    }))
    .sort((a, b) => b.revenue - a.revenue);
}

export function aggregateByRegion(rows) {
  const map = new Map();
  const totalRevenue = rows.reduce((s, r) => s + r.Total_Sales, 0) || 1;

  rows.forEach((r) => {
    const entry = map.get(r.Region) || {
      region: r.Region,
      revenue: 0,
      orders: 0,
      quantity: 0,
    };
    entry.revenue += r.Total_Sales;
    entry.orders += 1;
    entry.quantity += r.Quantity;
    map.set(r.Region, entry);
  });

  return Array.from(map.values())
    .map((reg) => ({
      ...reg,
      revenue: Math.round(reg.revenue * 100) / 100,
      share: Math.round((reg.revenue / totalRevenue) * 1000) / 10,
    }))
    .sort((a, b) => b.revenue - a.revenue);
}

export function getUniqueValues(rows, key) {
  return Array.from(new Set(rows.map((r) => r[key]).filter(Boolean))).sort();
}

export function rowsToCsvString(rows) {
  const header = REQUIRED_COLUMNS.join(',');
  const escape = (val) => {
    const str = String(val ?? '');
    if (/[",\r\n]/.test(str)) return `"${str.replace(/"/g, '""')}"`;
    return str;
  };
  const body = rows.map((r) =>
    REQUIRED_COLUMNS.map((col) => {
      if (col === 'Unit_Price' || col === 'Total_Sales') {
        const num = Number(r[col]);
        return Number.isFinite(num) ? num.toFixed(2) : '';
      }
      return escape(r[col]);
    }).join(',')
  );
  return [header, ...body].join('\n') + '\n';
}

export function triggerCsvDownload(csvContent, filename) {
  if (typeof csvContent !== 'string' || csvContent.length === 0) {
    throw new Error('There is no CSV data to download.');
  }

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.rel = 'noopener';
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();

  // Keep the anchor and Object URL alive long enough for the browser to finish
  // initiating the download stream (revoking synchronously breaks downloads).
  setTimeout(() => {
    if (link.parentNode) {
      link.parentNode.removeChild(link);
    }
  }, 150);
  setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 5000);
}

export async function downloadSampleCsv() {
  const sampleUrl = `${import.meta.env.BASE_URL}sample-sales.csv`;
  const response = await fetch(sampleUrl, { cache: 'no-store' });
  if (!response.ok) {
    throw new Error(`Failed to download sample-sales.csv (HTTP ${response.status}).`);
  }

  const csvText = await response.text();
  const trimmed = csvText.trimStart().toLowerCase();
  if (!trimmed || trimmed.startsWith('<!doctype') || trimmed.startsWith('<html')) {
    throw new Error(
      'Received an HTML page instead of sample-sales.csv. Make sure the app is running via npm run dev or Netlify.'
    );
  }

  triggerCsvDownload(csvText, 'sample-sales.csv');
}
