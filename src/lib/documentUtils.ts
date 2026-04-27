import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';

export async function generateDocumentPDF(elementId: string, filename: string) {
  const element = document.getElementById(elementId);
  if (!element) return null;

  try {
    const canvas = await html2canvas(element, {
      scale: 2,
      useCORS: true,
      backgroundColor: '#FDFBF7',
      logging: false,
      onclone: (clonedDoc) => {
        // Remove modern CSS features that html2canvas doesn't support
        const styleTags = Array.from(clonedDoc.getElementsByTagName('style'));
        styleTags.forEach(tag => {
          if (tag.textContent) {
            tag.textContent = tag.textContent
              .replace(/oklch\([\s\S]*?\)/g, '#D4AF37')
              .replace(/oklab\([\s\S]*?\)/g, '#D4AF37');
          }
        });

        // Also check all elements for inline styles that might have been injected
        const allElements = Array.from(clonedDoc.getElementsByTagName('*'));
        allElements.forEach(el => {
          const htmlEl = el as HTMLElement;
          if (htmlEl.style) {
            ['color', 'backgroundColor', 'borderColor', 'outlineColor', 'fill', 'stroke'].forEach(prop => {
              const val = (htmlEl.style as any)[prop];
              if (val && (typeof val === 'string') && (val.includes('oklch') || val.includes('oklab'))) {
                (htmlEl.style as any)[prop] = '#D4AF37';
              }
            });
          }
        });
      }
    });

    const imgData = canvas.toDataURL('image/jpeg', 0.95);
    const pdf = new jsPDF('p', 'mm', 'a4');
    const pdfWidth = pdf.internal.pageSize.getWidth();
    const pdfHeight = (canvas.height * pdfWidth) / canvas.width;

    pdf.addImage(imgData, 'JPEG', 0, 0, pdfWidth, pdfHeight);
    return pdf;
  } catch (error) {
    console.error('Error generating PDF:', error);
    return null;
  }
}

export async function sendDocumentEmail(to: string, subject: string, html: string, pdf: jsPDF, filename: string) {
  try {
    const pdfBase64 = pdf.output('datauristring').split(',')[1];

    const response = await fetch('/api/send-email', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        to,
        subject,
        html,
        attachments: [
          {
            filename,
            content: pdfBase64
          }
        ]
      })
    });

    const result = await response.json();
    return result.success;
  } catch (error) {
    console.error('Error sending email:', error);
    return false;
  }
}
