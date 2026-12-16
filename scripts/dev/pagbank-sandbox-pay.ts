/**
 * Dev only: pay one of our pending PagBank orders in the SANDBOX via the Orders API with a test card,
 * so PagBank sends a real signed webhook. Usage: npx tsx --env-file=.env scripts/dev/pagbank-sandbox-pay.ts <orderId> [card]
 */
export {};
async function main() {
  if (process.env.PAGBANK_ENV === "production") throw new Error("sandbox only");
  const [orderId, card = "4539620659922097"] = process.argv.slice(2);
  const body = {
    reference_id: orderId,
    customer: { name: "Jose da Silva", email: "comprador.teste@example.com", tax_id: "12345678909", phones: [{ country: "55", area: "11", number: "955550143", type: "MOBILE" }] },
    items: [{ reference_id: "plan2027", name: "Plano 2027: ano completo", quantity: 1, unit_amount: 24900 }],
    notification_urls: [`${process.env.APP_URL}/api/webhooks/pagbank`],
    charges: [{ reference_id: orderId, description: "Plano 2027", amount: { value: 24900, currency: "BRL" },
      payment_method: { type: "CREDIT_CARD", installments: 1, capture: true, soft_descriptor: "PLANO2027",
        card: { number: card, exp_month: "12", exp_year: "2030", security_code: "123", holder: { name: "Jose da Silva", tax_id: "12345678909" } } } }],
  };
  const res = await fetch("https://sandbox.api.pagseguro.com/orders", { method: "POST", headers: { authorization: `Bearer ${(process.env.PAGBANK_TOKEN || "").trim()}`, "content-type": "application/json" }, body: JSON.stringify(body) });
  const j = await res.json();
  if (process.env.PAGBANK_LOG_DIR) {
    const { appendFile } = await import("node:fs/promises");
    await appendFile(`${process.env.PAGBANK_LOG_DIR}/pagbank-${new Date().toISOString().slice(0, 10)}.jsonl`, JSON.stringify({ at: new Date().toISOString(), method: "POST", url: "https://sandbox.api.pagseguro.com/orders", request: { ...body, charges: body.charges.map((c) => ({ ...c, payment_method: { ...c.payment_method, card: { ...c.payment_method.card, number: c.payment_method.card.number.replace(/^(\d{6})\d+(\d{4})$/, "$1******$2"), security_code: "***" } } })) }, status: res.status, response: j }) + "\n");
  }
  console.log(res.status, j.id, (j.charges || []).map((c: { status: string }) => c.status), JSON.stringify(j.error_messages || ""));
  process.exit(0);
}
main();
