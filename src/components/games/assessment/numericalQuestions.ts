import {
  COMPANIES,
  COSTS,
  DEPARTMENTS,
  EMPLOYEES,
  FORECAST,
  RETURNS,
  REVENUE,
  SHARES,
  YEARS,
  type Company,
  type Department,
  type TabId,
  type Year,
} from './numericalData';

export type Answer = 'True' | 'False' | 'Cannot say';
export const ANSWERS: Answer[] = ['True', 'False', 'Cannot say'];

export interface Question {
  statement: string;
  tab: TabId;
  answer: Answer;
  explanation: string;
}

const rev = (c: Company, y: Year) => REVENUE[c][YEARS.indexOf(y)];
const cost = (c: Company, y: Year) => COSTS[c][YEARS.indexOf(y)];
const staff = (c: keyof typeof EMPLOYEES, d: Department) => EMPLOYEES[c][DEPARTMENTS.indexOf(d)];
const sum = (a: number[]) => a.reduce((t, v) => t + v, 0);
const rs = (v: number) => `₹${v.toLocaleString('en-IN')} crore`;
const pct = (v: number) => `${v.toFixed(1)}%`;

/** The answer always comes from the data, never typed by hand. */
const check = (tab: TabId, statement: string, isTrue: boolean, explanation: string): Question => ({
  tab,
  statement,
  answer: isTrue ? 'True' : 'False',
  explanation,
});
const cannotSay = (tab: TabId, statement: string, explanation: string): Question => ({
  tab,
  statement,
  answer: 'Cannot say',
  explanation,
});

const total25 = sum(COMPANIES.map((c) => rev(c, 'FY2025')));
const growth = COMPANIES.map((c) => ({ c, v: rev(c, 'FY2025') - rev(c, 'FY2021') })).sort((a, b) => b.v - a.v);
const ranked25 = [...COMPANIES].sort((a, b) => rev(b, 'FY2025') - rev(a, 'FY2025'));
const gravoraRank = ranked25.indexOf('Gravora') + 1;
const everluneRatios = YEARS.map((y) => (cost('Everlune', y) / rev('Everlune', y)) * 100);
const profit = (c: Company) => rev(c, 'FY2025') - cost(c, 'FY2025');
const ivorynShare = [SHARES.FY2024.Ivoryn, SHARES.FY2025.Ivoryn];
const gravoraShare = [SHARES.FY2024.Gravora, SHARES.FY2025.Gravora];
const gravoraLoss = ((gravoraShare[0] - gravoraShare[1]) / gravoraShare[0]) * 100;
const techToSales = staff('Ivoryn', 'Technology') / staff('Ivoryn', 'Sales');
const gravoraPair = staff('Gravora', 'Sales') + staff('Gravora', 'Technology');
const negatives = (Object.keys(RETURNS) as (keyof typeof RETURNS)[]).filter((c) => RETURNS[c].some((v) => v < 0));
const ivorynAvg = sum(RETURNS.Ivoryn) / RETURNS.Ivoryn.length;
const overtakes = rev('Ivoryn', 'FY2025') < rev('Asterra', 'FY2025') && FORECAST.Ivoryn[0] > FORECAST.Asterra[0];
const bluefenGrowth = (FORECAST.Bluefen[0] / rev('Bluefen', 'FY2025') - 1) * 100;

