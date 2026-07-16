import { transactionRepository } from "../src/db/repositories/transaction.repository";
import { pool } from "../src/db/client";

async function main() {
  const id = "11111111-1111-1111-1111-111111111111";

  const created = await transactionRepository.create({
    id,
    merchantId: "test-merchant",
    customerMsisdn: "211920123456",
    money: { amount: 250, currency: "SSP" },
    rail: "mtn_momo",
    status: "pending",
  });
  console.log("Created:", created);

  const updated = await transactionRepository.updateStatus(id, {
    status: "settled",
    railReference: "mtn-ref-abc123",
  });
  console.log("Updated:", updated);

  const fetched = await transactionRepository.findById(id);
  console.log("Fetched:", fetched);

  await pool.end();
}

main().catch((err) => {
  console.error("Error:", err);
  process.exit(1);
});
