import { readFileSync } from "node:fs";
import resources from "../data/resources.json" with { type: "json" };

const userAgent = "Mozilla/5.0 (compatible; OfficialIconAudit/1.0)";
const source = readFileSync(new URL("../components/ResourceCard.tsx", import.meta.url), "utf8");

function readMap(name) {
  const match = source.match(new RegExp(`const ${name}[^=]*=\\s*{([\\s\\S]*?)};`));
  if (!match) return {};

  return new Set([...match[1].matchAll(/"([^"]+)":/g)].map((item) => item[1]));
}

const vectorDomains = readMap("officialVectorIconMap");
const localDomains = readMap("officialLocalLogoMap");
const urlMapSource = source.match(/const officialLogoUrlMap[^=]*=\s*{([\s\S]*?)};/)?.[1] ?? "";
const urlEntries = [...urlMapSource.matchAll(/"([^"]+)":\s*"([^"]+)"/g)].map(
  ([, domain, value]) => ({ domain, value }),
);
const urlDomains = new Set(urlEntries.map((entry) => entry.domain));
const missing = [];

for (const group of resources) {
  for (const item of group.items) {
    const domain = new URL(item.url).hostname.toLowerCase().replace(/^www\./, "");
    const hasVector = [...vectorDomains].some((mapped) =>
      domain === mapped || domain.endsWith(`.${mapped}`),
    );

    if (!hasVector && !localDomains.has(domain) && !urlDomains.has(domain)) {
      missing.push(`${item.name.zh}: ${domain}`);
    }
  }
}

if (missing.length) {
  console.error(`Missing official icon mappings (${missing.length}):`);
  console.error(missing.join("\n"));
  process.exit(1);
}

    console.log(`All ${resources.reduce((count, group) => count + group.items.length, 0)} resources have official icon mappings.`);

if (process.argv.includes("--check-urls")) {
  for (const { domain, value } of urlEntries) {
    try {
      const response = await fetch(value, {
        method: "GET",
        redirect: "follow",
        signal: AbortSignal.timeout(15_000),
        headers: { "user-agent": userAgent ?? "Mozilla/5.0" },
      });

      console.log(
        `${response.ok ? "OK" : "FAIL"} ${response.status} ${domain} ${response.headers.get("content-type") ?? "unknown"}`,
      );
    } catch (error) {
      console.log(`FAIL network ${domain} ${error.cause?.message || error.message}`);
    }
  }
}
