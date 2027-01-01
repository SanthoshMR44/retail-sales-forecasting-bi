# AI-Powered Retail Sales Forecasting and Business Intelligence System

A lightweight, beginner-friendly internship mini project (**RetailPulse BI**) built with **React**, **Vite**, **Recharts**, **PapaParse**, and **Microsoft Power BI** integration — deployable directly to **Netlify** with zero backend, zero database, and zero Docker setup.

---

## Project Objectives

### Objective 1: Retail Sales Data Management
To collect, organize, and analyze retail sales data using sample datasets containing product details, sales quantities, revenue, dates, and categories.

### Objective 2: AI-Based Sales Forecasting
To implement a simple AI-based forecasting mechanism using historical sales data to predict upcoming sales trends and future revenue.

### Objective 3: Power BI-Based Business Intelligence
To integrate Microsoft Power BI dashboards for interactive visualization of sales performance, revenue trends, product performance, and business insights.

### Objective 4: Interactive Analytics and Decision Support
To develop a user-friendly web application that displays graphical reports, sales predictions, and meaningful business insights to support better business decisions.

---

## Problem Statement

Retail sales are difficult to evaluate when order records, product performance, and time-based trends are viewed separately. This project provides a small browser-based workspace to inspect retail CSV data, compare sales across dates and business dimensions, estimate near-term revenue with transparent statistical methods, and connect a genuine Power BI report for interactive BI demonstrations.

## Project Architecture

The application is a static React single-page app. `DataContext` loads the bundled CSV or a browser-uploaded CSV, normalizes and validates records, and shares the active data with the pages. Calculation helpers in `src/utils` aggregate sales and generate forecasts; Recharts renders the React analytics views. The Power BI page embeds a separately published Microsoft report in an iframe. Netlify serves the built `dist/` files and redirects client-side routes to `index.html`.

There is no backend or database. Uploaded datasets are saved in browser `localStorage` where browser quota permits. A dataset uploaded into the React app is not automatically sent to Power BI; import the same sample CSV into Power BI Desktop and republish the report when its Power BI data needs updating.

---

## Key Features & Pages

1. **Executive Dashboard (`/`)**
   - Four dynamic KPI cards: **Total Revenue**, **Total Orders**, **Total Products**, and **Average Order Value**
   - Monthly sales revenue area chart, month-over-month sales growth bar chart, category distribution donut chart, top-selling products horizontal bar chart, recent sales transactions table, and project objectives strip
2. **Sales Analytics (`/analytics`)**
   - Interactive filters for **Date Range** (with quick presets: All Time, 2025, 2026, Last 90 Days, Last 30 Days), **Category**, and **Region**
   - **Daily**, **Monthly**, and **Yearly** sales analysis switcher
   - Cumulative revenue trend, category-wise revenue comparison, sales quantity analysis, regional sales performance, and sortable product-wise performance table
3. **AI Sales Forecasting (`/forecasting`)**
   - Transparent statistical prediction (not deep learning) with two selectable methods:
     - **Linear Regression (OLS)** with displayed formula, slope, intercept, MAE, and R²
     - **Simple Moving Average (7-day or 14-day window)** with displayed formula and MAE
   - Predict the **Next 7 Days** or **Next 30 Days** using a **30-, 60-, or 90-day** historical lookback window
   - Actual vs. Predicted comparison chart clearly separating historical (solid blue) and predicted (dashed purple) revenue
   - Period comparison bar chart, daily forecast schedule table, CSV export, and dynamically computed **AI-Generated Business Insights**
4. **Power BI Dashboard (`/power-bi`)** *(Main Novelty)*
   - Dedicated iframe integration driven by `VITE_POWERBI_EMBED_URL` (plus an optional local browser preview override)
   - Professional setup placeholder (no fake React charts pretending to be Power BI) when no report URL is configured yet
   - Ready-to-copy DAX measures, visual design checklist (6 core visuals + slicers + table), and step-by-step Publish to Web guide
   - Reload, Fullscreen, and Open Report controls once connected
5. **Dataset Management (`/dataset`)**
   - Built-in **200-row** sample retail dataset (`public/sample-sales.csv`, Jan 2025 – Dec 2026)
   - Drag-and-drop CSV upload powered by **PapaParse** (100% browser-side, persisted in `localStorage`)
   - Basic data validation (required columns, valid dates, positive quantities/prices, `Total_Sales` consistency check, duplicate ID warnings)
   - Searchable, filterable, sortable, paginated table with **Download Sample CSV**, **Export Current CSV**, **Restore Sample**, and **Clear Dataset**

