import { addDaysIso, diffDaysIso, formatCurrency, formatDayLabel, formatPercent } from './formatUtils';
import { aggregateByCategory, aggregateByDay, aggregateByProduct, aggregateByRegion } from './dataUtils';

/**
 * Builds a continuous daily revenue series (filling zero-order dates with 0)
 * capped to the trailing `lookbackDays` ending on the dataset's latest date.
 */
export function buildDailySeries(rows, lookbackDays = 30) {
  if (!rows || rows.length === 0) return [];
  const daily = aggregateByDay(rows);
  const revMap = new Map(daily.map((d) => [d.date, d.revenue]));
  const latestDate = daily[daily.length - 1].date;
  const earliestDate = daily[0].date;

  const totalSpan = diffDaysIso(earliestDate, latestDate) + 1;
  const actualSpan = Math.min(Math.max(7, lookbackDays), totalSpan);
  const startDate = addDaysIso(latestDate, -(actualSpan - 1));

  const series = [];
  for (let i = 0; i < actualSpan; i++) {
    const date = addDaysIso(startDate, i);
    series.push({
      date,
      label: formatDayLabel(date),
      revenue: Math.round((revMap.get(date) || 0) * 100) / 100,
    });
  }
  return series;
}

/**
 * Ordinary Least Squares (OLS) simple linear regression: y = intercept + slope * x
 */
function fitLinearRegression(values) {
  const n = values.length;
  if (n === 0) return { slope: 0, intercept: 0, rSquared: 0, mae: 0 };
  if (n === 1) return { slope: 0, intercept: values[0], rSquared: 0, mae: 0 };

  let sumX = 0;
  let sumY = 0;
  let sumXY = 0;
  let sumXX = 0;

  for (let i = 0; i < n; i++) {
    sumX += i;
    sumY += values[i];
    sumXY += i * values[i];
    sumXX += i * i;
  }

  const denom = n * sumXX - sumX * sumX;
  const slope = denom === 0 ? 0 : (n * sumXY - sumX * sumY) / denom;
  const intercept = (sumY - slope * sumX) / n;

  const meanY = sumY / n;
  let ssRes = 0;
  let ssTot = 0;
  let absErrSum = 0;

  for (let i = 0; i < n; i++) {
    const pred = Math.max(0, intercept + slope * i);
    const err = values[i] - pred;
    ssRes += err * err;
    ssTot += (values[i] - meanY) ** 2;
    absErrSum += Math.abs(err);
  }

  const rSquared = ssTot === 0 ? 0 : Math.max(0, 1 - ssRes / ssTot);
  const mae = absErrSum / n;

  return { slope, intercept, rSquared, mae };
}

/**
 * Generates an explainable forecast using either:
 * - 'linear': Simple Linear Regression (OLS)
 * - 'moving_average': Recursive Simple Moving Average (SMA)
 */
