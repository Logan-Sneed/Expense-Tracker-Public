import type { Expense } from '../types/expense';
import { localDateString } from '../lib/utils';

// Fictional purchases only. No personal financial data or imported user records.
const entries: Array<[Expense['category'], string, number]> = [
  ['Bills', 'Apartment utilities', 11840], ['Food', 'Weekly groceries', 7685],
  ['Transportation', 'Monthly transit pass', 6400], ['Food', 'Neighborhood lunch', 1450],
  ['Entertainment', 'Streaming subscription', 1599], ['Shopping', 'Desk supplies', 2835],
  ['Other', 'Community donation', 2500], ['Food', 'Coffee and pastry', 725],
  ['Bills', 'Internet service', 5999], ['Transportation', 'Bicycle maintenance', 3450],
  ['Shopping', 'Running shoes', 8495], ['Food', 'Farmers market produce', 3210],
  ['Entertainment', 'Cinema tickets', 2400], ['Other', 'Postage and shipping', 1275],
  ['Food', 'Dinner with friends', 4620], ['Transportation', 'Weekend parking', 900],
  ['Shopping', 'Kitchen towels', 1890], ['Food', 'Bakery breakfast', 1125],
  ['Bills', 'Apartment utilities', 10975], ['Food', 'Weekly groceries', 6832],
  ['Transportation', 'Monthly transit pass', 6400], ['Entertainment', 'Museum admission', 1800],
  ['Shopping', 'Bookstore purchase', 2495], ['Other', 'Community donation', 2000],
  ['Food', 'Neighborhood lunch', 1325], ['Bills', 'Internet service', 5999],
  ['Food', 'Coffee beans', 1680], ['Entertainment', 'Streaming subscription', 1599],
  ['Transportation', 'Bus fare', 550], ['Shopping', 'Household supplies', 3718],
];

/** Current + previous local calendar month, reproducible for any supplied date. */
export function createDemoExpenses(baseDate = new Date()): Expense[] {
  if (Number.isNaN(baseDate.getTime())) throw new RangeError('Provide a valid demo reference date.');
  return entries.map(([category, description, cents], index) => {
    const previous = index >= 18;
    const date = new Date(baseDate.getFullYear(), baseDate.getMonth() - (previous ? 1 : 0), (previous ? index - 18 : index) + 1, 12);
    return { id: `demo-${localDateString(date)}-${index.toString().padStart(2, '0')}`, date: localDateString(date), amount: cents / 100, category, description };
  });
}
