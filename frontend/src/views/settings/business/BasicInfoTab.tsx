import { useRef } from 'react';
import { Building2, Trash2, Upload } from 'lucide-react';
import { Button } from '../../../components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../../components/ui/card';
import { Input } from '../../../components/ui/input';
import type { BusinessProfileController } from '../../../controllers/useBusinessProfileController';

export function BasicInfoTab({ ctrl }: { ctrl: BusinessProfileController }) {
  const logoInputRef = useRef<HTMLInputElement>(null);
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base flex items-center gap-2">
          <Building2 className="w-4 h-4 text-indigo-600" /> Enterprise Brand &amp; Entity Details
        </CardTitle>
        <CardDescription className="text-xs">
          Your business brand appears on all invoices, estimates, and customer notifications.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold">
              Business Name <span className="text-red-500">*</span>
            </label>
            <Input
              value={ctrl.businessName}
              onChange={(e) => {
                ctrl.setBusinessName(e.target.value);
                ctrl.setIsDirty(true);
              }}
              placeholder="e.g. Anshika Enterprises"
              required
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-semibold">Legal / Trade Name</label>
            <Input
              value={ctrl.legalName}
              onChange={(e) => {
                ctrl.setLegalName(e.target.value);
                ctrl.setIsDirty(true);
              }}
              placeholder="e.g. Anshika Enterprises Pvt. Ltd."
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold">Business Type</label>
            <select
              value={ctrl.businessType}
              onChange={(e) => {
                ctrl.setBusinessType(e.target.value);
                ctrl.setIsDirty(true);
              }}
              className="w-full h-9 rounded-md border bg-background px-3 py-1 text-xs"
            >
              <option value="RETAIL">Retail Shop</option>
              <option value="WHOLESALE">Wholesale Distribution</option>
              <option value="BOTH">Both (Retail &amp; Wholesale)</option>
              <option value="SERVICE">Service &amp; Repair Provider</option>
            </select>
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-semibold">Business Category</label>
            <Input
              value={ctrl.businessCategory}
              onChange={(e) => {
                ctrl.setBusinessCategory(e.target.value);
                ctrl.setIsDirty(true);
              }}
              placeholder="e.g. Solar, Batteries, Electronics"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-semibold">Owner / Director Name</label>
            <Input
              value={ctrl.ownerName}
              onChange={(e) => {
                ctrl.setOwnerName(e.target.value);
                ctrl.setIsDirty(true);
              }}
              placeholder="e.g. Avaneesh Jaiswal"
            />
          </div>
        </div>

        <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
          <label className="text-xs font-semibold block mb-2">Business Logo</label>
          <div className="flex items-center gap-4">
            <div className="w-20 h-20 rounded-xl border bg-slate-50 dark:bg-slate-900 flex items-center justify-center overflow-hidden p-1 shadow-sm">
              {ctrl.logoUrl ? (
                <img src={ctrl.logoUrl} alt="Logo" className="w-full h-full object-contain" />
              ) : (
                <Building2 className="w-8 h-8 text-slate-400" />
              )}
            </div>
            <div className="space-y-2">
              <input
                type="file"
                ref={logoInputRef}
                className="hidden"
                accept="image/png,image/jpeg,image/webp"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) ctrl.handleFileUpload(file, 'logo');
                  e.target.value = '';
                }}
              />
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => logoInputRef.current?.click()}
                  className="text-xs"
                >
                  <Upload className="w-3.5 h-3.5 mr-1" /> Upload Logo
                </Button>
                {ctrl.logoUrl && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      ctrl.setLogoUrl(null);
                      ctrl.setIsDirty(true);
                    }}
                    className="text-xs text-red-600"
                  >
                    <Trash2 className="w-3.5 h-3.5 mr-1" /> Remove
                  </Button>
                )}
              </div>
              <p className="text-[11px] text-slate-400">
                Recommended: PNG, JPG, or WEBP with transparent background (Max 2MB).
              </p>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
