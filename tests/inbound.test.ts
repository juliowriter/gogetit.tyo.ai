import { describe, expect, it } from "vitest";
import { isGreeting, parseCheckIn, parseKeyword } from "@/server/messaging/inbound";
import { twilioSignatureValid } from "@/server/messaging/twilio-signature";
import { createHmac } from "node:crypto";

describe("inbound parsing", () => {
  it("check-ins en/pt", () => {
    expect(parseCheckIn("Done!")).toBe("done");
    expect(parseCheckIn("feito")).toBe("done");
    expect(parseCheckIn("1")).toBe("done");
    expect(parseCheckIn("em parte")).toBe("partial");
    expect(parseCheckIn("Hoje não")).toBe("skipped");
    expect(parseCheckIn("not today")).toBe("skipped");
    expect(parseCheckIn("", "partial")).toBe("partial");
    expect(parseCheckIn("I need help with my resume")).toBeNull();
  });
  it("keywords", () => {
    expect(parseKeyword("STOP")).toBe("stop");
    expect(parseKeyword("Parar")).toBe("stop");
    expect(parseKeyword("voltar")).toBe("start");
    expect(parseKeyword("stop sending me jobs please")).toBeNull();
  });
  it("twilio signature", () => {
    const url = "https://x.test/api/webhooks/twilio";
    const params = { Body: "hi", From: "whatsapp:+1555" };
    const sig = createHmac("sha1", "tok").update(url + "Bodyhi" + "Fromwhatsapp:+1555").digest("base64");
    expect(twilioSignatureValid("tok", url, params, sig)).toBe(true);
    expect(twilioSignatureValid("tok", url, { ...params, Body: "x" }, sig)).toBe(false);
  });
});

describe("coach hello", () => {
  it("recognizes the prefilled hello and plain greetings, not check-ins", async () => {
    expect(isGreeting("Hi coach! I'm ready for my 2027 👋")).toBe(true);
    expect(isGreeting("Oi, coach! Estou pronto(a) para o meu 2027 👋")).toBe(true);
    expect(isGreeting("bom dia")).toBe(true);
    expect(isGreeting("1")).toBe(false);
    expect(isGreeting("the kids were sick")).toBe(false);
  });
});
