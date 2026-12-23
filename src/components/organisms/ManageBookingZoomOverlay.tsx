"use client";

import Image from "next/image";
import { usePathname } from "next/navigation";
import { Suspense, useCallback, useEffect, useMemo, useState } from "react";

import downloadIcon from "@/assets/Download.svg";
import invoiceIcon from "@/assets/Invoice.svg";
import policyIcon from "@/assets/Policy document.svg";

import { PlanList } from "@/components/organisms/artifacts";
import { DEMO_BOOKING_ID } from "@/constants/booking-car-card-content";
import { ManageBookingCarCard, ManageBookingSections } from "@/components/organisms/ManageBookingBottomSheet";
import { BottomSheetPortal } from "@/components/atoms/sheet/BottomSheetPortal";
import { IconWell } from "@/components/atoms/icon/IconWell";
import { readExperienceFlow, type ExperienceFlow } from "@/helpers/experience-flow";
import {
  downloadJourneyReceipt,
  arrivalFullFromShort,
  getBookingStatusChipLabel,
  getDeliveryDateFull,
  isCarDelivered,
  getJourneyReceipts,
  getJourneyStageSteps,
  isVehicleIdentificationAvailable,
  isTemporaryRegistration,
  isVehicleRegistrationAvailable,
  type JourneyReceipt,
} from "@/helpers/journey-stage";
import { cn } from "@/utils/utils";
import { OVERLAY_GLASS_CARD_CLASS } from "@/helpers/overlay-glass-card";
import styles from "./ManageBookingZoomOverlay.module.scss";


/** Matches the page-recede transition in ConciergeTurnShell. */
export const ZOOM_OVERLAY_MS = 650;
/** Transition names `scale`/`filter` explicitly for the zoom overlay. */
const ZOOM_TRANSITION = styles.zoomTransition;

export type ManageBookingZoomOverlayProps = {
  /** Layer is in the DOM (mount before animating so layout/decode never eats animation frames). */
  mounted: boolean;
  /** Animated-in state — drives the zoom; toggled a frame after mount by the shell. */
  shown: boolean;
  onClose: () => void;
  showVehicleIdentification?: boolean;
  /** Who the delivery date currently waits on — from the shell's turn. */
  dateHolder?: "you" | "shivi";
  /** Locked pickup day in pill form — “7 Jun”. Replaces the journey estimate. */
  arrivalDate?: string;
};

function ReceiptGlyph({ icon }: { icon?: "invoice" | "policy" }) {
  return (
    <Image
      src={icon === "policy" ? policyIcon : invoiceIcon}
      alt=""
      width={20}
      height={20}
      className={styles.shrink_0_0}
      unoptimized
      aria-hidden
    />
  );
}

/**
 * Dot-style layer presentation for the manage-booking content: the page
 * recedes into depth (handled by the shell) while this layer settles in,
 * scaling down from slightly above as it lands. Controlled by the shell's
 * state machine so both layers move on the exact same clock.
 */
