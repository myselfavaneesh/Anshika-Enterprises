import { format } from 'date-fns';
import { ClipboardList, Plus, Trash2 } from 'lucide-react';
import { Button } from '../../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '../../components/ui/dialog';
import { Input } from '../../components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../components/ui/table';
import { getEntityId } from '../../core/utils/formatters';
import type { AuditItemDraft } from '../../controllers/useInventoryAuditsController';
import type { Product } from '../../models/types';

export interface InventoryAuditsViewProps {
  audits: any[];
  warehouses: any[];
  products: Product[];
  isCreateOpen: boolean;
  setIsCreateOpen: (open: boolean) => void;
  warehouseId: string;
  setWarehouseId: (id: string) => void;
  auditItems: AuditItemDraft[];
  addAuditLine: () => void;
  updateAuditLine: (idx: number, patch: Partial<AuditItemDraft>) => void;
  removeAuditLine: (idx: number) => void;
  isSubmitting: boolean;
  handleCreateAudit: () => void;
}

export function InventoryAuditsView({
  audits,
  warehouses,
  products,
  isCreateOpen,
  setIsCreateOpen,
  warehouseId,
  setWarehouseId,
  auditItems,
  addAuditLine,
  updateAuditLine,
  removeAuditLine,
  isSubmitting,
  handleCreateAudit,
}: InventoryAuditsViewProps) {
  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold tracking-tight">Inventory Audits</h1>
        <Button onClick={() => setIsCreateOpen(true)}>
          <Plus className="w-4 h-4 mr-2" />
          New Audit
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <ClipboardList className="w-5 h-5 mr-2" />
            Audit History
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Warehouse</TableHead>
                <TableHead>Conducted By</TableHead>
                <TableHead>Items Audited</TableHead>
                <TableHead>Discrepancies</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {audits.length === 0 && (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-6 text-muted-foreground">
                    No audits performed yet.
                  </TableCell>
                </TableRow>
              )}
              {audits.map((audit) => (
                <TableRow key={getEntityId(audit)}>
                  <TableCell>{format(new Date(audit.auditDate), 'dd MMM yyyy')}</TableCell>
                  <TableCell>{audit.warehouse?.name}</TableCell>
                  <TableCell>{audit.conductedBy || 'Unknown'}</TableCell>
                  <TableCell>{audit.items?.length || 0}</TableCell>
                  <TableCell className="text-red-500 font-medium">
                    {(audit.items || []).filter((i: any) => i.discrepancy !== 0).length}
                  </TableCell>
                  <TableCell>
                    <span className="px-2 py-1 bg-emerald-100 text-emerald-700 text-xs rounded-full font-semibold">
                      {audit.status}
                    </span>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>Record Stock Audit</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-1">
              <label className="text-xs font-medium">Warehouse *</label>
              <select
                className="w-full h-9 rounded-md border bg-background px-2 text-sm"
                value={warehouseId}
                onChange={(e) => setWarehouseId(e.target.value)}
              >
                <option value="">Select Warehouse...</option>
                {warehouses.map((w) => {
                  const wid = getEntityId(w);
                  return (
                    <option key={wid} value={wid}>
                      {w.name}
                    </option>
                  );
                })}
              </select>
            </div>

            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <label className="text-xs font-medium">Audit Lines</label>
                <Button type="button" variant="outline" size="sm" onClick={addAuditLine}>
                  + Add Line
                </Button>
              </div>
              {auditItems.map((line, idx) => (
                <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                  <select
                    className="col-span-6 h-9 rounded-md border bg-background px-2 text-xs"
                    value={line.productId}
                    onChange={(e) => updateAuditLine(idx, { productId: e.target.value })}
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
                    placeholder="Expected"
                    className="col-span-2 h-9 text-xs"
                    value={line.expectedQty}
                    onChange={(e) => updateAuditLine(idx, { expectedQty: Number(e.target.value || 0) })}
                  />
                  <Input
                    type="number"
                    placeholder="Actual"
                    className="col-span-3 h-9 text-xs"
                    value={line.actualQty}
                    onChange={(e) => updateAuditLine(idx, { actualQty: Number(e.target.value || 0) })}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="col-span-1 text-red-500"
                    onClick={() => removeAuditLine(idx)}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              ))}
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsCreateOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleCreateAudit} disabled={isSubmitting}>
              {isSubmitting ? 'Saving...' : 'Save Audit'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