export function generateSalesForecast(
  rows,
  { method = 'linear', horizonDays = 7, lookbackDays = 30, maWindow = 7 } = {}
) {
  if (!rows || rows.length === 0) {
    return null;
  }

  const history = buildDailySeries(rows, lookbackDays);
  const n = history.length;
  const values = history.map((d) => d.revenue);
  const lastDate = history[n - 1].date;

  const chartData = [];
  const forecastRows = [];
  let modelDetails = {};

  if (method === 'linear') {
    const { slope, intercept, rSquared, mae } = fitLinearRegression(values);

    history.forEach((point, i) => {
      const fitted = Math.max(0, intercept + slope * i);
      chartData.push({
        date: point.date,
        label: point.label,
        actual: point.revenue,
        trend: Math.round(fitted * 100) / 100,
        predicted: i === n - 1 ? point.revenue : null, // bridge line visually
        type: 'historical',
      });
    });

    for (let step = 1; step <= horizonDays; step++) {
      const x = n - 1 + step;
      const date = addDaysIso(lastDate, step);
      const predicted = Math.max(0, Math.round((intercept + slope * x) * 100) / 100);
      const item = {
        date,
        label: formatDayLabel(date),
        actual: null,
        trend: predicted,
        predicted,
        type: 'forecast',
      };
      chartData.push(item);
      forecastRows.push({
        date,
        label: item.label,
        predictedRevenue: predicted,
        dayOffset: step,
      });
    }

    modelDetails = {
      name: 'Linear Regression (OLS)',
      slope: Math.round(slope * 100) / 100,
      intercept: Math.round(intercept * 100) / 100,
      rSquared: Math.round(rSquared * 1000) / 1000,
      mae: Math.round(mae * 100) / 100,
      formula: `Predicted = ${intercept.toFixed(2)} ${slope >= 0 ? '+' : '−'} ${Math.abs(slope).toFixed(2)} × DayIndex`,
    };
  } else {
    // Simple Moving Average (recursive multi-step forecast)
    const effectiveWindow = Math.min(Math.max(2, maWindow), n);
    let absErrSum = 0;
    let errCount = 0;

    history.forEach((point, i) => {
      let maVal = null;
      if (i >= effectiveWindow - 1) {
        const slice = values.slice(i - effectiveWindow + 1, i + 1);
        const avg = slice.reduce((s, v) => s + v, 0) / slice.length;
        maVal = Math.round(avg * 100) / 100;
        if (i < n - 1) {
          absErrSum += Math.abs(values[i + 1] - maVal);
          errCount += 1;
        }
      }
      chartData.push({
        date: point.date,
        label: point.label,
        actual: point.revenue,
        trend: maVal,
        predicted: i === n - 1 ? point.revenue : null,
        type: 'historical',
      });
    });

    const rolling = [...values];
    for (let step = 1; step <= horizonDays; step++) {
      const windowSlice = rolling.slice(rolling.length - effectiveWindow);
      const nextVal = Math.max(
        0,
        Math.round((windowSlice.reduce((s, v) => s + v, 0) / windowSlice.length) * 100) / 100
      );
      rolling.push(nextVal);
      const date = addDaysIso(lastDate, step);
      const item = {
        date,
        label: formatDayLabel(date),
        actual: null,
        trend: nextVal,
        predicted: nextVal,
        type: 'forecast',
      };
      chartData.push(item);
      forecastRows.push({
        date,
        label: item.label,
        predictedRevenue: nextVal,
        dayOffset: step,
      });
    }

    const mae = errCount > 0 ? absErrSum / errCount : 0;
    modelDetails = {
      name: `${effectiveWindow}-Day Moving Average`,
      window: effectiveWindow,
      mae: Math.round(mae * 100) / 100,
      formula: `Forecast(t) = Average of previous ${effectiveWindow} days of sales`,
    };
  }

  // Compare forecast period against the immediately preceding equivalent period
  const comparisonDays = Math.min(horizonDays, n);
  const priorSlice = values.slice(n - comparisonDays);
  const priorTotalRaw = priorSlice.reduce((s, v) => s + v, 0);
  // Scale cleanly if lookback had fewer days than requested horizon
  const priorNormalizedTotal =
    comparisonDays > 0 ? (priorTotalRaw / comparisonDays) * horizonDays : 0;
  const priorDailyAvg = comparisonDays > 0 ? priorTotalRaw / comparisonDays : 0;

  const forecastedTotal =
    Math.round(forecastRows.reduce((s, r) => s + r.predictedRevenue, 0) * 100) / 100;
  const forecastedDailyAvg = horizonDays > 0 ? forecastedTotal / horizonDays : 0;

  const expectedGrowthPct =
    priorNormalizedTotal > 0
      ? ((forecastedTotal - priorNormalizedTotal) / priorNormalizedTotal) * 100
      : 0;

  let trendDirection = 'Stable';
  if (expectedGrowthPct > 2) trendDirection = 'Upward';
  else if (expectedGrowthPct < -2) trendDirection = 'Downward';

  const periodComparison = [
    {
      period: `Last ${horizonDays} Days (Actual)`,
      revenue: Math.round(priorNormalizedTotal * 100) / 100,
      fill: '#1e3a8a',
    },
    {
      period: `Next ${horizonDays} Days (Forecast)`,
      revenue: forecastedTotal,
      fill: '#7c3aed',
    },
  ];

  // Dynamic AI-Generated Business Insights from real calculations
  const insights = buildBusinessInsights(rows, {
    horizonDays,
    forecastedTotal,
    expectedGrowthPct,
    trendDirection,
    modelDetails,
    history,
  });

  return {
    chartData,
    forecastRows,
    forecastStartDate: lastDate,
    forecastStartLabel: formatDayLabel(lastDate),
    forecastedTotal,
    forecastedDailyAvg: Math.round(forecastedDailyAvg * 100) / 100,
    priorPeriodTotal: Math.round(priorNormalizedTotal * 100) / 100,
    priorDailyAvg: Math.round(priorDailyAvg * 100) / 100,
    expectedGrowthPct: Math.round(expectedGrowthPct * 10) / 10,
    trendDirection,
    historyDaysUsed: n,
    modelDetails,
    periodComparison,
    insights,
  };
}

