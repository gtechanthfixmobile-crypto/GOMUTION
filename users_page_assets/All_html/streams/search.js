// users_page_assets/streams/search.js
let index = [];

function normalize(val) {
  return String(val ?? "").toLowerCase().trim();
}

export const searchIndex = {
  reindex(items = []) {
    index = (Array.isArray(items) ? items : []).map((item) => ({
      id: item.id,
      tab: normalize(item.tab),
      blob: normalize([
        item.id,
        item.author,
        item.title,
        item.body,
        ...(item.comments || []).map((c) => `${c.author} ${c.text}`)
      ].join(" "))
    }));
    return index.length;
  },
  match(item, query = "") {
    const q = normalize(query);
    if (!q) return true;
    const tokens = q.split(/\s+/).filter(Boolean);
    const entry = index.find((x) => x.id === item.id);
    const haystack = entry
      ? entry.blob
      : normalize(`${item.id} ${item.author} ${item.title} ${item.body}`);
    return tokens.every((t) => haystack.includes(t));
  }
};