export const QUESTIONS: Question[] = [
  check(
    'revenue',
    'Together, the ten companies earned more than ₹6,700 crore of revenue in FY2025.',
    total25 > 6700,
    `The FY2025 column adds up to ${rs(total25)}.`,
  ),
  check(
    'costs',
    'Corvane made a larger profit (revenue minus costs) than Ivoryn in FY2025.',
    profit('Corvane') > profit('Ivoryn'),
    `Corvane: ${rev('Corvane', 'FY2025')} − ${cost('Corvane', 'FY2025')} = ${rs(profit('Corvane'))}. Ivoryn: ${rev('Ivoryn', 'FY2025')} − ${cost('Ivoryn', 'FY2025')} = ${rs(profit('Ivoryn'))}.`,
  ),
  cannotSay(
    'revenue',
    'Halden’s revenue fell in FY2023 because it lost a major customer.',
    `Revenue did fall, from ${rs(rev('Halden', 'FY2022'))} to ${rs(rev('Halden', 'FY2023'))}, but nothing in the data says why.`,
  ),
  check(
    'shares',
    'Ivoryn’s market share in FY2025 was 4% higher than its share in FY2024 (per cent, not percentage points).',
    Math.abs((ivorynShare[1] / ivorynShare[0] - 1) * 100 - 4) < 0.05,
    `It went from ${ivorynShare[0]}% to ${ivorynShare[1]}%. That is ${ivorynShare[1] - ivorynShare[0]} percentage points, but a rise of ${pct((ivorynShare[1] / ivorynShare[0] - 1) * 100)}.`,
  ),
  check(
    'employees',
    'Corvane has more sales employees than Gravora has in sales and technology put together.',
    staff('Corvane', 'Sales') > gravoraPair,
    `Corvane sales: ${staff('Corvane', 'Sales')}. Gravora: ${staff('Gravora', 'Sales')} + ${staff('Gravora', 'Technology')} = ${gravoraPair}.`,
  ),
  check(
    'returns',
    'Gravora is the only company on the chart that had a negative equity return in any year.',
    negatives.length === 1 && negatives[0] === 'Gravora',
    `${negatives.join(' and ')} both dropped below 0%. Corvane returned ${RETURNS.Corvane[1]}% in FY2022.`,
  ),
  check(
    'forecast',
    'Ivoryn earned less revenue than Asterra in FY2025 but is forecast to earn more in FY2026.',
    overtakes,
    `FY2025: Ivoryn ${rs(rev('Ivoryn', 'FY2025'))}, Asterra ${rs(rev('Asterra', 'FY2025'))}. FY2026 forecast: Ivoryn ${rs(FORECAST.Ivoryn[0])}, Asterra ${rs(FORECAST.Asterra[0])}.`,
  ),
  cannotSay(
    'shares',
    'Asterra’s sales in the home appliances market were worth more in FY2025 than in FY2024.',
    `Its share rose from ${SHARES.FY2024.Asterra}% to ${SHARES.FY2025.Asterra}%, but the size of the market is not given, so the value is unknown.`,
  ),
  check(
    'revenue',
    'Gravora had the third-highest revenue in FY2025.',
    gravoraRank === 3,
    `In order: ${ranked25.slice(0, 5).map((c) => `${c} ${rev(c, 'FY2025').toLocaleString('en-IN')}`).join(', ')}. Gravora is number ${gravoraRank}.`,
  ),
  check(
    'costs',
    'Everlune’s costs were more than 70% of its revenue in every year shown.',
    everluneRatios.every((r) => r > 70),
    `Costs ÷ revenue, FY2021 to FY2025: ${everluneRatios.map(pct).join(', ')}.`,
  ),
  cannotSay(
    'costs',
    'Staff pay was the largest part of Bluefen’s costs in FY2025.',
    `The table gives Bluefen’s total cost (${rs(cost('Bluefen', 'FY2025'))}) but does not split it into types.`,
  ),
  check(
    'employees',
    'At Ivoryn, the ratio of technology employees to sales employees is exactly 2 : 1.',
    techToSales === 2,
    `${staff('Ivoryn', 'Technology')} ÷ ${staff('Ivoryn', 'Sales')} = ${techToSales.toFixed(2)}, so the ratio is ${techToSales.toFixed(2)} : 1.`,
  ),
  check(
    'shares',
    'Between FY2024 and FY2025, Gravora lost more than one-fifth of its market share.',
    gravoraLoss > 20,
    `It fell from ${gravoraShare[0]}% to ${gravoraShare[1]}%. ${gravoraShare[0] - gravoraShare[1]} ÷ ${gravoraShare[0]} = ${pct(gravoraLoss)}, and one-fifth is 20%.`,
  ),
  cannotSay(
    'returns',
    'Bluefen gave its shareholders a better equity return than Gravora in FY2025.',
    'The chart does not include Bluefen, so the two cannot be compared.',
  ),
  check(
    'forecast',
    'Bluefen’s revenue is forecast to grow by more than 6% from FY2025 to FY2026.',
    bluefenGrowth > 6,
    `From ${rs(rev('Bluefen', 'FY2025'))} (Revenues tab) to ${rs(FORECAST.Bluefen[0])} is a rise of ${pct(bluefenGrowth)}.`,
  ),
  check(
    'revenue',
    'Ivoryn’s revenue grew by more rupees between FY2021 and FY2025 than any other company’s.',
    growth[0].c === 'Ivoryn',
    `The biggest rises were ${growth.slice(0, 3).map((g) => `${g.c} ${rs(g.v)}`).join(', ')}.`,
  ),
  cannotSay(
    'employees',
    'Ivoryn had more technology employees at the end of FY2025 than at the end of FY2024.',
    'The chart only covers the end of FY2025. There are no FY2024 employee numbers.',
  ),
  check(
    'returns',
    'Ivoryn’s average equity return over the five years was above 15%.',
    ivorynAvg > 15,
    `(${RETURNS.Ivoryn.join(' + ')}) ÷ 5 = ${pct(ivorynAvg)}.`,
  ),
];
