import { Loader2, Plus, Trash2 } from 'lucide-react';
import { Button } from '../../components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../../components/ui/dialog';
import { Input } from '../../components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../components/ui/select';
import type { PartyLedgerController } from '../../controllers/usePartyLedgerController';

export function PartyLedgerPaymentDialogs({ ctrl }: { ctrl: PartyLedgerController }) {
  return (
    <>
      <Dialog open={ctrl.isPaymentModalOpen} onOpenChange={ctrl.setIsPaymentModalOpen}>
        <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Record Payment(s)</DialogTitle>
          </DialogHeader>
          <form onSubmit={ctrl.handleRecordPayment} className="space-y-4 pt-4">
            {ctrl.bulkPayments.map((p, idx) => (
              <div
                key={idx}
                className="flex flex-col sm:flex-row gap-2 items-start sm:items-end border-b pb-4 mb-2"
              >
                <div className="space-y-2 flex-1 w-full">
                  <label className="text-sm font-medium">Amount</label>
                  <Input
                    type="number"
                    required
                    min="1"
                    value={p.amount}
                    onChange={(e) => {
                      const next = [...ctrl.bulkPayments];
                      next[idx].amount = e.target.value;
                      ctrl.setBulkPayments(next);
                    }}
                    placeholder="Amount"
                  />
                </div>
                <div className="space-y-2 flex-1 w-full">
                  <label className="text-sm font-medium">Mode</label>
                  <Select
                    value={p.paymentMode}
                    onValueChange={(val) => {
                      const next = [...ctrl.bulkPayments];
                      next[idx].paymentMode = val;
                      ctrl.setBulkPayments(next);
                    }}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Mode" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="CASH">Cash</SelectItem>
                      <SelectItem value="UPI">UPI</SelectItem>
                      <SelectItem value="BANK">Bank Transfer</SelectItem>
                      <SelectItem value="SCRAP">Battery Scrap (कबाड़)</SelectItem>
                      <SelectItem value="CHEQUE">Cheque</SelectItem>
                      <SelectItem value="CREDIT_CARD">Credit Card</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2 flex-1 w-full">
                  <label className="text-sm font-medium">Ref No (Opt)</label>
                  <Input
                    value={p.referenceId}
                    onChange={(e) => {
                      const next = [...ctrl.bulkPayments];
                      next[idx].referenceId = e.target.value;
                      ctrl.setBulkPayments(next);
                    }}
                    placeholder="Ref No"
                  />
                </div>
                {ctrl.bulkPayments.length > 1 && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="text-red-500 mb-0.5"
                    onClick={() =>
                      ctrl.setBulkPayments(ctrl.bulkPayments.filter((_, i) => i !== idx))
                    }
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                )}
              </div>
            ))}

            <Button
              type="button"
              variant="outline"
              className="w-full border-dashed"
              onClick={() =>
                ctrl.setBulkPayments([
                  ...ctrl.bulkPayments,
                  { amount: '', paymentMode: 'CASH', referenceId: '', notes: '' },
                ])
              }
            >
              <Plus className="h-4 w-4 mr-2" /> Add Another Payment
            </Button>

            <div className="pt-4 flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => ctrl.setIsPaymentModalOpen(false)}
                disabled={ctrl.isSubmittingBulk}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={ctrl.isSubmittingBulk}>
                {ctrl.isSubmittingBulk ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Saving...
                  </>
                ) : (
                  'Save All Payments'
                )}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={ctrl.isEditModalOpen} onOpenChange={ctrl.setIsEditModalOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Edit Payment Record</DialogTitle>
          </DialogHeader>
          <form onSubmit={ctrl.handleUpdatePayment} className="space-y-4 pt-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Amount</label>
              <Input
                type="number"
                required
                min="1"
                value={ctrl.editAmount}
                onChange={(e) => ctrl.setEditAmount(e.target.value)}
                placeholder="Enter correct amount"
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Payment Mode</label>
              <Select value={ctrl.editPaymentMode} onValueChange={ctrl.setEditPaymentMode}>
                <SelectTrigger>
                  <SelectValue placeholder="Select mode" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="CASH">Cash</SelectItem>
                  <SelectItem value="UPI">UPI</SelectItem>
                  <SelectItem value="BANK">Bank Transfer</SelectItem>
                  <SelectItem value="SCRAP">Battery Scrap (कबाड़)</SelectItem>
                  <SelectItem value="CHEQUE">Cheque</SelectItem>
                  <SelectItem value="CREDIT_CARD">Credit Card</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="pt-4 flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => ctrl.setIsEditModalOpen(false)}
                disabled={ctrl.isSubmittingEdit}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={ctrl.isSubmittingEdit}>
                {ctrl.isSubmittingEdit ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Updating...
                  </>
                ) : (
                  'Update Payment'
                )}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