function buildBusinessInsights(rows, forecastMeta) {
  const insights = [];
  const { horizonDays, forecastedTotal, expectedGrowthPct, trendDirection, modelDetails } = forecastMeta;

  // 1. Forecast projection insight
  if (trendDirection === 'Upward') {
    insights.push({
      id: 'forecast-trend',
      type: 'positive',
      title: 'Positive Sales Outlook',
      text: `Using ${modelDetails.name}, revenue for the next ${horizonDays} days is projected at ${formatCurrency(forecastedTotal)}, representing an expected increase of ${formatPercent(expectedGrowthPct, true)} compared to the previous ${horizonDays}-day pace.`,
    });
  } else if (trendDirection === 'Downward') {
    insights.push({
      id: 'forecast-trend',
      type: 'warning',
      title: 'Projected Sales Softening',
      text: `Using ${modelDetails.name}, revenue for the next ${horizonDays} days is projected at ${formatCurrency(forecastedTotal)}, indicating an expected decline of ${formatPercent(Math.abs(expectedGrowthPct))} compared to the previous ${horizonDays}-day pace. Consider targeted promotions.`,
    });
  } else {
    insights.push({
      id: 'forecast-trend',
      type: 'neutral',
      title: 'Steady Revenue Trajectory',
      text: `Using ${modelDetails.name}, sales over the next ${horizonDays} days are projected to remain stable around ${formatCurrency(forecastedTotal)} (${formatPercent(expectedGrowthPct, true)} vs. the prior ${horizonDays}-day period).`,
    });
  }

  // 2. Top-performing product
  const products = aggregateByProduct(rows);
  if (products.length > 0) {
    const top = products[0];
    const runnerUp = products[1];
    insights.push({
      id: 'top-product',
      type: 'info',
      title: 'Top-Performing Product',
      text: `"${top.product}" leads all products with ${formatCurrency(top.revenue)} in revenue across ${top.quantity} units sold (${top.share.toFixed(1)}% of total sales)${runnerUp ? `, outpacing "${runnerUp.product}" by ${formatCurrency(top.revenue - runnerUp.revenue)}` : ''}.`,
    });
  }

  // 3. Leading category contribution
  const categories = aggregateByCategory(rows);
  if (categories.length > 0) {
    const topCat = categories[0];
    const bottomCat = categories[categories.length - 1];
    insights.push({
      id: 'top-category',
      type: 'info',
      title: 'Highest-Revenue Category',
      text: `${topCat.category} contributes the largest share of revenue at ${topCat.share.toFixed(1)}% (${formatCurrency(topCat.revenue)}). ${categories.length > 1 ? `By contrast, ${bottomCat.category} contributes ${bottomCat.share.toFixed(1)}% (${formatCurrency(bottomCat.revenue)}), highlighting potential cross-sell opportunity.` : ''}`,
    });
  }

  // 4. Period-over-period historical momentum (last 30 days vs prior 30 days)
  const fullDaily = buildDailySeries(rows, 60);
  if (fullDaily.length >= 20) {
    const mid = Math.floor(fullDaily.length / 2);
    const prevSum = fullDaily.slice(0, mid).reduce((s, d) => s + d.revenue, 0);
    const recentSum = fullDaily.slice(mid).reduce((s, d) => s + d.revenue, 0);
    const daysHalf = fullDaily.length - mid;
    const prevNorm = mid > 0 ? (prevSum / mid) * daysHalf : 0;

    if (prevNorm > 0) {
      const momentum = ((recentSum - prevNorm) / prevNorm) * 100;
      insights.push({
        id: 'momentum',
        type: momentum >= 0 ? 'positive' : 'warning',
        title: momentum >= 0 ? 'Recent Momentum Improving' : 'Recent Momentum Declining',
        text: `Sales over the most recent ${daysHalf} days (${formatCurrency(recentSum)}) are ${momentum >= 0 ? 'up' : 'down'} ${Math.abs(momentum).toFixed(1)}% compared to the preceding ${daysHalf}-day baseline (${formatCurrency(prevNorm)}).`,
      });
    }
  }

  // 5. Regional sales concentration
  const regions = aggregateByRegion(rows);
  if (regions.length >= 2 && regions[0].region !== 'Unspecified') {
    const lead = regions[0];
    const lag = regions[regions.length - 1];
    insights.push({
      id: 'regional',
      type: 'neutral',
      title: 'Regional Sales Distribution',
      text: `The ${lead.region} region generates the highest revenue (${formatCurrency(lead.revenue)}, ${lead.share.toFixed(1)}% share), while the ${lag.region} region trails at ${formatCurrency(lag.revenue)} (${lag.share.toFixed(1)}% share).`,
    });
  }

  return insights;
}
