import { describe, expect, it } from 'vitest';
import {
  computeInvoiceAmounts,
  computeSubscriptionRevenue,
} from '../src/services/superAdminService.ts';

describe('Super Admin Commercial Revenue & Billing Calculations', () => {
  it('computes MRR and ARR accurately for MONTHLY SaaS plans', () => {
    const res = computeSubscriptionRevenue(2999, 'MONTHLY');
    expect(res.mrrInr).toBe(2999);
    expect(res.arrInr).toBe(35988);
  });

  it('computes MRR and ARR accurately for ANNUAL SaaS plans', () => {
    const res = computeSubscriptionRevenue(29990, 'ANNUAL');
    expect(res.arrInr).toBe(29990);
    expect(res.mrrInr).toBe(2499.17);
  });

  it('computes GST and total invoice amounts cleanly without floating point drift', () => {
    const inv = computeInvoiceAmounts(2999, 18);
    expect(inv.subtotalInr).toBe(2999);
    expect(inv.gstInr).toBe(539.82);
    expect(inv.totalInr).toBe(3538.82);
  });

  it('clamps negative inputs and out-of-range GST safely', () => {
    const inv = computeInvoiceAmounts(-500, 40);
    expect(inv.subtotalInr).toBe(0);
    expect(inv.gstInr).toBe(0);
    expect(inv.totalInr).toBe(0);
  });
});
