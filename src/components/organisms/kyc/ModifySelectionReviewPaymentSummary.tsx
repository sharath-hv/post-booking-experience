"use client";

import { useState } from "react";
import { ChevronUp } from "lucide-react";

import { MODIFY_SELECTION_SUMMARY_CARD_CLASS } from "@/components/molecules/modify-selection-option-card-ui";
import styles from "./ModifySelectionReviewPaymentSummary.module.scss";
import { cn } from "@/utils/utils";

import {
  formatModifySelectionInr,
  formatModifySelectionInrSigned,
  MODIFY_SELECTION_ACKO_DRIVE_DISCOUNT_LABEL,
  MODIFY_SELECTION_DEALER_INSURANCE_LABEL,
  MODIFY_SELECTION_OTHER_CHARGES_LABEL,
  MODIFY_SELECTION_OTHER_CHARGES_LINE_ITEMS,
  MODIFY_SELECTION_REGISTRATION_LABEL,
  MODIFY_SELECTION_REVIEW_PAY_ACKO_DRIVE_PRICE_LABEL,
  MODIFY_SELECTION_REVIEW_PAY_CAR_PRICE_HINT,
  type ModifySelectionReviewPaySummary,
} from "@/constants/modify-selection-review-pay-content";

type CollapsibleRowProps = {
  label: string;
  amount: string;
  amountClassName?: string;
  open: boolean;
  onToggle: () => void;
  children?: React.ReactNode;
};

function CollapsiblePriceRow({
  label,
  amount,
  amountClassName = styles.textInk,
  open,
  onToggle,
  children,
}: CollapsibleRowProps) {
  return (
    <div>
      <button
        type="button"
        className={styles.flex_0}
        onClick={onToggle}
        aria-expanded={open}
      >
        <span className={styles.flex_1}>
          <span className={styles.text_sm_2}>{label}</span>
          <ChevronUp
            className={cn(styles.size_4_0, open ? "" : styles.rotate_180_0)}
            aria-hidden
            strokeWidth={2}
          />
        </span>
        <span className={cn(styles.shrink_0_1, amountClassName)}>
          {amount}
        </span>
      </button>
      {open && children ? <div className={styles.mt_3_3}>{children}</div> : null}
    </div>
  );
}

type ModifySelectionReviewPaymentSummaryProps = {
  summary: ModifySelectionReviewPaySummary;
  /** Replaces the booking-update hint under the ACKO Drive price. */
  hint?: string;
  /** Open the line-item breakup on first paint. */
  breakupInitiallyOpen?: boolean;
};

/**
 * ACKO Drive car price — single composed card; breakup on demand.
 */
export function ModifySelectionReviewPaymentSummary({
  summary,
  hint = MODIFY_SELECTION_REVIEW_PAY_CAR_PRICE_HINT,
  breakupInitiallyOpen = false,
}: ModifySelectionReviewPaymentSummaryProps) {
  const [breakupOpen, setBreakupOpen] = useState(breakupInitiallyOpen);
  const [otherChargesOpen, setOtherChargesOpen] = useState(true);

  return (
    <section aria-labelledby="modify-selection-car-price-heading">
      <div className={cn(styles.card, MODIFY_SELECTION_SUMMARY_CARD_CLASS)}>
        <button
          type="button"
          className={styles.summaryToggle}
          onClick={() => setBreakupOpen((open) => !open)}
          aria-expanded={breakupOpen}
        >
          <span className={styles.summaryTopRow}>
            <span
              id="modify-selection-car-price-heading"
              className={styles.summaryLabel}
            >
              {MODIFY_SELECTION_REVIEW_PAY_ACKO_DRIVE_PRICE_LABEL}
            </span>
            <span className={styles.summaryAmount}>
              {formatModifySelectionInr(summary.ackoDrivePriceInr)}
            </span>
            <ChevronUp
              className={cn(styles.size_4_0, breakupOpen ? "" : styles.rotate_180_0)}
              aria-hidden
              strokeWidth={2}
            />
          </span>
          <span className={styles.summaryHint}>
            {hint}
          </span>
        </button>

        {breakupOpen ? (
          <div className={styles.breakupBody}>
            <div className={styles.flex_7}>
              <span className={styles.text_sm_2}>Ex-showroom price</span>
              <span className={styles.text_sm_8}>
                {formatModifySelectionInr(summary.exShowroomPriceInr)}
              </span>
            </div>

            <div className={styles.mt_4_9}>
              <div className={styles.flex_7}>
                <span className={styles.text_sm_2}>{MODIFY_SELECTION_REGISTRATION_LABEL}</span>
                <span className={styles.text_sm_8}>
                  {formatModifySelectionInr(summary.registrationAmountInr)}
                </span>
              </div>
            </div>

            <div className={styles.mt_4_9}>
              <div className={styles.flex_7}>
                <span className={styles.text_sm_2}>{MODIFY_SELECTION_DEALER_INSURANCE_LABEL}</span>
                <span className={styles.text_sm_8}>
                  {formatModifySelectionInr(summary.dealerInsuranceInr)}
                </span>
              </div>
            </div>

            <div className={styles.mt_4_9}>
              <CollapsiblePriceRow
                label={MODIFY_SELECTION_OTHER_CHARGES_LABEL}
                amount={formatModifySelectionInr(summary.otherChargesTotalInr)}
                open={otherChargesOpen}
                onToggle={() => setOtherChargesOpen((v) => !v)}
              >
                <div className={styles.space_y_3_10}>
                  {MODIFY_SELECTION_OTHER_CHARGES_LINE_ITEMS.map((row) => (
                    <div key={row.label} className={styles.flex_7}>
                      <span className={styles.text_xs_11}>{row.label}</span>
                      <span className={styles.text_xs_12}>
                        {formatModifySelectionInr(row.amountInr)}
                      </span>
                    </div>
                  ))}
                </div>
              </CollapsiblePriceRow>
            </div>

            <hr className={styles.my_4_13} />

            <div className={styles.flex_7}>
              <span className={cn(styles.text_sm_2, styles.textGreen)}>
                {MODIFY_SELECTION_ACKO_DRIVE_DISCOUNT_LABEL}
              </span>
              <span className={cn(styles.text_sm_8, styles.textGreen)}>
                {formatModifySelectionInrSigned(-summary.ackoDriveDiscountInr)}
              </span>
            </div>
          </div>
        ) : null}
      </div>
    </section>
  );
}
