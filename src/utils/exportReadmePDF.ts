import jsPDF from 'jspdf';
import readmeText from '../../README.md?raw';

const normalizeLineEndings = (value: string) => value.replace(/\r\n/g, '\n');

const getHeadingStyle = (line: string) => {
  const match = line.match(/^(#{1,3})\s+(.*)$/);
  if (!match) return null;

  const level = match[1].length;
  const text = match[2];

  if (level === 1) return { text, fontSize: 18, bold: true, spacing: 6 };
  if (level === 2) return { text, fontSize: 15, bold: true, spacing: 4 };
  return { text, fontSize: 13, bold: true, spacing: 2 };
};

export const exportReadmePDF = () => {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 40;
  const maxWidth = pageWidth - margin * 2;
  let cursorY = margin;

  const ensurePage = (lineHeight: number) => {
    if (cursorY + lineHeight > pageHeight - margin) {
      doc.addPage();
      cursorY = margin;
    }
  };

  const writeWrapped = (text: string, fontSize: number, bold = false, spacing = 0) => {
    doc.setFont('helvetica', bold ? 'bold' : 'normal');
    doc.setFontSize(fontSize);

    const lineHeight = Math.round(fontSize * 1.4);
    const lines = doc.splitTextToSize(text, maxWidth);

    lines.forEach((line) => {
      ensurePage(lineHeight);
      doc.text(line, margin, cursorY);
      cursorY += lineHeight;
    });

    if (spacing > 0) {
      cursorY += spacing;
    }
  };

  normalizeLineEndings(readmeText)
    .split('\n')
    .forEach((line) => {
      const heading = getHeadingStyle(line.trim());
      if (heading) {
        if (cursorY > margin) {
          cursorY += 4;
        }
        writeWrapped(heading.text, heading.fontSize, heading.bold, heading.spacing);
        return;
      }

      if (!line.trim()) {
        cursorY += 8;
        return;
      }

      writeWrapped(line, 11, false, 0);
    });

  doc.save(`readme-${Date.now()}.pdf`);
};
