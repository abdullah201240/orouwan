"use client";
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { ArrowLeft, User, Save, Loader2, X } from 'lucide-react';
import Link from 'next/link';
import Swal from 'sweetalert2';
import { employeesService } from '@/services/employees.service';
import type { Department, Designation, EmployeeStatus } from '@/types';
import React from 'react';
import Image from 'next/image';
import { getImageUrl } from '@/lib/utils';

export default function EditEmployeePage({ params }: { params: Promise<{ id: string }> }) {
  const router = useRouter();
  const resolvedParams = React.use(params);
  const id = resolvedParams.id;
  
  const [formData, setFormData] = useState({ 
    name: '', 
    email: '', 
    phone: '', 
    departmentId: '', 
    designationId: '', 
    joinDate: '', 
    address: '', 
    status: 'active' 
  });
  const [avatar, setAvatar] = useState('');
  const [existingImage, setExistingImage] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [designations, setDesignations] = useState<Designation[]>([]);

  useEffect(() => {
    const loadData = async () => {
      try {
        const [emp, depts] = await Promise.all([
          employeesService.getEmployee(id),
          employeesService.getDepartments()
        ]);

        if (emp) {
          setFormData({
            name: emp.name,
            email: emp.email,
            phone: emp.phone || '',
            departmentId: emp.department?.id || '',
            designationId: emp.designation?.id || '',
            joinDate: emp.joinDate ? new Date(emp.joinDate).toISOString().split('T')[0] : '',
            address: emp.address || '',
            status: emp.status
          });

          if (emp.department?.id) {
            const desigs = await employeesService.getDesignations({ departmentId: emp.department.id });
            setDesignations(desigs);
          }
        }
        setDepartments(depts);
      } catch (error) {
      } finally {
        setIsLoading(false);
      }
    };
    loadData();
  }, [id]);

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
    const isDark = document.documentElement.classList.contains('dark');
    
    const result = await Swal.fire({ 
      title: 'Update Employee?', 
      html: `Update <strong>${formData.name}</strong>?`, 
      icon: 'question', 
      showCancelButton: true, 
      confirmButtonColor: '#3b82f6', 
      cancelButtonColor: '#6b7280', 
      confirmButtonText: 'Yes, update it',
      background: isDark ? '#1a1a1a' : '#ffffff',
      color: isDark ? '#f5f5f5' : '#1a1a1a',
    });

    if (result.isConfirmed) {
      try {
        const updateResult = await employeesService.updateEmployee(id, {
          ...formData,
          status: formData.status as EmployeeStatus,
        });

        if (!updateResult.success) {
          throw new Error(updateResult.error);
        }

        if (avatar) {
          const base64Data = avatar.split(',')[1];
          const byteCharacters = atob(base64Data);
          const byteNumbers = new Array(byteCharacters.length);
          for (let i = 0; i < byteCharacters.length; i++) {
            byteNumbers[i] = byteCharacters.charCodeAt(i);
          }
          const byteArray = new Uint8Array(byteNumbers);
          const blob = new Blob([byteArray], { type: 'image/jpeg' });
          const file = new File([blob], 'avatar.jpg', { type: 'image/jpeg' });
          const imgResult = await employeesService.uploadEmployeeImage(id, file);
          if (!imgResult.success) throw new Error(imgResult.error || 'Failed to upload image');
        } else if (!avatar && existingImage) {
          await employeesService.deleteEmployeeImage(id);
        }

        if (updateResult.success) {
          await Swal.fire({ 
            title: 'Updated!', 
            icon: 'success', 
            timer: 1500, 
            showConfirmButton: false,
            background: isDark ? '#1a1a1a' : '#ffffff',
            color: isDark ? '#f5f5f5' : '#1a1a1a',
          });
          router.push('/employees');
        } else {
          throw new Error(updateResult.error);
        }
      } catch (error) {
        Swal.fire({
          title: 'Error!',
          text: error instanceof Error ? error.message : 'Failed to update employee',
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

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Link href="/employees"><Button variant="outline" size="icon"><ArrowLeft className="h-4 w-4" /></Button></Link>
        <div><h1 className="text-2xl font-bold tracking-tight">Edit Employee</h1><p className="text-sm text-muted-foreground">Update employee information</p></div>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <div className="rounded-lg bg-muted/30 p-6">
              <h2 className="text-lg font-semibold mb-4 flex items-center gap-2"><User className="h-5 w-5" />Employee Information</h2>
              <div className="space-y-4">
                <div><label className="block text-sm font-medium mb-2">Full Name *</label><input type="text" value={formData.name} onChange={(e) => setFormData({...formData, name: e.target.value})} className="w-full px-4 py-2 border rounded-md bg-background/50" required /></div>
                <div className="grid grid-cols-2 gap-4">
                  <div><label className="block text-sm font-medium mb-2">Email *</label><input type="email" value={formData.email} onChange={(e) => setFormData({...formData, email: e.target.value})} className="w-full px-4 py-2 border rounded-md bg-background/50" required /></div>
                  <div><label className="block text-sm font-medium mb-2">Phone</label><input type="tel" value={formData.phone} onChange={(e) => setFormData({...formData, phone: e.target.value})} className="w-full px-4 py-2 border rounded-md bg-background/50" /></div>
                </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium mb-2">Department *</label>
                      <select 
                        value={formData.departmentId} 
                        onChange={(e) => handleDepartmentChange(e.target.value)} 
                        className="w-full px-4 py-2 border rounded-md bg-background/50" 
                        required
                      >
                        <option value="">Select Department</option>
                        {departments.map(dept => (
                          <option key={dept.id} value={dept.id}>{dept.name}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium mb-2">Designation *</label>
                      <select 
                        value={formData.designationId} 
                        onChange={(e) => setFormData({...formData, designationId: e.target.value})} 
                        className="w-full px-4 py-2 border rounded-md bg-background/50" 
                        required
                      >
                        <option value="">Select Designation</option>
                        {designations.map(desig => (
                          <option key={desig.id} value={desig.id}>{desig.title}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                <div className="grid grid-cols-2 gap-4">
                  <div><label className="block text-sm font-medium mb-2">Join Date</label><input type="date" value={formData.joinDate} onChange={(e) => setFormData({...formData, joinDate: e.target.value})} className="w-full px-4 py-2 border rounded-md bg-background/50" /></div>
                </div>
                <div><label className="block text-sm font-medium mb-2">Address</label><textarea value={formData.address} onChange={(e) => setFormData({...formData, address: e.target.value})} rows={3} className="w-full px-4 py-2 border rounded-md bg-background/50" /></div>
              </div>
            </div>
          </div>

          <div className="space-y-6">
            <div className="rounded-lg bg-muted/30 p-6">
              <h2 className="text-lg font-semibold mb-4">Profile Photo</h2>
              <div className="space-y-4">
                {avatar || existingImage ? (
                  <div className="relative aspect-square rounded-lg overflow-hidden bg-muted/30">
                    <Image 
                      src={avatar || existingImage} 
                      alt="Employee photo" 
                      fill 
                      className="object-cover" 
                    />
                    <button
                      type="button"
                      onClick={() => { setAvatar(''); setExistingImage(''); }}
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
            <div className="rounded-lg bg-muted/30 p-6 sticky top-4">
              <h2 className="text-lg font-semibold mb-4">Actions</h2>
              <div className="space-y-3">
                <div><label className="block text-sm font-medium mb-2">Status</label><select value={formData.status} onChange={(e) => setFormData({...formData, status: e.target.value})} className="w-full px-4 py-2 border rounded-md bg-background/50"><option value="active">Active</option><option value="inactive">Inactive</option><option value="on-leave">On Leave</option></select></div>
                <Button type="submit" className="w-full gap-2 mt-4"><Save className="h-4 w-4" />Update Employee</Button>
                <Link href="/employees" className="block"><Button type="button" variant="outline" className="w-full">Cancel</Button></Link>
              </div>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
