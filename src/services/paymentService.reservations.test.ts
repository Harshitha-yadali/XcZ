import { beforeEach, describe, expect, it, vi } from 'vitest';

const { rpcMock } = vi.hoisted(() => ({ rpcMock: vi.fn() }));
vi.mock('../lib/supabaseClient', () => ({
  supabase: { rpc: rpcMock },
}));

import { paymentService } from './paymentService';

describe('credit usage reservations', () => {
  beforeEach(() => rpcMock.mockReset());

  it.each(['quick', 'smart', 'deep'] as const)('reserves only the requested %s category', async (tier) => {
    rpcMock.mockResolvedValue({
      data: { success: true, reservation_id: `reservation-${tier}`, remaining: 4 },
      error: null,
    });

    const result = await paymentService.reserveOptimization('user-id', tier, `${tier}-run-123`);

    expect(result).toEqual(expect.objectContaining({ success: true, reservationId: `reservation-${tier}` }));
    expect(rpcMock).toHaveBeenCalledWith('reserve_user_credit', {
      p_request_key: `${tier}-run-123`,
      p_credit_type: 'optimization',
      p_quantity: 1,
      p_optimization_tier: tier,
    });
  });

  it('uses the score-check balance rather than Quick for JD score checker', async () => {
    rpcMock.mockResolvedValue({
      data: { success: true, reservation_id: 'reservation-score', remaining: 2 },
      error: null,
    });

    await paymentService.reserveScoreCheck('user-id', 'score-run-123');

    expect(rpcMock).toHaveBeenCalledWith('reserve_user_credit', expect.objectContaining({
      p_credit_type: 'score_check',
      p_optimization_tier: null,
    }));
  });

  it('pays Auto Apply from the Auto Apply balance, never a Quick one', async () => {
    rpcMock.mockResolvedValue({
      data: { success: true, reservation_id: 'reservation-auto', remaining: 4 },
      error: null,
    });

    const result = await paymentService.reserveAutoApply('auto-apply-run-123');

    expect(result).toEqual(expect.objectContaining({ success: true, reservationId: 'reservation-auto' }));
    expect(rpcMock).toHaveBeenCalledWith('reserve_user_credit', {
      p_request_key: 'auto-apply-run-123',
      p_credit_type: 'auto_apply',
      p_quantity: 1,
      p_optimization_tier: null,
    });
  });

  it('sells Auto Apply packs at the same prices the server charges', async () => {
    const { paymentAddOns } = await import('../../supabase/functions/_shared/paymentCatalog');
    const server = paymentAddOns.filter((addOn) => addOn.type === 'auto_apply');
    expect(server.map((addOn) => addOn.id)).toEqual(['auto_apply_1', 'auto_apply_5', 'auto_apply_10', 'auto_apply_25']);
    for (const addOn of server) {
      expect(paymentService.getAddOnById(addOn.id)).toEqual(expect.objectContaining({
        price: addOn.price, quantity: addOn.quantity, type: 'auto_apply',
      }));
    }
  });

  it('every optimization plan the website sells exists on the server at the same price', async () => {
    // jd_quick_1 / jd_smart_1 / jd_deep_1 were sold on Pricing but missing on the server,
    // so create-order answered "Invalid plan selected" and those buyers could not pay.
    const { findSubscriptionPlan } = await import('../../supabase/functions/_shared/paymentCatalog');
    for (const plan of paymentService.getPlansByCategory('jd_only')) {
      expect(findSubscriptionPlan(plan.id), plan.id).toEqual(expect.objectContaining({
        price: plan.price, optimizations: plan.optimizations, optimizationTier: plan.optimizationTier,
      }));
    }
  });

  it('calls the atomic refund operation for failed work', async () => {
    rpcMock.mockResolvedValue({ data: { success: true }, error: null });
    expect(await paymentService.refundCreditReservation('reservation-id')).toEqual({ success: true, error: undefined });
    expect(rpcMock).toHaveBeenCalledWith('refund_user_credit_reservation', {
      p_reservation_id: 'reservation-id',
    });
  });
});
