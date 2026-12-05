// src/pages/Checkout.tsx
import React from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { CheckoutHeader } from "../events/checkout/CheckoutHeader";
import { CheckoutEventCard } from "../events/checkout/CheckoutEventCard";
import { PaymentCard } from "../events/checkout/PaymentCard";
import { FreeBookingCard } from "../events/checkout/FreeBookingCard";
import { OrderSummary } from "../events/checkout/OrderSummary";
import { ConfirmingBooking, NoSeatsSelected } from "../events/checkout/CheckoutStatusScreens";
import { useCheckoutPayment } from "../events/checkout/useCheckoutPayment";
import { hasSelectedSeats, type CheckoutState } from "../events/checkout/types";

const SERVICE_FEE = 0;

const Checkout: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const state = location.state as CheckoutState | undefined;
  const { clientSecret, isLoading, error, notice, activeStep, isConfirming, holdCountdown, handlePaymentSuccess, confirmFreeBooking } =
    useCheckoutPayment(state);

  // Leaving checkout unmounts this page, which releases the held seats.
  const goBack = () => navigate(-1);

  if (!hasSelectedSeats(state)) return <NoSeatsSelected onBack={goBack} />;
  if (isConfirming) return <ConfirmingBooking />;

  const { event, selectedSeats, totalPrice } = state;
  const finalTotal = totalPrice + SERVICE_FEE;

  return (
    <div className="min-h-dvh w-full bg-background">
      <div className="mx-auto max-w-6xl p-4 md:p-8">
        <CheckoutHeader
          eventTitle={event.eventTitle}
          activeStep={activeStep}
          holdSecondsLeft={holdCountdown.secondsLeft}
          holdDisplay={holdCountdown.display}
          onBack={goBack}
        />

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="col-span-1 space-y-6 lg:col-span-2">
            <CheckoutEventCard event={event} />
            {finalTotal === 0 ? (
              <FreeBookingCard error={error} notice={notice} onConfirm={() => void confirmFreeBooking()} />
            ) : (
              <PaymentCard
                isLoading={isLoading}
                error={error}
                notice={notice}
                clientSecret={clientSecret}
                total={finalTotal}
                onSuccess={handlePaymentSuccess}
              />
            )}
          </div>

          <div className="col-span-1">
            <OrderSummary seats={selectedSeats} subtotal={totalPrice} serviceFee={SERVICE_FEE} total={finalTotal} />
          </div>
        </div>
      </div>
    </div>
  );
};

export default Checkout;
