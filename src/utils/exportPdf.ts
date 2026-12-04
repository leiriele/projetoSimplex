export function exportElementAsPdf(element: HTMLElement, title: string) {
  const printWindow = window.open("", "_blank", "width=1024,height=768");

  if (!printWindow) {
    throw new Error("Nao foi possivel abrir a janela de impressao.");
  }

  const styles = Array.from(document.querySelectorAll('style, link[rel="stylesheet"]'))
    .map((node) => node.outerHTML)
    .join("\n");

  printWindow.document.open();
  printWindow.document.write(`
    <!DOCTYPE html>
    <html lang="pt-BR">
      <head>
        <meta charset="UTF-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <title>${title}</title>
        ${styles}
        <style>
          body {
            margin: 0;
            padding: 24px;
            background: white;
          }

          .pdf-shell {
            max-width: 1100px;
            margin: 0 auto;
          }

          .no-print {
            display: none !important;
          }
        </style>
      </head>
      <body>
        <div class="pdf-shell">
          ${element.innerHTML}
        </div>
      </body>
    </html>
  `);
  printWindow.document.close();

  window.setTimeout(() => {
    printWindow.focus();
    printWindow.print();
  }, 400);
}
