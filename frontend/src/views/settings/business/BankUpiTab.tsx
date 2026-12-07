import { useRef } from 'react';
import { Landmark, QrCode, ShieldCheck, Trash2, Upload } from 'lucide-react';
import { Badge } from '../../../components/ui/badge';
import { Button } from '../../../components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../../components/ui/card';
import { Input } from '../../../components/ui/input';
import type { BusinessProfileController } from '../../../controllers/useBusinessProfileController';

export function BankUpiTab({ ctrl }: { ctrl: BusinessProfileController }) {
  const qrInputRef = useRef<HTMLInputElement>(null);
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base flex items-center gap-2">
          <Landmark className="w-4 h-4 text-indigo-600" /> Bank Account &amp; UPI Configuration
        </CardTitle>
        <CardDescription className="text-xs">
          Bank account is securely encrypted (AES-256-GCM). Masked on client screens for privacy.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold">Account Holder Name</label>
            <Input
              value={ctrl.accountHolderName}
              onChange={(e) => {
                ctrl.setAccountHolderName(e.target.value);
                ctrl.setIsDirty(true);
              }}
              placeholder="e.g. Anshika Enterprises"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-semibold">Bank Name</label>
            <Input
              value={ctrl.bankName}
              onChange={(e) => {
                ctrl.setBankName(e.target.value);
                ctrl.setIsDirty(true);
              }}
              placeholder="e.g. State Bank of India"
            />
          </div>
        </div>

        <div className="p-3 bg-slate-50 dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3">
          <div className="flex items-center justify-between">
            <label className="text-xs font-semibold">Bank Account Number</label>
            {ctrl.maskedAccountNumber && !ctrl.isEditingAccount && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  ctrl.setIsEditingAccount(true);
                  ctrl.setAccountNumber('');
                  ctrl.setConfirmAccountNumber('');
                }}
                className="text-xs text-indigo-600"
              >
                Change Account Number
              </Button>
            )}
            {ctrl.maskedAccountNumber && ctrl.isEditingAccount && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  ctrl.setIsEditingAccount(false);
                  ctrl.setAccountNumber(ctrl.maskedAccountNumber);
                  ctrl.setConfirmAccountNumber('');
                }}
                className="text-xs text-slate-500"
              >
                Cancel
              </Button>
            )}
          </div>

          {!ctrl.isEditingAccount && ctrl.maskedAccountNumber ? (
            <div className="flex items-center gap-2 font-mono text-sm bg-white dark:bg-slate-950 px-3 py-2 rounded border">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              <span>{ctrl.maskedAccountNumber}</span>
              <Badge variant="outline" className="text-[10px] ml-auto">
                Encrypted AES-256
              </Badge>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <span className="text-[11px] text-slate-500 font-medium">New Account Number</span>
                <Input
                  type="password"
                  value={ctrl.accountNumber}
                  onChange={(e) => {
                    ctrl.setAccountNumber(e.target.value);
                    ctrl.setIsDirty(true);
                  }}
                  placeholder="Enter full account number"
                  className="font-mono text-xs"
                />
              </div>
              <div className="space-y-1">
                <span className="text-[11px] text-slate-500 font-medium">Confirm Account Number</span>
                <Input
                  type="text"
                  value={ctrl.confirmAccountNumber}
                  onChange={(e) => {
                    ctrl.setConfirmAccountNumber(e.target.value);
                    ctrl.setIsDirty(true);
                  }}
                  placeholder="Re-enter account number"
                  className="font-mono text-xs"
                />
              </div>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold">IFSC Code</label>
            <Input
              value={ctrl.ifscCode}
              maxLength={11}
              onChange={(e) => {
                ctrl.setIfscCode(e.target.value.toUpperCase());
                ctrl.setIsDirty(true);
              }}
              placeholder="e.g. SBIN0001234"
              className="font-mono"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-semibold">Branch Name</label>
            <Input
              value={ctrl.bankBranch}
              onChange={(e) => {
                ctrl.setBankBranch(e.target.value);
                ctrl.setIsDirty(true);
              }}
              placeholder="e.g. Cantt Branch"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-semibold">UPI ID / VPA</label>
            <Input
              value={ctrl.upiId}
              onChange={(e) => {
                ctrl.setUpiId(e.target.value);
                ctrl.setIsDirty(true);
              }}
              placeholder="e.g. anshika@sbi"
            />
          </div>
        </div>

        <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
          <label className="text-xs font-semibold block mb-2">
            Payment QR Code (UPI / BharatPe / PayTM)
          </label>
          <div className="flex items-center gap-4">
            <div className="w-20 h-20 rounded-xl border bg-slate-50 dark:bg-slate-900 flex items-center justify-center overflow-hidden p-1 shadow-sm">
              {ctrl.qrCodeUrl ? (
                <img src={ctrl.qrCodeUrl} alt="QR Code" className="w-full h-full object-contain" />
              ) : (
                <QrCode className="w-8 h-8 text-slate-400" />
              )}
            </div>
            <div className="space-y-2">
              <input
                type="file"
                ref={qrInputRef}
                className="hidden"
                accept="image/png,image/jpeg,image/webp"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) ctrl.handleFileUpload(file, 'qrCode');
                  e.target.value = '';
                }}
              />
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => qrInputRef.current?.click()}
                  className="text-xs"
                >
                  <Upload className="w-3.5 h-3.5 mr-1" /> Upload QR Code
                </Button>
                {ctrl.qrCodeUrl && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      ctrl.setQrCodeUrl(null);
                      ctrl.setIsDirty(true);
                    }}
                    className="text-xs text-red-600"
                  >
                    <Trash2 className="w-3.5 h-3.5 mr-1" /> Remove
                  </Button>
                )}
              </div>
              <p className="text-[11px] text-slate-400">
                Printed on thermal receipts and PDF invoices for instant customer UPI payment.
              </p>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
