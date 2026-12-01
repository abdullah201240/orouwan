"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Plus, Edit, Trash2, Tag, Calendar, Users } from "lucide-react";
import Swal from 'sweetalert2';
import { discountsService, Discount } from "@/services/discounts.service";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export default function DiscountsPage() {
  const [discounts, setDiscounts] = useState<Discount[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  async function fetchDiscounts() {
    try {
      const data = await discountsService.getAll();
      setDiscounts(data);
    } catch (error) {
      Swal.fire({
        title: 'Error!',
        text: 'Failed to load discounts',
        icon: 'error',
        confirmButtonText: 'OK'
      });
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    fetchDiscounts();
  }, []);

  const handleDelete = async (id: string, name: string) => {
    const result = await Swal.fire({
      title: 'Are you sure?',
      text: `Do you want to delete "${name}"?`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#d33',
      cancelButtonColor: '#3085d6',
      confirmButtonText: 'Yes, delete it!',
      cancelButtonText: 'Cancel'
    });

    if (!result.isConfirmed) return;

    try {
      await discountsService.delete(id);
      await Swal.fire({
        title: 'Deleted!',
        text: `${name} has been deleted successfully`,
        icon: 'success',
        confirmButtonText: 'OK',
        timer: 2000,
        timerProgressBar: true
      });
      fetchDiscounts();
    } catch (error) {
      Swal.fire({
        title: 'Error!',
        text: 'Failed to delete discount',
        icon: 'error',
        confirmButtonText: 'OK'
      });
    }
  };

  const getDiscountTypeLabel = (type: string) => {
    switch (type) {
      case "percentage": return "Percentage";
      case "fixed_amount": return "Fixed Amount";
      case "first_order": return "First Order";
      case "bogo": return "Buy X Get Y";
      case "tiered": return "Tiered Quantity";
      case "cart_total": return "Cart Total Threshold";
      default: return type;
    }
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Discounts & Promotions</h1>
          <p className="text-muted-foreground">Manage your store&apos;s promotional offers and coupon codes.</p>
        </div>
        <Link href="/discounts/new">
          <Button className="flex items-center gap-2">
            <Plus size={16} />
            Create Discount
          </Button>
        </Link>
      </div>

      <Card>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[100px]">Image</TableHead>
              <TableHead>Name / Code</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Value / Rule</TableHead>
              <TableHead>Usage</TableHead>
              <TableHead>Validity</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={8} className="text-center py-10">
                  <div className="flex justify-center items-center gap-2">
                    <div className="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin"></div>
                    Loading discounts...
                  </div>
                </TableCell>
              </TableRow>
            ) : discounts.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} className="text-center py-10 text-muted-foreground">
                  No discounts found. Create your first promotion to get started.
                </TableCell>
              </TableRow>
            ) : (
              discounts.map((discount) => (
                <TableRow key={discount.id}>
                  <TableCell>
                    {discount.image ? (
                      <div className="relative h-12 w-12 rounded-lg overflow-hidden bg-muted">
                        <Image
                          src={discount.image}
                          alt={discount.name}
                          fill
                          className="object-cover"
                        />
                      </div>
                    ) : (
                      <div className="h-12 w-12 rounded-lg bg-muted flex items-center justify-center">
                        <Tag className="h-5 w-5 text-muted-foreground/50" />
                      </div>
                    )}
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-col">
                      <span className="font-semibold">{discount.name}</span>
                      {discount.code ? (
                        <span className="text-xs font-mono text-primary flex items-center gap-1 mt-1">
                          <Tag size={10} /> {discount.code}
                        </span>
                      ) : (
                        <span className="text-xs text-muted-foreground italic">Automatic</span>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline" className="font-medium">
                      {getDiscountTypeLabel(discount.type)}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <div className="text-sm">
                      {discount.type === "percentage" && `${discount.value}% OFF`}
                      {discount.type === "fixed_amount" && `৳${discount.value} OFF`}
                      {discount.type === "first_order" && (
                        <span>
                          {Number(discount.value) <= 100 
                            ? `${discount.value}% OFF (First Order)` 
                            : `৳${discount.value} OFF (First Order)`}
                        </span>
                      )}
                      {discount.type === "bogo" && `Buy ${discount.buyQuantity} Get ${discount.getQuantity} Free`}
                      {discount.type === "cart_total" && `Spend ৳${discount.minSpend} get ৳${discount.value} OFF`}
                      {discount.type === "tiered" && "Multi-tier rules"}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-col gap-1">
                      <span className="text-xs flex items-center gap-1">
                        <Users size={12} className="text-zinc-400" />
                        {discount.usedCount} / {discount.usageLimit || "∞"} used
                      </span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-col gap-1 text-xs">
                      <span className="flex items-center gap-1">
                        <Calendar size={12} className="text-zinc-400" />
                        {discount.startDate ? new Date(discount.startDate).toLocaleDateString() : "Anytime"}
                        {" - "}
                        {discount.endDate ? new Date(discount.endDate).toLocaleDateString() : "∞"}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge 
                      className={discount.isActive ? "bg-emerald-500 hover:bg-emerald-600" : "bg-zinc-300"}
                    >
                      {discount.isActive ? "Active" : "Disabled"}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-2">
                      <Link href={`/discounts/${discount.id}/edit`}>
                        <Button variant="ghost" size="icon">
                          <Edit size={16} />
                        </Button>
                      </Link>
                      <Button 
                        variant="ghost" 
                        size="icon" 
                        className="text-red-500 hover:text-red-600 hover:bg-red-50"
                        onClick={() => handleDelete(discount.id, discount.name)}
                      >
                        <Trash2 size={16} />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </Card>
    </div>
  );
}
