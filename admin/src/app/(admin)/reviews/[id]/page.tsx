"use client";
import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Star, Loader2 } from 'lucide-react';
import Link from 'next/link';
import { apiClient } from '@/services/api';

export default function ViewReviewPage() {
  const params = useParams();
  const router = useRouter();
  const reviewId = params.id as string;

  const [review, setReview] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchReview = async () => {
      try {
        setIsLoading(true);
        const response = await apiClient.get(`/reviews/${reviewId}`);
        setReview(response.data);
      } catch (error) {
      } finally {
        setIsLoading(false);
      }
    };

    if (reviewId) {
      fetchReview();
    }
  }, [reviewId]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!review) {
    return (
      <div className="p-8 text-center">
        <p className="text-muted-foreground">Review not found</p>
        <Button onClick={() => router.push('/reviews')} className="mt-4">
          Back to Reviews
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Link href="/reviews">
          <Button variant="outline" size="icon">
            <ArrowLeft className="h-4 w-4" />
          </Button>
        </Link>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Review {review.id}</h1>
          <p className="text-sm text-muted-foreground">{review.productName || review.product?.name || 'N/A'}</p>
        </div>
      </div>

      <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
        <div className="rounded-lg bg-muted/30 p-4">
          <p className="text-xs text-muted-foreground">Customer</p>
          <p className="text-sm font-bold">{review.customerName || review.customer?.name || 'Anonymous'}</p>
        </div>
        <div className="rounded-lg bg-muted/30 p-4">
          <p className="text-xs text-muted-foreground">Rating</p>
          <p className="text-xl font-bold text-yellow-500">{'★'.repeat(review.rating || 0)}</p>
        </div>
        <div className="rounded-lg bg-muted/30 p-4">
          <p className="text-xs text-muted-foreground">Status</p>
          <p className="text-sm font-bold capitalize">{review.status || 'pending'}</p>
        </div>
        <div className="rounded-lg bg-muted/30 p-4">
          <p className="text-xs text-muted-foreground">Date</p>
          <p className="text-sm font-bold">
            {review.createdAt ? new Date(review.createdAt).toLocaleDateString() : 'N/A'}
          </p>
        </div>
      </div>

      <div className="rounded-lg bg-muted/30 p-6">
        <h2 className="text-lg font-semibold mb-4">Review Comment</h2>
        <p className="text-muted-foreground">{review.comment || review.content || 'No comment'}</p>
      </div>

      {review.customerEmail && (
        <div className="rounded-lg bg-muted/30 p-4">
          <p className="text-xs text-muted-foreground">Customer Email</p>
          <p className="text-sm">{review.customerEmail}</p>
        </div>
      )}

      <div className="flex gap-2">
        <Button variant="outline" onClick={() => router.push('/reviews')}>
          Back to Reviews
        </Button>
      </div>
    </div>
  );
}