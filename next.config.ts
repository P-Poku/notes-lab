import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV === "development";

// Supabase is the only origin the browser talks to besides the app itself:
// https for the REST and Auth APIs, wss for Realtime.
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseOrigins = supabaseUrl
  ? (() => {
      const { host } = new URL(supabaseUrl);
      return ` https://${host} wss://${host}`;
    })()
  : "";

// No nonces: cacheComponents prerenders static shells, which cannot carry a
// per-request nonce. See node_modules/next/dist/docs/app/guides/content-security-policy.md.
// upgrade-insecure-requests is left out in development: Safari would upgrade
// http://localhost to https and break next dev.
const cspHeader = `
    default-src 'self';
    script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""};
    style-src 'self' 'unsafe-inline';
    img-src 'self' blob: data:;
    font-src 'self';
    connect-src 'self'${supabaseOrigins};
    object-src 'none';
    base-uri 'self';
    form-action 'self';
    frame-ancestors 'none';
    ${isDev ? "" : "upgrade-insecure-requests;"}
`;

const nextConfig: NextConfig = {
  cacheComponents: true,
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          // Enforced. The Vercel Toolbar's domains are left out on purpose
          // (see AGENTS.md, Security headers).
          {
            key: "Content-Security-Policy",
            value: cspHeader.replace(/\s{2,}/g, " ").trim(),
          },
        ],
      },
    ];
  },
};

export default nextConfig;
