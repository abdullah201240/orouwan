'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { costingsService, type AccountsOverviewResponse } from '@/services/costings.service';
import {
  Wallet,
  TrendingUp,
  TrendingDown,
  DollarSign,
  Briefcase,
  PieChart,
  ChevronRight,
  ArrowUpRight,
  Loader2,
  Calendar,
  Layers,
  ArrowRightLeft
} from 'lucide-react';

export default function AccountsDashboardPage() {
  const [data, setData] = useState<AccountsOverviewResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadStats() {
      try {
        const stats = await costingsService.getAccountsOverview();
        setData(stats);
      } catch (err) {
        console.error('Failed to load accounts overview:', err);
      } finally {
        setLoading(false);
      }
    }
    loadStats();
  }, []);

  const formatCurrency = (val: number) => {
    return `৳${val.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  const getPercentage = (value: number, total: number) => {
    if (!total) return 0;
    return Math.round((value / total) * 100);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!data) {
    return (
      <div className="text-center py-12">
        <p className="text-muted-foreground">Failed to load accounts dashboard statistics.</p>
      </div>
    );
  }

  const { financials, orderCosting, generalCosting, investments, summary } = data;
  const isProfitPositive = summary.netProfit >= 0;

  return (
    <div className="space-y-8">
      {/* Header section with modern title & visual details */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight font-sans bg-clip-text text-transparent bg-gradient-to-r from-primary to-primary/80">
            Accounts & Finance Dashboard
          </h1>
          <p className="text-muted-foreground mt-1 text-sm">
            Real-time aggregates of collections, product/marketing costs, general overheads, and investments.
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs text-muted-foreground bg-muted/40 px-3 py-1.5 rounded-full border border-border/30 w-fit">
          <Calendar className="h-3.5 w-3.5" /> All-Time Aggregates
        </div>
      </div>

      {/* KPI Cards Row with modern premium glassmorphism / styling */}
      <div className="grid gap-4 grid-cols-1 md:grid-cols-2 lg:grid-cols-4">
        {/* KPI 1: Net Profit */}
        <Card className={`bg-card/60 relative overflow-hidden backdrop-blur-md ${isProfitPositive ? 'bg-emerald-50/10 dark:bg-emerald-950/10' : 'bg-destructive/5'}`}>
          <div className={`absolute top-0 right-0 w-24 h-24 blur-2xl opacity-10 ${isProfitPositive ? 'bg-emerald-500' : 'bg-destructive'}`} />
          <CardHeader className="pb-2 flex flex-row items-center justify-between">
            <CardTitle className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Net Profit</CardTitle>
            <div className={`p-1.5 ${isProfitPositive ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400' : 'bg-destructive/10 text-destructive'}`}>
              {isProfitPositive ? <TrendingUp className="h-4 w-4" /> : <TrendingDown className="h-4 w-4" />}
            </div>
          </CardHeader>
          <CardContent>
            <div className={`text-2xl font-bold font-sans ${isProfitPositive ? 'text-emerald-600 dark:text-emerald-400' : 'text-destructive'}`}>
              {formatCurrency(summary.netProfit)}
            </div>
            <p className="text-[9px] text-muted-foreground mt-1.5">Collected revenue minus all costing overheads</p>
          </CardContent>
        </Card>

        {/* KPI 2: Total Collections */}
        <Card className="bg-card/60 backdrop-blur-md relative overflow-hidden">
          <div className="absolute top-0 right-0 w-24 h-24 blur-2xl opacity-10 bg-primary" />
          <CardHeader className="pb-2 flex flex-row items-center justify-between">
            <CardTitle className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Total Cash Received</CardTitle>
            <div className="p-1.5 bg-primary/10 text-primary">
              <Wallet className="h-4 w-4" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold font-sans text-foreground">
              {formatCurrency(financials.totalReceived)}
            </div>
            <p className="text-[9px] text-muted-foreground mt-1.5">
              {getPercentage(financials.totalReceived, financials.totalReceivables)}% of {formatCurrency(financials.totalReceivables)} receivables
            </p>
          </CardContent>
        </Card>

        {/* KPI 3: Total Costings */}
        <Card className="bg-card/60 backdrop-blur-md relative overflow-hidden">
          <div className="absolute top-0 right-0 w-24 h-24 blur-2xl opacity-10 bg-amber-500" />
          <CardHeader className="pb-2 flex flex-row items-center justify-between">
            <CardTitle className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Total Costings</CardTitle>
            <div className="p-1.5 bg-amber-500/10 text-amber-600 dark:text-amber-400">
              <DollarSign className="h-4 w-4" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold font-sans text-foreground">
              {formatCurrency(summary.totalCostings)}
            </div>
            <p className="text-[9px] text-muted-foreground mt-1.5">Combined order & general overhead costs</p>
          </CardContent>
        </Card>

        {/* KPI 4: Total Investments */}
        <Card className="bg-card/60 backdrop-blur-md relative overflow-hidden">
          <div className="absolute top-0 right-0 w-24 h-24 blur-2xl opacity-10 bg-blue-500" />
          <CardHeader className="pb-2 flex flex-row items-center justify-between">
            <CardTitle className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Invested Capital</CardTitle>
            <div className="p-1.5 bg-blue-500/10 text-blue-600 dark:text-blue-400">
              <Briefcase className="h-4 w-4" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold font-sans text-foreground">
              {formatCurrency(investments.total)}
            </div>
            <p className="text-[9px] text-muted-foreground mt-1.5">Sum of all active seed & capital records</p>
          </CardContent>
        </Card>
      </div>

      {/* Main Breakdown Section Grid */}
      <div className="grid gap-6 grid-cols-1 lg:grid-cols-2">
        {/* Card: Collections Details */}
        <Card className="bg-card/60 backdrop-blur-md">
          <CardHeader className="pb-4 flex flex-row items-center justify-between border-b border-border/20">
            <CardTitle className="text-sm font-bold font-sans flex items-center gap-2">
              <Wallet className="h-4 w-4 text-primary" /> Collections & Cashflow
            </CardTitle>
            <Link href="/accounts">
              <Button variant="ghost" size="sm" className="h-8 text-xs gap-1">
                View Collections <ChevronRight className="h-3 w-3" />
              </Button>
            </Link>
          </CardHeader>
          <CardContent className="pt-6 space-y-5">
            {/* Received vs Dues Progress bar */}
            <div className="space-y-2">
              <div className="flex justify-between text-xs">
                <span className="text-muted-foreground">Collection Progress</span>
                <span className="font-bold">{getPercentage(financials.totalReceived, financials.totalReceivables)}%</span>
              </div>
              <div className="h-2.5 w-full bg-muted overflow-hidden flex">
                <div
                  className="bg-emerald-500 h-full"
                  style={{ width: `${getPercentage(financials.totalReceived, financials.totalReceivables)}%` }}
                />
                <div
                  className="bg-amber-500 h-full"
                  style={{ width: `${getPercentage(financials.totalDues, financials.totalReceivables)}%` }}
                />
              </div>
              <div className="flex items-center gap-4 text-[10px] text-muted-foreground pt-1">
                <div className="flex items-center gap-1">
                  <div className="w-2 h-2 bg-emerald-500" /> Received
                </div>
                <div className="flex items-center gap-1">
                  <div className="w-2 h-2 bg-amber-500" /> Dues / Outstanding
                </div>
              </div>
            </div>

            {/* List details */}
            <div className="grid grid-cols-3 gap-2 pt-2 text-center">
              <div className="p-3 bg-muted/30">
                <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-wide">Total Billing</p>
                <p className="text-sm font-bold mt-1 text-foreground">{formatCurrency(financials.totalReceivables)}</p>
              </div>
              <div className="p-3 bg-emerald-500/5 text-emerald-600 dark:text-emerald-400">
                <p className="text-[10px] font-bold uppercase tracking-wide">Cash Collected</p>
                <p className="text-sm font-bold mt-1">{formatCurrency(financials.totalReceived)}</p>
              </div>
              <div className="p-3 bg-amber-500/5 text-amber-600 dark:text-amber-400">
                <p className="text-[10px] font-bold uppercase tracking-wide">Outstanding Dues</p>
                <p className="text-sm font-bold mt-1">{formatCurrency(financials.totalDues)}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Card: Costings breakdown */}
        <Card className="bg-card/60 backdrop-blur-md">
          <CardHeader className="pb-4 flex flex-row items-center justify-between border-b border-border/20">
            <CardTitle className="text-sm font-bold font-sans flex items-center gap-2">
              <PieChart className="h-4 w-4 text-primary" /> Cost Distribution
            </CardTitle>
            <div className="flex gap-1.5">
              <Link href="/accounts/costing">
                <Button variant="ghost" size="sm" className="h-8 text-xs">
                  Order Costs
                </Button>
              </Link>
              <Link href="/accounts/general-costing">
                <Button variant="ghost" size="sm" className="h-8 text-xs gap-1">
                  General Costs <ChevronRight className="h-3 w-3" />
                </Button>
              </Link>
            </div>
          </CardHeader>
          <CardContent className="pt-6 space-y-4">
            <div className="space-y-3">
              {/* Costing 1: Product Cost */}
              <div className="flex justify-between items-center text-xs">
                <div className="flex items-center gap-2">
                  <div className="w-2.5 h-2.5 bg-blue-500" />
                  <span className="text-muted-foreground">Product Sourcing Costs</span>
                </div>
                <span className="font-semibold">{formatCurrency(orderCosting.productCost)}</span>
              </div>

              {/* Costing 2: Marketing Cost */}
              <div className="flex justify-between items-center text-xs">
                <div className="flex items-center gap-2">
                  <div className="w-2.5 h-2.5 bg-violet-500" />
                  <span className="text-muted-foreground">Ads & Marketing Costs</span>
                </div>
                <span className="font-semibold">{formatCurrency(orderCosting.marketingCost)}</span>
              </div>

              {/* Costing 3: Shipping Cost */}
              <div className="flex justify-between items-center text-xs">
                <div className="flex items-center gap-2">
                  <div className="w-2.5 h-2.5 bg-amber-500" />
                  <span className="text-muted-foreground">Actual Shipping Costs</span>
                </div>
                <span className="font-semibold">{formatCurrency(orderCosting.shippingCost)}</span>
              </div>

              {/* Costing 4: General overheads */}
              <div className="flex justify-between items-center text-xs">
                <div className="flex items-center gap-2">
                  <div className="w-2.5 h-2.5 bg-rose-500" />
                  <span className="text-muted-foreground">General Overhead & Bill Expenses</span>
                </div>
                <span className="font-semibold">{formatCurrency(generalCosting.total)}</span>
              </div>

              {/* Costing 5: Other order costs */}
              {orderCosting.otherCosts > 0 && (
                <div className="flex justify-between items-center text-xs">
                  <div className="flex items-center gap-2">
                    <div className="w-2.5 h-2.5 bg-gray-400" />
                    <span className="text-muted-foreground">Other Miscellaneous Order Costs</span>
                  </div>
                  <span className="font-semibold">{formatCurrency(orderCosting.otherCosts)}</span>
                </div>
              )}
            </div>

            {/* Total Cost card display */}
            <div className="mt-4 pt-3 border-t border-border/20 flex justify-between items-center text-sm font-bold">
              <span>Total Outflow Expense</span>
              <span className="text-amber-600 dark:text-amber-400">{formatCurrency(summary.totalCostings)}</span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Balance Sheet & Liquidity Summary */}
      <Card className="bg-card/75 backdrop-blur-lg relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-r from-primary/5 via-transparent to-primary/5 pointer-events-none" />
        <CardHeader className="pb-4 border-b border-border/20 flex flex-row items-center justify-between">
          <CardTitle className="text-sm font-bold font-sans flex items-center gap-2">
            <ArrowRightLeft className="h-4 w-4 text-primary" /> Capital & Cash Balance Sheet
          </CardTitle>
          <Link href="/accounts/investments">
            <Button variant="ghost" size="sm" className="h-8 text-xs gap-1">
              Capital Log <ChevronRight className="h-3 w-3" />
            </Button>
          </Link>
        </CardHeader>
        <CardContent className="pt-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <div className="space-y-1">
              <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wide">Invested Capital (+)</span>
              <p className="text-lg font-bold text-blue-500 font-sans">{formatCurrency(investments.total)}</p>
            </div>
            <div className="space-y-1">
              <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wide">Collections Revenue (+)</span>
              <p className="text-lg font-bold text-emerald-500 font-sans">{formatCurrency(financials.totalReceived)}</p>
            </div>
            <div className="space-y-1">
              <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wide">Total Expenses (-)</span>
              <p className="text-lg font-bold text-amber-500 font-sans">{formatCurrency(summary.totalCostings)}</p>
            </div>
            <div className="space-y-2 p-3 bg-primary/5">
              <span className="text-[10px] font-extrabold text-primary uppercase tracking-wide flex items-center gap-1">
                Cash Balance <ArrowUpRight className="h-3.5 w-3.5" />
              </span>
              <p className="text-xl font-black text-primary font-sans leading-none">{formatCurrency(summary.balance)}</p>
            </div>
          </div>
          <p className="text-[10px] text-muted-foreground mt-4 text-center border-t border-border/20 pt-3">
            Cash Balance represents capital injection plus customer cash received minus combined overhead costs (Order Costings + General Costings).
          </p>
        </CardContent>
      </Card>

      {/* Bottom navigation links to other areas */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Link href="/accounts" className="block">
          <Button variant="outline" className="w-full justify-between h-12 text-xs font-semibold px-4">
            Collections <ChevronRight className="h-4 w-4 text-muted-foreground" />
          </Button>
        </Link>
        <Link href="/accounts/costing" className="block">
          <Button variant="outline" className="w-full justify-between h-12 text-xs font-semibold px-4">
            Order Costing <ChevronRight className="h-4 w-4 text-muted-foreground" />
          </Button>
        </Link>
        <Link href="/accounts/general-costing" className="block">
          <Button variant="outline" className="w-full justify-between h-12 text-xs font-semibold px-4">
            General Costing <ChevronRight className="h-4 w-4 text-muted-foreground" />
          </Button>
        </Link>
        <Link href="/accounts/investments" className="block">
          <Button variant="outline" className="w-full justify-between h-12 text-xs font-semibold px-4">
            Investments <ChevronRight className="h-4 w-4 text-muted-foreground" />
          </Button>
        </Link>
      </div>
    </div>
  );
}
