import jsPDF from "jspdf";

const normalizeStatus = (status = "") => String(status || "").toUpperCase();

const groupBooksByStatus = (books = []) => {
  const grouped = {
    TBR: [],
    READING: [],
    READ: [],
    NOTES: [],
    OTHER: []
  };

  books.forEach((book) => {
    const s = normalizeStatus(book?.status);
    if (grouped[s]) {
      grouped[s].push(book);
    } else {
      grouped.OTHER.push(book);
    }
    if (Array.isArray(book?.notes) && book.notes.length > 0) {
      grouped.NOTES.push(book);
    }
  });

  return grouped;
};

const addWrappedText = (doc, text, x, y, maxWidth, lineHeight) => {
  const lines = doc.splitTextToSize(String(text || ""), maxWidth);
  lines.forEach((line) => {
    doc.text(line, x, y);
    y += lineHeight;
  });
  return y;
};

export function exportBookshelfPdf({
  books = [],
  user = {},
  filename = "bookshelf.pdf"
} = {}) {
  const doc = new jsPDF();

  const margin = 14;
  const pageWidth = doc.internal.pageSize.getWidth();
  const usableWidth = pageWidth - margin * 2;
  const lineHeight = 7;
  let cursorY = margin;

  // Header
  doc.setFontSize(18);
  doc.text(`${user?.name || user?.username || "My"} Bookshelf`, margin, cursorY);
  cursorY += 8;
  doc.setFontSize(11);
  doc.text(`Generated: ${new Date().toLocaleString()}`, margin, cursorY);
  cursorY += 10;

  const grouped = groupBooksByStatus(books);
  const sections = [
    { title: "To Be Read (TBR)", key: "TBR" },
    { title: "Reading", key: "READING" },
    { title: "Read", key: "READ" },
    { title: "With Notes", key: "NOTES" },
  ];

  doc.setFontSize(12);
  sections.forEach(({ title, key }, idx) => {
    const list = grouped[key] || [];
    if (idx > 0) cursorY += 2;
    doc.setFont(undefined, "bold");
    doc.text(`${title} (${list.length})`, margin, cursorY);
    doc.setFont(undefined, "normal");
    cursorY += 6;

    if (list.length === 0) {
      doc.text("— None —", margin, cursorY);
      cursorY += 6;
      return;
    }

    list.forEach((b, i) => {
      const entryTitle = `${i + 1}. ${b?.title || "Untitled"} — ${b?.author || "Unknown"}`;
      if (cursorY > 280) {
        doc.addPage();
        cursorY = margin;
      }
      doc.setFont(undefined, "bold");
      cursorY = addWrappedText(doc, entryTitle, margin, cursorY, usableWidth, lineHeight);
      doc.setFont(undefined, "normal");

      const meta = [
        b?.genre ? `Genre: ${b.genre}` : null,
        b?.published != null ? `Published: ${b.published}` : null,
        b?.status ? `Status: ${b.status}` : null,
      ].filter(Boolean).join("  •  ");

      if (meta) {
        cursorY = addWrappedText(doc, meta, margin, cursorY, usableWidth, lineHeight);
      }

      if (b?.description) {
        cursorY = addWrappedText(doc, b.description, margin, cursorY, usableWidth, lineHeight);
      }

      if (Array.isArray(b?.notes) && b.notes.length) {
        const notePreview = b.notes.map(n => String(n?.note || n).trim()).filter(Boolean).slice(0, 3);
        if (notePreview.length) {
          cursorY = addWrappedText(doc, `Notes: ${notePreview.join(" | ")}`, margin, cursorY, usableWidth, lineHeight);
        }
      }

      cursorY += 4;
    });
  });

  doc.save(filename);
}

export default exportBookshelfPdf;


