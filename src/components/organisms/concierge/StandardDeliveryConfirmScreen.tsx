"use client";

import { useMemo } from "react";
import { useRouter } from "next/navigation";

import { PrimaryCta } from "@/components/atoms/cta/PrimaryCta";
import { PageLeadHeading } from "@/components/organisms/PageLeadHeading";
import { StandaloneScreenHeader } from "@/components/organisms/StandaloneScreenHeader";
import { ModifySelectionReviewPaymentSummary } from "@/components/organisms/kyc/ModifySelectionReviewPaymentSummary";
import { ModifySelectionReviewSelectionCard } from "@/components/organisms/kyc/ModifySelectionReviewSelectionCard";
import reviewStyles from "@/components/organisms/kyc/ModifySelectionReviewPayScreen.module.scss";
import { MODIFY_SELECTION_PAGE_SHELL_CLASS } from "@/constants/modify-selection-content";
import {
  BOOKING_CAR_COLOR,
  BOOKING_CAR_VARIANT,
  BOOKING_CAR_TITLE,
} from "@/constants/booking-car-card-content";
import { BOOKING_STANDARD_DELIVERY_LINE } from "@/constants/experience-flow-content";
import {
  ACKO_DRIVE_DISCOUNT_INR,
  FULL_PAYMENT_INSURANCE_INR,
} from "@/constants/loan-amount-demo-constants";
import { MODIFY_SELECTION_EXPRESS_EXTRA_CHARGE_INR } from "@/constants/modify-selection-colours-content";
import {
  formatModifySelectionInr,
  MODIFY_SELECTION_PRICE_SUMMARY_DEMO,
  type ModifySelectionReviewPaySummary,
} from "@/constants/modify-selection-review-pay-content";
import { BOOKING_PAYMENT_SUMMARY_INR } from "@/constants/payment-summary-demo";
import { writeExperienceFlow } from "@/helpers/experience-flow";
import { JOURNEY_PATHS } from "@/helpers/journey-routes";
import { MODIFY_SELECTION_STAGGER_MS } from "@/helpers/modify-selection-stagger";
import { useCtaNavigation } from "@/hooks/use-cta-navigation";
import { writeConciergeEcho } from "@/lib/concierge/echo";

const TITLE = "Confirm standard delivery";
const SUBLINE =
  "Same Creta, same spec. The price can differ from express — check it before I lock this in.";
const CONFIRM_CTA = "Confirm standard delivery";
const CONFIRM_ECHO = "I'll wait for standard delivery";

/** Booked paint — Starry Night is the journey default. */
const BOOKED_COLOUR_ID = "starry_night";

/**
 * Registration on this confirm step. Other lines are the journey's known
 * insurance, charges, and discount; ex-showroom is whatever remains so the
 * breakup still equals the standard ACKO Drive price.
 */
const STANDARD_CONFIRM_REGISTRATION_INR = 220_000;

const { title: STAGGER_TITLE_MS, section: STAGGER_SELECTION_MS, priceSummary: STAGGER_PRICE_MS } =
  MODIFY_SELECTION_STAGGER_MS;

function buildStandardDeliverySummary(): ModifySelectionReviewPaySummary {
  const ackoDrivePriceInr =
    BOOKING_PAYMENT_SUMMARY_INR.ackoDrivePriceInr - MODIFY_SELECTION_EXPRESS_EXTRA_CHARGE_INR;
  const otherChargesTotalInr = MODIFY_SELECTION_PRICE_SUMMARY_DEMO.otherChargesTotalInr;
  const dealerInsuranceInr = FULL_PAYMENT_INSURANCE_INR;
  const ackoDriveDiscountInr = ACKO_DRIVE_DISCOUNT_INR;
  const exShowroomPriceInr =
    ackoDrivePriceInr -
    STANDARD_CONFIRM_REGISTRATION_INR -
    dealerInsuranceInr -
    otherChargesTotalInr +
    ackoDriveDiscountInr;

  return {
    exShowroomPriceInr,
    registrationAmountInr: STANDARD_CONFIRM_REGISTRATION_INR,
    dealerInsuranceInr,
    otherChargesTotalInr,
    ackoDrivePriceInr,
    ackoDriveDiscountInr,
    totalDiscountInr: ackoDriveDiscountInr,
    newBookingAmountInr: BOOKING_PAYMENT_SUMMARY_INR.bookingAmountPaidInr,
    bookingAmountPaidInr: BOOKING_PAYMENT_SUMMARY_INR.bookingAmountPaidInr,
    changeSelectionFeeInr: 0,
    bookingAmountToPayInr: 0,
    bookingAmountSurplusInr: 0,
    deliveryLine: BOOKING_STANDARD_DELIVERY_LINE,
    isExpressDelivery: false,
  };
}

/**
 * Express miss → standard delivery. Same review shell as change-selection
 * confirm: the booked car, the standard date, and the on-road breakup.
 * Confirming locks the standard flow and opens partner search.
 */
export function StandardDeliveryConfirmScreen() {
  const router = useRouter();
  const { loading, start } = useCtaNavigation();
  const summary = useMemo(() => buildStandardDeliverySummary(), []);
  const priceHint = `${formatModifySelectionInr(MODIFY_SELECTION_EXPRESS_EXTRA_CHARGE_INR)} less than express delivery for the same Creta.`;

  const onConfirm = () => {
    writeExperienceFlow("standard");
    writeConciergeEcho(CONFIRM_ECHO);
    start(() => router.push(JOURNEY_PATHS.booking.processing));
  };

  return (
    <div className={MODIFY_SELECTION_PAGE_SHELL_CLASS}>
      <StandaloneScreenHeader />

      <main className={reviewStyles.mx_auto_0}>
        <PageLeadHeading
          title={TITLE}
          subline={SUBLINE}
          titleDelayMs={STAGGER_TITLE_MS}
        />

        <div
          className={[reviewStyles.payment_success_stagger_1, "payment-success-stagger"].filter(Boolean).join(" ")}
          style={{ animationDelay: `${STAGGER_SELECTION_MS}ms` }}
        >
          <ModifySelectionReviewSelectionCard
            colourId={BOOKED_COLOUR_ID}
            colourName={BOOKING_CAR_COLOR}
            carTitle={BOOKING_CAR_TITLE}
            carVariant={BOOKING_CAR_VARIANT}
            deliveryLine={summary.deliveryLine}
            isExpressDelivery={false}
            onEditColour={() => {}}
            onEditDelivery={() => {}}
            showDeliveryEdit={false}
            showColourEdit={false}
          />
        </div>

        <div
          className={[
            reviewStyles.priceWash,
            reviewStyles.payment_success_stagger_2,
            "payment-success-stagger",
          ]
            .filter(Boolean)
            .join(" ")}
          style={{ animationDelay: `${STAGGER_PRICE_MS}ms` }}
        >
          <div className={reviewStyles.priceStack}>
            <ModifySelectionReviewPaymentSummary
              summary={summary}
              hint={priceHint}
              breakupInitiallyOpen
            />
          </div>
        </div>
      </main>

      <div className={[reviewStyles.fixed_3, "footer-elevated"].filter(Boolean).join(" ")}>
        <div className={reviewStyles.footerInner}>
          <PrimaryCta onClick={onConfirm} loading={loading} className={reviewStyles.primary_cta_full}>
            {CONFIRM_CTA}
          </PrimaryCta>
        </div>
      </div>
    </div>
  );
}
