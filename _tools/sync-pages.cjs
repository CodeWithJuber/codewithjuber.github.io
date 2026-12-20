const fs = require("node:fs");
const pages = require("../routes.js");
const paths = ["/", "/hikmah-design-os/"];
fs.mkdirSync("_views", {recursive:true});
for (const [id, [title, description]] of Object.entries(pages)) {
  if (id === "top") continue;
  const permalink = "/" + id + "/";
  const personal = /^files\/(notes|trash|drawings|favorites|recent)$/.test(id);
  const front = ["---", "layout: window", "permalink: " + permalink, "title: " + JSON.stringify(title), "description: " + JSON.stringify(description)];
  if (personal) front.push("noindex: true");
  front.push("---", "");
  fs.writeFileSync("_views/" + id.replaceAll("/", "-") + ".html", front.join("\n"));
  if (!personal) paths.push(permalink);
}
fs.writeFileSync("sitemap.xml", [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
  ...paths.map(path => "  <url><loc>https://jubershaikh.com" + path + "</loc></url>"), "</urlset>", ""
].join("\n"));
