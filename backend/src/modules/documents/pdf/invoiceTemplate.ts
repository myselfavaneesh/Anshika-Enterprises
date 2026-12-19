import { escapeHtml } from '../../../core/security/htmlEscape';
import { numberToWords } from './numberToWords';

const SHOP_STATE_CODE = '09';

function sanitizeSignatureSrc(src: unknown): string | null {
  if (typeof src !== 'string') return null;
  const trimmed = src.trim();
  if (/^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/i.test(trimmed)) {
    return trimmed;
  }
  return null;
}

export const formatPaymentMode = (mode: string): string => {
  if (!mode) return 'Payment';
  if (mode === 'SCRAP') return 'Scrap (Old Battery)';
  if (mode === 'CASH') return 'Cash';
  if (mode === 'UPI') return 'UPI';
  if (mode === 'BANK' || mode === 'BANK_TRANSFER') return 'Bank Transfer';
  if (mode === 'CHEQUE') return 'Cheque';
  if (mode === 'CREDIT_CARD' || mode === 'CARD') return 'Credit Card';
  if (mode === 'BAJAJ_FINANCE') return 'Bajaj Finance';
  return mode;
};

export const getTemplateHTML = (
  type: 'TAX INVOICE' | 'QUOTATION',
  data: any,
  items: any[],
  customer: any,
  companyInfo?: any
): string => {
  const isBillOfSupply = data?.documentType === 'BILL_OF_SUPPLY' || data?.invoiceType === 'COMPOSITION';
  const isNonGst = data?.invoiceType === 'NON_GST' || isBillOfSupply;

  const rawPayments = data?.payments || data?.salePayments || [];
  const paymentsList = Array.isArray(rawPayments)
    ? rawPayments.filter((p: any) => Number(p.amount || 0) > 0)
    : [];
  const totalPaid = paymentsList.reduce((sum: number, p: any) => sum + Number(p.amount || 0), 0);
  const invoiceGrandTotal = Number(data?.grandTotal || 0);
  const balanceDue = Math.max(0, invoiceGrandTotal - totalPaid);

  const compName = companyInfo?.businessName || companyInfo?.legalName || 'ANSHIKA ENTERPRISES';
  const compAddress =
    [
      companyInfo?.addressLine1,
      companyInfo?.addressLine2,
      companyInfo?.city,
      companyInfo?.district,
      companyInfo?.state,
      companyInfo?.pincode ? '-' + companyInfo.pincode : '',
    ]
      .filter(Boolean)
      .join(', ') || 'Phoolpur, Azamgarh, Uttar Pradesh - 276304';
  const compState = companyInfo?.state || 'Uttar Pradesh';
  const compStateCode = companyInfo?.gstStateCode || SHOP_STATE_CODE;
  const compPhone = companyInfo?.primaryPhone || '8840527476';
  const compGstin = companyInfo?.gstin || '09BZOPK7723E1Z1';
  const compBank = companyInfo?.bankName || 'Union Bank of India';
  const compAcc = companyInfo?.accountNumber || '359701010036291';
  const compIfsc = companyInfo?.ifscCode || 'UBIN0535974';
  const compUpi = companyInfo?.upiId || '';
  const compTerms =
    companyInfo?.invoiceFooterTerms ||
    `We declare that this ${type === 'QUOTATION' ? 'quotation' : 'invoice'} shows the actual price of the goods described and that all particulars are true and correct.`;
  const showBank = companyInfo?.showBankOnInvoice !== false;
  const showSignature =
    companyInfo?.showSignature !== false && companyInfo?.showSignatureOnInvoice !== false;
  const compSignature = showSignature ? sanitizeSignatureSrc(companyInfo?.signatureUrl) : null;

  const customerStateCode = customer?.stateCode || data?.placeOfSupplyCode || compStateCode;
  const isInterState = customerStateCode !== compStateCode;

  let docTitle = 'TAX INVOICE';
  if (type === 'QUOTATION') {
    docTitle = data?.invoiceType === 'NON_GST' ? 'ESTIMATE' : 'QUOTATION';
  } else if (isBillOfSupply) {
    docTitle = 'BILL OF SUPPLY';
  } else if (data?.invoiceType === 'NON_GST') {
    docTitle = 'ESTIMATE';
  } else if (data?.documentType === 'PROFORMA') {
    docTitle = 'PROFORMA INVOICE';
  } else if (data?.documentType === 'CHALLAN') {
    docTitle = 'DELIVERY CHALLAN';
  }

  const docNumber = type === 'TAX INVOICE' ? data?.invoiceNumber : data?.quotationNumber;
  const docDate = new Date(data?.createdAt || Date.now()).toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: '2-digit',
  });
  const validUntil = data?.validUntil
    ? new Date(data.validUntil).toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: '2-digit',
      })
    : '-';

  const totalQty = items.reduce((sum: number, item: any) => sum + Number(item.quantity || 0), 0);
  const totalItemsCount = items.length;

  const itemsRowsHtml = items
    .map((item: any, index: number) => {
      const qtyNum = Number(item.quantity || 0);
      const wattageNum = Number(item.wattage || 0);
      const unitPriceNum = Number(item.unitPrice || 0);
      const taxableUnitNum = Number(item.taxableUnitPrice || 0);
      const taxableTotalNum = Number(item.taxableTotalPrice || 0);
      const totalPriceNum = Number(item.totalPrice || 0);
      const cgstNum = Number(item.cgstAmount || 0);
      const sgstNum = Number(item.sgstAmount || 0);
      const igstNum = Number(item.igstAmount || 0);

      const wattageHtml =
        wattageNum > 0
          ? `<div style="font-size: 10px; color: #555; margin-top: 2px;">(${qtyNum} units × ${wattageNum}W = ${qtyNum * wattageNum}W @ ₹${(unitPriceNum || taxableUnitNum / (qtyNum * wattageNum)).toFixed(2)}/W)</div>`
          : '';
      const serialsHtml =
        item.serialNumbers && item.serialNumbers.length > 0
          ? `<div style="font-size: 10px; color: #555; margin-top: 2px;">SN: ${escapeHtml(item.serialNumbers.join(', '))}</div>`
          : '';

      const rateVal = (taxableUnitNum || unitPriceNum || 0).toFixed(2);
      const amountVal = (taxableTotalNum || totalPriceNum || 0).toFixed(2);
      const gstRate = Number(item.gstRate || data?.taxRate || 0);
      const halfRate = gstRate / 2;
      const prodObj =
        typeof item.productId === 'object' && item.productId !== null
          ? item.productId
          : typeof item.product === 'object' && item.product !== null
          ? item.product
          : null;
      const prodName = escapeHtml(prodObj?.name || item.name || item.productName || 'Item Name');
      const unitVal = escapeHtml(item.unit || prodObj?.unit || 'PC');
      const hsnVal = escapeHtml(item.hsnCode || prodObj?.hsnCode || '-');

      return `
      <tr>
        <td style="text-align: center; vertical-align: top; border-right: 1px solid #000; border-bottom: 1px solid #000; padding: 4px 6px;">${index + 1}</td>
        <td style="text-align: left; vertical-align: top; border-right: 1px solid #000; border-bottom: 1px solid #000; padding: 4px 6px;">
          <div style="font-weight: bold; color: #000;">${prodName}</div>
          ${wattageHtml}
          ${serialsHtml}
        </td>
        <td style="text-align: center; vertical-align: top; border-right: 1px solid #000; border-bottom: 1px solid #000; padding: 4px 6px;">${hsnVal}</td>
        <td style="text-align: center; vertical-align: top; border-right: 1px solid #000; border-bottom: 1px solid #000; font-weight: bold;">${qtyNum}</td>
        <td style="text-align: center; vertical-align: top; border-right: 1px solid #000; border-bottom: 1px solid #000; padding: 4px 6px;">${unitVal}</td>
        <td style="text-align: right; vertical-align: top; border-right: 1px solid #000; border-bottom: 1px solid #000; padding: 4px 6px;">${rateVal}</td>
        ${
          !isNonGst
            ? isInterState
              ? `
            <td style="text-align: center; vertical-align: top; border-right: 1px solid #000; border-bottom: 1px solid #000; padding: 4px 6px;">${gstRate}%</td>
            <td style="text-align: right; vertical-align: top; border-right: 1px solid #000; border-bottom: 1px solid #000; padding: 4px 6px;">${(igstNum || cgstNum + sgstNum).toFixed(2)}</td>
          `
              : `
            <td style="text-align: center; vertical-align: top; border-right: 1px solid #000; border-bottom: 1px solid #000; padding: 4px 6px;">${halfRate}%</td>
            <td style="text-align: right; vertical-align: top; border-right: 1px solid #000; border-bottom: 1px solid #000; padding: 4px 6px;">${cgstNum.toFixed(2)}</td>
            <td style="text-align: center; vertical-align: top; border-right: 1px solid #000; border-bottom: 1px solid #000; padding: 4px 6px;">${halfRate}%</td>
            <td style="text-align: right; vertical-align: top; border-right: 1px solid #000; border-bottom: 1px solid #000; padding: 4px 6px;">${sgstNum.toFixed(2)}</td>
          `
            : ''
        }
        <td style="text-align: right; vertical-align: top; border-bottom: 1px solid #000; padding: 4px 6px; font-weight: bold;">${amountVal}</td>
      </tr>
    `;
    })
    .join('');

  const colSpanCount = isNonGst ? 7 : isInterState ? 9 : 11;

  const servicesRowsHtml = (data?.services || [])
    .map(
      (service: any) => `
    <tr>
      <td colspan="${colSpanCount - 1}" style="text-align: right; font-style: italic; font-weight: 600; border-right: 1px solid #000; border-bottom: 1px solid #000; padding: 4px 6px;">
        ${escapeHtml(service.name)} ${!isNonGst && service.gstRate ? `(${Number(service.gstRate)}%)` : ''}
      </td>
      <td style="text-align: right; font-weight: bold; border-bottom: 1px solid #000; padding: 4px 6px;">
        ${Number(service.taxableAmount || service.amount || 0).toFixed(2)}
      </td>
    </tr>
  `
    )
    .join('');

  const hsnMap: Record<
    string,
    { hsnCode: string; taxableValue: number; gstRate: number; cgst: number; sgst: number; igst: number; totalTax: number }
  > = {};
  if (!isNonGst) {
    items.forEach((item: any) => {
      const prodObj =
        typeof item.productId === 'object' && item.productId !== null
          ? item.productId
          : typeof item.product === 'object' && item.product !== null
          ? item.product
          : null;
      const hsn = String(item.hsnCode || prodObj?.hsnCode || '-');
      const rate = Number(item.gstRate || 0);
      const key = `${hsn}_${rate}`;
      if (!hsnMap[key]) {
        hsnMap[key] = { hsnCode: hsn, taxableValue: 0, gstRate: rate, cgst: 0, sgst: 0, igst: 0, totalTax: 0 };
      }
      hsnMap[key].taxableValue += Number(item.taxableTotalPrice || item.totalPrice || 0);
      if (isInterState) {
        hsnMap[key].igst += Number(item.igstAmount || Number(item.cgstAmount || 0) + Number(item.sgstAmount || 0));
      } else {
        hsnMap[key].cgst += Number(item.cgstAmount || 0);
        hsnMap[key].sgst += Number(item.sgstAmount || 0);
      }
      hsnMap[key].totalTax = hsnMap[key].cgst + hsnMap[key].sgst + hsnMap[key].igst;
    });
  }
  const hsnSummaryList = Object.values(hsnMap);

  const discountNum = Number(data?.discount || 0);
  const taxableAmountNum = Number(data?.taxableAmount || 0);
  const cgstTotalNum = Number(data?.cgstAmount || 0);
  const sgstTotalNum = Number(data?.sgstAmount || 0);
  const igstTotalNum = Number(data?.igstAmount || data?.taxAmount || 0);
  const roundOffNum = Number(data?.roundOff || 0);

  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeHtml(docTitle)} ${escapeHtml(docNumber || '')}</title>
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap');
    @page { size: A4 portrait; margin: 10mm; }
    html, body { font-family: 'Inter', Arial, sans-serif; -webkit-print-color-adjust: exact; print-color-adjust: exact; background-color: #ffffff; margin: 0; padding: 0; color: #000; font-size: 11px; }
    .invoice-card { width: 100%; min-height: 276mm; margin: 0 auto; background: #ffffff; padding: 12px; border: 1px solid #000; box-sizing: border-box; display: flex; flex-direction: column; }
    .items-table-wrap { flex: 1; display: flex; flex-direction: column; }
    .items-table-wrap > table { flex: 1; height: 100%; }
    .spacer-row { height: 100%; }
    .spacer-row td { height: 100%; min-height: 24px; }
    table { width: 100%; border-collapse: collapse; }
    .border-all { border: 1px solid #000; }
  </style>
</head>
<body>
  <div class="invoice-card">
    <h1 style="text-align: center; font-size: 18px; font-weight: bold; text-transform: uppercase; margin: 0 0 ${isBillOfSupply ? '3px' : '10px'} 0; color: #000;">
      ${escapeHtml(docTitle)}
    </h1>
    ${
      isBillOfSupply
        ? `
      <div style="text-align: center; font-size: 11px; font-weight: bold; color: #1e293b; margin-top: 0; margin-bottom: 10px; font-style: italic;">
        Composition taxable person, not eligible to collect tax on supplies
      </div>
    `
        : ''
    }

    <table class="border-all" style="margin-bottom: 0;">
      <tr>
        <td style="width: 50%; vertical-align: top; border-right: 1px solid #000; padding: 0;">
          <div style="padding: 6px; border-bottom: 1px solid #000;">
            <div style="font-weight: 600; color: #555; font-size: 10px; margin-bottom: 1px;">Company</div>
            <div style="font-weight: bold; font-size: 13px;">${escapeHtml(compName)}</div>
            <div>${escapeHtml(compAddress)}</div>
            <div>State Name: ${escapeHtml(compState)}, Code: ${escapeHtml(compStateCode)}</div>
            <div>Contact: ${escapeHtml(compPhone)}</div>
          </div>
          <div style="padding: 6px;">
            <div style="font-weight: 600; color: #555; font-size: 10px; margin-bottom: 1px;">Buyer (Bill to)</div>
            <div style="font-weight: bold; font-size: 13px;">${escapeHtml(customer?.name || 'Customer Name')}</div>
            <div>${escapeHtml(customer?.address || 'Address Line')}</div>
            <div>State Name: ${escapeHtml(customer?.state || 'Uttar Pradesh')}, Code: ${escapeHtml(customer?.stateCode || '09')}</div>
            <div>Contact: ${escapeHtml(customer?.phone || '-')}</div>
            ${customer?.gstNumber ? `<div>GSTIN/UIN: <span style="font-weight: bold;">${escapeHtml(customer.gstNumber)}</span></div>` : ''}
          </div>
        </td>

        <td style="width: 50%; vertical-align: top; padding: 0;">
          ${
            type === 'TAX INVOICE'
              ? `
            <table style="width: 100%;">
              <tr>
                <td style="width: 50%; padding: 6px; border-right: 1px solid #000; border-bottom: 1px solid #000; vertical-align: top;">
                  <div style="font-weight: 600; color: #555; font-size: 10px;">${isBillOfSupply ? 'Bill of Supply No.' : 'Invoice No.'}</div>
                  <div style="font-weight: bold; font-size: 12px;">${escapeHtml(docNumber || '-')}</div>
                </td>
                <td style="width: 50%; padding: 6px; border-bottom: 1px solid #000; vertical-align: top;">
                  <div style="font-weight: 600; color: #555; font-size: 10px;">Dated</div>
                  <div style="font-weight: bold; font-size: 12px;">${escapeHtml(docDate)}</div>
                </td>
              </tr>
              <tr>
                <td colspan="2" style="padding: 6px; border-bottom: 1px solid #000; vertical-align: top;">
                  <div style="font-weight: 600; color: #555; font-size: 10px;">Place of Supply</div>
                  <div style="font-weight: bold; font-size: 12px;">${escapeHtml(data?.placeOfSupply || customer?.state || 'Uttar Pradesh')} (${escapeHtml(data?.placeOfSupplyCode || customer?.stateCode || '09')})</div>
                </td>
              </tr>
              ${
                data?.eInvoiceAckNo || data?.eWayBillNo
                  ? `
                <tr>
                  ${
                    data?.eInvoiceAckNo
                      ? `
                    <td style="padding: 6px; border-right: 1px solid #000; vertical-align: top;">
                      <div style="font-weight: 600; color: #555; font-size: 10px;">E-Invoice Ack No.</div>
                      <div style="font-weight: bold; font-size: 10px;">${escapeHtml(data.eInvoiceAckNo)}</div>
                    </td>
                  `
                      : ''
                  }
                  ${
                    data?.eWayBillNo
                      ? `
                    <td style="padding: 6px; vertical-align: top;" ${!data?.eInvoiceAckNo ? 'colspan="2"' : ''}>
                      <div style="font-weight: 600; color: #555; font-size: 10px;">E-Way Bill No.</div>
                      <div style="font-weight: bold; font-size: 10px;">${escapeHtml(data.eWayBillNo)}</div>
                    </td>
                  `
                      : ''
                  }
                </tr>
              `
                  : ''
              }
            </table>
          `
              : `
            <table style="width: 100%;">
              <tr>
                <td style="padding: 6px; border-bottom: 1px solid #000;">
                  <table style="width: 100%;">
                    <tr>
                      <td style="vertical-align: top;">
                        <div style="font-weight: 600; color: #555; font-size: 10px;">Quotation No.</div>
                        <div style="font-weight: bold; font-size: 12px;">${escapeHtml(docNumber || '-')}</div>
                      </td>
                      <td style="text-align: right; vertical-align: top;">
                        <div style="font-weight: 600; color: #555; font-size: 10px;">Dated</div>
                        <div style="font-weight: bold; font-size: 12px;">${escapeHtml(docDate)}</div>
                      </td>
                    </tr>
                  </table>
                </td>
              </tr>
              <tr>
                <td style="padding: 6px;">
                  <div style="font-weight: 600; color: #555; font-size: 10px;">Valid Until</div>
                  <div style="font-weight: bold; font-size: 12px;">${escapeHtml(validUntil)}</div>
                </td>
              </tr>
            </table>
          `
          }
        </td>
      </tr>
    </table>

    <div class="items-table-wrap">
    <table class="border-all" style="border-top: none; margin-bottom: 0;">
      <thead>
        <tr style="background-color: #ffffff; border-bottom: 1px solid #000;">
          <th style="width: 30px; border-right: 1px solid #000; padding: 4px; text-align: center;">SN</th>
          <th style="border-right: 1px solid #000; padding: 4px; text-align: left;">Description of Goods</th>
          <th style="width: 60px; border-right: 1px solid #000; padding: 4px; text-align: center;">HSN/SAC</th>
          <th style="width: 40px; border-right: 1px solid #000; padding: 4px; text-align: center;">Qty</th>
          <th style="width: 40px; border-right: 1px solid #000; padding: 4px; text-align: center;">Unit</th>
          <th style="width: 70px; border-right: 1px solid #000; padding: 4px; text-align: right;">${isNonGst ? 'Rate' : 'Taxable Rate'}</th>
          ${
            !isNonGst
              ? isInterState
                ? `
              <th style="width: 50px; border-right: 1px solid #000; padding: 4px; text-align: center;">IGST %</th>
              <th style="width: 65px; border-right: 1px solid #000; padding: 4px; text-align: right;">IGST Amt</th>
            `
                : `
              <th style="width: 45px; border-right: 1px solid #000; padding: 4px; text-align: center;">CGST %</th>
              <th style="width: 55px; border-right: 1px solid #000; padding: 4px; text-align: right;">CGST Amt</th>
              <th style="width: 45px; border-right: 1px solid #000; padding: 4px; text-align: center;">SGST %</th>
              <th style="width: 55px; border-right: 1px solid #000; padding: 4px; text-align: right;">SGST Amt</th>
            `
              : ''
          }
          <th style="width: 80px; padding: 4px; text-align: right;">Amount</th>
        </tr>
      </thead>
      <tbody>
        ${itemsRowsHtml}
        <tr class="spacer-row">
          <td style="border-right: 1px solid #000; border-bottom: 1px solid #000;"></td>
          <td style="border-right: 1px solid #000; border-bottom: 1px solid #000;"></td>
          <td style="border-right: 1px solid #000; border-bottom: 1px solid #000;"></td>
          <td style="border-right: 1px solid #000; border-bottom: 1px solid #000;"></td>
          <td style="border-right: 1px solid #000; border-bottom: 1px solid #000;"></td>
          <td style="border-right: 1px solid #000; border-bottom: 1px solid #000;"></td>
          ${
            !isNonGst
              ? isInterState
                ? `
              <td style="border-right: 1px solid #000; border-bottom: 1px solid #000;"></td>
              <td style="border-right: 1px solid #000; border-bottom: 1px solid #000;"></td>
            `
                : `
              <td style="border-right: 1px solid #000; border-bottom: 1px solid #000;"></td>
              <td style="border-right: 1px solid #000; border-bottom: 1px solid #000;"></td>
              <td style="border-right: 1px solid #000; border-bottom: 1px solid #000;"></td>
              <td style="border-right: 1px solid #000; border-bottom: 1px solid #000;"></td>
            `
              : ''
          }
          <td style="border-bottom: 1px solid #000;"></td>
        </tr>
        ${servicesRowsHtml}

        ${
          discountNum > 0
            ? `
          <tr>
            <td colspan="${colSpanCount - 1}" style="text-align: right; font-style: italic; font-weight: 600; border-right: 1px solid #000; border-bottom: 1px solid #000; padding: 4px 6px;">Discount</td>
            <td style="text-align: right; font-weight: bold; border-bottom: 1px solid #000; padding: 4px 6px; color: #dc2626;">- ${discountNum.toFixed(2)}</td>
          </tr>
        `
            : ''
        }

        ${
          !isNonGst
            ? `
          <tr>
            <td colspan="${colSpanCount - 1}" style="text-align: right; font-style: italic; font-weight: 600; border-right: 1px solid #000; border-bottom: 1px solid #000; padding: 4px 6px;">Taxable Value</td>
            <td style="text-align: right; font-weight: bold; border-bottom: 1px solid #000; padding: 4px 6px;">${taxableAmountNum.toFixed(2)}</td>
          </tr>
          ${
            isInterState
              ? `
            <tr>
              <td colspan="${colSpanCount - 1}" style="text-align: right; font-style: italic; font-weight: 600; border-right: 1px solid #000; border-bottom: 1px solid #000; padding: 4px 6px;">IGST</td>
              <td style="text-align: right; font-weight: bold; border-bottom: 1px solid #000; padding: 4px 6px;">${igstTotalNum.toFixed(2)}</td>
            </tr>
          `
              : `
            <tr>
              <td colspan="${colSpanCount - 1}" style="text-align: right; font-style: italic; font-weight: 600; border-right: 1px solid #000; border-bottom: 1px solid #000; padding: 4px 6px;">CGST</td>
              <td style="text-align: right; font-weight: bold; border-bottom: 1px solid #000; padding: 4px 6px;">${cgstTotalNum.toFixed(2)}</td>
            </tr>
            <tr>
              <td colspan="${colSpanCount - 1}" style="text-align: right; font-style: italic; font-weight: 600; border-right: 1px solid #000; border-bottom: 1px solid #000; padding: 4px 6px;">SGST</td>
              <td style="text-align: right; font-weight: bold; border-bottom: 1px solid #000; padding: 4px 6px;">${sgstTotalNum.toFixed(2)}</td>
            </tr>
          `
          }
          ${
            roundOffNum !== 0
              ? `
            <tr>
              <td colspan="${colSpanCount - 1}" style="text-align: right; font-style: italic; font-weight: 600; border-right: 1px solid #000; border-bottom: 1px solid #000; padding: 4px 6px;">Round Off</td>
              <td style="text-align: right; font-weight: bold; border-bottom: 1px solid #000; padding: 4px 6px;">${roundOffNum > 0 ? '+' : ''}${roundOffNum.toFixed(2)}</td>
            </tr>
          `
              : ''
          }
        `
            : ''
        }

        <tr style="background-color: #f8fafc;">
          <td colspan="${colSpanCount - 1}" style="text-align: right; font-weight: bold; border-right: 1px solid #000; border-bottom: 1px solid #000; padding: 5px;">Grand Total</td>
          <td style="text-align: right; font-weight: bold; font-size: 13px; border-bottom: 1px solid #000; padding: 5px;">₹ ${invoiceGrandTotal.toFixed(2)}</td>
        </tr>
      </tbody>
    </table>
    </div>

    ${
      !isNonGst && hsnSummaryList.length > 0
        ? `
      <table class="border-all" style="border-top: none; margin-bottom: 0;">
        <thead>
          <tr style="background-color: #f8fafc; border-bottom: 1px solid #000;">
            <th colspan="${isInterState ? 5 : 7}" style="text-align: center; font-size: 9px; padding: 3px;">HSN/SAC Wise Tax Summary</th>
          </tr>
          <tr style="font-size: 9px; border-bottom: 1px solid #000;">
            <th style="padding: 3px; border-right: 1px solid #000; text-align: center;">HSN/SAC</th>
            <th style="padding: 3px; border-right: 1px solid #000; text-align: right;">Taxable Value</th>
            ${
              isInterState
                ? `
              <th style="padding: 3px; border-right: 1px solid #000; text-align: center;">IGST Rate</th>
              <th style="padding: 3px; border-right: 1px solid #000; text-align: right;">IGST Amt</th>
            `
                : `
              <th style="padding: 3px; border-right: 1px solid #000; text-align: center;">CGST Rate</th>
              <th style="padding: 3px; border-right: 1px solid #000; text-align: right;">CGST Amt</th>
              <th style="padding: 3px; border-right: 1px solid #000; text-align: center;">SGST Rate</th>
              <th style="padding: 3px; border-right: 1px solid #000; text-align: right;">SGST Amt</th>
            `
            }
            <th style="padding: 3px; text-align: right;">Total Tax</th>
          </tr>
        </thead>
        <tbody>
          ${hsnSummaryList
            .map(
              (row) => `
            <tr style="font-size: 9px; border-bottom: 1px solid #000;">
              <td style="text-align: center; border-right: 1px solid #000; padding: 2px 4px;">${escapeHtml(row.hsnCode)}</td>
              <td style="text-align: right; border-right: 1px solid #000; padding: 2px 4px;">${row.taxableValue.toFixed(2)}</td>
              ${
                isInterState
                  ? `
                <td style="text-align: center; border-right: 1px solid #000; padding: 2px 4px;">${row.gstRate}%</td>
                <td style="text-align: right; border-right: 1px solid #000; padding: 2px 4px;">${row.igst.toFixed(2)}</td>
              `
                  : `
                <td style="text-align: center; border-right: 1px solid #000; padding: 2px 4px;">${row.gstRate / 2}%</td>
                <td style="text-align: right; border-right: 1px solid #000; padding: 2px 4px;">${row.cgst.toFixed(2)}</td>
                <td style="text-align: center; border-right: 1px solid #000; padding: 2px 4px;">${row.gstRate / 2}%</td>
                <td style="text-align: right; border-right: 1px solid #000; padding: 2px 4px;">${row.sgst.toFixed(2)}</td>
              `
              }
              <td style="text-align: right; font-weight: 600; padding: 2px 4px;">${row.totalTax.toFixed(2)}</td>
            </tr>
          `
            )
            .join('')}
        </tbody>
      </table>
    `
        : ''
    }

    <table class="border-all" style="border-top: none; margin-bottom: 0;">
      <tr>
        <td style="width: 50%; padding: 6px; vertical-align: top; border-right: 1px solid #000;">
          <div><span style="font-weight: 600; display: inline-block; width: 80px;">Total Items:</span> ${totalItemsCount}</div>
          <div><span style="font-weight: 600; display: inline-block; width: 80px;">Total Qty:</span> ${totalQty}</div>
          ${
            paymentsList.length > 0
              ? `
            <div style="margin-top: 6px; padding-top: 4px; border-top: 1px dashed #777;">
              <div style="font-weight: bold; font-size: 9px; text-transform: uppercase; color: #333;">Payment Breakdown:</div>
              ${paymentsList
                .map(
                  (p: any) => `
                <div style="font-size: 9px; margin-top: 1px;">• <b>${escapeHtml(formatPaymentMode(p.paymentMode))}:</b> ₹${Number(p.amount || 0).toFixed(2)}${p.referenceNumber ? ` (${escapeHtml(p.referenceNumber)})` : ''}</div>
              `
                )
                .join('')}
            </div>
          `
              : ''
          }
        </td>
        <td style="width: 50%; padding: 6px; text-align: right; vertical-align: top;">
          ${
            !isNonGst
              ? `
            <div><span style="font-weight: 600;">Taxable Amount:</span> ₹ ${taxableAmountNum.toFixed(2)}</div>
            ${
              isInterState
                ? `
              <div><span style="font-weight: 600;">IGST:</span> ₹ ${igstTotalNum.toFixed(2)}</div>
            `
                : `
              <div><span style="font-weight: 600;">CGST:</span> ₹ ${cgstTotalNum.toFixed(2)}</div>
              <div><span style="font-weight: 600;">SGST:</span> ₹ ${sgstTotalNum.toFixed(2)}</div>
            `
            }
          `
              : ''
          }
          <div style="font-size: 12px; font-weight: bold; margin-top: 2px;"><span>Grand Total:</span> ₹ ${invoiceGrandTotal.toFixed(2)}</div>
          ${
            totalPaid > 0
              ? `
            <div style="font-size: 10px; color: #166534; margin-top: 3px; font-weight: 600;"><span>Amount Paid:</span> ₹ ${totalPaid.toFixed(2)}</div>
            ${
              balanceDue > 0
                ? `
              <div style="font-size: 10px; color: #991b1b; margin-top: 1px; font-weight: 600;"><span>Balance Due:</span> ₹ ${balanceDue.toFixed(2)}</div>
            `
                : ''
            }
          `
              : ''
          }
        </td>
      </tr>
    </table>

    <table class="border-all" style="border-top: none; margin-bottom: 0;">
      <tr>
        <td style="padding: 6px; vertical-align: top;">
          <div style="font-style: italic; color: #444; font-size: 10px;">Amount Chargeable (in words)</div>
          <div style="font-weight: bold; font-size: 12px; margin-top: 1px;">${escapeHtml(numberToWords(Math.round(invoiceGrandTotal)))}</div>
        </td>
        <td style="width: 80px; text-align: right; vertical-align: top; padding: 6px; font-style: italic; font-weight: bold;">
          E. & O.E
        </td>
      </tr>
    </table>

    <table class="border-all" style="border-top: none; margin-bottom: 0;">
      <tr>
        <td style="width: 50%; padding: 6px; vertical-align: top; border-right: 1px solid #000;">
          <div>Company's GSTIN/UIN : <span style="font-weight: bold;">${escapeHtml(compGstin)}</span></div>
          <div style="margin-top: 4px;">
            <div style="font-weight: bold; text-decoration: underline; margin-bottom: 1px;">Declaration</div>
            <div style="font-size: 9px; color: #333; line-height: 1.3;">${escapeHtml(compTerms)}</div>
          </div>
        </td>
        <td style="width: 50%; padding: 6px; vertical-align: top;">
          ${
            showBank
              ? `
            <div style="font-weight: bold; text-decoration: underline; margin-bottom: 3px;">Company's Bank Details</div>
            <table style="width: 100%; font-size: 10px;">
              <tr><td style="width: 70px; padding: 1px 0;">Bank Name</td><td style="font-weight: 600; padding: 1px 0;">: ${escapeHtml(compBank)}</td></tr>
              <tr><td style="padding: 1px 0;">A/c No.</td><td style="font-weight: 600; padding: 1px 0;">: ${escapeHtml(compAcc)}</td></tr>
              <tr><td style="padding: 1px 0;">IFSC Code</td><td style="font-weight: 600; padding: 1px 0;">: ${escapeHtml(compIfsc)}</td></tr>
              ${compUpi ? `<tr><td style="padding: 1px 0;">UPI ID</td><td style="font-weight: 600; padding: 1px 0;">: ${escapeHtml(compUpi)}</td></tr>` : ''}
            </table>
          `
              : `
            <div style="font-style: italic; color: #666; font-size: 10px; padding-top: 8px;">Direct UPI & Digital Payments Accepted</div>
          `
          }
        </td>
      </tr>
    </table>

    <table class="border-all" style="border-top: none; min-height: 80px;">
      <tr>
        <td style="width: 50%; padding: 6px; vertical-align: bottom; border-right: 1px solid #000;">
          <div style="margin-top: 30px;">Customer's Signature</div>
        </td>
        <td style="width: 50%; padding: 6px; text-align: right; vertical-align: bottom;">
          <div style="font-weight: bold; margin-bottom: ${compSignature ? '4px' : '30px'};">for ${escapeHtml(compName.toUpperCase())}</div>
          ${
            compSignature
              ? `<div style="margin: 2px 0 4px 0;"><img src="${compSignature}" alt="Authorised Signatory" style="height: 56px; width: auto; max-width: 195px; object-fit: contain; display: inline-block;" /></div>`
              : ''
          }
          <div style="font-weight: 600;">Authorised Signatory</div>
        </td>
      </tr>
    </table>

    <div style="text-align: center; margin-top: 6px; font-size: 9px; color: #555;">
      This is a Computer Generated ${type === 'QUOTATION' ? 'Quotation' : isBillOfSupply ? 'Bill of Supply' : 'Invoice'}
    </div>
  </div>
</body>
</html>
  `;
};
