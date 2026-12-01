'use client';

import { useState, useEffect, useRef } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import Swal, { SweetAlertOptions } from 'sweetalert2';
import { Camera } from 'lucide-react';
import { config } from '@/lib/config';
import { getImageUrl } from '@/lib/utils';

export default function ProfilePage() {
  const { user, updateProfile, refreshUser } = useAuth();
  const { theme } = useTheme();
  const [isLoading, setIsLoading] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [profile, setProfile] = useState({
    firstName: user?.name?.split(' ')[0] || '',
    lastName: user?.name?.split(' ').slice(1).join(' ') || '',
    email: user?.email || '',
    phone: user?.phone || '',
  });

  useEffect(() => {
    if (user) {
      setProfile({
        firstName: user.name?.split(' ')[0] || '',
        lastName: user.name?.split(' ').slice(1).join(' ') || '',
        email: user.email || '',
        phone: user.phone || '',
      });
    }
  }, [user]);

  const imageSrc = getImageUrl(user?.image || user?.imageKitId);

  const showSwal = (options: SweetAlertOptions) => {
    const isDark = theme === 'dark';
    return Swal.fire({
      ...options,
      background: isDark ? '#1e1e1e' : '#ffffff',
      color: isDark ? '#ffffff' : '#1e1e1e',
    });
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);

      const res = await fetch(`${config.apiUrl}/employees/${user?.id}/image`, {
        method: 'POST',
        credentials: 'include',
        body: formData,
      });

      const data = await res.json();

      if (res.ok) {
        await refreshUser();
        await showSwal({
          icon: 'success',
          title: 'Success!',
          text: 'Profile image updated successfully',
          timer: 2000,
          showConfirmButton: false,
        });
      } else {
        await showSwal({
          icon: 'error',
          title: 'Error',
          text: data.message || 'Failed to upload image',
        });
      }
    } catch {
      await showSwal({
        icon: 'error',
        title: 'Error',
        text: 'Failed to upload image. Please try again.',
      });
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleProfileUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      const fullName = `${profile.firstName} ${profile.lastName}`.trim();
      const result = await updateProfile(fullName, profile.phone);
      if (result.success) {
        await showSwal({
          icon: 'success',
          title: 'Success!',
          text: 'Profile updated successfully',
          timer: 2000,
          showConfirmButton: false,
        });
      } else {
        await showSwal({
          icon: 'error',
          title: 'Error',
          text: result.error || 'Failed to update profile',
        });
      }
    } catch {
      await showSwal({
        icon: 'error',
        title: 'Error',
        text: 'Failed to update profile. Please try again.',
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Profile</h1>
        <p className="text-muted-foreground mt-1">Manage your profile information</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Photo</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col items-center space-y-4">
            <div className="relative">
              <div className="relative h-32 w-32 overflow-hidden rounded-full">
                {imageSrc ? (
                  <img
                    src={imageSrc}
                    alt="Profile"
                    className="h-32 w-32 object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center bg-muted text-3xl font-bold">
                    {profile.firstName[0]}{profile.lastName[0]}
                  </div>
                )}
              </div>
              <Button
                type="button"
                size="icon"
                className="absolute bottom-0 right-0 h-10 w-10 rounded-full"
                onClick={() => fileInputRef.current?.click()}
                disabled={isUploading}
              >
                <Camera className="h-5 w-5" />
              </Button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleImageUpload}
              />
            </div>
            <p className="text-sm text-muted-foreground">
              Click camera icon to change photo
            </p>
          </CardContent>
        </Card>

        <Card className="md:col-span-2">
          <CardHeader>
            <CardTitle className="text-lg">Personal Information</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleProfileUpdate} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="firstName">First Name</Label>
                  <Input
                    id="firstName"
                    value={profile.firstName}
                    onChange={(e) => setProfile({ ...profile, firstName: e.target.value })}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="lastName">Last Name</Label>
                  <Input
                    id="lastName"
                    value={profile.lastName}
                    onChange={(e) => setProfile({ ...profile, lastName: e.target.value })}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    type="email"
                    value={profile.email}
                    disabled
                    className="opacity-60"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="phone">Phone</Label>
                  <Input
                    id="phone"
                    value={profile.phone}
                    onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
                    placeholder="+1 234-567-8901"
                  />
                </div>
              </div>

              <div className="flex justify-end">
                <Button type="submit" disabled={isLoading}>
                  {isLoading ? 'Saving...' : 'Save Changes'}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}