import { jsPDF } from "jspdf";
import { toCanvas, getFontEmbedCSS } from "html-to-image";

export async function makePDF({ title, summary }) {
  const section = document.querySelector("main section");
  await document.fonts.ready;
  const fontEmbedCSS = await getFontEmbedCSS(section);
  const pdf = new jsPDF({ unit: "mm", format: "a4", compress: true });
  const bg = getComputedStyle(document.body).backgroundColor;
  let cursor = 0;
  function start() {
    pdf
      .setTextColor("#152d36")
      .setFontSize(16)
      .text("Alma  /  " + title, 12, 16);
    const lines = pdf.setFontSize(10).splitTextToSize(summary, 184);
    pdf.setTextColor("#48616a").text(lines, 12, 23);
    cursor = 27 + 4 * lines.length;
  }
  start();
  const nodes = Array.from(section.children).filter(
    (el) => !el.matches(".heading,.ribbon,.chips,.printInfo"),
  );
  for (const node of nodes) {
    const blocks = node.matches(".extra") ? [...node.children] : [node];
    for (const block of blocks) {
      if (!block.offsetHeight) continue;
      const canvas = await toCanvas(block, {
        fontEmbedCSS,
        backgroundColor: bg,
        pixelRatio: Math.min(2, 8000 / block.offsetHeight),
        filter: (el) =>
          !["BUTTON", "SELECT"].includes(el.tagName) ||
          el.parentElement?.classList.contains("options"),
      });
      const width = 186;
      const scale = width / canvas.width;
      if (cursor > 45 && cursor + canvas.height * scale > 284) {
        pdf.addPage();
        start();
      }
      for (let y = 0; y < canvas.height;) {
        const height = Math.min(
          canvas.height - y,
          Math.floor((284 - cursor) / scale),
        );
        if (height < 1) throw Error("No space for PDF content");
        const slice = document.createElement("canvas");
        slice.width = canvas.width;
        slice.height = height;
        slice.getContext("2d").drawImage(canvas, 0, -y);
        pdf.addImage(
          slice.toDataURL("image/jpeg", 0.96),
          "JPEG",
          12,
          cursor,
          width,
          height * scale,
        );
        cursor += height * scale + 4;
        y += height;
        if (y < canvas.height) {
          pdf.addPage();
          start();
        }
      }
    }
  }
  return pdf.output("blob");
}
