"use client";

import { useState, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { X, ChevronLeft, ChevronRight } from "lucide-react";
import { Swiper, SwiperSlide } from "swiper/react";
import { Zoom, Navigation } from "swiper/modules";
import "swiper/css";
import "swiper/css/zoom";
import "swiper/css/navigation";
import Image from "next/image";

interface MobileImageLightboxProps {
  images: (string | { url: string; alt?: string })[];
  initialIndex: number;
  isOpen: boolean;
  onClose: () => void;
  getImageUrl?: (url: string) => string;
}

export default function MobileImageLightbox({ 
  images, 
  initialIndex, 
  isOpen, 
  onClose,
  getImageUrl 
}: MobileImageLightboxProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const [activeImageIndex, setActiveImageIndex] = useState(initialIndex);
  const [isVisible, setIsVisible] = useState(false);
  const [isAnimating, setIsAnimating] = useState(false);
  const swiperInstanceRef = useRef<any>(null);

  const getUrl = getImageUrl || ((url: string) => url);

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
      const timer = setTimeout(() => {
        setIsVisible(false);
      }, 300);
      return () => clearTimeout(timer);
    }
  }, [isOpen]);

  // Update active image when initialIndex changes
  useEffect(() => {
    setActiveImageIndex(initialIndex);
  }, [initialIndex]);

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

  // Handle keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isOpen) return;
      
      if (e.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isVisible || !mounted) return null;

  return createPortal(
    <div 
      className={`fixed inset-0 z-[999999] bg-white transition-opacity duration-300 ease-in-out ${
        isAnimating ? 'opacity-100' : 'opacity-0'
      }`}
    >
      {/* Close Button */}
      <button
        onClick={onClose}
        className={`fixed top-4 right-4 z-[1000000] cursor-pointer p-2.5 bg-black hover:bg-zinc-800 active:scale-95 text-white rounded-full shadow-2xl transition-all duration-300 ease-in-out flex items-center justify-center border border-white/20 ${
          isAnimating ? 'opacity-100 scale-100' : 'opacity-0 scale-75'
        }`}
        aria-label="Close lightbox"
      >
        <X strokeWidth={2.5} className="w-5 h-5 text-white" />
      </button>

      {/* Image Counter - Hidden on mobile, visible on desktop */}
      <div 
        className={`fixed top-4 left-4 bg-black/80 backdrop-blur-md border border-white/10 rounded-full px-4 py-2 z-[1000000] transition-all duration-300 ease-in-out hidden md:block ${
          isAnimating ? 'opacity-100 translate-x-0' : 'opacity-0 -translate-x-4'
        }`}
      >
        <span className="text-white text-xs font-medium">
          {activeImageIndex + 1} / {images.length}
        </span>
      </div>

      {/* Bottom Navigation Bar - Visible on mobile */}
      <div 
        className={`fixed bottom-6 left-1/2 -translate-x-1/2 bg-white/50 backdrop-blur-sm rounded-full px-3 py-2 z-50 transition-all duration-300 ease-in-out md:hidden flex items-center gap-1.5 ${
          isAnimating ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
        }`}
      >
        <button
          onClick={(e) => {
            e.stopPropagation();
            if (swiperInstanceRef.current) {
              swiperInstanceRef.current.slidePrev();
            }
          }}
          className={`p-1 hover:bg-white/50 rounded-full transition-colors cursor-pointer ${
            activeImageIndex === 0 ? 'opacity-30 pointer-events-none' : ''
          }`}
          aria-label="Previous image"
          aria-disabled={activeImageIndex === 0}
        >
          <ChevronLeft className="w-5 h-5 text-gray-700" />
        </button>
        
        <span className="h-3.5 text-gray-700 text-[13px] font-medium text-center">
          {activeImageIndex + 1} <span className="mx-1">/</span> {images.length}
        </span>
        
        <button
          onClick={(e) => {
            e.stopPropagation();
            if (swiperInstanceRef.current) {
              swiperInstanceRef.current.slideNext();
            }
          }}
          className={`p-1 hover:bg-white/50 rounded-full transition-colors cursor-pointer ${
            activeImageIndex === images.length - 1 ? 'opacity-30 pointer-events-none' : ''
          }`}
          aria-label="Next image"
          aria-disabled={activeImageIndex === images.length - 1}
        >
          <ChevronRight className="w-5 h-5 text-gray-700" />
        </button>
      </div>

      {/* Swiper Slider with Zoom */}
      <div className="absolute inset-0 overflow-hidden">
        <Swiper
          initialSlide={initialIndex}
          modules={[Zoom, Navigation]}
          zoom={{
            maxRatio: 3,
            minRatio: 1,
          }}
          spaceBetween={0}
          slidesPerView={1}
          navigation={false}
          grabCursor={true}
          speed={400}
          effect={'slide'}
          preventInteractionOnTransition={false}
          onInit={(swiper) => {
            swiperInstanceRef.current = swiper;
          }}
          onSlideChange={(swiper) => {
            setActiveImageIndex(swiper.realIndex);
          }}
          className="w-full h-full"
        >
          {images.map((img, index) => {
            const imageUrl = typeof img === 'string' 
              ? getUrl(img) 
              : getUrl(img.url);
            const imageAlt = typeof img === 'string' 
              ? `Product Image ${index + 1}` 
              : (img.alt || `Product Image ${index + 1}`);

            return (
              <SwiperSlide key={index}>
                <div className="swiper-zoom-container w-full h-full" style={{ pointerEvents: 'auto' }}>
                  <Image
                    src={imageUrl}
                    alt={imageAlt}
                    fill
                    className="!object-cover select-none"
                    sizes="100vw"
                    unoptimized
                    priority={index === initialIndex}
                  />
                </div>
              </SwiperSlide>
            );
          })}
        </Swiper>
      </div>
    </div>,
    document.body
  );
}
