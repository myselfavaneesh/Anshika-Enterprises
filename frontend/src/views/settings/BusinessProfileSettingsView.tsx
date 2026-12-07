import {
  AlertTriangle,
  Building2,
  FileText,
  GitBranch,
  Landmark,
  MapPin,
  Printer,
  RotateCcw,
  Save,
} from 'lucide-react';
import { Badge } from '../../components/ui/badge';
import { Button } from '../../components/ui/button';
import { Card, CardContent } from '../../components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../components/ui/tabs';
import type { BusinessProfileController } from '../../controllers/useBusinessProfileController';
import { BankUpiTab } from './business/BankUpiTab';
import { BasicInfoTab } from './business/BasicInfoTab';
import { BranchesTab } from './business/BranchesTab';
import { ContactAddressTab } from './business/ContactAddressTab';
import { InvoicePrintTab } from './business/InvoicePrintTab';
import { TaxGstTab } from './business/TaxGstTab';

export function BusinessProfileSettingsView({ ctrl }: { ctrl: BusinessProfileController }) {
  if (ctrl.isLoading) {
    return (
      <div className="p-4 sm:p-6 lg:p-8 space-y-6 max-w-6xl mx-auto">
        <div className="h-8 w-64 bg-slate-200 dark:bg-slate-800 rounded animate-pulse" />
        <div className="h-4 w-96 bg-slate-200 dark:bg-slate-800 rounded animate-pulse" />
        <div className="h-20 bg-slate-100 dark:bg-slate-900 rounded-xl border animate-pulse" />
        <div className="h-96 bg-slate-100 dark:bg-slate-900 rounded-xl border animate-pulse" />
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6 max-w-6xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              Business Profile &amp; SaaS Settings
            </h1>
            <Badge
              variant="outline"
              className="text-xs bg-indigo-50 text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300 border-indigo-200"
            >
              Tenant Settings
            </Badge>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Configure your enterprise branding, GST tax structure, bank accounts, digital signature, and invoice templates.
          </p>
        </div>

        <div className="flex items-center gap-2 self-end sm:self-auto">
          {ctrl.isDirty && (
            <Button
              variant="outline"
              size="sm"
              onClick={ctrl.fetchProfile}
              disabled={ctrl.isSaving}
              className="text-xs"
            >
              <RotateCcw className="w-3.5 h-3.5 mr-1" />
              Reset
            </Button>
          )}
          <Button
            size="sm"
            onClick={() => ctrl.handleSave()}
            disabled={ctrl.isSaving || !ctrl.canModify}
            className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs shadow-sm"
          >
            <Save className="w-3.5 h-3.5 mr-1.5" />
            {ctrl.isSaving ? 'Saving...' : 'Save Profile'}
          </Button>
        </div>
      </div>

      <Card className="bg-gradient-to-r from-slate-50 to-indigo-50/40 dark:from-slate-900 dark:to-indigo-950/20 border-indigo-100 dark:border-indigo-900/40">
        <CardContent className="p-4 sm:p-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Profile Completion
                </span>
                <span className="text-sm font-bold text-indigo-600">
                  {ctrl.completionPercentage}%
                </span>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                {ctrl.completionPercentage >= 90
                  ? 'All essential business, GSTIN, and banking information is fully configured for compliant invoicing.'
                  : 'Complete missing tax and banking details to enable auto-filled invoices, QR codes, and compliance.'}
              </p>
            </div>
            {ctrl.needsReverification && (
              <div className="flex items-center gap-1.5 text-xs text-amber-700 bg-amber-50 border border-amber-200 px-3 py-1.5 rounded-lg">
                <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                <span>GSTIN / Bank changed. Verification flag active.</span>
              </div>
            )}
          </div>
          <div className="w-full bg-slate-200 dark:bg-slate-800 h-2 rounded-full overflow-hidden mt-3">
            <div
              className={`h-full transition-all duration-500 rounded-full ${
                ctrl.completionPercentage >= 80
                  ? 'bg-emerald-500'
                  : ctrl.completionPercentage >= 50
                  ? 'bg-indigo-600'
                  : 'bg-amber-500'
              }`}
              style={{ width: `${ctrl.completionPercentage}%` }}
            />
          </div>
        </CardContent>
      </Card>

      <Tabs value={ctrl.activeTab} onValueChange={ctrl.setActiveTab} className="w-full">
        <TabsList className="grid grid-cols-3 sm:grid-cols-6 h-auto p-1 bg-slate-100 dark:bg-slate-900 rounded-xl gap-1">
          <TabsTrigger value="basic" className="text-xs py-2">
            <Building2 className="w-3.5 h-3.5 mr-1.5 hidden sm:inline" /> Basic
          </TabsTrigger>
          <TabsTrigger value="contact" className="text-xs py-2">
            <MapPin className="w-3.5 h-3.5 mr-1.5 hidden sm:inline" /> Address
          </TabsTrigger>
          <TabsTrigger value="tax" className="text-xs py-2">
            <FileText className="w-3.5 h-3.5 mr-1.5 hidden sm:inline" /> Tax &amp; GST
          </TabsTrigger>
          <TabsTrigger value="bank" className="text-xs py-2">
            <Landmark className="w-3.5 h-3.5 mr-1.5 hidden sm:inline" /> Bank &amp; UPI
          </TabsTrigger>
          <TabsTrigger value="invoice" className="text-xs py-2">
            <Printer className="w-3.5 h-3.5 mr-1.5 hidden sm:inline" /> Print &amp; Invoice
          </TabsTrigger>
          <TabsTrigger value="branches" className="text-xs py-2">
            <GitBranch className="w-3.5 h-3.5 mr-1.5 hidden sm:inline" /> Branches
          </TabsTrigger>
        </TabsList>

        <TabsContent value="basic" className="space-y-4 mt-4">
          <BasicInfoTab ctrl={ctrl} />
        </TabsContent>
        <TabsContent value="contact" className="space-y-4 mt-4">
          <ContactAddressTab ctrl={ctrl} />
        </TabsContent>
        <TabsContent value="tax" className="space-y-4 mt-4">
          <TaxGstTab ctrl={ctrl} />
        </TabsContent>
        <TabsContent value="bank" className="space-y-4 mt-4">
          <BankUpiTab ctrl={ctrl} />
        </TabsContent>
        <TabsContent value="invoice" className="space-y-4 mt-4">
          <InvoicePrintTab ctrl={ctrl} />
        </TabsContent>
        <TabsContent value="branches" className="space-y-4 mt-4">
          <BranchesTab ctrl={ctrl} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
