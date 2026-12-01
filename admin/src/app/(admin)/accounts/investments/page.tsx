'use client';

import { useState, useEffect, useCallback } from 'react';
import Swal from 'sweetalert2';
import { investmentsService, type Investment } from '@/services/investments.service';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from '@/components/ui/dialog';
import { Search, Wallet, Plus, Calendar, Edit, Trash2, Tag, Receipt, Info } from 'lucide-react';

export default function InvestmentsPage() {
  const [investments, setInvestments] = useState<Investment[]>([]);
  const [totalAmount, setTotalAmount] = useState(0);
  const [loading, setLoading] = useState(true);

  // Search & Filter state
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearchTerm, setDebouncedSearchTerm] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

  // Modals state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingInvestment, setEditingInvestment] = useState<Investment | null>(null);

  // Form inputs
  const [name, setName] = useState('');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  // Search input debouncer
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearchTerm(searchTerm);
    }, 400);
    return () => {
      clearTimeout(handler);
    };
  }, [searchTerm]);

  const fetchInvestments = useCallback(async () => {
    setLoading(true);
    try {
      const data = await investmentsService.getInvestments({
        search: debouncedSearchTerm || undefined,
        fromDate: fromDate || undefined,
        toDate: toDate || undefined,
      });

      setInvestments(data.investments);
      setTotalAmount(data.totalAmount);
    } catch (err) {
      console.error('Failed to load investments:', err);
    } finally {
      setLoading(false);
    }
  }, [debouncedSearchTerm, fromDate, toDate]);

  useEffect(() => {
    fetchInvestments();
  }, [fetchInvestments]);

  const handleOpenAddModal = () => {
    setEditingInvestment(null);
    setName('');
    setAmount('');
    setDate(new Date().toISOString().split('T')[0]);
    setNotes('');
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (item: Investment) => {
    setEditingInvestment(item);
    setName(item.name);
    setAmount(item.amount.toString());
    setDate(new Date(item.date).toISOString().split('T')[0]);
    setNotes(item.notes || '');
    setIsModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      Swal.fire({ title: 'Validation error', text: 'Please enter a name or description.', icon: 'warning' });
      return;
    }
    const parsedAmount = Number(amount);
    if (isNaN(parsedAmount) || parsedAmount <= 0) {
      Swal.fire({ title: 'Validation error', text: 'Please enter a valid positive amount.', icon: 'warning' });
      return;
    }
    if (!date) {
      Swal.fire({ title: 'Validation error', text: 'Please enter a valid investment date.', icon: 'warning' });
      return;
    }

    setSaving(true);
    try {
      if (editingInvestment) {
        // Edit mode
        await investmentsService.updateInvestment(editingInvestment.id, {
          name,
          amount: parsedAmount,
          date,
          notes: notes || undefined,
        });
        Swal.fire({
          title: 'Success!',
          text: 'Investment record successfully updated.',
          icon: 'success',
          timer: 1500,
          timerProgressBar: true,
          confirmButtonColor: '#000000',
        });
      } else {
        // Create mode
        await investmentsService.createInvestment({
          name,
          amount: parsedAmount,
          date,
          notes: notes || undefined,
        });
        Swal.fire({
          title: 'Success!',
          text: 'New investment record successfully saved.',
          icon: 'success',
          timer: 1500,
          timerProgressBar: true,
          confirmButtonColor: '#000000',
        });
      }
      setIsModalOpen(false);
      fetchInvestments();
    } catch (err: any) {
      Swal.fire({
        title: 'Error!',
        text: err.message || 'Failed to save investment.',
        icon: 'error',
        confirmButtonColor: '#000000',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    const confirmation = await Swal.fire({
      title: 'Are you sure?',
      text: 'Do you want to permanently delete this investment record?',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Yes, delete it!',
      cancelButtonText: 'No, keep it',
      confirmButtonColor: '#ef4444',
      cancelButtonColor: '#71717a',
    });

    if (confirmation.isConfirmed) {
      try {
        await investmentsService.deleteInvestment(id);
        Swal.fire({
          title: 'Deleted!',
          text: 'Investment record successfully deleted.',
          icon: 'success',
          timer: 1500,
          timerProgressBar: true,
        });
        fetchInvestments();
      } catch (err: any) {
        Swal.fire({
          title: 'Error!',
          text: err.message || 'Failed to delete record.',
          icon: 'error',
          confirmButtonColor: '#000000',
        });
      }
    }
  };

  const formatCurrency = (val: number) => {
    return `৳${val.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight font-sans">Business Investments</h1>
          <p className="text-muted-foreground mt-1">
            Keep track of capital investments, business expenditures, ad prepayments, and seed funds.
          </p>
        </div>
        <Button onClick={handleOpenAddModal} className="h-10 rounded-lg text-xs font-bold uppercase tracking-wider gap-2 select-none self-start sm:self-center">
          <Plus className="h-4 w-4" /> Add Investment
        </Button>
      </div>

      {/* Top dashboard summary card */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="rounded-xl border border-border/50 bg-card/60 backdrop-blur-md shadow-sm">
          <CardHeader className="pb-2 flex flex-row items-center justify-between">
            <CardTitle className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Total Invested Capital</CardTitle>
            <Wallet className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold font-sans text-primary">{formatCurrency(totalAmount)}</div>
            <p className="text-[10px] text-muted-foreground mt-1.5">Sum of all tracked active business investments</p>
          </CardContent>
        </Card>
      </div>

      {/* Filter and Date inputs */}
      <Card className="rounded-xl border border-border/50 bg-card/60 backdrop-blur-md">
        <CardContent className="pt-6">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by investment name or description..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 h-10 rounded-lg bg-background/50"
              />
            </div>
            
            <div className="flex flex-row gap-2">
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[10px] uppercase font-bold text-muted-foreground">From</span>
                <Input
                  type="date"
                  value={fromDate}
                  onChange={(e) => setFromDate(e.target.value)}
                  className="pl-12 h-10 rounded-lg bg-background/50 text-xs w-40"
                />
              </div>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[10px] uppercase font-bold text-muted-foreground">To</span>
                <Input
                  type="date"
                  value={toDate}
                  onChange={(e) => setToDate(e.target.value)}
                  className="pl-9 h-10 rounded-lg bg-background/50 text-xs w-36"
                />
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Investments Table */}
      <Card className="rounded-xl border border-border/50 bg-card/60 backdrop-blur-md overflow-hidden">
        <CardContent className="p-0">
          {loading ? (
            <div className="flex items-center justify-center py-16">
              <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin"></div>
            </div>
          ) : investments.length === 0 ? (
            <div className="text-center py-16 text-muted-foreground">
              <Receipt className="h-12 w-12 text-muted-foreground/30 mx-auto mb-3" />
              <p className="font-semibold text-sm">No investment logs found</p>
              <p className="text-xs text-muted-foreground/80 mt-1">Add details regarding your business capital to monitor assets.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/30 border-b border-border/30 hover:bg-muted/30">
                    <TableHead className="font-semibold text-[11px] uppercase tracking-wider text-muted-foreground pl-6">Investment Info</TableHead>
                    <TableHead className="font-semibold text-[11px] uppercase tracking-wider text-muted-foreground">Invested Date</TableHead>
                    <TableHead className="font-semibold text-[11px] uppercase tracking-wider text-muted-foreground text-right">Invested Amount</TableHead>
                    <TableHead className="font-semibold text-[11px] uppercase tracking-wider text-muted-foreground pl-6">Notes / References</TableHead>
                    <TableHead className="font-semibold text-[11px] uppercase tracking-wider text-muted-foreground text-center pr-6">Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {investments.map((item) => (
                    <TableRow key={item.id} className="hover:bg-muted/20 border-b border-border/20">
                      <TableCell className="pl-6 py-4 font-semibold text-sm text-foreground">
                        {item.name}
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground font-sans">
                        {formatDate(item.date)}
                      </TableCell>
                      <TableCell className="text-right text-xs font-bold text-primary">
                        {formatCurrency(item.amount)}
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground max-w-xs truncate pl-6">
                        {item.notes || '-'}
                      </TableCell>
                      <TableCell className="text-center pr-6">
                        <div className="flex justify-center items-center gap-2">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-muted-foreground hover:text-foreground rounded-lg"
                            onClick={() => handleOpenEditModal(item)}
                          >
                            <Edit className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-destructive hover:text-destructive/90 rounded-lg"
                            onClick={() => handleDelete(item.id)}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Add / Edit Investment Dialog Modal */}
      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="sm:max-w-[480px] p-6 rounded-2xl border border-border/50 bg-card/95 backdrop-blur-lg shadow-2xl">
          <DialogHeader className="pb-3 border-b border-border/40">
            <DialogTitle className="text-xl font-bold font-sans flex items-center gap-2">
              <Tag className="h-5 w-5 text-primary" />
              {editingInvestment ? 'Edit Investment Details' : 'Add New Investment'}
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground mt-1">
              Add details of your financial capital inputs to evaluate total assets.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSave} className="space-y-4 py-4 text-sm">
            <div className="space-y-3.5">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-muted-foreground">Investment Name / Description</label>
                <Input
                  type="text"
                  required
                  placeholder="e.g. Production raw material purchase"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="h-10 rounded-lg bg-background/50 font-sans"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-muted-foreground">Invested Amount (BDT)</label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground font-bold">৳</span>
                  <Input
                    type="number"
                    required
                    min="0.01"
                    step="0.01"
                    placeholder="0.00"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className="pl-7 h-10 rounded-lg bg-background/50 font-sans"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-muted-foreground">Invested Date</label>
                <div className="relative">
                  <Input
                    type="date"
                    required
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="h-10 rounded-lg bg-background/50 text-xs"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-muted-foreground">Additional Notes / Reference</label>
                <Textarea
                  placeholder="Add payment method, checks, or description reference details..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="rounded-lg bg-background/50 font-sans resize-none h-20"
                />
              </div>
            </div>

            <DialogFooter className="pt-2 border-t border-border/40 gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsModalOpen(false)}
                className="h-10 rounded-lg text-xs font-bold uppercase tracking-wider"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={saving}
                className="h-10 rounded-lg text-xs font-bold uppercase tracking-wider"
              >
                {saving ? 'Saving...' : 'Save Investment'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
