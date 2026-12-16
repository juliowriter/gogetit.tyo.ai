// Dev: write (or show) the future-self letter for a user id. Usage: npx tsx --env-file=.env scripts/dev/letter-try.ts <userId>
import { ensureFutureLetter } from "@/server/letter";
ensureFutureLetter(Number(process.argv[2])).then((l) => { console.log(l); process.exit(0); });
