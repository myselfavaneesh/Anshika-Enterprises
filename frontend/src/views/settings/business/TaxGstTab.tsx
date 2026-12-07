import { FileText } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../../components/ui/card';
import { Input } from '../../../components/ui/input';
import type { BusinessProfileController } from '../../../controllers/useBusinessProfileController';

export function TaxGstTab({ ctrl }: { ctrl: BusinessProfileController }) {
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base flex items-center gap-2">
          <FileText className="w-4 h-4 text-indigo-600" /> GST, PAN &amp; Tax Structure
        </CardTitle>
        <CardDescription className="text-xs">
          Configure GSTIN, registration scheme, and defaults for tax invoices and e-invoicing.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold">GSTIN (15 Digits)</label>
            <Input
              value={ctrl.gstin}
              maxLength={15}
              onChange={(e) => {
                ctrl.setGstin(e.target.value.toUpperCase());
                ctrl.setIsDirty(true);
              }}
              placeholder="e.g. 09AAACH7409R1ZZ"
              className="font-mono"
            />
            <p className="text-[10px] text-slate-400">Must start with your state code: {ctrl.stateCode}</p>
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-semibold">Permanent Account Number (PAN)</label>
            <Input
              value={ctrl.pan}
              maxLength={10}
              onChange={(e) => {
                ctrl.setPan(e.target.value.toUpperCase());
                ctrl.setIsDirty(true);
              }}
              placeholder="e.g. AAACH7409R"
              className="font-mono"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-semibold">GST Registration Scheme</label>
            <select
              value={ctrl.gstType}
              onChange={(e) => {
                ctrl.setGstType(e.target.value);
                ctrl.setIsDirty(true);
              }}
              className="w-full h-9 rounded-md border bg-background px-3 py-1 text-xs"
            >
              <option value="REGULAR">Regular Taxpayer (Tax Invoice)</option>
              <option value="COMPOSITION">Composition Scheme (Bill of Supply)</option>
              <option value="UNREGISTERED">Unregistered Business</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold">Default GST Rate (%)</label>
            <select
              value={ctrl.defaultGstRate}
              onChange={(e) => {
                ctrl.setDefaultGstRate(Number(e.target.value));
                ctrl.setIsDirty(true);
              }}
              className="w-full h-9 rounded-md border bg-background px-3 py-1 text-xs"
            >
              <option value={0}>0% (Exempt)</option>
              <option value={5}>5%</option>
              <option value={12}>12%</option>
              <option value={18}>18% (Standard)</option>
              <option value={28}>28%</option>
            </select>
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-semibold">Default HSN / SAC Code</label>
            <Input
              value={ctrl.defaultHsn}
              onChange={(e) => {
                ctrl.setDefaultHsn(e.target.value);
                ctrl.setIsDirty(true);
              }}
              placeholder="e.g. 8504 or 8507"
              className="font-mono"
            />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
