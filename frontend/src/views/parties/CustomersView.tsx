import { Copy, Download, Edit, Phone, Plus, Search, Trash2, X } from 'lucide-react';
import { Button } from '../../components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '../../components/ui/dialog';
import { Input } from '../../components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../components/ui/table';
import { getEntityId } from '../../core/utils/formatters';
import type { CustomersController } from '../../controllers/useCustomersController';

export function CustomersView({ ctrl }: { ctrl: CustomersController }) {
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <h2 className="text-3xl font-bold tracking-tight">Customers</h2>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" onClick={ctrl.handleCopyNumbers}>
            <Copy className="mr-2 h-4 w-4" /> Copy Numbers
          </Button>
          <Button variant="outline" onClick={ctrl.handleExportVCF}>
            <Download className="mr-2 h-4 w-4" /> Export Contacts (VCF)
          </Button>
          <Dialog open={ctrl.isOpen} onOpenChange={ctrl.setIsOpen}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="mr-2 h-4 w-4" /> Add Customer
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>{ctrl.editingId ? 'Edit Customer' : 'Add New Customer'}</DialogTitle>
              </DialogHeader>
              <form onSubmit={ctrl.handleSubmit} className="space-y-4 pt-4">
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
                      onChange={(e) => ctrl.setFormData({ ...ctrl.formData, phone: e.target.value })}
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Email</label>
                    <Input
                      type="email"
                      value={ctrl.formData.email}
                      onChange={(e) => ctrl.setFormData({ ...ctrl.formData, email: e.target.value })}
                      placeholder="Optional"
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Address</label>
                  <Input
                    value={ctrl.formData.address}
                    onChange={(e) => ctrl.setFormData({ ...ctrl.formData, address: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">GST Number</label>
                  <Input
                    value={ctrl.formData.gstNumber}
                    onChange={(e) => ctrl.setFormData({ ...ctrl.formData, gstNumber: e.target.value })}
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-sm font-medium">State Name</label>
                    <Input
                      value={ctrl.formData.state}
                      onChange={(e) => ctrl.setFormData({ ...ctrl.formData, state: e.target.value })}
                      placeholder="e.g. Uttar Pradesh"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium">State Code</label>
                    <Input
                      value={ctrl.formData.stateCode}
                      onChange={(e) => ctrl.setFormData({ ...ctrl.formData, stateCode: e.target.value })}
                      placeholder="e.g. 09"
                    />
                  </div>
                </div>
                <Button type="submit" className="w-full">
                  {ctrl.editingId ? 'Update' : 'Save'}
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <div className="flex items-center gap-2 max-w-sm bg-white dark:bg-slate-950 rounded-md border border-slate-200 dark:border-slate-800 px-3 py-1.5 shadow-sm">
        <Search className="h-4 w-4 text-slate-400" />
        <input
          type="text"
          placeholder="Search customers..."
          className="flex-1 bg-transparent border-0 outline-none text-sm p-0.5 placeholder-slate-400 focus:ring-0"
          value={ctrl.searchTerm}
          onChange={(e) => ctrl.setSearchTerm(e.target.value)}
        />
        {ctrl.searchTerm && (
          <button onClick={() => ctrl.setSearchTerm('')} className="text-slate-400 hover:text-slate-600">
            <X className="h-3 w-3" />
          </button>
        )}
      </div>

      <div className="rounded-md border bg-white dark:bg-slate-950 shadow-sm overflow-x-auto">
        <Table className="min-w-[700px]">
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Phone</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>Address</TableHead>
              <TableHead>GST</TableHead>
              <TableHead>State</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {ctrl.filteredCustomers.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-6 text-slate-500">
                  No customers found.
                </TableCell>
              </TableRow>
            ) : (
              ctrl.filteredCustomers.map((customer) => {
                const cid = getEntityId(customer);
                return (
                  <TableRow key={cid}>
                    <TableCell className="font-medium">{customer.name}</TableCell>
                    <TableCell>
                      {customer.phone ? (
                        <a
                          href={`tel:${customer.phone.replace(/[^0-9+]/g, '')}`}
                          className="text-blue-600 hover:underline inline-flex items-center gap-1 font-medium"
                        >
                          <Phone className="h-3.5 w-3.5 text-blue-500" />
                          {customer.phone}
                        </a>
                      ) : (
                        'N/A'
                      )}
                    </TableCell>
                    <TableCell>{customer.email || 'N/A'}</TableCell>
                    <TableCell>{customer.address || 'N/A'}</TableCell>
                    <TableCell>{customer.gstNumber || 'N/A'}</TableCell>
                    <TableCell>
                      {customer.state ? `${customer.state} (${customer.stateCode})` : 'N/A'}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1 items-center">
                        {customer.phone && (
                          <Button
                            variant="ghost"
                            size="icon"
                            className="text-blue-600 rounded-lg h-8 w-8"
                            onClick={() => {
                              window.location.href = `tel:${customer.phone!.replace(/[^0-9+]/g, '')}`;
                            }}
                          >
                            <Phone className="h-4 w-4" />
                          </Button>
                        )}
                        <Button
                          variant="ghost"
                          size="icon"
                          className="text-slate-600 rounded-lg h-8 w-8"
                          onClick={() => ctrl.handleEdit(customer)}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="text-red-500 rounded-lg h-8 w-8"
                          onClick={() => ctrl.handleDelete(cid)}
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
    </div>
  );
}
