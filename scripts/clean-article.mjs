// Turns Blogger HTML into small, safe HTML. Same visible rules as Android cleanBlogspotBody.
const KEEP = new Set(
  'p div span br hr b strong i em u s sub sup h1 h2 h3 h4 h5 h6 ul ol li blockquote a img table thead tbody tr td th'.split(' '),
);
const EMPTY = new Set(['br', 'hr', 'img']);

const attribute = (tag, name) => {
  const m = tag.match(new RegExp(`\\s${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`, 'i'));
  return m?.[1] ?? m?.[2] ?? '';
};
const quote = (s) => s.replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
/** Only web addresses are kept, so an article can never run code in the app. */
const webAddress = (s) => (/^https?:\/\//i.test(s.trim()) ? quote(s.trim().replace(/^http:/i, 'https:')) : '');

function openTag(name, tag) {
  if (name === 'a') {
    const href = webAddress(attribute(tag, 'href'));
    return href ? `<a href="${href}" target="_blank" rel="noopener">` : '<a>';
  }
  if (name === 'img') {
    const src = webAddress(attribute(tag, 'src'));
    return src && `<img src="${src}" alt="${quote(attribute(tag, 'alt'))}" loading="lazy">`;
  }
  return `<${name}>`;
}

/** Rebuilds every tag from the list above; everything else is dropped. */
function rebuild(html) {
  let out = '';
  const open = []; // [name in the source, name written]
  for (const part of html.split(/(<\/?[a-z][^>]*>)/i)) {
    const m = part.match(/^<(\/?)([a-z][a-z0-9:]*)/i);
    if (!m || !part.endsWith('>')) {
      out += part.replaceAll('<', '&lt;');
      continue;
    }
    const name = m[2].toLowerCase();
    if (!KEEP.has(name)) continue;
    if (EMPTY.has(name)) {
      if (!m[1]) out += openTag(name, part);
    } else if (!m[1]) {
      const style = name === 'span' ? attribute(part, 'style') : '';
      const bold = /font-weight\s*:\s*(bold|[6-9]\d\d)/i.test(style);
      const written = bold ? 'strong' : /font-style\s*:\s*italic/i.test(style) ? 'em' : name;
      open.push([name, written]);
      if (written !== 'span') out += openTag(written, part);
    } else {
      const at = open.findLastIndex(([n]) => n === name);
      if (at < 0) continue;
      for (const [, written] of open.splice(at).reverse()) if (written !== 'span') out += `</${written}>`;
    }
  }
  for (const [, written] of open.reverse()) if (written !== 'span') out += `</${written}>`;
  return out;
}

const plain = (s) => s.replace(/<[^>]*>/g, '').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim().toLowerCase();

export function cleanArticle(html, title) {
  let s = rebuild(
    html.replace(/<!--[\s\S]*?-->/g, '').replace(/<(style|script|xml|title)\b[^>]*>[\s\S]*?<\/\1>/gi, ''),
  );
  for (let before = ''; before !== s; ) {
    before = s;
    s = s
      .replace(/(<br>(\s|&nbsp;)*){2,}/g, '<br>')
      .replace(/<(p|div|strong|em|b|i|h[1-6])>(\s|&nbsp;|<br>)*<\/\1>/g, (m) => (/^<(p|div|h)/.test(m) ? '' : ' '));
  }
  s = s.trim();

  // The reader already shows the title, so drop a copy of it at the top.
  const wanted = plain(title);
  const first = s.match(/^\s*<(h[1-4]|p|div|b|strong)>([\s\S]*?)<\/\1>/);
  const text = first ? plain(first[2]) : '';
  if (text && text.length < wanted.length * 2 + 25 && (wanted.includes(text.slice(0, 25)) || text.includes(wanted.slice(0, 25)))) {
    s = s.slice(first[0].length).trim();
  }

  const signed = '<span class="author-nowrap">$1</span><br>$2';
  return s
    .replace(/(ஜோஷுவா\s+தங்கராஜ்\s+ஞானசேகர்)\s*(பில்க்ரிம்|Pilgrim|\()/gi, signed)
    .replace(/(Joshua\s+Thangaraj\s+Gnanasekar)\s*(Pilgrim)/gi, signed)
    .replace(/<p>\s*[—–_-]{5,}\s*<\/p>/g, '<hr>') // A row of dashes is wider than a phone.
    .replace(/&nbsp;|\u00a0/g, ' ') // Word glues words together with these, so lines could not wrap.
    .replace(/[ \t\r\n]+/g, ' ');
}
