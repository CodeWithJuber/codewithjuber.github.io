const fs = require("node:fs");
const { createHash } = require("node:crypto");
const pages = require("../routes.js");
const paths = ["/", "/hikmah-design-os/"];
fs.mkdirSync("_views", {recursive:true});
// Preserve plain-file playback. Pages loads one stylesheet and the desktop
// script first. The third bundle is only needed for demos and tools.
const assets = fs.readFileSync("index.html", "utf8").split("<!-- shell-assets -->")[1];
if (!assets) throw new Error("Missing JuberOS asset block");
fs.mkdirSync("_data", {recursive:true});
const bundles = {
  routes: createHash("sha256").update(fs.readFileSync("routes.js")).digest("hex").slice(0,12)
};
const features = new Set(["math-lab.js","visibility.js","souvenir.js","showcase.js","proof.js","atlas.js","terminal.js"]);
for (const group of ["css","js","tools"]) {
  const ext = group === "tools" ? "js" : group;
  const files = Array.from(assets.matchAll(/(?:href|src)="\.\/([\w./-]+)"/g), match => match[1])
    .filter(name => name.endsWith("." + ext) && features.has(name) === (group === "tools"));
  const digest = createHash("sha256");
  for (const file of files) digest.update(fs.readFileSync(file));
  bundles[group] = "/juberos-" + digest.digest("hex").slice(0,12) + "." + ext;
  const body = files.map(file => "{% include " + file + " %}").join(ext === "js" ? "\n;\n" : "\n");
  fs.writeFileSync("_views/bundle-" + group + ".html", "---\nlayout: null\npermalink: " + bundles[group] + "\n---\n" + body + "\n");
}
fs.writeFileSync("_data/bundles.json", JSON.stringify(bundles, null, 2) + "\n");
fs.writeFileSync("_views/home.html", "---\nlayout: window\npermalink: /\n---\n");
const guide = {
  "work/forgekit": "Edit a file’s imports and trace which files depend on it. The graph is a local example. The Live activity panel links to public pull requests, the latest CI run and npm downloads.",
  "work/mizan": "Compare a local tool request with an outbound request. Try the Arabic and Urdu transliteration tool to see how individual letters map to Latin characters.",
  "work/mizan/atlas": "Choose one of three forms related to the root ر ح م. Two are adjectives in verse 1:1 and one is a dictionary noun. The sources explain the morphology in context.",
  "work/mizan-mind": "Compare rules for handling numbers and text, then change the example. The browser applies arithmetic and keyword rules locally.",
  "work/burhankit": "Enter before and after timings to compare two measurements. A single sample cannot establish a repeatable performance improvement.",
  calendar: "Choose a repository and day to review public events. The calendar covers 28 days ending on the latest event in a sample of up to 100 public events. Empty days may reflect missing data.",
  terminal: "Enter whoami to meet Juber, skills to explore the stack, or verify forgekit to check the project evidence. The command line accepts a fixed list of portfolio commands.",
  "lab/visibility": "The point (6,4) sits behind (3,2) when seen from the origin. Choose another point to inspect the first dot on that line of sight.",
  "lab/souvenir": "Type a word to set the parameters of a polar curve. Each layer uses a different phase. Export the print and its formula as SVG or PNG.",
  "arcade/pulse": "Tap or use Space to jump over obstacles. Time the jump just before a red block and collect gold sparks for bonus points.",
  "arcade/orbit": "Switch between the inner and outer paths with a tap or Space. Watch the rocks ahead and change paths to collect crystals.",
  "arcade/debug": "Read the goal above each code example and choose the faulty line. The editor reveals the corrected line and explains the fix.",
  "arcade/memory": "Turn over two tiles per move. Remember the positions of mismatched tiles and find all eight pairs with as few misses as possible.",
  "arcade/lights": "Each switch flips its own light and the four adjacent lights. Find a sequence that lights every node on the board.",
  "arcade/merge": "Choose two numbers and an operation, then repeat with the result. Use all four tiles to reach the target using positive whole numbers.",
  "arcade/teams": "Name two teams and pass one device between them. Each team gets six questions and earns ten points per correct answer.",
  "arcade/focus": "Use the rule above the symbols to choose the matching one. Check the new rule on each of eight rounds.",
  "arcade/empathy": "Read each of five workplace conversations, select a reply and explore how the other person might receive it."
};
for (const [id, [title, description]] of Object.entries(pages)) {
  if (id === "top") continue;
  const permalink = "/" + id + "/";
  const personal = /^files\/(notes|trash|drawings|favorites|recent)$/.test(id);
  const front = ["---", "layout: window", "permalink: " + permalink, "title: " + JSON.stringify(title), "description: " + JSON.stringify(description)];
  if (guide[id]) front.push("instructions: " + JSON.stringify(guide[id]));
  let reference;
  if (/^work\/(forgekit|mizan|mizan-mind|burhankit)$/.test(id)) reference = "https://github.com/CodeWithJuber/" + id.split("/")[1];
  if (id === "work/mizan/atlas") reference = "https://corpus.quran.com/qurandictionary.jsp?q=rHm";
  if (id === "calendar") reference = "https://github.com/CodeWithJuber";
  if (id.startsWith("arcade/")) reference = "https://github.com/CodeWithJuber/codewithjuber.github.io/blob/main/games/" + id.split("/")[1] + ".js";
  if (reference) front.push("reference: " + JSON.stringify(reference));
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
