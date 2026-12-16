import { describe, expect, it } from "vitest";
import { legacyStatus, parseLegacyTransaction } from "@/server/payments/pagbank-link";

const XML = `<?xml version="1.0" encoding="ISO-8859-1"?><transaction><date>2026-12-07T10:00:00.000-03:00</date>
<code>9E884542-81B3-4419-9A75-BCC6FB495EF1</code><reference></reference><type>1</type><status>3</status>
<grossAmount>249.00</grossAmount><installmentCount>12</installmentCount>
<sender><name>Ana Souza</name><email>Ana.Souza@Example.com</email><phone><areaCode>11</areaCode><number>955550143</number></phone></sender></transaction>`;

describe("pagbank payment link notifications", () => {
  it("parses a classic transaction", () => {
    expect(parseLegacyTransaction(XML)).toEqual({
      code: "9E884542-81B3-4419-9A75-BCC6FB495EF1", status: "paid", reference: "", email: "ana.souza@example.com",
      name: "Ana Souza", phone: "+5511955550143", amountCents: 24900, installments: 12,
    });
  });
  it("maps statuses", () => {
    expect(legacyStatus("3")).toBe("paid");
    expect(legacyStatus("4")).toBe("paid");
    expect(legacyStatus("6")).toBe("refunded");
    expect(legacyStatus("7")).toBe("canceled");
    expect(legacyStatus("1")).toBe("pending");
  });
  it("rejects junk", () => expect(parseLegacyTransaction("<html>nope</html>")).toBeNull());
});