---

## Technology Stack

- **Frontend:** React 18, Vite 6, JavaScript (ES Modules), HTML5, CSS3, React Router DOM
- **Visualizations:** Recharts, Lucide Icons
- **Data Processing:** PapaParse (CSV parsing in browser), custom JavaScript analytics & forecasting modules
- **Business Intelligence:** Microsoft Power BI Desktop & Power BI Service (`Publish to web` / iframe embed)
- **Deployment:** Netlify (static SPA hosting)

No MongoDB, MySQL, PostgreSQL, Firebase, Docker, Kubernetes, backend APIs, paid APIs, or authentication layers are used.

---

## Dataset Structure

The bundled `public/sample-sales.csv` contains 200 non-sensitive demonstration order rows from January 2025 through December 2026. Its columns are `Order_ID`, `Order_Date`, `Product_Name`, `Category`, `Quantity`, `Unit_Price`, `Total_Sales`, and `Region`. CSV uploads require the identity, date, product, category, quantity, and unit-price fields; `Total_Sales` is calculated when absent, and `Region` defaults to `Unspecified`. Invalid rows are reported and skipped.

## Forecasting Methodology

Forecasting aggregates orders into daily revenue and fills days without transactions with zero for the model input. The Linear Regression option applies ordinary least squares to the selected trailing history; the Moving Average option recursively uses the selected rolling window. Both return non-negative daily projections for 7 or 30 days. MAE (and R² for regression) are descriptive in-sample error measures, not guarantees of future accuracy. The output is a statistical estimate for demonstration and decision support, not a trained or deep-learning model.

---

## Project Structure

```text
├── public/
│   ├── sample-sales.csv        # 200 realistic retail orders (2025–2026)
│   └── _redirects              # Netlify SPA fallback redirect
├── src/
│   ├── components/
│   │   ├── ChartCard.jsx
│   │   ├── EmptyState.jsx
│   │   ├── KpiCard.jsx
│   │   ├── Sidebar.jsx
│   │   └── Topbar.jsx
│   ├── data/
│   │   └── DataContext.jsx     # Shared dataset & Power BI URL state
│   ├── pages/
│   │   ├── Dashboard.jsx
│   │   ├── DatasetManagement.jsx
│   │   ├── Forecasting.jsx
│   │   ├── PowerBIDashboard.jsx
│   │   └── SalesAnalytics.jsx
│   ├── utils/
│   │   ├── dataUtils.js        # Validation, KPIs, aggregations, CSV export
│   │   ├── forecastUtils.js    # Linear Regression, Moving Average, Insights
│   │   └── formatUtils.js      # Currency, date, percent formatting
│   ├── App.jsx
│   ├── index.css
│   └── main.jsx
├── .env.example
├── .gitignore
├── index.html
├── netlify.toml
├── package.json
├── vite.config.js
└── README.md
```

---

## 1. How to Install Dependencies

Make sure you have **Node.js (v18+)** and **npm** installed, then run:

```bash
npm install
```

## 2. How to Run the Project Locally

```bash
npm run dev
```

Open the local URL printed in the terminal (default: `http://localhost:5173`).

## 3. How to Build the Project

```bash
npm run build
```

This creates an optimized static production bundle inside the `dist/` folder. You can preview the production build locally with:

```bash
npm run preview
```

---

## 4. How to Create the Power BI Dashboard

1. Open **Microsoft Power BI Desktop** (free download from Microsoft).
2. Click **Get Data → Text/CSV** and select `public/sample-sales.csv`.
3. Confirm column data types in Power Query / Table View:
   - `Order_ID` — Text
   - `Order_Date` — Date
   - `Product_Name` — Text
   - `Category` — Text
   - `Quantity` — Whole Number
   - `Unit_Price` — Decimal Number
   - `Total_Sales` — Decimal Number
   - `Region` — Text
4. *(Recommended)* Create these **DAX Measures** via **Modeling → New measure**:
   ```dax
   Total Revenue = SUM('sample-sales'[Total_Sales])
   Total Orders = DISTINCTCOUNT('sample-sales'[Order_ID])
   Total Units Sold = SUM('sample-sales'[Quantity])
   Average Order Value = DIVIDE([Total Revenue], [Total Orders], 0)
   ```
