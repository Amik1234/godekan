export interface ExportableWork {
  id: string;
  title: string;
  authorName: string;
  languageLabel: string;
  genreLabel: string;
  body: string;
}

export interface ExportableIssue {
  id: string;
  title: string;
  slug: string;
  issueNumber: number;
  publishedAt?: string | null;
  editorialNote?: string | null;
  works: ExportableWork[];
}

/**
 * Validates and normalizes the requested export format.
 */
export function resolveExportFormat(
  formatParam: string | null,
): "epub" | "html" | null {
  if (formatParam === null || formatParam === "" || formatParam === "epub") {
    return "epub";
  }
  if (formatParam === "html") {
    return "html";
  }
  return null;
}

/**
 * Escapes XML and HTML special characters to prevent markup/XSS injection.
 */
export function escapeXml(input: string): string {
  return input
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function renderParagraphs(body: string): string {
  const paragraphs = body
    .split(/\r?\n\s*\r?\n/)
    .map((p) => p.trim())
    .filter(Boolean);

  if (paragraphs.length === 0) {
    return "<p></p>";
  }

  return paragraphs
    .map((p) => `<p>${escapeXml(p).replace(/\r?\n/g, "<br/>")}</p>`)
    .join("\n");
}

function formatIssueDate(iso?: string | null): string {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("ru-RU", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

/**
 * Builds a self-contained printable HTML document suitable for browser Print-to-PDF.
 */
export function buildIssuePrintableHtml(issue: ExportableIssue): string {
  const safeTitle = escapeXml(issue.title);
  const dateLabel = formatIssueDate(issue.publishedAt);
  const editorial = issue.editorialNote
    ? `<section class="editorial"><h2>От редакции</h2>${renderParagraphs(issue.editorialNote)}</section>`
    : "";

  const tocItems =
    issue.works.length > 0
      ? `<nav class="toc"><h2>Содержание номера</h2><ol>${issue.works
          .map(
            (w, idx) =>
              `<li><a href="#work-${idx + 1}">${escapeXml(w.title)}</a> – ${escapeXml(w.authorName)} (${escapeXml(w.languageLabel)}, ${escapeXml(w.genreLabel)})</li>`,
          )
          .join("")}</ol></nav>`
      : `<p class="empty">В этом выпуске пока нет произведений.</p>`;

  const chapters = issue.works
    .map(
      (w, idx) => `
    <article id="work-${idx + 1}" class="chapter">
      <header>
        <p class="meta">${escapeXml(w.languageLabel)} · ${escapeXml(w.genreLabel)}</p>
        <h2>${escapeXml(w.title)}</h2>
        <p class="author">Автор: ${escapeXml(w.authorName)}</p>
      </header>
      <div class="body">${renderParagraphs(w.body)}</div>
    </article>`,
    )
    .join("\n");

  return `<!DOCTYPE html>
<html lang="ru">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${safeTitle} – Бумажный годекан</title>
  <style>
    @page { margin: 20mm; }
    body { font-family: "Noto Serif", Georgia, serif; color: #1f1b17; background: #fbf8f3; max-width: 740px; margin: 0 auto; padding: 2rem 1.25rem; line-height: 1.7; }
    h1, h2 { font-weight: 700; color: #2b2118; }
    .cover { border-bottom: 2px solid #8c5a3c; padding-bottom: 1.25rem; margin-bottom: 2rem; }
    .kicker { font-size: 0.85rem; text-transform: uppercase; letter-spacing: 0.08em; color: #8c5a3c; margin: 0 0 0.4rem; }
    .meta, .author { font-size: 0.9rem; color: #5c5147; }
    .editorial, .toc { background: #f3ede3; padding: 1.25rem; border-radius: 8px; margin-bottom: 2rem; }
    .chapter { margin-top: 2.5rem; page-break-before: always; }
    .chapter:first-of-type { page-break-before: auto; }
    p { margin: 0 0 1rem; text-align: justify; }
    @media print { body { background: #ffffff; padding: 0; } .no-print { display: none; } }
  </style>
</head>
<body>
  <header class="cover">
    <p class="kicker">Литературный журнал «Бумажный годекан» · Выпуск №${issue.issueNumber}</p>
    <h1>${safeTitle}</h1>
    ${dateLabel ? `<p class="meta">Дата выхода: ${escapeXml(dateLabel)}</p>` : ""}
    <p class="no-print"><button onclick="window.print()">Сохранить в PDF / Печать</button></p>
  </header>
  ${editorial}
  ${tocItems}
  <main>${chapters}</main>
</body>
</html>`;
}

// Standard CRC-32 table for valid uncompressed (STORED) ZIP/EPUB archives.
const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    crc = CRC_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function buildStoredZip(entries: Array<{ name: string; data: Uint8Array }>): Uint8Array {
  const encoder = new TextEncoder();
  const localParts: Uint8Array[] = [];
  const centralParts: Uint8Array[] = [];
  let offset = 0;

  for (const entry of entries) {
    const nameBytes = encoder.encode(entry.name);
    const data = entry.data;
    const checksum = crc32(data);

    const localHeader = new Uint8Array(30 + nameBytes.length);
    const lv = new DataView(localHeader.buffer);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(4, 20, true);
    lv.setUint16(6, 0x0800, true); // UTF-8 filename flag
    lv.setUint16(8, 0, true); // STORED
    lv.setUint16(10, 0, true);
    lv.setUint16(12, 0, true);
    lv.setUint32(14, checksum, true);
    lv.setUint32(18, data.length, true);
    lv.setUint32(22, data.length, true);
    lv.setUint16(26, nameBytes.length, true);
    lv.setUint16(28, 0, true);
    localHeader.set(nameBytes, 30);

    const centralHeader = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(centralHeader.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(8, 0x0800, true);
    cv.setUint16(10, 0, true);
    cv.setUint16(12, 0, true);
    cv.setUint16(14, 0, true);
    cv.setUint32(16, checksum, true);
    cv.setUint32(20, data.length, true);
    cv.setUint32(24, data.length, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint16(30, 0, true);
    cv.setUint16(32, 0, true);
    cv.setUint16(34, 0, true);
    cv.setUint16(36, 0, true);
    cv.setUint32(38, 0, true);
    cv.setUint32(42, offset, true);
    centralHeader.set(nameBytes, 46);

    localParts.push(localHeader, data);
    centralParts.push(centralHeader);
    offset += localHeader.length + data.length;
  }

  const centralSize = centralParts.reduce((sum, p) => sum + p.length, 0);
  const eocd = new Uint8Array(22);
  const ev = new DataView(eocd.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(4, 0, true);
  ev.setUint16(6, 0, true);
  ev.setUint16(8, entries.length, true);
  ev.setUint16(10, entries.length, true);
  ev.setUint32(12, centralSize, true);
  ev.setUint32(16, offset, true);
  ev.setUint16(20, 0, true);

  const totalLength = offset + centralSize + eocd.length;
  const result = new Uint8Array(totalLength);
  let pos = 0;
  for (const part of localParts) {
    result.set(part, pos);
    pos += part.length;
  }
  for (const part of centralParts) {
    result.set(part, pos);
    pos += part.length;
  }
  result.set(eocd, pos);
  return result;
}

/**
 * Builds a valid EPUB 2/3 compatible ZIP archive for a journal issue.
 */
export function buildIssueEpubBuffer(issue: ExportableIssue): Uint8Array {
  const encoder = new TextEncoder();
  const safeTitle = escapeXml(issue.title);
  const bookUuid = `urn:godekan:issue:${escapeXml(issue.slug || issue.id)}`;

  const containerXml = `<?xml version="1.0" encoding="UTF-8"?>
<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">
  <rootfiles>
    <rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/>
  </rootfiles>
</container>`;

  const introXhtml = `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE html PUBLIC "-//W3C//DTD XHTML 1.1//EN" "http://www.w3.org/TR/xhtml11/DTD/xhtml11.dtd">
<html xmlns="http://www.w3.org/1999/xhtml" xml:lang="ru">
<head><title>${safeTitle}</title></head>
<body>
  <h1>${safeTitle}</h1>
  <p>Литературный журнал «Бумажный годекан», выпуск №${issue.issueNumber}.</p>
  ${issue.editorialNote ? `<div><h2>От редакции</h2>${renderParagraphs(issue.editorialNote)}</div>` : ""}
</body>
</html>`;

  const chapterFiles = issue.works.map((work, idx) => {
    const fileName = `chapter-${idx + 1}.xhtml`;
    const xhtml = `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE html PUBLIC "-//W3C//DTD XHTML 1.1//EN" "http://www.w3.org/TR/xhtml11/DTD/xhtml11.dtd">
<html xmlns="http://www.w3.org/1999/xhtml" xml:lang="ru">
<head><title>${escapeXml(work.title)}</title></head>
<body>
  <p>${escapeXml(work.languageLabel)} · ${escapeXml(work.genreLabel)}</p>
  <h1>${escapeXml(work.title)}</h1>
  <p>Автор: ${escapeXml(work.authorName)}</p>
  ${renderParagraphs(work.body)}
</body>
</html>`;
    return {
      id: `chap-${idx + 1}`,
      fileName,
      title: work.title,
      xhtml,
    };
  });

  const manifestItems = [
    `<item id="ncx" href="toc.ncx" media-type="application/x-dtbncx+xml"/>`,
    `<item id="intro" href="intro.xhtml" media-type="application/xhtml+xml"/>`,
    ...chapterFiles.map(
      (c) => `<item id="${c.id}" href="${c.fileName}" media-type="application/xhtml+xml"/>`,
    ),
  ].join("\n    ");

  const spineItems = [
    `<itemref idref="intro"/>`,
    ...chapterFiles.map((c) => `<itemref idref="${c.id}"/>`),
  ].join("\n    ");

  const contentOpf = `<?xml version="1.0" encoding="UTF-8"?>
<package xmlns="http://www.idpf.org/2007/opf" unique-identifier="BookId" version="2.0">
  <metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
    <dc:title>${safeTitle}</dc:title>
    <dc:creator>Редакция «Бумажного годекана»</dc:creator>
    <dc:language>ru</dc:language>
    <dc:identifier id="BookId">${bookUuid}</dc:identifier>
  </metadata>
  <manifest>
    ${manifestItems}
  </manifest>
  <spine toc="ncx">
    ${spineItems}
  </spine>
</package>`;

  const navPoints = [
    `<navPoint id="nav-intro" playOrder="1"><navLabel><text>${safeTitle}</text></navLabel><content src="intro.xhtml"/></navPoint>`,
    ...chapterFiles.map(
      (c, idx) =>
        `<navPoint id="nav-${idx + 2}" playOrder="${idx + 2}"><navLabel><text>${escapeXml(c.title)}</text></navLabel><content src="${c.fileName}"/></navPoint>`,
    ),
  ].join("\n    ");

  const tocNcx = `<?xml version="1.0" encoding="UTF-8"?>
<ncx xmlns="http://www.daisy.org/z3986/2005/ncx/" version="2005-1">
  <head>
    <meta name="dtb:uid" content="${bookUuid}"/>
  </head>
  <docTitle><text>${safeTitle}</text></docTitle>
  <navMap>
    ${navPoints}
  </navMap>
</ncx>`;

  const entries: Array<{ name: string; data: Uint8Array }> = [
    { name: "mimetype", data: encoder.encode("application/epub+zip") },
    { name: "META-INF/container.xml", data: encoder.encode(containerXml) },
    { name: "OEBPS/content.opf", data: encoder.encode(contentOpf) },
    { name: "OEBPS/toc.ncx", data: encoder.encode(tocNcx) },
    { name: "OEBPS/intro.xhtml", data: encoder.encode(introXhtml) },
    ...chapterFiles.map((c) => ({
      name: `OEBPS/${c.fileName}`,
      data: encoder.encode(c.xhtml),
    })),
  ];

  return buildStoredZip(entries);
}
