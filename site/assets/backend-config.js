/* Fill in ONE or BOTH providers, then redeploy. Leave empty to run fully local (demo mode).
   These are PUBLIC client keys by design. Security comes from the rules in /backend. Never put a service-role or admin key here. */
window.OOAK_BACKEND = {
  auth: "supabase",              // which provider signs people in: "supabase" or "firebase"
  shared: true,                  // Supabase only: sellers' pieces are visible to every buyer (run backend/supabase-listings.sql)
  payUrl: "",                    // your gateway checkout page; buyers are sent here with ?order=&amount=&method= for unpaid orders
  hideDemo: true,                // set true at launch to hide the 23 built-in demo pieces
  supabase: { url: "https://hrhscamynscrkyfqalhd.supabase.co", anonKey: "sb_publishable_tKxisgo5edQH2XMMHwY-5Q_Qahq76O8" },                                   // Project Settings > API
  // Optional analytics. Loads only after a visitor taps Accept on the cookie banner. Fill ONE, then add the host to the CSP in .htaccess.
  analytics: { plausibleDomain: "", ga4: "" },                         // e.g. plausibleDomain: "oneofakindretro.com"  or  ga4: "G-XXXXXXX"
  firebase: { apiKey: "", authDomain: "", projectId: "", appId: "" }    // Project settings > Your apps > Web
};