5. Build the interactive report page using the same dataset:
   - **KPI Cards:** Total Revenue, Total Orders, Total Units Sold, Average Order Value
   - **Line Chart:** Monthly Sales Trends (`Order_Date` by Month vs. `Total Revenue`)
   - **Pie / Donut Chart:** Category-Wise Revenue (`Category` vs. `Total Revenue`)
   - **Clustered Bar Chart:** Top-Selling Products (`Product_Name` vs. `Total Revenue`)
   - **Column Chart:** Sales Quantity Analysis (`Category` vs. `Total Units Sold`)
   - **Bar / Map Visual:** Regional Sales Performance (`Region` vs. `Total Revenue`)
   - **Table Visual:** Order details (`Order_ID`, `Order_Date`, `Product_Name`, `Category`, `Quantity`, `Total_Sales`, `Region`)
   - **Slicers:** Interactive filters for `Order_Date`, `Category`, and `Region`
6. Save your workbook (e.g., `RetailPulse-Sales-BI.pbix`).

---

## 5. How to Integrate the Power BI Embed URL

1. In Power BI Desktop, click **Home → Publish** and select **My Workspace** (requires a Power BI account).
2. Open the published report on [app.powerbi.com](https://app.powerbi.com).
3. Go to **File → Embed report → Publish to web (public)** and confirm creation of the embed code.
   > **Security Notice:** Only use **Publish to web** for non-sensitive demonstration data such as `sample-sales.csv`, because publicly published links can be accessed by anyone on the internet. Do not publish private business data or credentials.
4. Copy the iframe `src` URL (it starts with `https://app.powerbi.com/view?r=...`).
5. Copy `.env.example` to `.env` in the project root:
   ```env
   VITE_POWERBI_EMBED_URL=https://app.powerbi.com/view?r=YOUR_PUBLISHED_REPORT_CODE
   ```
6. Restart `npm run dev` (or rebuild with `npm run build`). Navigate to **Power BI Dashboard** to see your live interactive Power BI report embedded directly inside the web app.

*(Tip: You can also paste an HTTPS Power BI `app.powerbi.com/view` or `/reportEmbed` URL into the **Embed URL Configuration** box for a browser-only preview. The override is local to that browser.)*

`VITE_POWERBI_EMBED_URL` is included in the static client bundle and is configuration, not a secret. Use only a public, non-sensitive report URL. Uploaded React CSV data does not alter the published report.

---

## 6. How to Deploy the Project on Netlify

This repository includes both `netlify.toml` and `public/_redirects` so React Router navigation works cleanly even when refreshing routes like `/analytics`, `/forecasting`, `/power-bi`, or `/dataset`.

### Option A: Deploy via GitHub (Recommended)
1. Push this project to a GitHub repository.
2. Log in to [Netlify](https://www.netlify.com/) and click **Add new site → Import an existing project**.
3. Select your repository. Netlify will auto-detect `netlify.toml`:
   - **Build command:** `npm run build`
   - **Publish directory:** `dist`
4. Open **Site configuration → Environment variables** and add:
   - Key: `VITE_POWERBI_EMBED_URL`
   - Value: your Power BI embed URL (starts with `https://app.powerbi.com/view?r=...`)
5. Click **Deploy site**.

Netlify reads the build command (`npm run build`) and publish directory (`dist`) from `netlify.toml`. Configure `VITE_POWERBI_EMBED_URL` under **Site configuration → Environment variables** before deploying (or trigger a new deploy after changing it), because Vite embeds environment values at build time. Keep the value limited to a non-sensitive public report URL.

### Option B: Manual Drag-and-Drop Deploy
1. Set `VITE_POWERBI_EMBED_URL` in `.env`.
2. Run `npm run build`.
3. Drag and drop the generated `dist/` folder onto [Netlify Drop](https://app.netlify.com/drop).

---

## Notes & Limitations

- Forecasting uses lightweight, transparent statistical models (**Linear Regression** and **Simple Moving Average**) executed in JavaScript inside the browser. It is ideal for trend explanation and internship demonstrations rather than production enterprise demand planning.
- Uploaded CSV files are stored locally in the browser (`localStorage`), so clearing browser storage resets the app back to the built-in `sample-sales.csv`.
- Microsoft Power BI `Publish to web` requires an internet connection and a Microsoft Power BI account to publish your `.pbix` file. If not yet published, the Power BI page displays a guided setup placeholder rather than a fabricated Power BI mockup.
