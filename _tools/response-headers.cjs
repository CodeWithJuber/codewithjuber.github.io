// Render a single Cloudflare rule. No credentials, network calls or changes to the zone.
const fs = require("node:fs");
const pages = require("../routes.js");
const html = fs.readFileSync(require.resolve("../index.html"), "utf8");
const policy = html.match(/http-equiv="Content-Security-Policy" content="([^"]+)"/)?.[1];
if (!policy || policy.includes("frame-ancestors")) throw new Error("Check the HTML security policy");

// Other sites (including /forgekit/ and /hikmah-design-os/) have their own resource policies.
const paths = Object.keys(pages).flatMap(id => {
  const path = id === "top" ? "/" : "/" + id + "/";
  return [path, path + "index.html"];
});
const values = {
  "Content-Security-Policy": policy + "; frame-ancestors 'none'",
  "Strict-Transport-Security": "max-age=86400",
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Cache-Control": "public, max-age=60, must-revalidate"
};
const rule = {
  description: "JuberOS portfolio HTML response headers",
  action: "rewrite",
  expression: '(http.host eq "jubershaikh.com" and ssl and http.request.uri.path in {' +
    paths.map(path => JSON.stringify(path)).join(" ") + '})',
  action_parameters: {
    headers: Object.fromEntries(Object.entries(values).map(([name, value]) => [name, {operation:"set", value}]))
  },
  enabled: true
};
if (require.main === module) console.log(JSON.stringify(rule, null, 2));
module.exports = rule;
