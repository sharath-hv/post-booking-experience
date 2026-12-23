"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";

import { CarSummaryCardLite } from "@/components/organisms/artifacts";
import { ConciergeTurnShell } from "@/components/organisms/ConciergeTurnShell";
import {
  BOOKING_CAR_COLOR,
  BOOKING_CAR_TITLE,
  BOOKING_CAR_VARIANT,
} from "@/constants/booking-car-card-content";
import { CAR_SOURCE_DETAIL, CAR_SOURCE_NAME } from "@/constants/dealer-attribution-content";
import {
  DEMO_VEHICLE_CHASSIS_NO,
  DEMO_VEHICLE_ENGINE_NO,
  DEMO_VEHICLE_REGISTRATION_NO,
} from "@/constants/demo-vehicle-identification";
import { isTemporaryRegistration } from "@/helpers/journey-stage";
import {
  pickupSlotArrivalShort,
  readLockedPickupSlot,
  type LockedPickupSlot,
} from "@/helpers/pickup-slot";

/** KA05MJ4821 → KA 05 MJ 4821, so the issued number reads as a plate. */
function formatRegistrationNo(value: string): string {
  const match = value.match(/^([A-Z]{2})(\d{2})([A-Z]{1,3})(\d{4})$/i);
  if (match == null) return value;
  return `${match[1]} ${match[2]} ${match[3]} ${match[4]}`.toUpperCase();
}

/**
 * After the pickup slot — the Creta has been delivered.
 * Demo time-skip from the locked schedule turn. Start over lives here.
 */
export function CarDeliveryDeliveredScreen() {
  const searchParams = useSearchParams();
  const temporaryRegistration = isTemporaryRegistration(searchParams);
  const [slot, setSlot] = useState<LockedPickupSlot | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setSlot(readLockedPickupSlot());
    setReady(true);
  }, []);

  if (!ready) return null;

  const deliveredOn =
    slot != null ? `Delivered on ${slot.day}` : "Delivered";
  const closing = "It's been a pleasure. Enjoy every kilometre.";

  return (
    <ConciergeTurnShell
      says={
        temporaryRegistration
          ? [
              "Your Creta is delivered, Sharath.",
              `${deliveredOn}. Your final registration number is still due within a month, and the dealership will share it with you. ${closing}`,
            ]
          : ["Your Creta is delivered, Sharath.", `${deliveredOn}. ${closing}`]
      }
      artifact={
        <CarSummaryCardLite
          title={BOOKING_CAR_TITLE}
          variant={BOOKING_CAR_VARIANT}
          colour={BOOKING_CAR_COLOR}
          deliveryLine={deliveredOn}
          dealerName={CAR_SOURCE_NAME}
          dealerDetail={CAR_SOURCE_DETAIL}
          engineNo={DEMO_VEHICLE_ENGINE_NO}
          chassisNo={DEMO_VEHICLE_CHASSIS_NO}
          registrationNo={
            temporaryRegistration ? undefined : formatRegistrationNo(DEMO_VEHICLE_REGISTRATION_NO)
          }
        />
      }
      dateLabel="Delivered on"
      arrivalDate={slot != null ? pickupSlotArrivalShort(slot.day) : undefined}
      timeSkip={{ label: "Start over", href: "/quote" }}
    />
  );
}
