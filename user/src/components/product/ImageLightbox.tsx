"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import { X, ZoomIn, ZoomOut, RotateCcw } from "lucide-react";

interface ImageLightboxProps {
  images: (string | { url: string; alt?: string })[];
  initialIndex: number;
  isOpen: boolean;
  onClose: () => void;
  getImageUrl?: (url: string) => string;
}

export default function ImageLightbox({ 
  images, 
  initialIndex, 
  isOpen, 
  onClose,
  getImageUrl 
}: ImageLightboxProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const [activeImageIndex, setActiveImageIndex] = useState(initialIndex);
  const [isVisible, setIsVisible] = useState(false);
  const [isAnimating, setIsAnimating] = useState(false);
  const [zoomedImages, setZoomedImages] = useState<Record<number, { zoomed: boolean; dragOffset: { x: number; y: number } }>>({});
  
  // Drag & Mouse interaction state
  const [isMouseDown, setIsMouseDown] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [hasDragged, setHasDragged] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const dragDistanceRef = useRef(0);
  const mouseDownPosRef = useRef({ x: 0, y: 0 });
  
  const containerRef = useRef<HTMLDivElement>(null);
  const imageRef = useRef<HTMLDivElement>(null);

  const getUrl = getImageUrl || ((url: string) => url);

  const isCurrentZoomed = Boolean(zoomedImages[activeImageIndex]?.zoomed);

  // Toggle Zoom helper
  const toggleZoom = useCallback((imageIndex: number) => {
    setZoomedImages((prev) => {
      const isZoomed = Boolean(prev[imageIndex]?.zoomed);
      return {
        ...prev,
        [imageIndex]: {
          zoomed: !isZoomed,
          dragOffset: { x: 0, y: 0 }
        }
      };
    });
  }, []);

  // Reset zoom for single or all images
  const resetZoom = useCallback((imageIndex?: number) => {
    if (imageIndex !== undefined) {
      setZoomedImages((prev) => ({
        ...prev,
        [imageIndex]: { zoomed: false, dragOffset: { x: 0, y: 0 } }
      }));
    } else {
      setZoomedImages({});
    }
  }, []);

  // Handle open/close animation
  useEffect(() => {
    if (isOpen) {
      setIsVisible(true);
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          setIsAnimating(true);
        });
      });
    } else {
      setIsAnimating(false);
      resetZoom();
      const timer = setTimeout(() => {
        setIsVisible(false);
      }, 500);
      return () => clearTimeout(timer);
    }
  }, [isOpen, resetZoom]);

  // Update active image when initialIndex changes
  useEffect(() => {
    setActiveImageIndex(initialIndex);
  }, [initialIndex]);

  // Scroll to initial image when opened
  useEffect(() => {
    if (isOpen && containerRef.current) {
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          const imageElements = containerRef.current?.querySelectorAll('[data-image-index]');
          if (imageElements && imageElements[initialIndex] && containerRef.current) {
            const targetImage = imageElements[initialIndex] as HTMLElement;
            const container = containerRef.current;
            const containerHeight = container.clientHeight;
            const imageTop = targetImage.offsetTop;
            const imageHeight = targetImage.offsetHeight;
            const scrollPosition = imageTop - (containerHeight / 2) + (imageHeight / 2);
            
            container.scrollTo({
              top: scrollPosition,
              behavior: 'auto'
            });
          }
        });
      });
    }
  }, [isOpen, initialIndex]);

  // Hide body scrollbar when lightbox is open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  // Handle keyboard navigation & ESC to unzoom / close
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isOpen) return;
      
      if (e.key === 'Escape') {
        if (zoomedImages[activeImageIndex]?.zoomed) {
          // If zoomed in, ESC resets zoom first
          resetZoom(activeImageIndex);
        } else {
          // Otherwise ESC closes the lightbox
          onClose();
        }
      } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
        if (activeImageIndex > 0) {
          scrollToImage(activeImageIndex - 1);
        }
      } else if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
        if (activeImageIndex < images.length - 1) {
          scrollToImage(activeImageIndex + 1);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, activeImageIndex, images.length, onClose, zoomedImages, resetZoom]);

  // Handle scroll to update active image
  const handleScroll = useCallback(() => {
    if (!containerRef.current) return;
    
    const container = containerRef.current;
    const containerRect = container.getBoundingClientRect();
    const containerCenter = containerRect.top + containerRect.height / 2;
    
    let closestIndex = 0;
    let closestDistance = Infinity;
    
    images.forEach((_, index) => {
      const imageElement = container.querySelector(`[data-image-index="${index}"]`);
      if (imageElement) {
        const rect = imageElement.getBoundingClientRect();
        const imageCenter = rect.top + rect.height / 2;
        const distance = Math.abs(containerCenter - imageCenter);
        
        if (distance < closestDistance) {
          closestDistance = distance;
          closestIndex = index;
        }
      }
    });
    
    setActiveImageIndex(closestIndex);
  }, [images.length]);

  // Scroll to specific image
  function scrollToImage(index: number) {
    const container = containerRef.current;
    if (!container) return;
    
    const imageElement = container.querySelector(`[data-image-index="${index}"]`);
    if (imageElement) {
      imageElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }

  // Handle Mouse Down
  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    mouseDownPosRef.current = { x: e.clientX, y: e.clientY };
    dragDistanceRef.current = 0;
    setIsMouseDown(true);
    setDragStart({ x: e.clientX, y: e.clientY });
  };

  // Handle Mouse Move for dragging zoomed image
  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!isMouseDown) return;
    const dx = e.clientX - mouseDownPosRef.current.x;
    const dy = e.clientY - mouseDownPosRef.current.y;
    const dist = Math.hypot(dx, dy);
    dragDistanceRef.current = dist;

    const currentImageZoom = zoomedImages[activeImageIndex];
    if (!currentImageZoom || !currentImageZoom.zoomed) return;
    
    if (dist > 5) {
      setIsDragging(true);
      const deltaX = e.clientX - dragStart.x;
      const deltaY = e.clientY - dragStart.y;
      
      const container = imageRef.current;
      if (!container) return;
      
      const containerRect = container.getBoundingClientRect();
      const containerWidth = containerRect.width;
      const containerHeight = containerRect.height;
      
      const imageWidth = containerWidth * 2;
      const imageHeight = containerHeight * 2;
      
      const maxOffsetX = (imageWidth - containerWidth) / 2;
      const maxOffsetY = (imageHeight - containerHeight) / 2;
      
      const newOffsetX = (currentImageZoom.dragOffset?.x || 0) + deltaX;
      const newOffsetY = (currentImageZoom.dragOffset?.y || 0) + deltaY;
      
      const clampedOffsetX = Math.max(-maxOffsetX, Math.min(maxOffsetX, newOffsetX));
      const clampedOffsetY = Math.max(-maxOffsetY, Math.min(maxOffsetY, newOffsetY));
      
      setZoomedImages(prev => ({
        ...prev,
        [activeImageIndex]: {
          zoomed: true,
          dragOffset: { x: clampedOffsetX, y: clampedOffsetY }
        }
      }));
      
      setDragStart({ x: e.clientX, y: e.clientY });
    }
  };

  // Handle Mouse Up
  const handleMouseUp = () => {
    setIsMouseDown(false);
    setTimeout(() => {
      setIsDragging(false);
    }, 100);
  };

  // Click handler on Image container: toggle zoom if user didn't drag
  const handleImageClick = (e: React.MouseEvent<HTMLDivElement>, imageIndex: number) => {
    e.stopPropagation();
    if (dragDistanceRef.current < 5) {
      toggleZoom(imageIndex);
    }
  };

  if (!isVisible || !mounted) return null;

  return createPortal(
    <div 
      className={`fixed inset-0 z-[9999999] bg-white transition-opacity duration-300 ease-in-out ${
        isAnimating ? 'opacity-100' : 'opacity-0'
      }`}
    >
      {/* Top Left: Image Counter Badge */}
      <div 
        className={`fixed top-6 left-6 md:top-8 md:left-10 z-[10000000] bg-black/80 backdrop-blur-md text-white px-4 py-2 rounded-full text-xs font-medium tracking-wider shadow-lg border border-white/10 transition-all duration-300 ease-in-out ${
          isAnimating ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-4'
        }`}
      >
        <span>{activeImageIndex + 1}</span>
        <span className="mx-1 opacity-50">/</span>
        <span className="opacity-75">{images.length}</span>
      </div>

      {/* Top Center: Interactive Zoom Control Bar */}
      <div 
        className={`fixed top-6 md:top-8 left-1/2 -translate-x-1/2 z-[10000000] bg-black/90 backdrop-blur-md text-white px-3 py-1.5 rounded-full shadow-2xl border border-white/20 flex items-center gap-2 transition-all duration-300 ease-in-out ${
          isAnimating ? 'opacity-100 scale-100' : 'opacity-0 scale-90'
        }`}
      >
        <button
          onClick={(e) => {
            e.stopPropagation();
            if (isCurrentZoomed) {
              resetZoom(activeImageIndex);
            } else {
              toggleZoom(activeImageIndex);
            }
          }}
          className="px-3.5 py-1.5 bg-white/20 hover:bg-white/30 active:scale-95 text-white rounded-full text-xs font-semibold tracking-wide flex items-center gap-2 transition-all cursor-pointer"
          title={isCurrentZoomed ? "Click to Zoom Out (100%)" : "Click to Zoom In (200%)"}
        >
          {isCurrentZoomed ? (
            <>
              <ZoomOut className="w-4 h-4 text-amber-400" />
              <span>Zoom Out (200%)</span>
            </>
          ) : (
            <>
              <ZoomIn className="w-4 h-4 text-emerald-400" />
              <span>Zoom In (100%)</span>
            </>
          )}
        </button>

        {isCurrentZoomed && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              resetZoom(activeImageIndex);
            }}
            className="p-1.5 hover:bg-white/20 rounded-full text-white/80 hover:text-white transition-colors cursor-pointer"
            title="Reset Zoom to 100%"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Top Right: Actions Group (Zoom Out + Close) */}
      <div className="fixed top-6 right-6 md:top-8 md:right-10 z-[1000000] flex items-center gap-2">
        {/* If image is zoomed in, show dedicated Zoom Out button in top-right */}
        {isCurrentZoomed && (
          <button
            onClick={() => resetZoom(activeImageIndex)}
            className={`cursor-pointer px-4 py-2.5 bg-zinc-900 hover:bg-black active:scale-95 text-white rounded-full shadow-2xl transition-all duration-300 ease-in-out flex items-center gap-2 border border-white/20 ${
              isAnimating ? 'opacity-100 scale-100' : 'opacity-0 scale-75'
            }`}
            title="Reset Zoom back to 100%"
          >
            <ZoomOut className="w-4 h-4 text-white" />
            <span className="text-xs font-semibold tracking-wider uppercase">Zoom Out</span>
          </button>
        )}

        {/* Close Button */}
        <button
          onClick={onClose}
          className={`cursor-pointer px-4 py-2.5 bg-black hover:bg-zinc-800 active:scale-95 text-white rounded-full shadow-2xl transition-all duration-300 ease-in-out flex items-center gap-2 border border-white/20 group ${
            isAnimating ? 'opacity-100 scale-100' : 'opacity-0 scale-75'
          }`}
          aria-label="Close lightbox"
        >
          <X strokeWidth={2.5} className="w-4 h-4 text-white group-hover:rotate-90 transition-transform duration-300" />
          <span className="text-xs font-semibold tracking-wider uppercase">Close</span>
          <span className="hidden lg:inline-block text-[10px] text-zinc-400 bg-zinc-800 px-1.5 py-0.5 rounded font-mono ml-0.5">ESC</span>
        </button>
      </div>

      {/* Scrollable Images Container */}
      <div 
        ref={containerRef}
        className="h-full overflow-y-auto scroll-smooth"
        onScroll={handleScroll}
        onClick={(e) => {
          // If clicked directly on the container background (not on an image), close lightbox
          if (e.target === containerRef.current || (e.target as HTMLElement).classList?.contains('flex-col')) {
            onClose();
          }
        }}
      >
        <div className="flex flex-col items-center">
          {images.map((img, index) => {
            const imageUrl = typeof img === 'string' 
              ? getUrl(img) 
              : getUrl(img.url);
            const imageAlt = typeof img === 'string' 
              ? `Product Image ${index + 1}` 
              : (img.alt || `Product Image ${index + 1}`);

            const isZoomed = Boolean(zoomedImages[index]?.zoomed);
            const dragOffset = zoomedImages[index]?.dragOffset || { x: 0, y: 0 };

            return (
              <div
                key={index}
                data-image-index={index}
                className="relative w-full flex items-center justify-center overflow-hidden mb-2 last:mb-0"
                style={{ minHeight: '60vh' }}
              >
                <div
                  ref={activeImageIndex === index ? imageRef : null}
                  onClick={(e) => handleImageClick(e, index)}
                  onMouseDown={handleMouseDown}
                  onMouseMove={handleMouseMove}
                  onMouseUp={handleMouseUp}
                  onMouseLeave={handleMouseUp}
                  className="w-full h-full flex items-center justify-center"
                  style={{ 
                    cursor: isZoomed ? (isDragging ? 'grabbing' : 'grab') : 'zoom-in' 
                  }}
                >
                  <Image
                    src={imageUrl}
                    alt={imageAlt}
                    width={1200}
                    height={1600}
                    className="w-full h-auto object-contain transition-transform duration-300 ease-out select-none"
                    style={{
                      transform: isZoomed 
                        ? `scale(2) translate(${dragOffset.x / 2}px, ${dragOffset.y / 2}px)` 
                        : 'scale(1)',
                      transformOrigin: 'center center',
                      transition: isDragging ? 'none' : 'transform 300ms ease-out'
                    }}
                    unoptimized
                    draggable={false}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Thumbnail Navigation - Fixed on left side */}
      {images.length > 1 && (
        <div 
          className={`fixed left-7 bottom-6 flex flex-col gap-2 z-50 max-h-[80vh] overflow-y-auto py-4 scrollbar-none transition-all duration-300 ease-in-out ${
            isAnimating ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
          }`}
          style={{
            msOverflowStyle: 'none',
            scrollbarWidth: 'none'
          }}
        >
          {images.map((img, index) => {
            const thumbUrl = typeof img === 'string' 
              ? getUrl(img) 
              : getUrl(img.url);
            
            return (
              <button
                key={index}
                onClick={() => {
                  resetZoom(activeImageIndex);
                  scrollToImage(index);
                }}
                className={`relative cursor-pointer w-16 h-20 flex-shrink-0 overflow-hidden transition-all duration-200 ${
                  index === activeImageIndex 
                    ? 'scale-105 ring-1 ring-black' 
                    : 'opacity-50 hover:opacity-80'
                }`}
              >
                <Image
                  src={thumbUrl}
                  alt={`Thumbnail ${index + 1}`}
                  fill
                  className="object-contain"
                  unoptimized
                />
              </button>
            );
          })}
        </div>
      )}
    </div>,
    document.body
  );
}
