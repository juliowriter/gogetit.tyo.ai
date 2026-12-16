export {};
// Update the WhatsApp sender profile (Twilio Senders API v2): logo, about, description, website, display name.
// A display-name change goes to Meta for review; messages keep working meanwhile.
// Usage: npx tsx --env-file=.env scripts/wa/update-profile.ts [--dry]
const sid = process.env.TWILIO_ACCOUNT_SID!, token = process.env.TWILIO_AUTH_TOKEN!;
const from = (process.env.TWILIO_WA_FROM || "").replace(/^whatsapp:/, "");
const auth = "Basic " + Buffer.from(`${sid}:${token}`).toString("base64");
const LOGO = process.env.WA_LOGO_URL || "https://dev-gogetit.tyo.ai/wa-logo.png";

async function main() {
  const list = await (await fetch("https://messaging.twilio.com/v2/Channels/Senders?Channel=whatsapp&PageSize=50", { headers: { Authorization: auth } })).json();
  const sender = list.senders?.find((s: { sender_id: string }) => s.sender_id === `whatsapp:${from}`);
  if (!sender) throw new Error(`sender ${from} not found`);
  const profile = {
    name: "GoGetIt",
    about: "Your 2027 coach: one small step a day.",
    description: "GoGetIt turns your 2027 goals into a realistic plan and sends you one small step a day. Reply here to check in with your coach.",
    logo_url: LOGO,
    websites: [{ label: "Website", website: "https://gogetit.tyo.ai" }],
    vertical: "Education",
  };
  console.log("sender", sender.sid, sender.sender_id, "current name:", sender.profile?.name);
  if (process.argv.includes("--dry")) { console.log(JSON.stringify({ profile }, null, 2)); return; }
  const r = await fetch(`https://messaging.twilio.com/v2/Channels/Senders/${sender.sid}`, {
    method: "POST", headers: { Authorization: auth, "Content-Type": "application/json" }, body: JSON.stringify({ profile }),
  });
  const body = await r.json();
  console.log(r.status, JSON.stringify({ status: body.status, profile: body.profile, properties: body.properties, message: body.message, code: body.code }, null, 2));
}
main().catch((e) => { console.error(e); process.exit(1); });
