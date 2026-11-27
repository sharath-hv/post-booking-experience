import { Suspense } from "react";

import { CarDeliveryRescheduleScreen } from "@/components/organisms/payment/CarDeliveryScheduleScreen";

/** Change a locked pickup slot — current day and window, then a new choice. */
export default function CarDeliveryReschedulePage() {
  return (
    <Suspense fallback={null}>
      <CarDeliveryRescheduleScreen />
    </Suspense>
  );
}
