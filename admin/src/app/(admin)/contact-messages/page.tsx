"use client";

import { useState, useEffect } from "react";
import {
  getContactMessages,
  updateContactMessageStatus,
  deleteContactMessage,
  getContactMessageStats,
  type ContactMessage,
} from "@/services/contact-messages.service";
import { usePagination } from "@/hooks/usePagination";
import { useFilters } from "@/hooks/useFilters";
import { useDebounce } from "@/hooks/useDebounce";
import { PageHeader } from "@/components/common/PageHeader";
import { EmptyState } from "@/components/common/EmptyState";
import { DataTablePagination } from "@/components/common/DataTable/DataTablePagination";
import KPICard from "@/components/ui/kpi-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card } from "@/components/ui/card";
import { Mail, Trash2, Eye, RefreshCw, Inbox, CheckCircle, Reply, Archive, Loader2, ArrowUpDown, ArrowUp, ArrowDown, Search } from "lucide-react";
import Swal from "sweetalert2";

export default function ContactMessagesPage() {
  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [stats, setStats] = useState<Awaited<ReturnType<typeof getContactMessageStats>> | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedMessage, setSelectedMessage] = useState<ContactMessage | null>(null);
  const [totalMessages, setTotalMessages] = useState(0);
  const [searchTerm, setSearchTerm] = useState("");
  const [sortField, setSortField] = useState<'createdAt' | 'updatedAt' | 'name' | 'email'>('createdAt');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');

  // Debounce search term to prevent excessive API calls
  const debouncedSearch = useDebounce(searchTerm, 300);

  const { filters, setFilter, resetFilters } = useFilters({
    initialFilters: {
      status: 'all',
    },
  });

  const {
    currentPage,
    setPage,
    itemsPerPage,
    setItemsPerPage,
    totalPages,
    startIndex,
    endIndex,
    getPageNumbers,
  } = usePagination({
    totalItems: totalMessages,
    itemsPerPage: 20,
  });

  const fetchMessages = async () => {
    setLoading(true);
    try {
      const query: any = {
        page: currentPage,
        limit: itemsPerPage,
        sortBy: sortField,
        sortOrder: sortOrder,
      };
      if (filters.status !== "all") {
        query.status = filters.status;
      }
      if (debouncedSearch) {
        query.search = debouncedSearch;
      }

      const [messagesRes, statsRes] = await Promise.all([
        getContactMessages(query),
        getContactMessageStats(),
      ]);

      setMessages(messagesRes.data);
      setStats(statsRes);
      setTotalMessages(messagesRes.total);
    } catch (error) {
      console.error("Failed to fetch contact messages:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMessages();
  }, [currentPage, itemsPerPage, filters.status, debouncedSearch, sortField, sortOrder]);

  const handleStatusChange = async (id: string, newStatus: string) => {
    const isDark = document.documentElement.classList.contains('dark');
    try {
      await updateContactMessageStatus(id, newStatus as any);
      fetchMessages();
      if (selectedMessage?.id === id) {
        setSelectedMessage(prev => prev ? { ...prev, status: newStatus as any } : null);
      }
      Swal.fire({
        title: 'Updated!',
        text: 'Message status updated successfully',
        icon: 'success',
        timer: 2000,
        timerProgressBar: true,
        showConfirmButton: false,
        background: isDark ? '#1a1a1a' : '#ffffff',
        color: isDark ? '#f5f5f5' : '#1a1a1a',
      });
    } catch (error) {
      console.error("Failed to update status:", error);
      Swal.fire({
        title: 'Error',
        text: 'Failed to update status. Please try again.',
        icon: 'error',
        timer: 3000,
        timerProgressBar: true,
        showConfirmButton: false,
        background: isDark ? '#1a1a1a' : '#ffffff',
        color: isDark ? '#f5f5f5' : '#1a1a1a',
      });
    }
  };

  const handleDelete = async (id: string) => {
    const isDark = document.documentElement.classList.contains('dark');
    const result = await Swal.fire({
      title: 'Delete Message?',
      text: 'This action cannot be undone',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#ef4444',
      cancelButtonColor: '#6b7280',
      confirmButtonText: 'Yes, delete',
      cancelButtonText: 'Cancel',
      background: isDark ? '#1a1a1a' : '#ffffff',
      color: isDark ? '#f5f5f5' : '#1a1a1a',
    });

    if (!result.isConfirmed) {
      return;
    }

    try {
      await deleteContactMessage(id);
      fetchMessages();
      if (selectedMessage?.id === id) {
        setSelectedMessage(null);
      }
      Swal.fire({
        title: 'Deleted!',
        text: 'Message has been deleted',
        icon: 'success',
        timer: 2000,
        timerProgressBar: true,
        showConfirmButton: false,
        background: isDark ? '#1a1a1a' : '#ffffff',
        color: isDark ? '#f5f5f5' : '#1a1a1a',
      });
    } catch (error) {
      console.error("Failed to delete message:", error);
      Swal.fire({
        title: 'Error',
        text: 'Failed to delete message. Please try again.',
        icon: 'error',
        timer: 3000,
        timerProgressBar: true,
        showConfirmButton: false,
        background: isDark ? '#1a1a1a' : '#ffffff',
        color: isDark ? '#f5f5f5' : '#1a1a1a',
      });
    }
  };

  const handleSort = (field: 'createdAt' | 'updatedAt' | 'name' | 'email') => {
    if (sortField === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortOrder('desc');
    }
  };

  const getSortIcon = (field: 'createdAt' | 'updatedAt' | 'name' | 'email') => {
    if (sortField !== field) {
      return <ArrowUpDown className="h-4 w-4" />;
    }
    return sortOrder === 'asc' ? <ArrowUp className="h-4 w-4" /> : <ArrowDown className="h-4 w-4" />;
  };

  const handleClearFilters = () => {
    resetFilters();
    setSearchTerm("");
    setSortField('createdAt');
    setSortOrder('desc');
    setPage(1);
  };

  const getStatusBadge = (status: string) => {
    const variants: Record<string, string> = {
      unread: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400",
      read: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400",
      replied: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400",
      archived: "bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-400",
    };

    return (
      <Badge className={variants[status] || variants.archived}>
        {status.charAt(0).toUpperCase() + status.slice(1)}
      </Badge>
    );
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  if (loading && !messages.length) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Contact Messages"
        description="Manage customer inquiries and feedback"
        actions={
          <Button onClick={fetchMessages} variant="outline" size="sm">
            <RefreshCw className="h-4 w-4 mr-2" />
            Refresh
          </Button>
        }
      />

      {/* Stats Cards */}
      {stats && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          <KPICard
            title="Total Messages"
            value={stats.total}
            icon={Mail}
          />
          <KPICard
            title="Unread"
            value={stats.unread}
            icon={Inbox}
            trend="down"
          />
          <KPICard
            title="Read"
            value={stats.read}
            icon={Eye}
            trend="neutral"
          />
          <KPICard
            title="Replied"
            value={stats.replied}
            icon={Reply}
            trend="up"
          />
          <KPICard
            title="Archived"
            value={stats.archived}
            icon={Archive}
            trend="neutral"
          />
        </div>
      )}

      {/* Filters */}
      <Card className="p-4">
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-4">
            {/* Search */}
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <input
                type="text"
                placeholder="Search by name, email, subject, or message..."
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setPage(1);
                }}
                className="w-full pl-10 pr-4 py-2 text-sm border rounded-md focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
              />
            </div>

            {/* Status Filter */}
            <Select value={filters.status} onValueChange={(value) => setFilter('status', value)}>
              <SelectTrigger className="w-full sm:w-[200px]">
                <SelectValue placeholder="Filter by status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Messages</SelectItem>
                <SelectItem value="unread">Unread</SelectItem>
                <SelectItem value="read">Read</SelectItem>
                <SelectItem value="replied">Replied</SelectItem>
                <SelectItem value="archived">Archived</SelectItem>
              </SelectContent>
            </Select>

            {/* Sort */}
            <Select 
              value={`${sortField}-${sortOrder}`}
              onValueChange={(value) => {
                const [field, order] = value.split('-') as ['createdAt' | 'updatedAt' | 'name' | 'email', 'asc' | 'desc'];
                setSortField(field);
                setSortOrder(order);
              }}
            >
              <SelectTrigger className="w-full sm:w-[220px]">
                <SelectValue placeholder="Sort by" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="createdAt-desc">Newest First</SelectItem>
                <SelectItem value="createdAt-asc">Oldest First</SelectItem>
                <SelectItem value="name-asc">Name (A-Z)</SelectItem>
                <SelectItem value="name-desc">Name (Z-A)</SelectItem>
                <SelectItem value="email-asc">Email (A-Z)</SelectItem>
                <SelectItem value="email-desc">Email (Z-A)</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Active filters indicator */}
          {(searchTerm || filters.status !== 'all') && (
            <div className="flex items-center gap-2 text-sm">
              <span className="text-muted-foreground">Active filters:</span>
              {searchTerm && (
                <Badge variant="secondary" className="gap-1">
                  Search: {searchTerm}
                  <button onClick={() => setSearchTerm("")} className="ml-1 hover:text-foreground">×</button>
                </Badge>
              )}
              {filters.status !== 'all' && (
                <Badge variant="secondary" className="gap-1">
                  Status: {filters.status}
                  <button onClick={() => setFilter('status', 'all')} className="ml-1 hover:text-foreground">×</button>
                </Badge>
              )}
              <Button variant="ghost" size="sm" onClick={handleClearFilters} className="h-6 px-2">
                Clear All
              </Button>
            </div>
          )}
        </div>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Messages List */}
        <div className="lg:col-span-2 space-y-4">
          {/* Table Header */}
          {messages.length > 0 && (
            <Card className="p-3">
              <div className="grid grid-cols-12 gap-4 text-sm font-medium text-muted-foreground">
                <button
                  onClick={() => handleSort('name')}
                  className="col-span-3 flex items-center gap-2 hover:text-foreground transition-colors"
                >
                  Name
                  {getSortIcon('name')}
                </button>
                <button
                  onClick={() => handleSort('email')}
                  className="col-span-3 flex items-center gap-2 hover:text-foreground transition-colors"
                >
                  Email
                  {getSortIcon('email')}
                </button>
                <div className="col-span-3">Subject</div>
                <button
                  onClick={() => handleSort('createdAt')}
                  className="col-span-3 flex items-center justify-end gap-2 hover:text-foreground transition-colors"
                >
                  Date
                  {getSortIcon('createdAt')}
                </button>
              </div>
            </Card>
          )}

          {messages.length === 0 ? (
            <Card>
              <EmptyState
                icon="default"
                title="No messages found"
                description={
                  filters.status === "all"
                    ? "You haven't received any contact messages yet."
                    : `No ${filters.status} messages.`
                }
              />
            </Card>
          ) : (
            <div className="space-y-3">
              {messages.map((message) => (
                <Card
                  key={message.id}
                  className={`cursor-pointer transition-all hover:shadow-md ${
                    selectedMessage?.id === message.id ? "border-primary shadow-md" : ""
                  }`}
                  onClick={() => setSelectedMessage(message)}
                >
                  <div className="p-4">
                    <div className="grid grid-cols-12 gap-4 items-start">
                      {/* Name */}
                      <div className="col-span-3">
                        <h3 className="font-semibold truncate">{message.name}</h3>
                        {getStatusBadge(message.status)}
                      </div>
                      
                      {/* Email */}
                      <div className="col-span-3">
                        <p className="text-sm text-muted-foreground truncate">{message.email}</p>
                      </div>
                      
                      {/* Subject & Message Preview */}
                      <div className="col-span-3">
                        <p className="font-medium text-sm truncate">{message.subject}</p>
                        <p className="text-xs text-muted-foreground line-clamp-1 mt-1">
                          {message.message}
                        </p>
                      </div>
                      
                      {/* Date & Actions */}
                      <div className="col-span-3 flex flex-col items-end gap-2">
                        <p className="text-xs text-muted-foreground">
                          {formatDate(message.createdAt)}
                        </p>
                        <div className="flex gap-1">
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-7 w-7 p-0"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleStatusChange(message.id, "read");
                            }}
                            title="Mark as read"
                          >
                            <Eye className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-7 w-7 p-0 text-destructive hover:text-destructive"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDelete(message.id);
                            }}
                            title="Delete message"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <Card>
              <DataTablePagination
                currentPage={currentPage}
                totalPages={totalPages}
                itemsPerPage={itemsPerPage}
                totalItems={totalMessages}
                startIndex={startIndex}
                endIndex={endIndex}
                onPageChange={setPage}
                onItemsPerPageChange={setItemsPerPage}
                getPageNumbers={getPageNumbers}
              />
            </Card>
          )}
        </div>

        {/* Message Detail */}
        <div className="lg:col-span-1">
          {selectedMessage ? (
            <Card className="sticky top-4">
              <div className="p-6 space-y-4">
                <div>
                  <h3 className="text-lg font-bold mb-1">Message Details</h3>
                  {getStatusBadge(selectedMessage.status)}
                </div>

                <div className="space-y-3">
                  <div>
                    <p className="text-sm text-muted-foreground">From</p>
                    <p className="font-semibold">{selectedMessage.name}</p>
                    <p className="text-sm">{selectedMessage.email}</p>
                  </div>

                  <div>
                    <p className="text-sm text-muted-foreground">Subject</p>
                    <p className="font-medium">{selectedMessage.subject}</p>
                  </div>

                  <div>
                    <p className="text-sm text-muted-foreground">Message</p>
                    <p className="text-sm mt-1 whitespace-pre-wrap">
                      {selectedMessage.message}
                    </p>
                  </div>

                  <div>
                    <p className="text-sm text-muted-foreground">Received</p>
                    <p className="text-sm">
                      {formatDate(selectedMessage.createdAt)}
                    </p>
                  </div>
                </div>

                <div className="pt-4 border-t space-y-2">
                  <p className="text-sm font-semibold mb-2">Update Status</p>
                  <Select
                    value={selectedMessage.status}
                    onValueChange={(value) =>
                      handleStatusChange(selectedMessage.id, value)
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="unread">
                        <div className="flex items-center gap-2">
                          <Inbox className="h-4 w-4" /> Unread
                        </div>
                      </SelectItem>
                      <SelectItem value="read">
                        <div className="flex items-center gap-2">
                          <Eye className="h-4 w-4" /> Read
                        </div>
                      </SelectItem>
                      <SelectItem value="replied">
                        <div className="flex items-center gap-2">
                          <CheckCircle className="h-4 w-4" /> Replied
                        </div>
                      </SelectItem>
                      <SelectItem value="archived">
                        <div className="flex items-center gap-2">
                          <Archive className="h-4 w-4" /> Archived
                        </div>
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <Button
                  variant="destructive"
                  className="w-full"
                  onClick={() => handleDelete(selectedMessage.id)}
                >
                  <Trash2 className="h-4 w-4 mr-2" />
                  Delete Message
                </Button>
              </div>
            </Card>
          ) : (
            <Card className="sticky top-4">
              <EmptyState
                icon="default"
                title="Select a Message"
                description="Click on any message to view its details"
              />
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
