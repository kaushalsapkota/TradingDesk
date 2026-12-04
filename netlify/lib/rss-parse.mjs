// Small dependency-free RSS 2.0 / Atom parser. Handles CDATA, entities and
// Google News <source url="...">Publisher</source>. Not a full XML parser:
// it reads the flat item/entry fields news feeds actually use.

const ENT = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };
export function decodeEntities(s) {
  return String(s || "").replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e) => {
    if (e[0] === "#") {
      const n = e[1] === "x" || e[1] === "X" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return Number.isFinite(n) && n > 0 && n < 0x110000 ? String.fromCodePoint(n) : m;
    }
    return ENT[e.toLowerCase()] ?? m;
  });
}
function text(s) {
  if (s == null) return "";
  s = String(s);
  const out = [];
  // keep CDATA literal, decode entities elsewhere
  s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>|([^<]+|<(?!!\[CDATA\[))/g, (m, cd, t) => { out.push(cd != null ? cd : decodeEntities(t)); return ""; });
  return out.join("").trim();
}
function stripTags(s) {
  return String(s || "").replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
}
function attrs(tagOpen) {
  const a = {};
  tagOpen.replace(/([a-zA-Z_:][\w:.-]*)\s*=\s*("([^"]*)"|'([^']*)')/g, (m, k, _v, d, s) => { a[k] = decodeEntities(d ?? s); return ""; });
  return a;
}
function field(block, name) {
  const re = new RegExp("<" + name + "(\\s[^>]*)?>([\\s\\S]*?)</" + name + ">", "i");
  const m = block.match(re);
  return m ? { attrs: attrs(m[1] || ""), inner: m[2] } : null;
}
function selfClosing(block, name) {
  const re = new RegExp("<" + name + "(\\s[^>]*?)/?>", "gi");
  const list = [];
  let m;
  while ((m = re.exec(block))) list.push(attrs(m[1] || ""));
  return list;
}

export function parseFeed(xml, feedUrl, maxItems = 60) {
  xml = String(xml || "");
  const isAtom = /<feed[\s>]/i.test(xml) && !/<rss[\s>]/i.test(xml);
  const headEnd = xml.search(isAtom ? /<entry[\s>]/i : /<item[\s>]/i);
  const head = headEnd > 0 ? xml.slice(0, headEnd) : xml;
  const ft = field(head, "title");
  const feedTitle = ft ? stripTags(text(ft.inner)) : "";
  const items = [];
  const re = isAtom ? /<entry[\s>][\s\S]*?<\/entry>/gi : /<item[\s>][\s\S]*?<\/item>/gi;
  let m;
  while ((m = re.exec(xml)) && items.length < maxItems) {
    const b = m[0];
    const get = (n) => { const f = field(b, n); return f ? text(f.inner) : ""; };
    let link = "";
    if (isAtom) {
      const links = selfClosing(b, "link");
      const alt = links.find((l) => !l.rel || l.rel === "alternate") || links[0];
      link = alt ? alt.href || "" : "";
    } else {
      link = get("link") || get("guid");
    }
    const src = field(b, "source");
    const sourceName = src ? stripTags(text(src.inner)) : "";
    const pub = get("pubDate") || get("published") || get("updated") || get("dc:date");
    const desc = get("description") || get("summary") || get("content");
    items.push({
      title: stripTags(get("title")),
      link: /^https?:\/\//i.test(link.trim()) ? link.trim() : "",
      pubDate: pub,
      isoDate: (() => { const t = Date.parse(pub); return Number.isFinite(t) ? new Date(t).toISOString() : null; })(),
      description: stripTags(desc).slice(0, 600),
      source: sourceName,
      feed_url: feedUrl,
      feed_title: feedTitle,
      raw: { source: src ? (src.attrs.url ? { "#text": sourceName, url: src.attrs.url } : sourceName) : sourceName },
    });
  }
  return items;
}
