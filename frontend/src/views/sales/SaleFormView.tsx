import { ArrowLeft, CheckCircle2, Loader2, Printer, RotateCcw } from 'lucide-react';
import { Button } from '../../components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../../components/ui/dialog';
import WhatsAppShareModal from '../../components/WhatsAppShareModal';
import type { SaleFormController } from '../../controllers/useSaleFormController';
import { PosBillingSummaryCard } from './PosBillingSummaryCard';
import { PosCartCard } from './PosCartCard';
import { PosCustomerCard } from './PosCustomerCard';
import { PosDialogs } from './PosDialogs';

export function SaleFormView({ ctrl }: { ctrl: SaleFormController }) {
  if (ctrl.loading) {
    return (
      <div className="h-[60vh] flex flex-col items-center justify-center text-slate-500 gap-3">
        <Loader2 className="h-8 w-8 animate-spin text-indigo-600" />
        <p className="text-sm font-medium">Loading POS Workspace...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Button variant="outline" size="icon" onClick={ctrl.goBackToSales}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
              {ctrl.mode === 'edit' ? `Edit Invoice ${ctrl.invoiceNumber}` : 'New Sale (POS Billing)'}
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Shortcuts: F1 Product • F2 Customer • F4 Add Customer
              {ctrl.mode === 'create' ? ' • F7 Quick Inward' : ''} • F9 Save Bill
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 space-y-6">
          <PosCustomerCard
            customerId={ctrl.customerId}
            setCustomerId={ctrl.setCustomerId}
            selectedCustomer={ctrl.selectedCustomer}
            customerSearch={ctrl.customerSearch}
            setCustomerSearch={ctrl.setCustomerSearch}
            showCustomerDropdown={ctrl.showCustomerDropdown}
            setShowCustomerDropdown={ctrl.setShowCustomerDropdown}
            filteredCustomers={ctrl.filteredCustomers}
            invoiceType={ctrl.invoiceType}
            setInvoiceType={ctrl.setInvoiceType}
            placeOfSupply={ctrl.placeOfSupply}
            setPlaceOfSupply={ctrl.setPlaceOfSupply}
            placeOfSupplyCode={ctrl.placeOfSupplyCode}
            setPlaceOfSupplyCode={ctrl.setPlaceOfSupplyCode}
            eInvoiceAckNo={ctrl.eInvoiceAckNo}
            setEInvoiceAckNo={ctrl.setEInvoiceAckNo}
            eWayBillNo={ctrl.eWayBillNo}
            setEWayBillNo={ctrl.setEWayBillNo}
            onOpenNewCustomerModal={() => ctrl.setIsCustomerModalOpen(true)}
          />

          <PosCartCard
            mode={ctrl.mode}
            productSearch={ctrl.productSearch}
            setProductSearch={ctrl.setProductSearch}
            showProductDropdown={ctrl.showProductDropdown}
            setShowProductDropdown={ctrl.setShowProductDropdown}
            filteredProducts={ctrl.filteredProducts}
            handleProductSelect={ctrl.handleProductSelect}
            handleBarcodeOrSerialScan={ctrl.handleBarcodeOrSerialScan}
            handleProductSearchKeyDown={ctrl.handleProductSearchKeyDown}
            onOpenQuickInward={() => ctrl.setIsQuickInwardOpen(true)}
            onOpenComboDialog={ctrl.openComboDialog}
            comboGroups={ctrl.comboGroups}
            removeComboGroup={ctrl.removeComboGroup}
            computedItems={ctrl.billingSummary.computedItems}
            updateCartItemField={ctrl.updateCartItemField}
            removeCartItem={ctrl.removeCartItem}
            services={ctrl.services}
            addServiceLine={ctrl.addServiceLine}
            updateServiceLine={ctrl.updateServiceLine}
            removeServiceLine={ctrl.removeServiceLine}
          />
        </div>

        <div className="lg:col-span-4">
          <PosBillingSummaryCard
            mode={ctrl.mode}
            submitting={ctrl.submitting}
            discount={ctrl.discount}
            setDiscount={ctrl.setDiscount}
            billingSummary={ctrl.billingSummary}
            payments={ctrl.payments}
            addPaymentSplit={ctrl.addPaymentSplit}
            updatePaymentSplit={ctrl.updatePaymentSplit}
            removePaymentSplit={ctrl.removePaymentSplit}
            fillExactBalanceToFirstPayment={ctrl.fillExactBalanceToFirstPayment}
            handleSubmit={ctrl.handleSubmit}
          />
        </div>
      </div>

      <PosDialogs ctrl={ctrl} />

      {/* Post-Creation Actions Modal + WhatsApp Share */}
      {ctrl.createdSale && !ctrl.showWhatsAppModal && (
        <Dialog open={true} onOpenChange={() => ctrl.goBackToSales()}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-emerald-600">
                <CheckCircle2 className="h-5 w-5" />
                Invoice {ctrl.createdSale.invoiceNumber} Saved!
              </DialogTitle>
            </DialogHeader>
            <div className="flex flex-col gap-2.5 py-4">
              <Button onClick={ctrl.openPrintForCreated} className="gap-2">
                <Printer className="h-4 w-4" />
                Print Invoice
              </Button>
              <Button variant="outline" onClick={() => ctrl.setShowWhatsAppModal(true)}>
                Share on WhatsApp
              </Button>
              <Button variant="secondary" onClick={ctrl.resetForNextSale} className="gap-2">
                <RotateCcw className="h-4 w-4" />
                Create Another Bill
              </Button>
              <Button variant="ghost" onClick={ctrl.goBackToSales}>
                Back to Sales List
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      )}

      <WhatsAppShareModal
        isOpen={ctrl.showWhatsAppModal}
        onClose={() => ctrl.setShowWhatsAppModal(false)}
        data={ctrl.createdSale}
        type="sale"
      />
    </div>
  );
}
