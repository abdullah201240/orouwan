'use client';

import { useState, useEffect } from 'react';
import Swal from 'sweetalert2';
import { getShippingSettings, updateShippingSettings, type ShippingSettings } from '@/services/shipping-settings.service';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Separator } from '@/components/ui/separator';
import { Loader2, Save, Truck } from 'lucide-react';

export default function ShippingSettingsPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [settings, setSettings] = useState<ShippingSettings | null>(null);
  const [formData, setFormData] = useState({
    freeShippingThreshold: 3000,
    dhakaRate: 80,
    subDhakaRate: 100,
    outsideDhakaRate: 130,
    isFreeShippingEnabled: true,
    freeShippingOrderLimit: 0,
    isFirstOrderFreeShippingEnabled: false,
  });

  async function fetchSettings() {
    setLoading(true);
    try {
      const { data } = await getShippingSettings();
      if (data) {
        setSettings(data);
        setFormData({
          freeShippingThreshold: data.freeShippingThreshold,
          dhakaRate: data.dhakaRate,
          subDhakaRate: data.subDhakaRate,
          outsideDhakaRate: data.outsideDhakaRate,
          isFreeShippingEnabled: data.isFreeShippingEnabled,
          freeShippingOrderLimit: data.freeShippingOrderLimit || 0,
          isFirstOrderFreeShippingEnabled: !!data.isFirstOrderFreeShippingEnabled,
        });
      }
    } catch (error) {
      Swal.fire({
        title: 'Error!',
        text: 'Failed to load shipping settings',
        icon: 'error',
        confirmButtonColor: '#000000',
      });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchSettings();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);

    try {
      const { data, error } = await updateShippingSettings(formData);

      if (error) {
        Swal.fire({
          title: 'Error!',
          text: error.message,
          icon: 'error',
          confirmButtonColor: '#000000',
        });
        return;
      }

      if (data) {
        setSettings(data);
        Swal.fire({
          title: 'Success!',
          text: 'Shipping settings updated successfully',
          icon: 'success',
          confirmButtonColor: '#000000',
          timer: 2000,
          timerProgressBar: true,
        });
      }
    } catch (error) {
      Swal.fire({
        title: 'Error!',
        text: 'Failed to update shipping settings',
        icon: 'error',
        confirmButtonColor: '#000000',
      });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Shipping Settings</h1>
        <p className="text-muted-foreground mt-1">
          Configure shipping rates and free shipping threshold
        </p>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Free Shipping Settings */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Truck className="h-5 w-5" />
                Free Shipping
              </CardTitle>
              <CardDescription>
                Set the minimum order amount for free shipping
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex items-center justify-between space-x-2">
                <Label htmlFor="free-shipping-toggle" className="flex flex-col space-y-1">
                  <span>Enable Free Shipping</span>
                  <span className="font-normal text-muted-foreground text-sm">
                    Toggle free shipping on or off
                  </span>
                </Label>
                <Switch
                  id="free-shipping-toggle"
                  checked={formData.isFreeShippingEnabled}
                  onCheckedChange={(checked) =>
                    setFormData({ ...formData, isFreeShippingEnabled: checked })
                  }
                />
              </div>

              <Separator />

              <div className="space-y-2">
                <Label htmlFor="freeShippingThreshold">
                  Minimum Order Amount for Free Shipping (৳)
                </Label>
                <Input
                  id="freeShippingThreshold"
                  type="number"
                  min="0"
                  step="100"
                  value={formData.freeShippingThreshold}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      freeShippingThreshold: Number(e.target.value),
                    })
                  }
                  disabled={!formData.isFreeShippingEnabled}
                  className="bg-background"
                />
                <p className="text-sm text-muted-foreground">
                  Orders above this amount will get free shipping
                </p>
              </div>

              <Separator />

              <div className="space-y-2">
                <Label htmlFor="freeShippingOrderLimit">
                  Free Shipping for First N Orders (Overall)
                </Label>
                <Input
                  id="freeShippingOrderLimit"
                  type="number"
                  min="0"
                  value={formData.freeShippingOrderLimit}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      freeShippingOrderLimit: Number(e.target.value),
                    })
                  }
                  className="bg-background"
                />
                <p className="text-sm text-muted-foreground">
                  Set to 50 for the first 50 orders on the store. Enter 0 to disable.
                  {settings?.currentOrderCount !== undefined && (
                    <span className="block font-semibold text-green-600 mt-1">
                      Current overall orders placed: {settings.currentOrderCount}
                      {formData.freeShippingOrderLimit > 0 && (
                        <> ({Math.max(0, formData.freeShippingOrderLimit - settings.currentOrderCount)} free orders remaining)</>
                      )}
                    </span>
                  )}
                </p>
              </div>

              <Separator />

              <div className="flex items-center justify-between space-x-2">
                <Label htmlFor="first-order-free-shipping" className="flex flex-col space-y-1">
                  <span>First Order Free Shipping</span>
                  <span className="font-normal text-muted-foreground text-sm">
                    Enable free delivery automatically on every customer&apos;s first order
                  </span>
                </Label>
                <Switch
                  id="first-order-free-shipping"
                  checked={formData.isFirstOrderFreeShippingEnabled}
                  onCheckedChange={(checked) =>
                    setFormData({ ...formData, isFirstOrderFreeShippingEnabled: checked })
                  }
                />
              </div>
            </CardContent>
          </Card>

          {/* Shipping Rates by Zone */}
          <Card>
            <CardHeader>
              <CardTitle>Shipping Rates by Zone</CardTitle>
              <CardDescription>
                Set delivery charges for different areas
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="dhakaRate">Inside Dhaka (৳)</Label>
                <Input
                  id="dhakaRate"
                  type="number"
                  min="0"
                  step="10"
                  value={formData.dhakaRate}
                  onChange={(e) =>
                    setFormData({ ...formData, dhakaRate: Number(e.target.value) })
                  }
                  className="bg-background"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="subDhakaRate">Sub Dhaka - Gazipur, Narayanganj, etc. (৳)</Label>
                <Input
                  id="subDhakaRate"
                  type="number"
                  min="0"
                  step="10"
                  value={formData.subDhakaRate}
                  onChange={(e) =>
                    setFormData({ ...formData, subDhakaRate: Number(e.target.value) })
                  }
                  className="bg-background"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="outsideDhakaRate">Outside Dhaka (৳)</Label>
                <Input
                  id="outsideDhakaRate"
                  type="number"
                  min="0"
                  step="10"
                  value={formData.outsideDhakaRate}
                  onChange={(e) =>
                    setFormData({ ...formData, outsideDhakaRate: Number(e.target.value) })
                  }
                  className="bg-background"
                />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Preview Section */}
        <Card className="mt-6">
          <CardHeader>
            <CardTitle>Preview</CardTitle>
            <CardDescription>
              How shipping will be calculated for customers
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4 bg-muted/30 p-6 rounded-lg">
              {formData.isFirstOrderFreeShippingEnabled && (
                <div className="flex justify-between items-center bg-green-50/50 p-2.5 rounded border border-green-100">
                  <span className="text-sm font-medium text-green-800">First Order (Per Customer):</span>
                  <span className="text-sm font-bold text-green-700">FREE SHIPPING APPLIED</span>
                </div>
              )}

              {formData.freeShippingOrderLimit > 0 && (
                <div className="flex justify-between items-center bg-green-50/50 p-2.5 rounded border border-green-100">
                  <span className="text-sm font-medium text-green-800">First {formData.freeShippingOrderLimit} Orders (Overall):</span>
                  <span className="text-sm font-bold text-green-700">
                    FREE SHIPPING ACTIVE ({settings?.currentOrderCount ?? 0}/{formData.freeShippingOrderLimit} placed)
                  </span>
                </div>
              )}

              {formData.isFreeShippingEnabled ? (
                <>
                  <div className="flex justify-between items-center">
                    <span className="text-sm font-medium">Orders below ৳{formData.freeShippingThreshold.toLocaleString()}:</span>
                    <span className="text-sm">Standard rates apply (unless matching first order/order limit promotions)</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm font-medium">Orders ৳{formData.freeShippingThreshold.toLocaleString()} and above:</span>
                    <span className="text-sm font-bold text-green-600">FREE SHIPPING</span>
                  </div>
                </>
              ) : (
                <div className="flex justify-between items-center">
                  <span className="text-sm font-medium">Standard Threshold Free Shipping:</span>
                  <span className="text-sm font-bold text-red-600">DISABLED</span>
                </div>
              )}

              <Separator />

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-background p-4 rounded-lg">
                  <p className="text-xs text-muted-foreground mb-1">Inside Dhaka</p>
                  <p className="text-lg font-bold">৳{formData.dhakaRate}</p>
                </div>
                <div className="bg-background p-4 rounded-lg">
                  <p className="text-xs text-muted-foreground mb-1">Sub Dhaka</p>
                  <p className="text-lg font-bold">৳{formData.subDhakaRate}</p>
                </div>
                <div className="bg-background p-4 rounded-lg">
                  <p className="text-xs text-muted-foreground mb-1">Outside Dhaka</p>
                  <p className="text-lg font-bold">৳{formData.outsideDhakaRate}</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Save Button */}
        <div className="flex justify-end mt-6">
          <Button type="submit" disabled={saving} size="lg">
            {saving ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <Save className="mr-2 h-4 w-4" />
                Save Settings
              </>
            )}
          </Button>
        </div>
      </form>
    </div>
  );
}
