"use client";

import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";

import locationIcon from "@/assets/Location.svg";
import numberPlateInd from "@/assets/Number plate IND.png";
import { IconWell } from "@/components/atoms/icon/IconWell";
import { CarSummaryCardLite } from "@/components/organisms/artifacts";
import { ConciergeTurnShell } from "@/components/organisms/ConciergeTurnShell";
import {
  BOOKING_CAR_COLOR,
  BOOKING_CAR_TITLE,
  BOOKING_CAR_VARIANT,
} from "@/constants/booking-car-card-content";
import {
  DEMO_VEHICLE_CHASSIS_NO,
  DEMO_VEHICLE_ENGINE_NO,
  DEMO_VEHICLE_REGISTRATION_NO,
} from "@/constants/demo-vehicle-identification";
import { PartnerGarageCard } from "@/components/organisms/payment/PartnerGarageCard";
import { OVERLAY_GLASS_CARD_CLASS } from "@/helpers/overlay-glass-card";
import { ConfettiBurst } from "@/components/atoms/ConfettiBurst";
import { CAR_SOURCE_DETAIL, CAR_SOURCE_NAME, NAMED_DEALER_DETAIL, NAMED_DEALER_NAME } from "@/constants/dealer-attribution-content";
import {
  DEFAULT_EXPERIENCE_FLOW,
  readExperienceFlow,
  type ExperienceFlow,
} from "@/helpers/experience-flow";
import { JOURNEY_PATHS } from "@/helpers/journey-routes";
import {
  TEMPORARY_REGISTRATION_QUERY,
  TEMPORARY_REGISTRATION_VALUE,
  isTemporaryRegistration,
} from "@/helpers/journey-stage";
import {
  clearLockedPickupDeliveryLine,
  formatPickupDeliveryLine,
  pickupSlotArrivalShort,
  readLockedPickupSlot,
  writeLockedPickupDeliveryLine,
  type LockedPickupSlot,
} from "@/helpers/pickup-slot";
import { cn } from "@/utils/utils";
import styles from "./CarDeliveryScheduleScreen.module.scss";

/** Candidate pickup days inside the promised window (flow-aware). */
const EXPRESS_DAYS = ["Sat 7 Jun", "Sun 8 Jun", "Mon 9 Jun", "Tue 10 Jun"] as const;
const STANDARD_DAYS = ["Thu 22 Oct", "Fri 23 Oct", "Sat 24 Oct", "Sun 25 Oct"] as const;

type PickupWindow = {
  /** Shown in the picker only — omitted from card / locked copy. */
  label: string;
  timeRange: string;
};

const WINDOWS: readonly PickupWindow[] = [
  { label: "Morning", timeRange: "9:00 AM – 12:00 PM" },
  { label: "Afternoon", timeRange: "12:00 PM – 4:00 PM" },
  { label: "Evening", timeRange: "4:00 PM – 8:00 PM" },
];

/** KA05MJ4821 → KA 05 MJ 4821, so the issued number reads as a plate. */
function formatRegistrationNo(value: string): string {
  const match = value.match(/^([A-Z]{2})(\d{2})([A-Z]{1,3})(\d{4})$/i);
  if (match == null) return value;
  return `${match[1]} ${match[2]} ${match[3]} ${match[4]}`.toUpperCase();
}

function RegistrationNumber({ value }: { value: string }) {
  const plate = formatRegistrationNo(value);
  return (
    <div
      className={cn(styles.registrationPlate, OVERLAY_GLASS_CARD_CLASS)}
      aria-label={`Registration number ${plate}`}
    >
      <Image
        src={numberPlateInd}
        alt=""
        width={144}
        height={144}
        className={styles.registrationInd}
        unoptimized
      />
      <p className={styles.registrationNo}>{plate}</p>
    </div>
  );
}