export function ManageBookingZoomOverlay({
  mounted,
  shown,
  onClose,
  showVehicleIdentification = false,
  dateHolder = "shivi",
  arrivalDate,
}: ManageBookingZoomOverlayProps) {
  const pathname = usePathname();
  const [flow, setFlow] = useState<ExperienceFlow | undefined>(undefined);
  const [temporaryRegistration, setTemporaryRegistration] = useState(false);

  useEffect(() => {
    if (!mounted) return;
    setFlow(readExperienceFlow());
    setTemporaryRegistration(
      isTemporaryRegistration(new URLSearchParams(window.location.search)),
    );
  }, [mounted, pathname]);

  const delivered = isCarDelivered(pathname);
  const steps = useMemo(() => {
    const base = getJourneyStageSteps(pathname, flow);
    if (!delivered || arrivalDate == null) return base;
    return base.map((step, index) =>
      index === base.length - 1
        ? { ...step, detail: `Delivered on ${arrivalDate}` }
        : step,
    );
  }, [pathname, flow, delivered, arrivalDate]);
  const receipts = useMemo(() => getJourneyReceipts(pathname), [pathname]);
  const nowStep = steps.find((step) => step.status === "now");
  const deliveryDate = arrivalDate
    ? arrivalFullFromShort(arrivalDate, flow)
    : getDeliveryDateFull(flow);
  /** VIN from booking-confirmed onward — prop can force earlier for specific turns. */
  const showVin = showVehicleIdentification || isVehicleIdentificationAvailable(pathname);
  /** Car number only after RTO registration completes. */
  const showReg = isVehicleRegistrationAvailable(pathname) && !temporaryRegistration;
  const onReceiptDownload = useCallback((receipt: JourneyReceipt) => {
    downloadJourneyReceipt(receipt);
  }, []);
  /** Scroll lock — compensate for the scrollbar so the page never reflows. */
  useEffect(() => {
    if (!mounted) return;
    const { overflow, paddingRight } = document.body.style;
    const gutter = window.innerWidth - document.documentElement.clientWidth;
    document.body.style.overflow = "hidden";
    if (gutter > 0) document.body.style.paddingRight = `${gutter}px`;
    return () => {
      document.body.style.overflow = overflow;
      document.body.style.paddingRight = paddingRight;
    };
  }, [mounted]);

  useEffect(() => {
    if (!shown) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [shown, onClose]);

  const onScrimClick = useCallback(
    (event: React.MouseEvent<HTMLDivElement>) => {
      if (event.target === event.currentTarget) onClose();
    },
    [onClose]
  );

  if (!mounted) return null;

  return (
    <BottomSheetPortal>
      <div className={styles.fixed_1} role="dialog" aria-modal="true" aria-label="Your car">
        {/* Light veil over the aurora surface — the page itself fades out fully. */}
        <div
          aria-hidden
          className={cn(
            styles.absolute_18,
            shown ? styles.opacity_100_19 : styles.opacity_0_20
          )}
        />
        <div
          className={styles.absolute_2}
          onClick={onScrimClick}
        >
          <div
            className={cn(styles.relative_0,
              cn(ZOOM_TRANSITION, styles.willChangeZoom),
              styles.motionReduceNone,
              shown ? styles.zoomShown : styles.zoomHidden
            )}
          >
            <div className={styles.mb_5_3}>
              <h2 className={styles.text_20px__4}>
                Your car
              </h2>
              <p className={styles.mt_1_5}>
                Booking ID: {DEMO_BOOKING_ID}
              </p>
            </div>

            <div className={styles.flex_6}>
              {/* The living delivery date — the one number this purchase is about. */}
              <div className={cn(styles.flex_21, OVERLAY_GLASS_CARD_CLASS)}>
                <div className={styles.min_w_0_7}>
                  <p className={styles.text_xs_8}>
                    {delivered ? "Delivered on" : "Arriving"}
                  </p>
                  <p className={styles.text_xl_9}>
                    {deliveryDate}
                  </p>
                </div>
                <span
                  className={cn(
                    styles.shrink_0_22,
                    dateHolder === "you"
                      ? styles.bg_fff7e5__24
                      : styles.bg_e7f6ee__25
                  )}
                >
                  {getBookingStatusChipLabel(dateHolder, nowStep?.title, pathname)}
                </span>
              </div>

              <ManageBookingCarCard
                showVehicleIdentification={showVin}
                showVehicleRegistration={showReg}
              />
            </div>

            <section aria-labelledby="purchase-state-timeline-heading" className={styles.mt_8_10}>
              <h3
                id="purchase-state-timeline-heading"
                className={styles.mb_4_11}
              >
                Where we are
              </h3>
              <PlanList items={steps} variant="glass" appearance="progress" />
            </section>

            <div className={styles.mt_8_10}>
              <Suspense fallback={null}>
                <ManageBookingSections
                  onClose={onClose}
                  showVehicleIdentification={showVin}
                  showVehicleRegistration={showReg}
                  surface="overlay"
                  hideCarCard
                  beforeChange={
                    <section aria-labelledby="purchase-state-receipts-heading">
                      <h3
                        id="purchase-state-receipts-heading"
                        className={styles.mb_4_11}
                      >
                        Receipts and documents
                      </h3>
                      <div className={OVERLAY_GLASS_CARD_CLASS}>
                        {receipts.map((receipt, idx) => (
                          <button
                            key={receipt.title}
                            type="button"
                            onClick={() => onReceiptDownload(receipt)}
                            aria-label={`Download ${receipt.title}`}
                            className={cn(
                              styles.flex_26,
                              idx > 0 && styles.border_t_27
                            )}
                          >
                            <IconWell aria-hidden className={styles.receiptWell}>
                              <ReceiptGlyph icon={receipt.icon} />
                            </IconWell>
                            <span className={styles.min_w_0_13}>
                              <span className={styles.block_14}>
                                {receipt.title}
                              </span>
                              <span className={styles.mt_0_5_15}>
                                {receipt.meta}
                              </span>
                            </span>
                            <span className={styles.relative_16} aria-hidden>
                              <Image
                                src={downloadIcon}
                                alt=""
                                fill
                                className={styles.object_contain_17}
                                unoptimized
                                sizes="20px"
                              />
                            </span>
                          </button>
                        ))}
                      </div>
                    </section>
                  }
                />
              </Suspense>
            </div>
          </div>
        </div>
      </div>
    </BottomSheetPortal>
  );
}
