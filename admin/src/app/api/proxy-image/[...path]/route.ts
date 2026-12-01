import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ path: string[] }> }
) {
  const resolvedParams = await params;
  const pathParts = resolvedParams.path;

  const hasInvalidSegment =
    !Array.isArray(pathParts) ||
    pathParts.length < 2 ||
    pathParts[0] !== 'uploads' ||
    pathParts.some((segment) => {
      let decoded = segment;
      try {
        decoded = decodeURIComponent(segment);
      } catch {
        return true;
      }
      return (
        !segment ||
        segment === '.' ||
        segment === '..' ||
        segment.includes('..') ||
        segment.includes('/') ||
        segment.includes('\\') ||
        decoded === '.' ||
        decoded === '..' ||
        decoded.includes('..') ||
        decoded.includes('/') ||
        decoded.includes('\\')
      );
    });

  if (hasInvalidSegment) {
    return new NextResponse('Forbidden', { status: 403 });
  }

  const apiUrl = (process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8000').replace(/\/+$/, '');
  const safePath = pathParts.map((segment) => encodeURIComponent(segment)).join('/');
  const imageUrl = `${apiUrl}/${safePath}`;

  try {
    const response = await fetch(imageUrl, {
      cache: 'no-store',
    });

    if (!response.ok) {
      return new NextResponse('Not Found', { status: 404 });
    }

    const contentType = response.headers.get('content-type') || '';
    if (!contentType.toLowerCase().startsWith('image/')) {
      return new NextResponse('Unsupported Media Type', { status: 415 });
    }

    const imageBuffer = await response.arrayBuffer();

    return new NextResponse(imageBuffer, {
      headers: {
        'Content-Type': contentType,
        'X-Content-Type-Options': 'nosniff',
        'Cache-Control': 'public, max-age=31536000, immutable',
      },
    });
  } catch {
    return new NextResponse('Internal Error', { status: 500 });
  }
}