/** Day picker — stacked day / date cards in a grid row. */
function DayChips({
  options,
  selected,
  onSelect,
}: {
  options: readonly string[];
  selected: string | null;
  onSelect: (value: string) => void;
}) {
  return (
    <div className={styles.section}>
      <p className={styles.sectionLabel}>Pick a day</p>
      <div className={cn(styles.dayGrid, options.length === 4 ? styles.dayGrid4 : styles.dayGrid5)}>
        {options.map((option) => {
          const [dayName, dateNum] = option.split(" ");
          const isSelected = option === selected;
          return (
            <button
              key={option}
              type="button"
              aria-pressed={isSelected}
              onClick={() => onSelect(option)}
              className={cn(styles.dayChip, isSelected ? styles.chipSelected : styles.chipIdle)}
            >
              <span className={styles.dayName}>{dayName}</span>
              <span className={styles.dayDate}>{dateNum}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** Window picker — full-width rows with label on the left, time range on the right. */
function WindowChips({
  options,
  selected,
  onSelect,
}: {
  options: readonly PickupWindow[];
  selected: string | null;
  onSelect: (timeRange: string) => void;
}) {
  return (
    <div className={styles.section}>
      <p className={styles.sectionLabel}>Pick a window</p>
      <div className={styles.windowList}>
        {options.map((option) => {
          const isSelected = option.timeRange === selected;
          return (
            <button
              key={option.timeRange}
              type="button"
              aria-pressed={isSelected}
              onClick={() => onSelect(option.timeRange)}
              className={cn(styles.windowRow, isSelected ? styles.chipSelected : styles.chipIdle)}
            >
              <span className={styles.windowLabel}>{option.label}</span>
              <span className={styles.windowTime}>{option.timeRange}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/**
 * The climax turn — Shivi asks for the pickup slot right here (inline picker,
 * no detour), then locks it in with confetti. Final turn of the demo journey.
 */
function hrefWithSearch(path: string, searchParams: { toString(): string }) {
  const qs = searchParams.toString();
  return qs ? `${path}?${qs}` : path;
}

/** Same pickup page, with or without the issued registration number. */
function hrefForRegistration(
  searchParams: { toString(): string },
  temporary: boolean,
) {
  const next = new URLSearchParams(searchParams.toString());
  if (temporary) next.set(TEMPORARY_REGISTRATION_QUERY, TEMPORARY_REGISTRATION_VALUE);
  else next.delete(TEMPORARY_REGISTRATION_QUERY);
  return hrefWithSearch(JOURNEY_PATHS.delivery.schedule, next);
}

export function CarDeliveryScheduleScreen() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [flow, setFlow] = useState<ExperienceFlow>(DEFAULT_EXPERIENCE_FLOW);
  const [day, setDay] = useState<string | null>(EXPRESS_DAYS[0]);
  const [windowSlot, setWindowSlot] = useState<string | null>(null);
  const [scheduled, setScheduled] = useState(false);
  const [celebrate, setCelebrate] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const nextFlow = readExperienceFlow();
    setFlow(nextFlow);
    const nextDays = nextFlow === "standard" ? STANDARD_DAYS : EXPRESS_DAYS;
    const slot = readLockedPickupSlot();
    if (slot != null && nextDays.some((option) => option === slot.day)) {
      setDay(slot.day);
      setWindowSlot(slot.timeRange);
      setScheduled(true);
    } else {
      // Picker, not a locked slot — drop a leftover line so the menu keeps the delivery ETA.
      clearLockedPickupDeliveryLine();
      setDay((current) =>
        current != null && nextDays.some((option) => option === current) ? current : nextDays[0]
      );
    }
    setReady(true);
  }, []);

  const days = flow === "standard" ? STANDARD_DAYS : EXPRESS_DAYS;
  const temporaryRegistration = isTemporaryRegistration(searchParams);

  const pickupLine = useMemo(
    () => (day != null && windowSlot != null ? formatPickupDeliveryLine(day, windowSlot) : null),
    [day, windowSlot],
  );

  const replies = useMemo(
    () => [
      {
        label: "Lock my pickup slot",
        onClick: () => {
          if (pickupLine != null) {
            writeLockedPickupDeliveryLine(pickupLine);
          }
          setCelebrate(true);
          setScheduled(true);
        },
        disabled: day == null || windowSlot == null,
        echo: null,
      },
    ],
    [day, windowSlot, pickupLine]
  );

  // Same-URL two-beat turn — don't skip the day/window picker via history.
  const onBackFromLocked = useCallback(() => {
    clearLockedPickupDeliveryLine();
    setCelebrate(false);
    setScheduled(false);
  }, []);

  if (!ready) return null;

  if (scheduled && day && windowSlot && pickupLine) {
    return (
      <>
        {celebrate ? <ConfettiBurst /> : null}
        <ConciergeTurnShell
        key="schedule-locked"
        says={[
          `Locked: ${day}, ${windowSlot}.`,
          "Your Creta will be ready at the dealership. I'll send the bay details the day before.",
        ]}
        artifact={
          <div className={styles.artifactStack}>
            <PartnerGarageCard
              name={NAMED_DEALER_NAME}
              detail={NAMED_DEALER_DETAIL}
              variant="glass"
            />
            <div className={styles.carBlock}>
              <CarSummaryCardLite
                title={BOOKING_CAR_TITLE}
                variant={BOOKING_CAR_VARIANT}
                colour={BOOKING_CAR_COLOR}
                deliveryLine={pickupLine}
                dealerName={CAR_SOURCE_NAME}
                dealerDetail={CAR_SOURCE_DETAIL}
                engineNo={DEMO_VEHICLE_ENGINE_NO}
                chassisNo={DEMO_VEHICLE_CHASSIS_NO}
              />
              <button
                type="button"
                className={styles.reschedule}
                onClick={() =>
                  router.push(hrefWithSearch(JOURNEY_PATHS.delivery.scheduleReschedule, searchParams))
                }
              >
                <span className={styles.reschedulePrompt}>Need a different slot?</span>
                <span className={styles.rescheduleAction}>Reschedule</span>
              </button>
            </div>
          </div>
        }
        timeSkip={{
          label: "Car delivered",
          href: hrefWithSearch(JOURNEY_PATHS.delivery.delivered, searchParams),
        }}
        arrivalDate={pickupSlotArrivalShort(day)}
        onBack={onBackFromLocked}
      />
      </>
    );
  }

  return (
    <ConciergeTurnShell
      key="schedule-picker"
      says={
        temporaryRegistration
          ? [
              "Your Creta is ready, Sharath.",
              `The RTO has issued a temporary registration. Your final number will be ready within a month, and ${NAMED_DEALER_NAME} will share it with you.`,
              "Come collect it — pick a day and a window, and I'll have it waiting.",
            ]
          : [
              "Your Creta is ready, Sharath.",
              "Registered, insured, and ready to roll. Come collect it — pick a day and a window, and I'll have it waiting.",
            ]
      }
      replies={replies}
      callLabel="Have a question?"
      altTimeSkip={
        temporaryRegistration
          ? { label: "Number issued", href: hrefForRegistration(searchParams, false) }
          : { label: "Temporary number", href: hrefForRegistration(searchParams, true) }
      }
    >
      <div className={styles.pickerStack}>
        {temporaryRegistration ? null : (
          <RegistrationNumber value={DEMO_VEHICLE_REGISTRATION_NO} />
        )}
        <div className={cn(styles.card, OVERLAY_GLASS_CARD_CLASS)}>
          <div className={styles.locationPanel}>
            <IconWell aria-hidden>
              <Image
                src={locationIcon}
                alt=""
                width={20}
                height={20}
                className={styles.locationIcon}
                unoptimized
              />
            </IconWell>
            <div className={styles.locationCopy}>
              <p className={styles.locationName}>{NAMED_DEALER_NAME}</p>
              <p className={styles.locationDetail}>{NAMED_DEALER_DETAIL}</p>
            </div>
          </div>
          <hr className={styles.locationSeparator} />

          <div className={styles.body}>
            <DayChips options={days} selected={day} onSelect={setDay} />
            <WindowChips options={WINDOWS} selected={windowSlot} onSelect={setWindowSlot} />
          </div>
        </div>
      </div>
    </ConciergeTurnShell>
  );
}

/**
 * Change a locked pickup. Same dealer card and day/window picker as scheduling,
 * with the booked slot called out and Shivi speaking to the change.
 */
export function CarDeliveryRescheduleScreen() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const query = searchParams.toString();
  const [flow, setFlow] = useState<ExperienceFlow>(DEFAULT_EXPERIENCE_FLOW);
  const [current, setCurrent] = useState<LockedPickupSlot | null>(null);
  const [day, setDay] = useState<string | null>(null);
  const [windowSlot, setWindowSlot] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const nextFlow = readExperienceFlow();
    setFlow(nextFlow);
    const slot = readLockedPickupSlot();
    const nextDays = nextFlow === "standard" ? STANDARD_DAYS : EXPRESS_DAYS;
    const params = new URLSearchParams(query);
    if (slot == null || !nextDays.some((option) => option === slot.day)) {
      router.replace(hrefWithSearch(JOURNEY_PATHS.delivery.schedule, params));
      return;
    }
    setCurrent(slot);
    setDay(slot.day);
    setWindowSlot(slot.timeRange);
    setReady(true);
  }, [router, query]);

  const days = flow === "standard" ? STANDARD_DAYS : EXPRESS_DAYS;

  const onUpdate = useCallback(() => {
    if (day == null || windowSlot == null) return;
    writeLockedPickupDeliveryLine(formatPickupDeliveryLine(day, windowSlot));
    router.push(hrefWithSearch(JOURNEY_PATHS.delivery.schedule, new URLSearchParams(query)));
  }, [day, windowSlot, router, query]);

  const replies = useMemo(
    () => [
      {
        label: "Update my pickup slot",
        onClick: onUpdate,
        disabled: day == null || windowSlot == null,
        echo: null,
      },
    ],
    [day, windowSlot, onUpdate],
  );

  if (!ready || current == null) return null;

  return (
    <ConciergeTurnShell
      arrivalDate={pickupSlotArrivalShort(current.day)}
      says={[
        "Let's move your pickup, Sharath.",
        `You're currently set for ${current.day}, ${current.timeRange}. Pick another day and window, and I'll update the dealership.`,
      ]}
      replies={replies}
      callLabel="Have a question?"
    >
      <div className={cn(styles.card, OVERLAY_GLASS_CARD_CLASS)}>
        <div className={styles.locationPanel}>
          <IconWell aria-hidden>
            <Image
              src={locationIcon}
              alt=""
              width={20}
              height={20}
              className={styles.locationIcon}
              unoptimized
            />
          </IconWell>
          <div className={styles.locationCopy}>
            <p className={styles.locationName}>{NAMED_DEALER_NAME}</p>
            <p className={styles.locationDetail}>{NAMED_DEALER_DETAIL}</p>
          </div>
        </div>
        <hr className={styles.locationSeparator} />

        <div className={styles.body}>
          <div className={styles.section}>
            <p className={styles.sectionLabel}>Current slot</p>
            <p className={styles.currentSlotValue}>
              {current.day}, {current.timeRange}
            </p>
          </div>
          <DayChips options={days} selected={day} onSelect={setDay} />
          <WindowChips options={WINDOWS} selected={windowSlot} onSelect={setWindowSlot} />
        </div>
      </div>
    </ConciergeTurnShell>
  );
}
