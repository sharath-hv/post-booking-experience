import { StandardDeliveryConfirmScreen } from "@/components/organisms/concierge/StandardDeliveryConfirmScreen";
import { ModifyNoChargesGatedPage } from "@/components/organisms/kyc/ModifyNoChargesGatedPage";

/**
 * Express miss — confirm the same Creta on the standard timeline and price
 * before partner search.
 */
export default function StandardDeliveryConfirmPage() {
  return (
    <ModifyNoChargesGatedPage>
      <StandardDeliveryConfirmScreen />
    </ModifyNoChargesGatedPage>
  );
}
