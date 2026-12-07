import { format } from 'date-fns';
import { Plus, ShoppingCart, Trash2 } from 'lucide-react';
import { Button } from '../../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '../../components/ui/dialog';
import { Input } from '../../components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../components/ui/table';
import { getEntityId } from '../../core/utils/formatters';
import type { PoLineDraft } from '../../controllers/usePurchaseOrdersController';
import type { Product, Supplier } from '../../models/types';

export interface PurchaseOrdersViewProps {
  purchaseOrders: any[];
  suppliers: Supplier[];
  products: Product[];
  isCreateOpen: boolean;
  setIsCreateOpen: (open: boolean) => void;
  supplierId: string;
  setSupplierId: (id: string) => void;
  expectedDate: string;
  setExpectedDate: (val: string) => void;
  notes: string;
  setNotes: (val: string) => void;
  poItems: PoLineDraft[];
  addPoLine: () => void;
  updatePoLine: (idx: number, patch: Partial<PoLineDraft>) => void;
  removePoLine: (idx: number) => void;
  isSubmitting: boolean;
  handleCreatePO: () => void;
  updateStatus: (id: string, status: string) => void;
}

export function PurchaseOrdersView({
  purchaseOrders,
  suppliers,
  products,
  isCreateOpen,
  setIsCreateOpen,
  supplierId,
  setSupplierId,
  expectedDate,
  setExpectedDate,
  notes,
  setNotes,
  poItems,
  addPoLine,
  updatePoLine,
  removePoLine,
  isSubmitting,
  handleCreatePO,
  updateStatus,
}: PurchaseOrdersViewProps) {
  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold tracking-tight">Purchase Orders</h1>
        <Button onClick={() => setIsCreateOpen(true)}>
          <Plus className="w-4 h-4 mr-2" />
          Create PO
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <ShoppingCart className="w-5 h-5 mr-2" />
            Recent Purchase Orders
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>PO Number</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Supplier</TableHead>
                <TableHead>Expected By</TableHead>
                <TableHead className="text-right">Grand Total</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {purchaseOrders.length === 0 && (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-6 text-muted-foreground">
                    No purchase orders found.
                  </TableCell>
                </TableRow>
              )}
              {purchaseOrders.map((po) => {
                const poId = getEntityId(po);
                return (
                  <TableRow key={poId}>
                    <TableCell className="font-semibold">{po.poNumber}</TableCell>
                    <TableCell>{format(new Date(po.createdAt), 'dd MMM yyyy')}</TableCell>
                    <TableCell>{po.supplier?.name || po.supplierId?.name || '-'}</TableCell>
                    <TableCell>
                      {po.expectedDate ? format(new Date(po.expectedDate), 'dd MMM yyyy') : '-'}
                    </TableCell>
                    <TableCell className="text-right font-bold">
                      ₹{Number(po.grandTotal || 0).toFixed(2)}
                    </TableCell>
                    <TableCell>
                      <select
                        className="border rounded text-xs px-2 py-1 bg-background"
                        value={po.status}
                        onChange={(e) => updateStatus(poId, e.target.value)}
                      >
                        <option value="DRAFT">Draft</option>
                        <option value="SENT">Sent</option>
                        <option value="PARTIAL">Partial</option>
                        <option value="COMPLETED">Completed</option>
                        <option value="CANCELLED">Cancelled</option>
                      </select>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>Create Purchase Order</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-medium">Supplier *</label>
                <select
                  className="w-full h-9 rounded-md border bg-background px-2 text-sm"
                  value={supplierId}
                  onChange={(e) => setSupplierId(e.target.value)}
                >
                  <option value="">Select Supplier...</option>
                  {suppliers.map((s) => {
                    const sid = getEntityId(s);
                    return (
                      <option key={sid} value={sid}>
                        {s.name}
                      </option>
                    );
                  })}
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium">Expected Date</label>
                <Input type="date" value={expectedDate} onChange={(e) => setExpectedDate(e.target.value)} />
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <label className="text-xs font-medium">Order Items *</label>
                <Button type="button" variant="outline" size="sm" onClick={addPoLine}>
                  + Add Item
                </Button>
              </div>
              {poItems.map((line, idx) => (
                <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                  <select
                    className="col-span-6 h-9 rounded-md border bg-background px-2 text-xs"
                    value={line.productId}
                    onChange={(e) => updatePoLine(idx, { productId: e.target.value })}
                  >
                    <option value="">Select Product...</option>
                    {products.map((p) => {
                      const pid = getEntityId(p);
                      return (
                        <option key={pid} value={pid}>
                          {p.name}
                        </option>
                      );
                    })}
                  </select>
                  <Input
                    type="number"
                    min={1}
                    placeholder="Qty"
                    className="col-span-2 h-9 text-xs"
                    value={line.quantity}
                    onChange={(e) => updatePoLine(idx, { quantity: Number(e.target.value || 1) })}
                  />
                  <Input
                    type="number"
                    min={0}
                    placeholder="Rate"
                    className="col-span-3 h-9 text-xs"
                    value={line.unitPrice}
                    onChange={(e) => updatePoLine(idx, { unitPrice: Number(e.target.value || 0) })}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="col-span-1 text-red-500"
                    onClick={() => removePoLine(idx)}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              ))}
            </div>

            <div className="space-y-1">
              <label className="text-xs font-medium">Notes</label>
              <Input placeholder="Optional delivery terms..." value={notes} onChange={(e) => setNotes(e.target.value)} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsCreateOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleCreatePO} disabled={isSubmitting}>
              {isSubmitting ? 'Creating...' : 'Create PO'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
