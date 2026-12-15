"""Cash vs installment: nominal total vs present-value cash equivalent.

QIMA values a property at its cash-equivalent price.  Egyptian developer
plans quote a *nominal* total (down payment + delivery payment +
maintenance deposit + years of installments, sometimes with explicit
interest) that is always higher than cash.  This module shows both sides
with the same 18%/yr discount assumption used to convert asking prices
to cash in data.py, so the user sees exactly what financing costs.
"""
import math

DISCOUNT_RATE = 0.18


def _pv(amount, months, rate=DISCOUNT_RATE):
    return amount / (1 + rate / 12) ** max(0, months)


def payment_breakdown(cash_value, years, down_pct, delivery_months=None,
                      delivery_payment_pct=0.0, maintenance_deposit_pct=0.0,
                      annual_interest_pct=0.0, rate=DISCOUNT_RATE, payments_per_year=12):
    """Given cash-equivalent value, derive the implied nominal plan.

    The nominal unit price P satisfies PV(down + delivery + installments)
    = cash_value (maintenance deposit is an extra outlay on top, shown
    separately).  Percentages are of nominal price P, as developers quote.
    """
    years = float(years or 0)
    if years < 1:
        return dict(mode="cash", cash_equivalent_egp=round(cash_value),
                    nominal_total_egp=round(cash_value),
                    financing_premium_egp=0, financing_premium_pct=0.0,
                    note_ar="كاش: لا فرق بين الاسمي والنقدي.")
    down = min(max((down_pct if down_pct is not None else 10.0) / 100.0, 0.0), 0.9)
    deliv_pct = min(max((delivery_payment_pct or 0) / 100.0, 0.0), 0.6)
    maint_pct = min(max((maintenance_deposit_pct or 0) / 100.0, 0.0), 0.3)
    rest = max(0.0, 1.0 - down - deliv_pct)
    ppy = min(12, max(1, int(payments_per_year or 12)))
    n = max(1, round(years * ppy))
    d_months = int(delivery_months) if delivery_months else min(n, 36)
    i = max(0.0, (annual_interest_pct or 0) / 100.0) / ppy
    # monthly payment per 1 EGP of nominal price for the financed remainder
    if i > 0:
        monthly_per_p = rest * i / (1 - (1 + i) ** -n)
    else:
        monthly_per_p = rest / n
    # PV factor of the plan per 1 EGP nominal
    r = rate / ppy
    pv_installments = monthly_per_p * (1 - (1 + r) ** -n) / r
    pv_factor = down + deliv_pct / (1 + r) ** (d_months * ppy / 12) + pv_installments
    nominal = cash_value / pv_factor if pv_factor > 0 else cash_value
    down_egp = nominal * down
    delivery_egp = nominal * deliv_pct
    maint_egp = nominal * maint_pct
    monthly = nominal * monthly_per_p
    installments_total = monthly * n
    interest_total = max(0.0, installments_total - nominal * rest)
    nominal_total = down_egp + delivery_egp + installments_total
    total_outlay = nominal_total + maint_egp
    pv_maint = _pv(maint_egp, d_months, rate)
    return dict(
        mode="installment",
        cash_equivalent_egp=round(cash_value),
        nominal_unit_price_egp=round(nominal),
        down_payment=dict(pct=round(100 * down, 1), egp=round(down_egp),
                          pv_egp=round(down_egp)),
        delivery_payment=dict(pct=round(100 * deliv_pct, 1),
                              egp=round(delivery_egp),
                              at_month=d_months,
                              pv_egp=round(_pv(delivery_egp, d_months, rate))),
        maintenance_deposit=dict(pct=round(100 * maint_pct, 1),
                                 egp=round(maint_egp), at_month=d_months,
                                 pv_egp=round(pv_maint),
                                 note_ar="وديعة الصيانة فوق سعر الوحدة، "
                                         "تُدفع عند الاستلام عادة."),
        installments=dict(years=years, months=round(years*12), payments=n,
                          payments_per_year=ppy, monthly_egp=round(monthly * ppy / 12),
                          payment_egp=round(monthly),
                          total_egp=round(installments_total),
                          annual_interest_pct=annual_interest_pct or 0,
                          interest_total_egp=round(interest_total),
                          pv_egp=round(nominal * pv_installments)),
        nominal_total_egp=round(nominal_total),
        total_outlay_with_maintenance_egp=round(total_outlay),
        pv_total_outlay_egp=round(cash_value + pv_maint),
        financing_premium_egp=round(nominal_total - cash_value),
        financing_premium_pct=round(
            100 * (nominal_total - cash_value) / cash_value, 1),
        discount_rate_pct=round(100 * rate),
        note_ar=("السعر الاسمي بالتقسيط أعلى من الكاش دائماً؛ الفرق هو "
                 "تكلفة التمويل/الانتظار. القيمة الحاضرة بمعدل خصم "
                 f"{round(100*rate)}% سنوياً (افتراض معلن) هي ما يقارن "
                 "بالكاش. وديعة الصيانة التزام إضافي فوق السعر."))
