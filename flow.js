// Pure helpers shared by the app (browser) and the tests (node): no DOM here.

export const MONTHS = {
  en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
  hi: ['जनवरी', 'फ़रवरी', 'मार्च', 'अप्रैल', 'मई', 'जून', 'जुलाई', 'अगस्त', 'सितंबर', 'अक्टूबर', 'नवंबर', 'दिसंबर'],
};
// The icon beside each question in the new funnel (cells of /lp/img/night/icons.webp, see sky.css .ic).
export const ICON = { marriage_timing: 'rings', partner_feelings: 'hearts', married_life: 'home', career: 'job', money: 'coins', business: 'shop', family: 'family', health: 'health', studies: 'book', abroad: 'plane', peace: 'lotus' };
export const FIRST_YEAR = 1930;
export const pad2 = (n) => String(n).padStart(2, '0');

// Step form, screen 2: day / month / year selects → 'YYYY-MM-DD', or an error code.
export function dobFrom(d, m, y, today = new Date()) {
  if (!d || !m || !y) return { error: 'missing' };
  d = +d; m = +m; y = +y;
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== d) return { error: 'invalid' }; // e.g. 31 June
  const dob = `${y}-${pad2(m)}-${pad2(d)}`;
  if (y < FIRST_YEAR) return { error: 'invalid' };
  if (dob > today.toISOString().slice(0, 10)) return { error: 'future' };
  return { dob };
}

// Step form, screen 3: hour (1-12) / minute / am|pm → 'HH:MM' (24 h, what <input type=time> gives), or unknown → noon.
export function tobFrom(h, mi, ap, unknown = false) {
  if (unknown) return { tob: '12:00', tobUnknown: true };
  if (!h || mi === '' || mi == null || !['am', 'pm'].includes(ap)) return { error: 'missing' };
  h = +h; mi = +mi;
  if (h < 1 || h > 12 || mi < 0 || mi > 59) return { error: 'invalid' };
  const hh = ap === 'am' ? (h === 12 ? 0 : h) : (h === 12 ? 12 : h + 12);
  return { tob: `${pad2(hh)}:${pad2(mi)}` };
}
// The reverse, to prefill the selects from a saved profile.
export function tobParts(tob) {
  if (!/^\d{2}:\d{2}$/.test(tob || '')) return {};
  const hh = +tob.slice(0, 2), mi = +tob.slice(3);
  return { h: String(((hh + 11) % 12) + 1), mi: String(mi), ap: hh < 12 ? 'am' : 'pm' };
}

// The profile the step form submits: the same keys and values the one-page form puts in S.profile,
// plus tobUnknown only when the visitor said they do not know their time.
export function stepsProfile(base, f) {
  const p = { ...base, name: String(f.name || '').trim() };
  const d = dobFrom(f.d, f.m, f.y), t = tobFrom(f.h, f.mi, f.ap, f.tobUnknown);
  if (d.dob) p.dob = d.dob;
  if (t.tob) p.tob = t.tob;
  if (t.tobUnknown) p.tobUnknown = true; else delete p.tobUnknown;
  return p;
}

// Razorpay Checkout options: UPI shown as the first block, every other method still available below it.
export function razorpayDisplay(lang = 'en') {
  return {
    display: {
      blocks: { upi: { name: lang === 'hi' ? 'UPI से भुगतान (सबसे तेज़)' : 'Pay by UPI (fastest)', instruments: [{ method: 'upi' }] } },
      sequence: ['block.upi'],
      preferences: { show_default_blocks: true },
    },
  };
}
