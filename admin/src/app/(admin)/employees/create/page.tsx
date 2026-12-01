"use client";
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Swal from 'sweetalert2';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { User, Upload, X, Loader2 } from 'lucide-react';
import Image from 'next/image';
import { employeesService } from '@/services/employees.service';
import type { Department, Designation, EmployeeStatus } from '@/types';
import { useEffect } from 'react';

export default function CreateEmployeePage() {
  const router = useRouter();
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    designationId: '',
    departmentId: '',
    status: 'active',
    joinDate: new Date().toISOString().split('T')[0],
    address: '',
    emergencyContact: '',
    notes: '',
  });
  
  const [avatar, setAvatar] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [designations, setDesignations] = useState<Designation[]>([]);

  useEffect(() => {
    const loadFormData = async () => {
      try {
        const depts = await employeesService.getDepartments();
        setDepartments(depts);
        
        if (depts.length > 0) {
          const desigs = await employeesService.getDesignations({ departmentId: depts[0].id });
          setDesignations(desigs);
        }
      } catch (error) {
      } finally {
        setIsLoading(false);
      }
    };
    loadFormData();
  }, []);

  const handleDepartmentChange = async (deptId: string) => {
    setFormData(prev => ({ ...prev, departmentId: deptId, designationId: '' }));
    try {
      const desigs = await employeesService.getDesignations({ departmentId: deptId });
      setDesignations(desigs);
    } catch (error) {
    }
  };

  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setAvatar(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.departmentId || !formData.designationId) {
      Swal.fire('Error', 'Please select department and designation', 'error');
      return;
    }

    setIsSubmitting(true);
    const isDark = document.documentElement.classList.contains('dark');

    try {
      const result = await employeesService.createEmployee({
        ...formData,
        status: formData.status as EmployeeStatus,
      });

      if (result.success) {
        Swal.fire({
          title: 'Success!',
          text: 'Employee has been added successfully',
          icon: 'success',
          timer: 2000,
          timerProgressBar: true,
          showConfirmButton: false,
          background: isDark ? '#1a1a1a' : '#ffffff',
          color: isDark ? '#f5f5f5' : '#1a1a1a',
        }).then(() => router.push('/employees'));
      } else {
        throw new Error(result.error);
      }
    } catch (error) {
      Swal.fire({
        title: 'Error!',
        text: error instanceof Error ? error.message : 'Failed to add employee. Please try again.',
        icon: 'error',
        confirmButtonColor: '#2563eb',
        background: isDark ? '#1a1a1a' : '#ffffff',
        color: isDark ? '#f5f5f5' : '#1a1a1a',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <form onSubmit={handleSubmit}>
        <div className="rounded-xl bg-card p-6 lg:p-8 space-y-8">
          {/* Page Title */}
          <div className="space-y-2">
            <h2 className="text-2xl font-bold tracking-tight">Add New Employee</h2>
            <p className="text-sm text-muted-foreground">Add a new team member to your organization</p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Left Column - Main Details */}
            <div className="lg:col-span-2 space-y-8">
              {/* Personal Information */}
              <div className="space-y-6">
                <h3 className="text-lg font-semibold tracking-tight">Personal Information</h3>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label htmlFor="name" className="text-sm font-semibold tracking-wide">Full Name <span className="text-destructive">*</span></label>
                    <Input id="name" placeholder="John Smith" value={formData.name} onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))} required className="bg-muted/20 border-0 h-11" />
                  </div>

                  <div className="space-y-2">
                    <label htmlFor="email" className="text-sm font-semibold tracking-wide">Email Address <span className="text-destructive">*</span></label>
                    <Input id="email" type="email" placeholder="john.smith@company.com" value={formData.email} onChange={(e) => setFormData(prev => ({ ...prev, email: e.target.value }))} required className="bg-muted/20 border-0 h-11" />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label htmlFor="phone" className="text-sm font-semibold tracking-wide">Phone Number <span className="text-destructive">*</span></label>
                    <Input id="phone" placeholder="+1 234-567-8901" value={formData.phone} onChange={(e) => setFormData(prev => ({ ...prev, phone: e.target.value }))} required className="bg-muted/20 border-0 h-11" />
                  </div>

                  <div className="space-y-2">
                    <label htmlFor="emergencyContact" className="text-sm font-semibold tracking-wide">Emergency Contact</label>
                    <Input id="emergencyContact" placeholder="+1 234-567-8902" value={formData.emergencyContact} onChange={(e) => setFormData(prev => ({ ...prev, emergencyContact: e.target.value }))} className="bg-muted/20 border-0 h-11" />
                  </div>
                </div>

                <div className="space-y-2">
                  <label htmlFor="address" className="text-sm font-semibold tracking-wide">Address</label>
                  <Textarea id="address" placeholder="Full address..." value={formData.address} onChange={(e) => setFormData(prev => ({ ...prev, address: e.target.value }))} className="bg-muted/20 border-0 min-h-[100px] resize-none" />
                </div>
              </div>

              {/* Employment Details */}
              <div className="space-y-6">
                <h3 className="text-lg font-semibold tracking-tight">Employment Details</h3>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label htmlFor="department" className="text-sm font-semibold tracking-wide">Department <span className="text-destructive">*</span></label>
                    <Select value={formData.departmentId} onValueChange={handleDepartmentChange}>
                      <SelectTrigger className="bg-muted/20 border-0 h-11 w-full"><SelectValue placeholder="Select department" /></SelectTrigger>
                      <SelectContent>
                        {departments.map((dept) => (<SelectItem key={dept.id} value={dept.id}>{dept.name}</SelectItem>))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <label htmlFor="designation" className="text-sm font-semibold tracking-wide">Designation <span className="text-destructive">*</span></label>
                    <Select value={formData.designationId} onValueChange={(value) => setFormData(prev => ({ ...prev, designationId: value }))}>
                      <SelectTrigger className="bg-muted/20 border-0 h-11 w-full"><SelectValue placeholder="Select designation" /></SelectTrigger>
                      <SelectContent>
                        {designations.map((desig) => (<SelectItem key={desig.id} value={desig.id}>{desig.title}</SelectItem>))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label htmlFor="joinDate" className="text-sm font-semibold tracking-wide">Join Date <span className="text-destructive">*</span></label>
                    <Input id="joinDate" type="date" value={formData.joinDate} onChange={(e) => setFormData(prev => ({ ...prev, joinDate: e.target.value }))} required className="bg-muted/20 border-0 h-11" />
                  </div>

                  <div className="space-y-2">
                    <label htmlFor="status" className="text-sm font-semibold tracking-wide">Status <span className="text-destructive">*</span></label>
                    <Select value={formData.status} onValueChange={(value) => setFormData(prev => ({ ...prev, status: value }))}>
                      <SelectTrigger className="bg-muted/20 border-0 h-11"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="active">Active</SelectItem>
                        <SelectItem value="inactive">Inactive</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="space-y-2">
                  <label htmlFor="notes" className="text-sm font-semibold tracking-wide">Notes</label>
                  <Textarea id="notes" placeholder="Additional notes about the employee..." value={formData.notes} onChange={(e) => setFormData(prev => ({ ...prev, notes: e.target.value }))} className="bg-muted/20 border-0 min-h-[100px] resize-none" />
                </div>
              </div>
            </div>

            {/* Right Column - Avatar & Status */}
            <div className="space-y-8">
              {/* Avatar Upload */}
              <div className="space-y-6">
                <h3 className="text-lg font-semibold tracking-tight">Profile Photo</h3>
                <div className="space-y-4">
                  {avatar ? (
                    <div className="relative aspect-square rounded-lg overflow-hidden bg-muted/30">
                      <Image src={avatar} alt="Employee avatar" fill className="object-cover" />
                      <button
                        type="button"
                        onClick={() => setAvatar('')}
                        className="absolute top-2 right-2 h-8 w-8 rounded-full bg-destructive text-white flex items-center justify-center hover:bg-destructive/90"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  ) : (
                    <label className="aspect-square rounded-lg border-2 border-dashed border-muted-foreground/30 flex flex-col items-center justify-center cursor-pointer hover:bg-muted/30 transition-colors">
                      <User className="h-12 w-12 text-muted-foreground mb-2" />
                      <p className="text-sm text-muted-foreground">Upload photo</p>
                      <input type="file" accept="image/*" onChange={handleAvatarUpload} className="hidden" />
                    </label>
                  )}
                </div>
              </div>

              {/* Status */}
              <div className="space-y-6">
                <h3 className="text-lg font-semibold tracking-tight">Status</h3>
                <div className="space-y-2">
                  <label htmlFor="status" className="text-sm font-semibold tracking-wide">Employment Status <span className="text-destructive">*</span></label>
                  <Select value={formData.status} onValueChange={(value) => setFormData(prev => ({ ...prev, status: value }))}>
                    <SelectTrigger className="bg-muted/20 border-0 h-11"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="active"><div className="flex items-center gap-2"><div className="h-2 w-2 rounded-full bg-green-500" />Active</div></SelectItem>
                      <SelectItem value="inactive"><div className="flex items-center gap-2"><div className="h-2 w-2 rounded-full bg-gray-500" />Inactive</div></SelectItem>
                      <SelectItem value="on-leave"><div className="flex items-center gap-2"><div className="h-2 w-2 rounded-full bg-yellow-500" />On Leave</div></SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Actions */}
              <div className="flex flex-col gap-3 pt-6 border-t border-muted/30">
                <Button type="submit" className="w-full" disabled={isSubmitting}>
                  {isSubmitting ? (<span className="flex items-center gap-2"><span className="h-4 w-4 border-2 border-current border-t-transparent rounded-full animate-spin" />Adding...</span>) : 'Add Employee'}
                </Button>
                <Button type="button" variant="ghost" className="w-full hover:bg-muted/50" onClick={() => router.back()}>Cancel</Button>
              </div>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
