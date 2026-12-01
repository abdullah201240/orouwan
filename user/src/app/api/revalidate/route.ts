import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath, revalidateTag } from 'next/cache';

// API route for on-demand revalidation
// Called from server when products are created/updated/deleted
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { path, tag, secret } = body;


    // Verify secret to prevent unauthorized revalidation (fail closed if unset)
    if (!process.env.REVALIDATION_SECRET || secret !== process.env.REVALIDATION_SECRET) {
      return NextResponse.json(
        { message: 'Invalid secret' },
        { status: 401 }
      );
    }

    if (path) {
      // Revalidate a specific path
      // For dynamic routes like /products/[slug], type='page' is required
      // For specific paths like /products/my-product, type='page' also works
      const isDynamicRoute = path.includes('[');
      const isProductPath = path.startsWith('/products/');
      
      if (isDynamicRoute || isProductPath) {
        revalidatePath(path, 'page');
      } else {
        revalidatePath(path);
      }
    }

    if (tag) {
      // Revalidate all pages with this tag
      revalidateTag(tag, {});
    }

    return NextResponse.json({ 
      revalidated: true, 
      now: Date.now(),
      path,
      tag 
    });
  } catch (err) {
    return NextResponse.json(
      { message: 'Error revalidating', error: err },
      { status: 500 }
    );
  }
}
