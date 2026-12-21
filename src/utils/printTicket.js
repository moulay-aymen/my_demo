function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function printOrderTicket(order) {
  if (!order || typeof window === 'undefined') return;

  const win = window.open('', '_blank', 'width=400,height=680');
  if (!win) return;

  const items = order.items || [];
  const totalQty = items.reduce((sum, item) => sum + Number(item.quantity || 1), 0);

  const rows = items
    .map((item) => {
      const qty = Number(item.quantity || 1);
      const unitPrice = Number(item.price || 0);
      const lineTotal = (unitPrice * qty).toFixed(2);
      return `
        <tr>
          <td class="qty">${escapeHtml(qty)}×</td>
          <td class="dish">
            <div class="dish-name">${escapeHtml(item.name)}</div>
            <div class="unit-price">${escapeHtml(unitPrice.toFixed(2))} € / u</div>
          </td>
          <td class="price">${escapeHtml(lineTotal)} €</td>
        </tr>
      `;
    })
    .join('');

  const created = new Date(order.createdAt || Date.now());
  const dateStr = created.toLocaleDateString('fr-FR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
  const timeStr = created.toLocaleTimeString('fr-FR', {
    hour: '2-digit',
    minute: '2-digit',
  });
  const total = Number(order.total || 0).toFixed(2);
  const modeLabel = String(order.mode || 'Sur place').toUpperCase();

  win.document.open();
  win.document.write(`
    <!doctype html>
    <html lang="fr">
      <head>
        <meta charset="utf-8" />
        <title>Ticket ${escapeHtml(order.id)} — L'AUREA</title>
        <style>
          @page { size: 80mm auto; margin: 0; }
          * { box-sizing: border-box; }
          body {
            margin: 0;
            padding: 12px 0;
            background: #f3f1ed;
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
            color: #111;
          }
          .ticket {
            width: 72mm;
            margin: 0 auto;
            background: #fff;
            padding: 6mm 5mm;
            border-radius: 6px;
            box-shadow: 0 6px 20px rgba(0, 0, 0, 0.08);
          }
          .brand {
            text-align: center;
            padding-bottom: 10px;
            border-bottom: 1.5px solid #111;
          }
          .brand h1 {
            margin: 0;
            font-family: Georgia, "Times New Roman", serif;
            font-size: 20px;
            letter-spacing: 3.5px;
            font-weight: 700;
          }
          .brand .tagline {
            margin-top: 3px;
            font-size: 9px;
            letter-spacing: 2px;
            text-transform: uppercase;
            color: #555;
          }
          .badge-wrap {
            text-align: center;
            margin: 10px 0;
          }
          .badge {
            display: inline-block;
            padding: 3px 10px;
            border: 1px solid #111;
            border-radius: 999px;
            font-size: 10px;
            font-weight: 700;
            letter-spacing: 1.2px;
          }
          .meta {
            font-size: 11px;
            line-height: 1.55;
            padding: 8px 0;
            border-top: 1px dashed #aaa;
            border-bottom: 1px dashed #aaa;
            margin-bottom: 10px;
          }
          .meta-row {
            display: flex;
            justify-content: space-between;
            gap: 8px;
          }
          .meta-label {
            color: #666;
          }
          .meta-val {
            font-weight: 600;
            text-align: right;
          }
          .section-title {
            font-size: 9px;
            text-transform: uppercase;
            letter-spacing: 1.5px;
            color: #666;
            margin-bottom: 6px;
            font-weight: 700;
          }
          table {
            width: 100%;
            border-collapse: collapse;
          }
          td {
            padding: 5px 0;
            vertical-align: top;
            border-bottom: 1px dotted #ddd;
          }
          tr:last-child td {
            border-bottom: none;
          }
          .qty {
            width: 24px;
            font-weight: 700;
            font-size: 12px;
          }
          .dish-name {
            font-size: 12px;
            font-weight: 600;
            line-height: 1.3;
          }
          .unit-price {
            font-size: 10px;
            color: #777;
            margin-top: 1px;
          }
          .price {
            text-align: right;
            white-space: nowrap;
            font-size: 12px;
            font-weight: 700;
            font-variant-numeric: tabular-nums;
          }
          .summary {
            margin-top: 10px;
            padding-top: 8px;
            border-top: 1.5px solid #111;
          }
          .articles-count {
            display: flex;
            justify-content: space-between;
            font-size: 10px;
            color: #666;
            margin-bottom: 5px;
          }
          .total-box {
            display: flex;
            justify-content: space-between;
            align-items: baseline;
            background: #111;
            color: #fff;
            padding: 8px 10px;
            border-radius: 4px;
            font-weight: 700;
          }
          .total-box .label {
            font-size: 11px;
            letter-spacing: 1.5px;
          }
          .total-box .amount {
            font-size: 16px;
            font-variant-numeric: tabular-nums;
          }
          .footer {
            margin-top: 12px;
            padding-top: 8px;
            border-top: 1px dashed #aaa;
            text-align: center;
            font-size: 10px;
            color: #444;
            line-height: 1.4;
          }
          .footer strong {
            display: block;
            color: #111;
            margin-bottom: 2px;
            letter-spacing: 0.5px;
          }
          @media print {
            body {
              background: #fff;
              padding: 0;
            }
            .ticket {
              width: 72mm;
              box-shadow: none;
              border-radius: 0;
              padding: 3mm 2mm;
            }
            .total-box {
              background: #fff;
              color: #000;
              border: 1.5px solid #000;
            }
          }
        </style>
      </head>
      <body>
        <div class="ticket">
          <div class="brand">
            <h1>L'AUREA</h1>
            <div class="tagline">Cuisine &amp; Gastronomie</div>
          </div>

          <div class="badge-wrap">
            <span class="badge">${escapeHtml(modeLabel)}</span>
          </div>

          <div class="meta">
            <div class="meta-row">
              <span class="meta-label">Commande</span>
              <span class="meta-val">${escapeHtml(order.id)}</span>
            </div>
            <div class="meta-row">
              <span class="meta-label">Client</span>
              <span class="meta-val">${escapeHtml(order.customerName)}</span>
            </div>
            ${
              order.phone
                ? `<div class="meta-row">
                    <span class="meta-label">Téléphone</span>
                    <span class="meta-val">${escapeHtml(order.phone)}</span>
                  </div>`
                : ''
            }
            <div class="meta-row">
              <span class="meta-label">Date</span>
              <span class="meta-val">${escapeHtml(dateStr)} · ${escapeHtml(timeStr)}</span>
            </div>
          </div>

          <div class="section-title">Détail de la commande</div>
          <table>${rows}</table>

          <div class="summary">
            <div class="articles-count">
              <span>Articles</span>
              <span>${escapeHtml(totalQty)}</span>
            </div>
            <div class="total-box">
              <span class="label">TOTAL</span>
              <span class="amount">${escapeHtml(total)} €</span>
            </div>
          </div>

          <div class="footer">
            <strong>Bon de préparation</strong>
            Merci de votre confiance · L'AUREA
          </div>
        </div>

        <script>
          window.addEventListener('load', () => {
            setTimeout(() => {
              window.print();
              window.close();
            }, 150);
          });
        </script>
      </body>
    </html>
  `);
  win.document.close();
}