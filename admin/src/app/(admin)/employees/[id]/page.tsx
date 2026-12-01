"use client";
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { ArrowLeft, User, Mail, Phone, MapPin, Calendar, Edit, Trash2, Loader2 } from 'lucide-react';
import Link from 'next/link';
import Swal from 'sweetalert2';
import { employeesService } from '@/services/employees.service';
import React from 'react';

export default function ViewEmployeePage({ params }: { params: Promise<{ id: string }> }) {
  const router = useRouter();
  const resolvedParams = React.use(params);
  const id = resolvedParams.id;
  const [employee, setEmployee] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const loadEmployee = async () => {
      try {
        const data = await employeesService.getEmployee(id);
        setEmployee(data);
      } catch (error) {
      } finally {
        setIsLoading(false);
      }
    };
    loadEmployee();
  }, [id]);

  const handleDelete = async () => {
    const isDark = document.documentElement.classList.contains('dark');
    const result = await Swal.fire({
      title: 'Delete Employee?',
      html: `Delete <strong>${employee?.name}</strong>?`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#ef4444',
      cancelButtonColor: '#6b7280',
      confirmButtonText: 'Yes, delete it',
      background: isDark ? '#1a1a1a' : '#ffffff',
      color: isDark ? '#f5f5f5' : '#1a1a1a',
    });

    if (result.isConfirmed) {
      const deleteResult = await employeesService.deleteEmployee(id);
      if (deleteResult.success) {
        await Swal.fire({ 
          title: 'Deleted!', 
          icon: 'success', 
          timer: 1500, 
          showConfirmButton: false,
          background: isDark ? '#1a1a1a' : '#ffffff',
          color: isDark ? '#f5f5f5' : '#1a1a1a',
        });
        router.push('/employees');
      } else {
        Swal.fire({
          title: 'Error!',
          text: deleteResult.error || 'Failed to delete employee',
          icon: 'error',
          background: isDark ? '#1a1a1a' : '#ffffff',
          color: isDark ? '#f5f5f5' : '#1a1a1a',
        });
      }
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  if (!employee) return <div className="p-8 text-center text-muted-foreground">Employee not found</div>;

  const displayName = employee.name;
  const displayDesignation = employee.designation?.title || 'No Designation';
  const displayDepartment = employee.department?.name || 'No Department';

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link href="/employees"><Button variant="outline" size="icon"><ArrowLeft className="h-4 w-4" /></Button></Link>
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-bold tracking-tight">{displayName}</h1>
              <span className={`px-2 py-1 text-xs font-semibold rounded-full ${employee.status === 'active' ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400' : 'bg-gray-100 text-gray-800'}`}>{employee.status}</span>
            </div>
            <p className="text-sm text-muted-foreground">{displayDesignation} - {displayDepartment}</p>
          </div>
        </div>
        <div className="flex gap-2">
          <Link href={`/employees/${employee.id}/edit`}><Button variant="outline" className="gap-2"><Edit className="h-4 w-4" />Edit</Button></Link>
          <Button variant="destructive" onClick={handleDelete} className="gap-2"><Trash2 className="h-4 w-4" />Delete</Button>
        </div>
      </div>

      <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
        <div className="rounded-lg bg-muted/30 p-4"><div className="flex items-center gap-3"><Mail className="h-5 w-5 text-blue-500" /><div><p className="text-xs text-muted-foreground">Email</p><p className="text-sm font-medium">{employee.email}</p></div></div></div>
        <div className="rounded-lg bg-muted/30 p-4"><div className="flex items-center gap-3"><Phone className="h-5 w-5 text-green-500" /><div><p className="text-xs text-muted-foreground">Phone</p><p className="text-sm font-medium">{employee.phone || '-'}</p></div></div></div>
        <div className="rounded-lg bg-muted/30 p-4"><div className="flex items-center gap-3"><Calendar className="h-5 w-5 text-purple-500" /><div><p className="text-xs text-muted-foreground">Join Date</p><p className="text-sm font-medium">{employee.joinDate ? new Date(employee.joinDate).toLocaleDateString() : '-'}</p></div></div></div>
        <div className="rounded-lg bg-muted/30 p-4"><div className="flex items-center gap-3"><User className="h-5 w-5 text-primary" /><div><p className="text-xs text-muted-foreground">Department</p><p className="text-sm font-medium">{displayDepartment}</p></div></div></div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <div className="rounded-lg bg-muted/30 p-6">
            <h2 className="text-lg font-semibold mb-4">Employee Details</h2>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div><p className="text-sm text-muted-foreground">Designation</p><p className="font-medium">{displayDesignation}</p></div>
                <div><p className="text-sm text-muted-foreground">Department</p><p className="font-medium">{displayDepartment}</p></div>
              </div>
              <div><p className="text-sm text-muted-foreground">Address</p><p className="font-medium flex items-center gap-2"><MapPin className="h-4 w-4" />{employee.address || '-'}</p></div>
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <div className="rounded-lg bg-muted/30 p-6">
            <h2 className="text-lg font-semibold mb-4">Status</h2>
            <div className="space-y-3">
              <div><p className="text-sm text-muted-foreground">Status</p><p className="font-medium capitalize">{employee.status}</p></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
