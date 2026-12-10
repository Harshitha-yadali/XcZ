/** Made-up companies and figures for the Numerical Reasoning challenge. */

export const YEARS = ['FY2021', 'FY2022', 'FY2023', 'FY2024', 'FY2025'] as const;
export type Year = (typeof YEARS)[number];

export const COMPANIES = [
  'Asterra',
  'Bluefen',
  'Corvane',
  'Deltora',
  'Everlune',
  'Fennick',
  'Gravora',
  'Halden',
  'Ivoryn',
  'Juniva',
] as const;
export type Company = (typeof COMPANIES)[number];

/** ₹ crore, FY2021 to FY2025. */
export const REVENUE: Record<Company, number[]> = {
  Asterra: [820, 860, 910, 980, 1050],
  Bluefen: [640, 610, 655, 700, 742],
  Corvane: [1120, 1085, 1160, 1240, 1305],
  Deltora: [450, 475, 500, 540, 594],
  Everlune: [380, 420, 468, 515, 580],
  Fennick: [290, 310, 335, 330, 352],
  Gravora: [760, 720, 690, 735, 710],
  Halden: [210, 225, 220, 240, 252],
  Ivoryn: [530, 610, 705, 820, 960],
  Juniva: [180, 175, 190, 205, 212],
};

/** ₹ crore, FY2021 to FY2025. */
export const COSTS: Record<Company, number[]> = {
  Asterra: [610, 650, 680, 720, 760],
  Bluefen: [560, 545, 570, 602, 640],
  Corvane: [930, 915, 960, 1010, 1070],
  Deltora: [380, 395, 410, 438, 470],
  Everlune: [290, 312, 345, 372, 410],
  Fennick: [245, 262, 288, 291, 300],
  Gravora: [640, 622, 610, 640, 655],
  Halden: [160, 172, 178, 185, 196],
  Ivoryn: [340, 385, 440, 505, 580],
  Juniva: [150, 149, 158, 168, 175],
};

/** Per cent of the home appliances market. */
export const SHARES: Record<'FY2024' | 'FY2025', Record<string, number>> = {
  FY2024: { Asterra: 19, Bluefen: 12, Corvane: 24, Gravora: 14, Ivoryn: 15, 'All others': 16 },
  FY2025: { Asterra: 20, Bluefen: 13, Corvane: 22, Gravora: 11, Ivoryn: 19, 'All others': 15 },
};

export const DEPARTMENTS = ['Production', 'Sales', 'Technology', 'Support'] as const;
export type Department = (typeof DEPARTMENTS)[number];

/** Headcount at the end of FY2025, in DEPARTMENTS order. */
export const EMPLOYEES = {
  Asterra: [1200, 640, 360, 200],
  Bluefen: [700, 820, 180, 300],
  Corvane: [1900, 700, 500, 300],
  Gravora: [1500, 320, 160, 220],
  Ivoryn: [480, 560, 980, 180],
};

/** Equity return, per cent a year, FY2021 to FY2025. */
export const RETURNS = {
  Asterra: [8.0, 9.5, 11.0, 10.2, 12.4],
  Corvane: [6.5, -2.0, 4.8, 9.1, 7.4],
  Gravora: [10.2, 3.1, -4.5, 5.6, -1.2],
  Ivoryn: [12.0, 15.5, 9.8, 18.2, 21.0],
};

export const FORECAST_YEARS = ['FY2026', 'FY2027'] as const;

/** Forecast revenue, ₹ crore, in FORECAST_YEARS order. */
export const FORECAST = {
  Asterra: [1120, 1195],
  Bluefen: [780, 815],
  Corvane: [1350, 1410],
  Gravora: [720, 760],
  Ivoryn: [1130, 1320],
};

export const TABS = [
  { id: 'revenue', label: 'Revenues', title: 'Revenue by company (₹ crore)' },
  { id: 'costs', label: 'Costs', title: 'Costs by company (₹ crore)' },
  { id: 'shares', label: 'Market shares', title: 'Share of the home appliances market (%)' },
  { id: 'employees', label: 'Employees', title: 'Employees by department, end of FY2025 (headcount)' },
  { id: 'returns', label: 'Equity returns', title: 'Equity return (% a year)' },
  { id: 'forecast', label: 'Forecasts', title: 'Forecast revenue (₹ crore)' },
] as const;
export type TabId = (typeof TABS)[number]['id'];
