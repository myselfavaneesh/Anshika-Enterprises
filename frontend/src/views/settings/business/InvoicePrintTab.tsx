import { useRef } from 'react';
import { Printer, Trash2, Upload } from 'lucide-react';
import { Button } from '../../../components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../../components/ui/card';
import { Input } from '../../../components/ui/input';
import type { BusinessProfileController } from '../../../controllers/useBusinessProfileController';

export function InvoicePrintTab({ ctrl }: { ctrl: BusinessProfileController }) {
  const signatureInputRef = useRef<HTMLInputElement>(null);
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base flex items-center gap-2">
          <Printer className="w-4 h-4 text-indigo-600" /> Invoice Formatting &amp; Print Styles
        </CardTitle>
        <CardDescription className="text-xs">
          Configure your invoice numbering sequence, terms, digital signature, and thermal paper size.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold">Invoice Prefix</label>
            <Input
              value={ctrl.invoicePrefix}
              maxLength={10}
              onChange={(e) => {
                ctrl.setInvoicePrefix(e.target.value.toUpperCase());
                ctrl.setIsDirty(true);
              }}
              placeholder="e.g. INV or AE"
              className="font-mono uppercase"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-semibold">Starting Number</label>
            <Input
              type="number"
              min={1}
              value={ctrl.startingNumber}
              onChange={(e) => {
                ctrl.setStartingNumber(Number(e.target.value));
                ctrl.setIsDirty(true);
              }}
              placeholder="e.g. 1"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-semibold">Default Print Size</label>
            <select
              value={ctrl.defaultPrintSize}
              onChange={(e) => {
                ctrl.setDefaultPrintSize(e.target.value);
                ctrl.setIsDirty(true);
              }}
              className="w-full h-9 rounded-md border bg-background px-3 py-1 text-xs"
            >
              <option value="A4">A4 Full Page (Desktop/Laser)</option>
              <option value="80MM">80mm Thermal Receipt (POS)</option>
              <option value="58MM">58mm Mobile Thermal (Bluetooth)</option>
            </select>
          </div>
        </div>

        <div className="space-y-2.5">
          <div className="flex items-center gap-3 p-3 bg-slate-50 dark:bg-slate-900 rounded-xl border">
            <input
              type="checkbox"
              id="showBankDetails"
              checked={ctrl.showBankDetails}
              onChange={(e) => {
                ctrl.setShowBankDetails(e.target.checked);
                ctrl.setIsDirty(true);
              }}
              className="rounded border-slate-300 text-indigo-600 h-4 w-4"
            />
            <label htmlFor="showBankDetails" className="text-xs font-medium cursor-pointer">
              Display Bank Account &amp; IFSC details at the bottom of printed invoices
            </label>
          </div>

          <div className="flex items-center gap-3 p-3 bg-slate-50 dark:bg-slate-900 rounded-xl border">
            <input
              type="checkbox"
              id="showSignature"
              checked={ctrl.showSignature}
              onChange={(e) => {
                ctrl.setShowSignature(e.target.checked);
                ctrl.setIsDirty(true);
              }}
              className="rounded border-slate-300 text-indigo-600 h-4 w-4"
            />
            <label htmlFor="showSignature" className="text-xs font-medium cursor-pointer">
              Display Shop Stamp / Authorized Signatory at the bottom of printed invoices
            </label>
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-semibold">
            Terms and Conditions / Invoice Footer Text
          </label>
          <textarea
            rows={4}
            value={ctrl.termsAndConditions}
            onChange={(e) => {
              ctrl.setTermsAndConditions(e.target.value);
              ctrl.setIsDirty(true);
            }}
            placeholder="Enter shop return policy, warranty terms, and legal declaration..."
            className="w-full rounded-md border bg-background px-3 py-2 text-xs"
          />
        </div>

        <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
          <label className="text-xs font-semibold block mb-2">Authorized Signatory / Seal Image</label>
          <div className="flex items-center gap-4">
            <div className="w-36 h-20 rounded-xl border bg-white dark:bg-slate-900 flex items-center justify-center overflow-hidden p-1.5 shadow-sm">
              {ctrl.signatureUrl ? (
                <img src={ctrl.signatureUrl} alt="Signature" className="w-full h-full object-contain" />
              ) : (
                <span className="text-[10px] text-slate-400">No Signature</span>
              )}
            </div>
            <div className="space-y-2">
              <input
                type="file"
                ref={signatureInputRef}
                className="hidden"
                accept="image/png,image/jpeg,image/webp"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) ctrl.handleFileUpload(file, 'signature');
                  e.target.value = '';
                }}
              />
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => signatureInputRef.current?.click()}
                  className="text-xs"
                >
                  <Upload className="w-3.5 h-3.5 mr-1" /> Upload Signature
                </Button>
                {ctrl.signatureUrl && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      ctrl.setSignatureUrl(null);
                      ctrl.setIsDirty(true);
                    }}
                    className="text-xs text-red-600"
                  >
                    <Trash2 className="w-3.5 h-3.5 mr-1" /> Remove
                  </Button>
                )}
              </div>
              <p className="text-[11px] text-slate-400">
                Printed on the bottom-right of invoices as Authorized Signatory.
              </p>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
