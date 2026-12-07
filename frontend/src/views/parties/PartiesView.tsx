import { Copy, Download, Edit, Loader2, MessageCircle, Phone, Plus, Search, Trash2 } from 'lucide-react';
import { Button } from '../../components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '../../components/ui/dialog';
import { Input } from '../../components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../components/ui/tabs';
import { formatCurrency, getEntityId } from '../../core/utils/formatters';
import {
  INDIAN_STATES,
  PARTIES_PER_PAGE,
  type PartiesController,
} from '../../controllers/usePartiesController';
import type { Customer, Supplier } from '../../models/types';

export function PartiesView({ ctrl }: { ctrl: PartiesController }) {
  const renderTable = (data: Array<Customer | Supplier>, type: 'customers' | 'suppliers') => {
    const totalPages = Math.ceil(data.length / PARTIES_PER_PAGE);
    const startIndex = (ctrl.currentPage - 1) * PARTIES_PER_PAGE;
    const paginatedData = data.slice(startIndex, startIndex + PARTIES_PER_PAGE);

    return (
      <div className="space-y-4">
        <div className="rounded-md border bg-white dark:bg-slate-950 shadow-sm mt-4 overflow-x-auto">
          <Table className="min-w-[700px]">
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Phone</TableHead>
                <TableHead>Group</TableHead>
                <TableHead>GST Number</TableHead>
                <TableHead className="text-right">Outstanding Balance</TableHead>
                <TableHead className="text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {paginatedData.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-8 text-slate-500">
                    No {type} found.
                  </TableCell>
                </TableRow>
              ) : (
                paginatedData.map((party) => {
                  const pid = getEntityId(party);
                  const bal = party.outstandingBalance || 0;
                  let balColor = 'text-slate-700 dark:text-slate-300';
                  let balLabel = '';

                  if (type === 'customers') {
                    if (bal > 0) {
                      balColor = 'text-green-600 font-medium';
                      balLabel = '(You Get)';
                    }
                    if (bal < 0) {
                      balColor = 'text-red-600 font-medium';
                      balLabel = '(You Give)';
                    }
                  } else {
                    if (bal > 0) {
                      balColor = 'text-red-600 font-medium';
                      balLabel = '(You Give)';
                    }
                    if (bal < 0) {
                      balColor = 'text-green-600 font-medium';
                      balLabel = '(You Get)';
                    }
                  }

                  return (
                    <TableRow
                      key={pid}
                      className="cursor-pointer hover:bg-slate-100/80 dark:hover:bg-slate-900/60 border-slate-200/80 dark:border-slate-800/80 transition-colors"
                      onClick={() => ctrl.openPartyLedger(type, pid)}
                    >
                      <TableCell className="font-medium text-slate-900 dark:text-white">
                        {party.name}
                        {party.group && (
                          <span className="ml-2 inline-flex items-center rounded-md bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-xs font-medium text-slate-800 dark:text-slate-200">
                            {party.group}
                          </span>
                        )}
                      </TableCell>
                      <TableCell onClick={(e) => e.stopPropagation()}>
                        {party.phone ? (
                          <a
                            href={`tel:${party.phone.replace(/[^0-9+]/g, '')}`}
                            className="text-blue-600 dark:text-blue-400 hover:underline inline-flex items-center gap-1 font-medium text-xs font-mono"
                            title="Click to direct call"
                          >
                            <Phone className="h-3.5 w-3.5 text-blue-500" />
                            {party.phone}
                          </a>
                        ) : (
                          <span className="text-slate-400">-</span>
                        )}
                      </TableCell>
                      <TableCell className="text-slate-600 dark:text-slate-400">
                        {party.group || '-'}
                      </TableCell>
                      <TableCell className="text-slate-600 dark:text-slate-400 font-mono text-xs">
                        {party.gstNumber || '-'}
                      </TableCell>
                      <TableCell className={`text-right font-mono tabular-nums ${balColor}`}>
                        {formatCurrency(Math.abs(bal))}{' '}
                        <span className="text-xs opacity-80">{bal !== 0 && balLabel}</span>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-1 items-center">
                          <Button
                            variant="outline"
                            size="sm"
                            className="h-8 text-xs rounded-lg"
                            onClick={(e) => {
                              e.stopPropagation();
                              ctrl.openPartyLedger(type, pid);
                            }}
                          >
                            Statement
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="text-blue-600 rounded-lg h-8 w-8"
                            onClick={(e) => ctrl.handleCall(party, e)}
                            disabled={!party.phone}
                          >
                            <Phone className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="text-green-600 rounded-lg h-8 w-8"
                            onClick={(e) => ctrl.handleSendCommunityInvite(party, e)}
                          >
                            <MessageCircle className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="rounded-lg h-8 w-8 text-slate-600"
                            onClick={(e) => ctrl.handleEdit(party, e)}
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="text-red-500 rounded-lg h-8 w-8"
                            onClick={(e) => ctrl.handleDelete(pid, type, e)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </div>

        {totalPages > 1 && (
          <div className="flex items-center justify-between mt-2">
            <span className="text-sm text-slate-500">
              Showing {startIndex + 1} to {Math.min(startIndex + PARTIES_PER_PAGE, data.length)} of{' '}
              {data.length} entries
            </span>
            <div className="flex space-x-2">
              <Button
                variant="outline"
                size="sm"
                disabled={ctrl.currentPage === 1}
                onClick={() => ctrl.setCurrentPage((p) => p - 1)}
              >
                Previous
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={ctrl.currentPage === totalPages}
                onClick={() => ctrl.setCurrentPage((p) => p + 1)}
              >
                Next
              </Button>
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
        <h2 className="text-3xl font-bold tracking-tight">Khata Book</h2>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" onClick={ctrl.handleCopyNumbers}>
            <Copy className="mr-2 h-4 w-4" /> Copy Numbers
          </Button>
          <Button variant="outline" onClick={ctrl.handleExportVCF}>
            <Download className="mr-2 h-4 w-4" /> Export Contacts (VCF)
          </Button>
          <Dialog open={ctrl.isAddModalOpen} onOpenChange={ctrl.setIsAddModalOpen}>
            <DialogTrigger asChild>
              <Button className="w-full sm:w-auto">
                <Plus className="mr-2 h-4 w-4" />
                Add {ctrl.activeTab === 'customers' ? 'Customer' : 'Supplier'}
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>
                  {ctrl.editingId ? 'Edit' : 'Add New'}{' '}
                  {ctrl.activeTab === 'customers' ? 'Customer' : 'Supplier'}
                </DialogTitle>
                <DialogDescription>
                  Enter details to {ctrl.editingId ? 'update' : 'create'} a{' '}
                  {ctrl.activeTab === 'customers' ? 'customer' : 'supplier'}.
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={ctrl.handleAddSubmit} className="space-y-4 pt-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Name</label>
                  <Input
                    required
                    value={ctrl.formData.name}
                    onChange={(e) => ctrl.setFormData({ ...ctrl.formData, name: e.target.value })}
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Phone</label>
                    <Input
                      value={ctrl.formData.phone}
                      onChange={(e) =>
                        ctrl.setFormData({ ...ctrl.formData, phone: e.target.value })
                      }
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Email</label>
                    <Input
                      type="email"
                      value={ctrl.formData.email}
                      onChange={(e) =>
                        ctrl.setFormData({ ...ctrl.formData, email: e.target.value })
                      }
                      placeholder="Optional"
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Address</label>
                  <Input
                    value={ctrl.formData.address}
                    onChange={(e) =>
                      ctrl.setFormData({ ...ctrl.formData, address: e.target.value })
                    }
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">GSTIN</label>
                  <Input
                    value={ctrl.formData.gstNumber}
                    onChange={(e) =>
                      ctrl.setFormData({ ...ctrl.formData, gstNumber: e.target.value })
                    }
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-sm font-medium">State</label>
                    <Select
                      value={ctrl.formData.state}
                      onValueChange={(val) => {
                        const stateObj = INDIAN_STATES.find((s) => s.name === val);
                        ctrl.setFormData({
                          ...ctrl.formData,
                          state: val,
                          stateCode: stateObj ? stateObj.code : '',
                        });
                      }}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select State" />
                      </SelectTrigger>
                      <SelectContent className="max-h-[250px]">
                        {INDIAN_STATES.map((s) => (
                          <SelectItem key={s.code} value={s.name}>
                            {s.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium">State Code</label>
                    <Input
                      value={ctrl.formData.stateCode}
                      readOnly
                      className="bg-slate-50 cursor-not-allowed text-slate-500 font-semibold"
                      tabIndex={-1}
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Group (Tag)</label>
                    <Input
                      value={ctrl.formData.group}
                      onChange={(e) =>
                        ctrl.setFormData({ ...ctrl.formData, group: e.target.value })
                      }
                      placeholder="e.g. VIP, Builder, Local"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Credit Limit (₹)</label>
                    <Input
                      type="number"
                      value={ctrl.formData.creditLimit}
                      onChange={(e) =>
                        ctrl.setFormData({
                          ...ctrl.formData,
                          creditLimit: e.target.value === '' ? '' : Number(e.target.value),
                        })
                      }
                      placeholder="Optional"
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Opening Balance (₹)</label>
                  <Input
                    type="number"
                    value={ctrl.formData.outstandingBalance}
                    onChange={(e) =>
                      ctrl.setFormData({
                        ...ctrl.formData,
                        outstandingBalance: Number(e.target.value) || 0,
                      })
                    }
                    placeholder="0"
                  />
                  <p className="text-xs text-slate-500">
                    {ctrl.activeTab === 'customers'
                      ? 'Positive amount means they owe you money.'
                      : 'Positive amount means you owe them money.'}
                  </p>
                </div>
                <Button type="submit" className="w-full" disabled={ctrl.isSubmitting}>
                  {ctrl.isSubmitting ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Saving...
                    </>
                  ) : (
                    'Save'
                  )}
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row items-center gap-4">
        <div className="relative flex-1 w-full sm:max-w-[400px]">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
          <Input
            placeholder="Search by name or phone..."
            className="pl-9"
            value={ctrl.searchQuery}
            onChange={(e) => ctrl.setSearchQuery(e.target.value)}
          />
        </div>
        <div className="w-full sm:w-[200px]">
          <Select
            value={ctrl.balanceFilter}
            onValueChange={(val: 'all' | 'outstanding' | 'advance') => ctrl.setBalanceFilter(val)}
          >
            <SelectTrigger>
              <SelectValue placeholder="Filter by Balance" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Parties</SelectItem>
              <SelectItem value="outstanding">To Receive / Pay (&gt;0)</SelectItem>
              <SelectItem value="advance">Advance (&lt;0)</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <Tabs
        value={ctrl.activeTab}
        onValueChange={(val) => ctrl.setActiveTab(val as 'customers' | 'suppliers')}
      >
        <TabsList className="grid w-full sm:w-[400px] grid-cols-2">
          <TabsTrigger value="customers">Customers</TabsTrigger>
          <TabsTrigger value="suppliers">Suppliers</TabsTrigger>
        </TabsList>
        <TabsContent value="customers">
          {renderTable(ctrl.filteredCustomers, 'customers')}
        </TabsContent>
        <TabsContent value="suppliers">
          {renderTable(ctrl.filteredSuppliers, 'suppliers')}
        </TabsContent>
      </Tabs>
    </div>
  );
}
