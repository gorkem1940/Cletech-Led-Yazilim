import { frameArt } from "./frame-art.ts";
import PDFDocument from "pdfkit";
import { join } from "node:path";
import { drawing, caution, type Report, type Section } from "./report.ts";
import { priceNote, totalRows } from "./price-list.ts";

export function proposalPdf(r: Report, framePng?: Buffer): Promise<Buffer> {
  const doc = new PDFDocument({
    autoFirstPage: false,
    size: "A4",
    margin: 0,
    bufferPages: true,
    info: { Title: "Cletech | LED ekran projesi", Author: "Cletech" },
  });
  const chunks: Buffer[] = [];
  const result = new Promise<Buffer>((resolve, reject) => {
    doc
      .on("data", (chunk) => chunks.push(chunk))
      .on("error", reject)
      .on("end", () => resolve(Buffer.concat(chunks)));
  });
  for (const [name, file] of [
    ["reg", "DejaVuSans"],
    ["bold", "DejaVuSans-Bold"],
  ])
    doc.registerFont(name, join(process.cwd(), "lib", "fonts", file + ".ttf"));
  const ink = "#142744",
    muted = "#506580",
    blue = "#215ac9",
    line = "#dbe5f1",
    white = "#ffffff";
  let y = 0;
  function text(
    value: string,
    x: number,
    top: number,
    w: number,
    size = 9,
    bold = false,
    color = ink,
    align: "left" | "right" | "center" = "left",
  ) {
    doc
      .font(bold ? "bold" : "reg")
      .fontSize(size)
      .fillColor(color)
      .text(value, x, top, { width: w, align, lineGap: 1 });
  }
  function height(value: string, w: number, size = 9, bold = false) {
    return doc
      .font(bold ? "bold" : "reg")
      .fontSize(size)
      .heightOfString(value, { width: w, lineGap: 1 });
  }
  function rule(top: number) {
    doc.moveTo(36, top).lineTo(559, top).lineWidth(0.6).stroke(line);
  }
  function page() {
    doc.addPage();
    const banner = doc
      .linearGradient(0, 0, 540, 0)
      .stop(0, "#000000")
      .stop(0.31, "#000000")
      .stop(1, ink);
    doc.rect(0, 0, 595.28, 71).fill(banner);
    doc.image(join(process.cwd(), "public", "cletech.jpg"), 31, 16, {
      width: 120,
    });
    text("LED EKRAN   /   PROJE", 300, 18, 259, 11, true, white, "right");
    text(
      r.date + "   ·   " + r.saved.id.slice(0, 8).toUpperCase(),
      300,
      38,
      259,
      9,
      false,
      "#b8d5fb",
      "right",
    );
    y = 89;
  }
  function room(needed: number) {
    if (y + needed > 781) page();
  }
  function title(name: string, needed = 70) {
    room(needed);
    text(name, 36, y, 523, 13, true, blue);
    y += 25;
  }
  function drawFrame(top: number) {
    doc.save();
    doc.roundedRect(193, top + 2, 54, 41, 4).fill("#edf4ff");
    if (framePng) {
      doc.image(framePng, 196, top + 5, {
        fit: [48, 35],
        align: "center",
        valign: "center",
      });
    } else {
      const art = frameArt(r.saved.data.chassis);
      const steel = "#476388";
      doc
        .translate(196, top + 5)
        .scale(0.46)
        .lineCap("round")
        .lineJoin("round")
        .lineWidth(2.7);
      for (const d of art.support) {
        doc.path(d);
        if (art.totem) doc.fillAndStroke(steel, steel);
        else doc.stroke(steel);
      }
      if (art.sun) doc.lineWidth(1.6).path(art.sun).stroke(steel);
      doc
        .translate(art.x, art.y)
        .scale(art.scale)
        .lineWidth(2.7)
        .roundedRect(0, 0, 62, 36, 3)
        .fillAndStroke("#3068dd", "#174399");
      doc
        .opacity(0.55)
        .lineWidth(1)
        .path(art.grid)
        .stroke(white)
        .opacity(0.14)
        .path(art.light)
        .fill(white);
    }
    doc.restore();
  }
  function row(label: string, value: string) {
    if (label === "Şase" && r.saved.data.chassis && value) {
      const h = Math.max(46, height(value, 300) + 10);
      room(h);
      drawFrame(y + (h - 45) / 2);
      text(label, 36, y + (h - 12) / 2, 139, 9, true, muted);
      text(value, 258, y + (h - height(value, 300)) / 2, 300);
      y += h;
      rule(y);
      return;
    }
    const val = value.trim() || "—";
    const h = Math.max(height(val, 365), height(label, 139, 9, true)) + 5;
    room(h);
    text(label, 36, y + 2, 139, 9, true, muted);
    text(val, 193, y + 2, 365);
    y += h;
    rule(y);
  }
  function section(s: Section) {
    title(s.title);
    for (const [label, value] of s.rows) {
      // Split very long notes into page-safe runs, including user-entered newlines.
      let rest = value;
      do {
        let n = rest.length;
        while (n > 1 && height(rest.slice(0, n), 365) > 590)
          n = Math.floor(n * 0.75);
        row(label, rest.slice(0, n));
        rest = rest.slice(n);
      } while (rest);
    }
    y += 14;
  }
  function notice(value: string) {
    const h = height(value, 495) + 20;
    room(h);
    doc.roundedRect(36, y, 523, h, 5).fill("#eef4fc");
    text(value, 50, y + 9, 495, 9, false, muted);
    y += h + 14;
  }
  page();
  section(r.customer);
  if (r.l && r.verified) {
    const g = drawing(r.l);
    const metrics = r.technical.map((item) => {
      const head = Math.max(
        height(item.label, 105, 8, true),
        height(item.value, 123, 8, true),
      );
      const h =
        head + (item.detail ? height(item.detail, 230, 7.5) + 2 : 0) + 10;
      return { ...item, head, h };
    });
    const block = Math.max(197, 42 + metrics.reduce((sum, m) => sum + m.h, 0));
    room(block + 85);
    const diagramWidth = metrics.length ? 260 : 523;
    doc.roundedRect(36, y, diagramWidth, block, 7).fill("#102649");
    doc
      .save()
      .translate(36 + diagramWidth / 2 - 126, y + (block - 182) / 2)
      .scale(0.7);
    const { x, y: t, w, h } = g;
    doc.lineWidth(1).rect(x, t, w, h).fillAndStroke("#215ec2", "#bfe2ff");
    for (const v of g.vertical) doc.moveTo(x + v, t).lineTo(x + v, t + h);
    for (const v of g.horizontal) doc.moveTo(x, t + v).lineTo(x + w, t + v);
    doc.stroke("#cee7ff");
    const left = g.bounds.x - 9,
      top = g.bounds.y - 9;
    doc
      .moveTo(x, top)
      .lineTo(x + w, top)
      .moveTo(left, t)
      .lineTo(left, t + h);
    for (const a of [x, x + w]) doc.moveTo(a, top - 4).lineTo(a, top + 4);
    for (const b of [t, t + h]) doc.moveTo(left - 4, b).lineTo(left + 4, b);
    doc.stroke("#82dcff");
    doc
      .dash(2, { space: 3 })
      .moveTo(x, top)
      .lineTo(x, t)
      .moveTo(x + w, top)
      .lineTo(x + w, t)
      .moveTo(left, t)
      .lineTo(x, t)
      .moveTo(left, t + h)
      .lineTo(x, t + h)
      .stroke("#8ccdfd")
      .undash();
    for (const frame of [...g.guides].reverse()) {
      if (frame.dashed) doc.dash(7, { space: 5 });
      doc
        .lineWidth(frame.dashed ? 2.8 : 2.1)
        .rect(frame.x, frame.y, frame.w, frame.h)
        .stroke(frame.color)
        .undash();
    }
    text(g.width, 14, top - 23, 360, 14, true, white, "center");
    doc
      .save()
      .translate(left - 24, 120)
      .rotate(-90);
    text(g.height, -115, 0, 230, 14, true, white, "center");
    doc.restore();
    text(g.caption, 0, 204, 360, 12, true, "#cef1ff", "center");
    text(g.format, 10, 232, 44, 12, true, white, "center");
    g.guides.forEach((guide, i) => {
      const start = 63 + i * 140;
      if (guide.dashed) doc.dash(5, { space: 3 });
      doc
        .lineWidth(2.6)
        .moveTo(start, 239)
        .lineTo(start + 22, 239)
        .stroke(guide.color)
        .undash();
      text(guide.label, start + 28, 231, 112, 11.4, false, white);
    });
    doc.restore();
    if (metrics.length) {
      doc.roundedRect(306, y, 253, block, 7).fill("#eff5fc");
      text("Teknik özellikler", 317, y + 10, 231, 11, true, blue);
      let top = y + 31;
      for (const m of metrics) {
        doc.moveTo(317, top).lineTo(548, top).lineWidth(0.5).stroke("#cfdceb");
        text(m.label, 317, top + 5, 105, 8, true, muted);
        text(m.value, 425, top + 5, 123, 8, true, ink, "right");
        if (m.detail)
          text(
            m.detail,
            318,
            top + 7 + m.head,
            230,
            7.5,
            false,
            muted,
            "right",
          );
        top += m.h;
      }
    }
    y += block + 14;
  }
  // Only curated references or explicitly checked, sourced product cards.
  if (r.l && !r.verified) {
    section({ ...r.screen, rows: r.screen.rows.slice(0, 5) });
    notice(
      "Özel ürün kartının teknik özellikleri doğrulama bekliyor. Bu nedenle teknik değerler belgeye eklenmedi.",
    );
  } else section(r.screen);
  if (r.l && y > 445) page();
  section(r.setup);
  notice(
    caution +
      (r.saved.data.equipment.length
        ? " Ek ekipmanın uygunluğu ayrıca kontrol edilmelidir."
        : ""),
  );
  if (r.costs) {
    const s = r.costs;
    function tableHeader() {
      title("Maliyet dökümü", 93);
      doc.roundedRect(36, y, 523, 23, 3).fill(ink);
      text("Kalem", 45, y + 5, 185, 9, true, white);
      text("Birim fiyat / adet", 240, y + 5, 156, 9, true, white);
      text("Tutar", 396, y + 5, 153, 9, true, white, "right");
      y += 23;
    }
    const padding = s.lines.length > 5 ? 8 : 14;
    const inset = padding / 2 - 1;
    const totalsHeight = 140;
    const rows = s.lines.map((item) => {
      const amount = item.cost ?? "Eksik";
      const h =
        Math.max(
          height(item.label, 185),
          height(item.detail, 150),
          height(amount, 153, 9, true),
        ) + padding;
      return { item, amount, h };
    });
    // Keep the last two charges with the totals when a long list spans pages.
    const lastGroup = rows
      .slice(-2)
      .reduce((n, row) => n + row.h, totalsHeight);
    if (rows.length <= 2) room(48 + lastGroup);
    tableHeader();
    for (const [index, { item, amount, h }] of rows.entries()) {
      const needed = index === rows.length - 2 ? lastGroup : h;
      if (y + needed > 781) {
        page();
        tableHeader();
      }
      text(item.label, 45, y + inset, 185);
      text(item.detail, 240, y + inset, 150, 9, false, muted);
      text(amount, 396, y + inset, 153, 9, true, ink, "right");
      y += h;
      rule(y);
    }
    room(totalsHeight);
    y += 12;
    text(
      s.missing ? "Kısmi toplam" : "Genel toplam",
      36,
      y,
      523,
      12,
      true,
      blue,
    );
    y += 21;
    text(priceNote(s), 36, y, 523, 9, false, muted);
    y += 20;
    doc.roundedRect(36, y, 523, 85, 6).fill("#edf4ff");
    totalRows(s).forEach(([label, amount], i) => {
      const c = i === 2 ? blue : ink;
      text(label, 49, y + 9 + i * 24, 210, i === 2 ? 11 : 10, i === 2, c);
      text(
        amount,
        260,
        y + 9 + i * 24,
        285,
        i === 2 ? 11 : 10,
        true,
        c,
        "right",
      );
    });
  } else if (r.admin)
    notice("Kabinet yerleşimi seçilmeden toplam hesaplanamaz.");
  const pages = doc.bufferedPageRange().count;
  for (let i = 0; i < pages; i++) {
    doc.switchToPage(i);
    rule(798);
    text(
      (r.admin ? "Kurum içi proje maliyeti" : "Teknik proje") +
        "   ·   Kesin teklif değildir.",
      36,
      808,
      437,
      8,
      false,
      muted,
    );
    text(i + 1 + " / " + pages, 474, 808, 85, 8, true, muted, "right");
  }
  doc.end();
  return result;
}
