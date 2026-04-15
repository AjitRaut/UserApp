export interface StudentInvoiceData {
  invoiceNumber?: string;
  date: string;
  dueDate: string;
  grandTotal: number;
  taxTotal: number;
  paid: number;
  status: string;
  note?: string;
  items: any[];
  transactions: any[];
  student: {
    firstName: string;
    middleName?: string;
    lastName: string;
    email?: string;
    phone?: string;
    address?: string;
    city?: string;
    state?: string;
    country?: string;
  };
}

export function generateStudentInvoiceHTML(data: StudentInvoiceData): string {
  const fullName = `${data.student.firstName} ${
    data.student.middleName ?? ''
  } ${data.student.lastName}`.trim();
  const address = [
    data.student.address,
    data.student.city,
    data.student.state,
    data.student.country,
  ]
    .filter(Boolean)
    .join(', ');

const formatCurrency = (amount: any) =>
  `₹${Number(amount ?? 0).toFixed(2)}`;

  const formatDate = (ds: string) => {
    if (!ds) return '';
    const d = new Date(ds);
    const months = [
      'Jan',
      'Feb',
      'Mar',
      'Apr',
      'May',
      'Jun',
      'Jul',
      'Aug',
      'Sep',
      'Oct',
      'Nov',
      'Dec',
    ];
    return `${String(d.getUTCDate()).padStart(2, '0')} ${
      months[d.getUTCMonth()]
    } ${d.getUTCFullYear()}`;
  };

  const statusColor: Record<string, string> = {
    paid: '#4CAF50',
    partial_paid: '#FF9800',
    unpaid: '#F44336',
    expired: '#9E9E9E',
  };
  const sColor = statusColor[data.status?.toLowerCase()] ?? '#2196F3';

  const itemsHTML = (data.items ?? [])
    .map(
      item => `
    <tr>
      <td style="padding:10px 8px;border-bottom:1px solid #f0f0f0;">
        <div style="font-weight:600;color:#333;">${item.description ?? ''}</div>
        <div style="font-size:11px;color:#888;margin-top:2px;">${
          item.itemType ?? ''
        }</div>
      </td>
      <td style="padding:10px 8px;border-bottom:1px solid #f0f0f0;text-align:center;">${
        item.quantity ?? 1
      }</td>
      <td style="padding:10px 8px;border-bottom:1px solid #f0f0f0;text-align:right;">${formatCurrency(
        item.unitCost,
      )}</td>
      <td style="padding:10px 8px;border-bottom:1px solid #f0f0f0;text-align:right;">${formatCurrency(
        item.taxAmount,
      )}</td>
      <td style="padding:10px 8px;border-bottom:1px solid #f0f0f0;text-align:right;font-weight:600;">${formatCurrency(
        item.subTotal,
      )}</td>
    </tr>
  `,
    )
    .join('');

  const transactionsHTML =
    (data.transactions ?? []).length > 0
      ? `
    <div style="margin-top:24px;">
      <h3 style="font-size:13px;font-weight:700;color:#555;letter-spacing:1px;margin-bottom:10px;">PAYMENT HISTORY</h3>
      ${(data.transactions ?? [])
        .map(
          t => `
        <div style="background:#f9f9f9;border-radius:8px;padding:10px 14px;margin-bottom:8px;display:flex;justify-content:space-between;">
          <div>
            <div style="font-weight:600;color:#333;">${formatCurrency(
              t.amount,
            )}</div>
            <div style="font-size:11px;color:#888;">${formatDate(
              t.transactionDate,
            )}</div>
            ${
              t.note
                ? `<div style="font-size:11px;color:#666;margin-top:2px;">${t.note}</div>`
                : ''
            }
          </div>
          <div style="text-align:right;">
            <div style="font-size:11px;color:#888;">${
              typeof t.paymentMethod === 'object'
                ? t.paymentMethod?.name ?? ''
                : t.paymentMethod ?? ''
            }</div>
            <div style="font-size:11px;color:#aaa;">#${
              t.transactionId ?? ''
            }</div>
          </div>
        </div>
      `,
        )
        .join('')}
    </div>
  `
      : '';

  return `
  <!DOCTYPE html>
  <html>
  <head>
    <meta charset="UTF-8"/>
    <style>
      * { box-sizing: border-box; margin: 0; padding: 0; }
      body { font-family: 'Helvetica Neue', Arial, sans-serif; background: #fff; color: #333; padding: 32px; }
      .header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 32px; }
      .academy-name { font-size: 22px; font-weight: 700; color: #1a1a2e; }
      .invoice-badge { background: #1a1a2e; color: #fff; padding: 6px 16px; border-radius: 20px; font-size: 12px; font-weight: 600; }
      .meta-grid { display: flex; gap: 40px; margin-bottom: 28px; }
      .meta-block h4 { font-size: 11px; color: #888; letter-spacing: 1px; margin-bottom: 4px; }
      .meta-block p { font-size: 13px; font-weight: 600; color: #333; }
      .divider { border: none; border-top: 1px solid #eee; margin: 20px 0; }
      .bill-to h3 { font-size: 11px; color: #888; letter-spacing: 1px; margin-bottom: 8px; }
      .bill-to .name { font-size: 16px; font-weight: 700; color: #1a1a2e; }
      .bill-to .contact { font-size: 12px; color: #666; margin-top: 3px; }
      .status-pill { display: inline-block; padding: 4px 12px; border-radius: 12px; font-size: 11px; font-weight: 700; color: #fff; background: ${sColor}; margin-top: 10px; }
      table { width: 100%; border-collapse: collapse; margin-top: 8px; }
      th { font-size: 11px; color: #888; letter-spacing: 1px; padding: 8px; border-bottom: 2px solid #eee; text-align: left; }
      th:not(:first-child) { text-align: right; }
      th:nth-child(2) { text-align: center; }
      .totals { margin-top: 16px; display: flex; justify-content: flex-end; }
      .totals-box { width: 260px; }
      .totals-row { display: flex; justify-content: space-between; padding: 6px 0; font-size: 13px; color: #555; }
      .totals-row.grand { background: #1a1a2e; color: #fff; padding: 10px 14px; border-radius: 8px; margin-top: 8px; font-weight: 700; font-size: 15px; }
      .note-box { background: #fffbea; border-left: 3px solid #f0c040; border-radius: 6px; padding: 12px 16px; margin-top: 24px; font-size: 12px; color: #666; }
    </style>
  </head>
  <body>
    <div class="header">
      <div class="academy-name">Invoice</div>
      <div class="invoice-badge">${
        data.invoiceNumber ? `#${data.invoiceNumber}` : 'Invoice'
      }</div>
    </div>

    <div class="meta-grid">
      <div class="meta-block">
        <h4>DATE</h4>
        <p>${formatDate(data.date)}</p>
      </div>
      <div class="meta-block">
        <h4>DUE DATE</h4>
        <p>${formatDate(data.dueDate)}</p>
      </div>
      <div class="meta-block">
        <h4>STATUS</h4>
        <p><span class="status-pill">${(
          data.status ?? ''
        ).toUpperCase()}</span></p>
      </div>
    </div>

    <hr class="divider"/>

    <div class="bill-to">
      <h3>BILL TO</h3>
      <div class="name">${fullName}</div>
      ${
        data.student.email
          ? `<div class="contact">${data.student.email}</div>`
          : ''
      }
      ${
        data.student.phone
          ? `<div class="contact">${data.student.phone}</div>`
          : ''
      }
      ${address ? `<div class="contact">${address}</div>` : ''}
    </div>

    <hr class="divider"/>

    <h3 style="font-size:11px;color:#888;letter-spacing:1px;margin-bottom:10px;">ITEMS</h3>
    <table>
      <thead>
        <tr>
          <th>Description</th>
          <th style="text-align:center;">Qty</th>
          <th style="text-align:right;">Unit Price</th>
          <th style="text-align:right;">Tax</th>
          <th style="text-align:right;">Subtotal</th>
        </tr>
      </thead>
      <tbody>${itemsHTML}</tbody>
    </table>

    <div class="totals">
      <div class="totals-box">
        <div class="totals-row">
          <span>Subtotal</span>
          <span>${formatCurrency(data.grandTotal - data.taxTotal)}</span>
        </div>
        <div class="totals-row">
          <span>Tax</span>
          <span>${formatCurrency(data.taxTotal)}</span>
        </div>
        <div class="totals-row">
          <span>Paid</span>
          <span>${formatCurrency(data.paid)}</span>
        </div>
        <div class="totals-row grand">
          <span>GRAND TOTAL</span>
          <span>${formatCurrency(data.grandTotal)}</span>
        </div>
      </div>
    </div>

    ${
      data.note
        ? `<div class="note-box"><strong>Note:</strong> ${data.note}</div>`
        : ''
    }

    ${transactionsHTML}
  </body>
  </html>
  `;
}
