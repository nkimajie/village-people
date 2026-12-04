import type { Category } from "./types";

export interface CategoryMeta {
  /** Money coming in. */
  income: boolean;
  /** Optional spending; the Midnight Spender only counts these (Part 1 §3.2.3). */
  discretionary: boolean;
  /** Never counted as a leak by any detector (remittances and own-account moves). */
  neverLeak: boolean;
}

const m = (income: boolean, discretionary: boolean, neverLeak = false): CategoryMeta => ({ income, discretionary, neverLeak });

export const CATEGORY_META: Record<Category, CategoryMeta> = {
  "income-salary": m(true, false, true),
  "income-gig": m(true, false, true),
  "income-sales": m(true, false, true),
  "income-family": m(true, false, true),
  "income-other": m(true, false, true),
  "family-duty": m(false, false, true),
  "transfer-self": m(false, false, true),
  "transfer-other": m(false, true),
  "food-delivery": m(false, true),
  "eating-out": m(false, true),
  groceries: m(false, false),
  subscription: m(false, true),
  "airtime-data": m(false, false),
  "utilities-bills": m(false, false),
  transport: m(false, false),
  shopping: m(false, true),
  betting: m(false, true),
  "loan-repayment": m(false, false),
  "loan-disbursement": m(true, false, true),
  "interest-fees": m(false, false),
  "bank-fees": m(false, false),
  cash: m(false, false),
  "rent-housing": m(false, false),
  health: m(false, false),
  education: m(false, false),
  "savings-investment": m(false, false, true),
  "charity-gift": m(false, false),
  uncategorised: m(false, false),
};

export const ALL_CATEGORIES = Object.keys(CATEGORY_META) as Category[];

export const isDiscretionary = (c: Category): boolean => CATEGORY_META[c].discretionary;
export const isIncome = (c: Category): boolean => CATEGORY_META[c].income;
export const isNeverLeak = (c: Category): boolean => CATEGORY_META[c].neverLeak;
