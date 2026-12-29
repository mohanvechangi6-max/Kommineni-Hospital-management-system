import { fetchCheckout, verifyPayment, type AppointmentDto, type CheckoutDto } from '../../services/api';

const SCRIPT = 'https://checkout.razorpay.com/v1/checkout.js';

function loadRazorpay(): Promise<void> {
  if ('Razorpay' in window) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = SCRIPT;
    script.onload = () => resolve();
    script.onerror = () => {
      script.remove();
      reject(new Error('Razorpay could not be loaded'));
    };
    document.head.append(script);
  });
}

/**
 * Opens Razorpay for a held appointment. Resolves with the appointment only after our server has
 * verified the payment, or with null when the patient closes the window.
 */
export async function payOnline(appointment: AppointmentDto, known?: CheckoutDto | null): Promise<AppointmentDto | null> {
  const [checkout] = await Promise.all([known ?? fetchCheckout(appointment._id), loadRazorpay()]);
  return new Promise((resolve, reject) => {
    const razorpay = new (window as any).Razorpay({
      key: checkout.keyId,
      order_id: checkout.orderId,
      amount: checkout.amountPaise,
      currency: checkout.currency,
      name: 'Kommineni Super Speciality Hospital',
      description: appointment.referenceId,
      prefill: {
        name: appointment.patient.fullName,
        contact: appointment.patient.phone,
        email: appointment.patient.email ?? undefined,
      },
      theme: { color: '#0F766E' },
      handler: (proof: unknown) => verifyPayment(appointment._id, proof).then(resolve, reject),
      modal: { ondismiss: () => resolve(null) },
    });
    razorpay.open();
  });
}
