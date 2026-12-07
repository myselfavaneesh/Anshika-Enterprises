import { GitBranch, Trash2 } from 'lucide-react';
import { Button } from '../../../components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../../components/ui/card';
import { Input } from '../../../components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../../components/ui/table';
import type { BusinessProfileController } from '../../../controllers/useBusinessProfileController';

export function BranchesTab({ ctrl }: { ctrl: BusinessProfileController }) {
  return (
    <Card>
      <CardHeader className="pb-3 flex flex-row items-center justify-between">
        <div>
          <CardTitle className="text-base flex items-center gap-2">
            <GitBranch className="w-4 h-4 text-indigo-600" /> Multi-Branch Locations
          </CardTitle>
          <CardDescription className="text-xs">
            Manage independent outlets or warehouses with their own phone, address, and GSTIN.
          </CardDescription>
        </div>
        <Button
          size="sm"
          variant="outline"
          onClick={() => ctrl.setShowAddBranch(!ctrl.showAddBranch)}
          className="text-xs"
        >
          + Add Branch
        </Button>
      </CardHeader>
      <CardContent className="space-y-4">
        {ctrl.showAddBranch && (
          <div className="p-3 bg-indigo-50/50 dark:bg-indigo-950/20 rounded-xl border border-indigo-100 space-y-3">
            <h4 className="text-xs font-bold text-indigo-900 dark:text-indigo-200">Add New Branch</h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Input
                placeholder="Branch Name (e.g. Warehouse 2 / Godown)"
                value={ctrl.newBranch.name}
                onChange={(e) => ctrl.setNewBranch({ ...ctrl.newBranch, name: e.target.value })}
                className="text-xs"
              />
              <Input
                placeholder="Branch Phone Number"
                value={ctrl.newBranch.phone || ''}
                onChange={(e) => ctrl.setNewBranch({ ...ctrl.newBranch, phone: e.target.value })}
                className="text-xs"
              />
              <Input
                placeholder="Branch GSTIN (if separate)"
                value={ctrl.newBranch.gstin || ''}
                onChange={(e) =>
                  ctrl.setNewBranch({ ...ctrl.newBranch, gstin: e.target.value.toUpperCase() })
                }
                className="text-xs font-mono"
              />
              <Input
                placeholder="Branch Address"
                value={ctrl.newBranch.address || ''}
                onChange={(e) => ctrl.setNewBranch({ ...ctrl.newBranch, address: e.target.value })}
                className="text-xs"
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="ghost" size="sm" onClick={() => ctrl.setShowAddBranch(false)} className="text-xs">
                Cancel
              </Button>
              <Button size="sm" onClick={ctrl.handleAddBranch} className="bg-indigo-600 text-white text-xs">
                Save Branch
              </Button>
            </div>
          </div>
        )}

        {ctrl.branches.length === 0 ? (
          <div className="text-center py-8 text-slate-400 text-xs">
            No additional branches configured. Your primary registered address will be used across all operations.
          </div>
        ) : (
          <div className="rounded-md border overflow-hidden">
            <Table>
              <TableHeader className="bg-slate-50 dark:bg-slate-900">
                <TableRow>
                  <TableHead className="text-xs">Branch Name</TableHead>
                  <TableHead className="text-xs">Address</TableHead>
                  <TableHead className="text-xs">Phone</TableHead>
                  <TableHead className="text-xs">GSTIN</TableHead>
                  <TableHead className="text-xs text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {ctrl.branches.map((b) => (
                  <TableRow key={b.id}>
                    <TableCell className="text-xs font-semibold">{b.name}</TableCell>
                    <TableCell className="text-xs text-slate-500">{b.address || '-'}</TableCell>
                    <TableCell className="text-xs font-mono">{b.phone || '-'}</TableCell>
                    <TableCell className="text-xs font-mono">{b.gstin || '-'}</TableCell>
                    <TableCell className="text-xs text-right">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => ctrl.handleRemoveBranch(b.id)}
                        className="h-7 w-7 text-red-500"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
