import { MtnMomoAdapter } from "../src/rails/mtn-momo/mtn-momo.adapter";

async function main() {
  const adapter = new MtnMomoAdapter();
  console.log("Rail available:", adapter.isAvailable());

  if (!adapter.isAvailable()) {
    console.log("Adapter not available - check .env has MTN_MOMO_SUBSCRIPTION_KEY, MTN_MOMO_API_USER, MTN_MOMO_API_KEY set.");
    return;
  }

  const result = await adapter.requestToPay({
    transactionId: "test-" + Date.now(),
    merchantId: "test-merchant",
    customerMsisdn: "46733123450",
    money: { amount: 100, currency: "USD" },
    note: "Faida Pay sandbox test",
    callbackReference: "test-callback-ref",
  });

  console.log("Result:", result);
}

main().catch((err) => {
  console.error("Error:", err.response ? err.response.data : err.message);
});
