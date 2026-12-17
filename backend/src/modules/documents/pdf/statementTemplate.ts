import { escapeHtml } from '../../../core/security/htmlEscape';

export interface StatementPdfInput {
  kind: 'customer' | 'supplier';
  party: any;
  openingBalance: number;
  closingBalance: number;
  totalDebit: number;
  totalCredit: number;
  startDate?: string | null;
  endDate?: string | null;
  ledger: any[];
  companyInfo?: any;
}

const formatInr = (value: number): string =>
  Number(value || 0).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

const formatDateShort = (value: string | Date): string => {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '-';
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = d.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
};

export function getStatementTemplateHTML(input: StatementPdfInput): string {
  const {
    kind,
    party,
    openingBalance,
    closingBalance,
    totalDebit,
    totalCredit,
    startDate,
    endDate,
    ledger,
    companyInfo,
  } = input;

  const isCustomer = kind === 'customer';
  const compName = companyInfo?.businessName || companyInfo?.legalName || 'ANSHIKA ENTERPRISES';
  const compAddress = companyInfo?.addressLine1
    ? [
        companyInfo.addressLine1,
        companyInfo.addressLine2,
        companyInfo.city,
        companyInfo.state || 'Uttar Pradesh',
      ]
        .filter(Boolean)
        .join(', ') + (companyInfo.pincode ? ` - ${companyInfo.pincode}` : '')
    : 'Phoolpur, Azamgarh, Uttar Pradesh - 276304';
  const compPhone = companyInfo?.phone || companyInfo?.primaryPhone || '8840527476';
  const compEmail = companyInfo?.email || 'anshikaenterprises@gmail.com';
  const compGstin = companyInfo?.gstin || '09BZOPK7723E1Z1';
  const compBankName = companyInfo?.bankName || 'Union Bank of India';
  const compAccountNo = companyInfo?.accountNumber || '359701010036291';
  const compIfsc = companyInfo?.ifscCode || 'UBIN0535974';
  const compUpi = companyInfo?.upiId || '';

  const periodLabel =
    startDate && endDate
      ? `${formatDateShort(startDate)} to ${formatDateShort(endDate)}`
      : startDate
      ? `From ${formatDateShort(startDate)}`
      : endDate
      ? `Up to ${formatDateShort(endDate)}`
      : 'All Historical Transactions';

  const statusNote =
    closingBalance === 0
      ? '(Settled / चुकता)'
      : isCustomer
      ? closingBalance > 0
        ? '(You Get / लेना है)'
        : '(Advance Credit / एडवांस जमा)'
      : closingBalance > 0
      ? '(You Give / देना है)'
      : '(Advance Paid / एडवांस दिया)';

  const showOpeningRow = openingBalance !== 0 || Boolean(startDate);

  const openingRowHtml = showOpeningRow
    ? `<tr class="op-row">
        <td>1</td>
        <td class="mono">${startDate ? escapeHtml(formatDateShort(startDate)) : 'Prior'}</td>
        <td class="mono muted">OP-BAL</td>
        <td><strong>Opening Balance b/f (पिछला बकाया)</strong></td>
        <td class="num dr">${openingBalance > 0 ? formatInr(openingBalance) : '-'}</td>
        <td class="num cr">${openingBalance < 0 ? formatInr(Math.abs(openingBalance)) : '-'}</td>
        <td class="num bal">${formatInr(openingBalance)}</td>
      </tr>`
    : '';

  const entryRowsHtml =
    ledger.length === 0 && !showOpeningRow
      ? `<tr><td colspan="7" class="empty-cell">No transactions recorded for this period.</td></tr>`
      : ledger
          .map((entry: any, idx: number) => {
            const isPayment = entry.type === 'PAYMENT';
            const isDebitPayment =
              isPayment &&
              (isCustomer ? entry.paymentType === 'MONEY_OUT' : entry.paymentType === 'MONEY_IN');
            const dr = !isPayment
              ? Number(entry.grandTotal || 0)
              : isDebitPayment
              ? Number(entry.amount || 0)
              : 0;
            const cr = isPayment && !isDebitPayment ? Number(entry.amount || 0) : 0;
            const rowNo = showOpeningRow ? idx + 2 : idx + 1;
            const title = isPayment
              ? entry.paymentType === 'MONEY_IN'
                ? 'Payment In'
                : 'Payment Out'
              : isCustomer
              ? 'Sales Invoice'
              : 'Purchase Bill';
            const details = isPayment
              ? `Payment via ${
                  entry.paymentMode === 'SCRAP'
                    ? 'Battery Scrap (कबाड़)'
                    : entry.paymentMode || 'Cash'
                }${entry.notes ? ` • ${entry.notes}` : ''}`
              : entry.items
                  ?.map((it: any) => `${it.productId?.name || 'Product'} (x${it.quantity || 1})`)
                  .join(', ') || (isCustomer ? 'Sales Invoice' : 'Purchase Bill');

            return `<tr>
              <td class="muted">${rowNo}</td>
              <td class="mono">${escapeHtml(formatDateShort(entry.date))}</td>
              <td class="mono">${escapeHtml(entry.invoiceNumber || entry.referenceId || '-')}</td>
              <td>
                <div class="part-title">${escapeHtml(title)}</div>
                <div class="part-sub">${escapeHtml(details)}</div>
              </td>
              <td class="num dr">${dr > 0 ? formatInr(dr) : '-'}</td>
              <td class="num cr">${cr > 0 ? formatInr(cr) : '-'}</td>
              <td class="num bal">${formatInr(Number(entry.runningBalance ?? 0))}</td>
            </tr>`;
          })
          .join('');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>Account Statement - ${escapeHtml(party?.name || 'Party')}</title>
  <style>
    @page { size: A4 portrait; margin: 10mm; }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 0;
      font-family: 'Segoe UI', 'Noto Sans Devanagari', Arial, sans-serif;
      color: #0f172a;
      background: #ffffff;
      font-size: 11px;
      line-height: 1.45;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    .header {
      display: table;
      width: 100%;
      border-bottom: 2px solid #0f172a;
      padding-bottom: 10px;
      margin-bottom: 14px;
    }
    .header-left, .header-right {
      display: table-cell;
      vertical-align: top;
    }
    .header-left { width: 62%; padding-right: 12px; }
    .header-right { width: 38%; text-align: right; }
    .comp-name {
      margin: 0 0 3px 0;
      font-size: 20px;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: -0.3px;
      color: #020617;
    }
    .comp-meta { margin: 2px 0; font-size: 10.5px; color: #334155; }
    .badge {
      display: inline-block;
      background: #0f172a;
      color: #ffffff;
      padding: 5px 10px;
      border-radius: 4px;
      font-size: 12px;
      font-weight: 800;
      letter-spacing: 0.6px;
      text-transform: uppercase;
      margin-bottom: 6px;
    }
    .party-box {
      display: table;
      width: 100%;
      background: #f8fafc;
      border: 1px solid #cbd5e1;
      border-radius: 6px;
      padding: 10px 12px;
      margin-bottom: 14px;
    }
    .party-left, .party-right {
      display: table-cell;
      vertical-align: top;
    }
    .party-left { width: 58%; padding-right: 12px; }
    .party-right { width: 42%; }
    .eyebrow {
      font-size: 9px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.6px;
      color: #64748b;
      margin: 0 0 3px 0;
    }
    .party-name { font-size: 15px; font-weight: 700; color: #020617; margin: 0 0 3px 0; }
    .summary-card {
      background: #ffffff;
      border: 1px solid #cbd5e1;
      border-radius: 5px;
      padding: 8px 10px;
    }
    .summary-table { width: 100%; border-collapse: collapse; }
    .summary-table td { padding: 2.5px 0; font-size: 11px; border: none; }
    .summary-table td.val { text-align: right; font-weight: 700; font-variant-numeric: tabular-nums; }
    .summary-table tr.net-row td {
      padding-top: 6px;
      border-top: 1px solid #cbd5e1;
      font-size: 12.5px;
      font-weight: 800;
      color: #020617;
    }
    .status-note {
      text-align: right;
      font-size: 9.5px;
      font-weight: 700;
      color: #b45309;
      margin-top: 2px;
    }
    table.ledger {
      width: 100%;
      border-collapse: collapse;
      border: 1px solid #cbd5e1;
      margin-bottom: 16px;
      page-break-inside: auto;
    }
    table.ledger thead { display: table-header-group; }
    table.ledger tfoot { display: table-row-group; }
    table.ledger tr { break-inside: avoid; page-break-inside: avoid; }
    table.ledger th {
      background: #f1f5f9;
      border-bottom: 1px solid #94a3b8;
      padding: 6px 6px;
      text-align: left;
      font-size: 9.5px;
      font-weight: 700;
      text-transform: uppercase;
      color: #334155;
    }
    table.ledger th.num, table.ledger td.num { text-align: right; }
    table.ledger td {
      padding: 6px 6px;
      border-bottom: 1px solid #e2e8f0;
      vertical-align: top;
      font-size: 10.5px;
    }
    table.ledger tr.op-row { background: #f8fafc; }
    table.ledger tfoot td {
      background: #f1f5f9;
      border-top: 2px solid #94a3b8;
      font-weight: 800;
      padding: 7px 6px;
      font-size: 11px;
    }
    .mono { font-family: Consolas, 'Courier New', monospace; font-size: 10px; }
    .num { font-family: Consolas, 'Courier New', monospace; font-variant-numeric: tabular-nums; white-space: nowrap; }
    .dr { color: #dc2626; font-weight: 600; }
    .cr { color: #059669; font-weight: 600; }
    .bal { color: #0f172a; font-weight: 700; }
    .muted { color: #64748b; }
    .part-title { font-weight: 600; color: #0f172a; }
    .part-sub { font-size: 9.5px; color: #475569; margin-top: 1px; }
    .empty-cell { text-align: center; padding: 18px; color: #64748b; }
    .footer {
      display: table;
      width: 100%;
      border-top: 1px solid #cbd5e1;
      padding-top: 12px;
      break-inside: avoid;
      page-break-inside: avoid;
    }
    .footer-left, .footer-right {
      display: table-cell;
      vertical-align: bottom;
    }
    .footer-left { width: 55%; }
    .footer-right { width: 45%; text-align: right; }
    .bank-box {
      background: #f8fafc;
      border: 1px solid #cbd5e1;
      border-radius: 5px;
      padding: 8px 10px;
      font-size: 10.5px;
    }
    .sign-line {
      width: 180px;
      border-top: 1px solid #64748b;
      margin: 34px 0 4px auto;
      padding-top: 4px;
      font-size: 10px;
      color: #475569;
    }
  </style>
</head>
<body>
  <div class="header">
    <div class="header-left">
      <h1 class="comp-name">${escapeHtml(compName)}</h1>
      <p class="comp-meta">${escapeHtml(compAddress)}</p>
      <p class="comp-meta">Phone: <strong>${escapeHtml(compPhone)}</strong> | Email: ${escapeHtml(compEmail)}</p>
      <p class="comp-meta"><strong>GSTIN: ${escapeHtml(compGstin)}</strong></p>
    </div>
    <div class="header-right">
      <div class="badge">STATEMENT OF ACCOUNT</div>
      <p class="comp-meta">Statement Date: <strong>${escapeHtml(formatDateShort(new Date()))}</strong></p>
      <p class="comp-meta">Period: <strong>${escapeHtml(periodLabel)}</strong></p>
    </div>
  </div>

  <div class="party-box">
    <div class="party-left">
      <p class="eyebrow">Statement For (${isCustomer ? 'Customer' : 'Supplier'}):</p>
      <p class="party-name">${escapeHtml(party?.name || '-')}</p>
      ${party?.phone ? `<p class="comp-meta">Phone: <strong>${escapeHtml(party.phone)}</strong></p>` : ''}
      ${party?.address ? `<p class="comp-meta">${escapeHtml(party.address)}</p>` : ''}
      <p class="comp-meta">GSTIN: <strong>${escapeHtml(party?.gstNumber || 'Unregistered / NA')}</strong></p>
    </div>
    <div class="party-right">
      <div class="summary-card">
        <table class="summary-table">
          <tr>
            <td class="muted">Opening Balance:</td>
            <td class="val">₹${formatInr(openingBalance)}</td>
          </tr>
          <tr>
            <td class="muted">Total Billed (Dr):</td>
            <td class="val dr">₹${formatInr(totalDebit)}</td>
          </tr>
          <tr>
            <td class="muted">Total Paid (Cr):</td>
            <td class="val cr">₹${formatInr(totalCredit)}</td>
          </tr>
          <tr class="net-row">
            <td>Net Due Balance:</td>
            <td class="val">₹${formatInr(Math.abs(closingBalance))}</td>
          </tr>
        </table>
        <div class="status-note">${escapeHtml(statusNote)}</div>
      </div>
    </div>
  </div>

  <table class="ledger">
    <thead>
      <tr>
        <th style="width: 28px;">#</th>
        <th style="width: 72px;">Date</th>
        <th style="width: 82px;">Voucher #</th>
        <th>Particulars</th>
        <th class="num" style="width: 78px;">Debit (₹)</th>
        <th class="num" style="width: 78px;">Credit (₹)</th>
        <th class="num" style="width: 86px;">Balance (₹)</th>
      </tr>
    </thead>
    <tbody>
      ${openingRowHtml}
      ${entryRowsHtml}
    </tbody>
    <tfoot>
      <tr>
        <td colspan="4" style="text-align: right; text-transform: uppercase;">Statement Period Totals:</td>
        <td class="num dr">₹${formatInr(totalDebit)}</td>
        <td class="num cr">₹${formatInr(totalCredit)}</td>
        <td class="num bal">₹${formatInr(closingBalance)}</td>
      </tr>
    </tfoot>
  </table>

  <div class="footer">
    <div class="footer-left">
      <div class="bank-box">
        <p class="eyebrow" style="margin-bottom: 4px;">Payment / Bank Transfer Info:</p>
        <div>Bank: <strong>${escapeHtml(compBankName)}</strong></div>
        <div>A/C No: <strong class="mono">${escapeHtml(compAccountNo)}</strong></div>
        <div>IFSC Code: <strong class="mono">${escapeHtml(compIfsc)}</strong></div>
        ${compUpi ? `<div>UPI ID: <strong class="mono">${escapeHtml(compUpi)}</strong></div>` : ''}
      </div>
    </div>
    <div class="footer-right">
      <div style="font-weight: 700; font-size: 11px;">For ${escapeHtml(compName)}</div>
      <div class="sign-line">Authorized Signatory</div>
    </div>
  </div>
</body>
</html>`;
}
