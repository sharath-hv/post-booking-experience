import { Suspense } from "react";

import { CarDeliveryDeliveredScreen } from "@/components/organisms/payment/CarDeliveryDeliveredScreen";

/** After the locked pickup slot — the car has been collected. */
export default function CarDeliveryDeliveredPage() {
  return (
    <Suspense fallback={null}>
      <CarDeliveryDeliveredScreen />
    </Suspense>
  );
}
