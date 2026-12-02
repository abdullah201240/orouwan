"use client";

import { useState } from "react";
import Image from "next/image";
import dynamic from "next/dynamic";
import { Swiper, SwiperSlide } from "swiper/react";
import { Navigation, Pagination } from "swiper/modules";
import "swiper/css";

import { ChevronLeft, ChevronRight } from "lucide-react";

const ImageLightbox = dynamic(() => import("./ImageLightbox"), { ssr: false });
const MobileImageLightbox = dynamic(() => import("./MobileImageLightbox"), {
  ssr: false,
});

interface ProductGalleryProps {
  images: string[];
  productName: string;
}

export default function ProductGallery({
  images,
  productName,
}: ProductGalleryProps) {
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState(0);

  // Mobile slider state
  const [mobileCurrentSlide, setMobileCurrentSlide] = useState(1);
  const [swiperInstance, setSwiperInstance] = useState<any>(null);

  // Desktop slider state
  const [activeDesktopIndex, setActiveDesktopIndex] = useState(0);
  const [desktopSwiper, setDesktopSwiper] = useState<any>(null);

  const handleImageClick = (index: number) => {
    setLightboxIndex(index);
    setLightboxOpen(true);
  };

  const handleThumbnailClick = (index: number) => {
    if (swiperInstance) {
      // Use slideToLoop if loop is enabled, otherwise slideTo
      if (swiperInstance.params?.loop) {
        swiperInstance.slideToLoop(index);
      } else {
        swiperInstance.slideTo(index);
      }
    }
  };

  return (
    <div className={`h-max ${lightboxOpen ? 'relative z-[99999]' : ''}`}>
      {/* ── Desktop Gallery (Thumbnail Sidebar + Slider Side-by-Side) ── */}
      <div className="hidden md:flex gap-4 items-start select-none">
        {/* Left Sidebar: Vertical Thumbnail List */}
        {images.length > 1 && (
          <div className="flex flex-col gap-2 w-20 shrink-0 overflow-y-auto no-scrollbar max-h-[75vh]">
            {images.map((img, i) => {
              const isActive = i === activeDesktopIndex;
              return (
                <button
                  key={img}
                  onClick={() => {
                    setActiveDesktopIndex(i);
                    desktopSwiper?.slideTo(i);
                  }}
                  className={`relative aspect-[3/4] w-full shrink-0 overflow-hidden outline-none border transition-all duration-200 ${
                    isActive ? "opacity-100 border-black ring-1 ring-black scale-[1.02]" : "opacity-60 border-transparent hover:opacity-100"
                  }`}
                >
                  <Image
                    src={img}
                    alt={`${productName} thumbnail ${i + 1}`}
                    fill
                    className="object-cover"
                    sizes="80px"
                    priority={i === 0}
                  />
                </button>
              );
            })}
          </div>
        )}

        {/* Right Content: Main Image Slider */}
        <div className="flex-1 relative aspect-[3/4] bg-gray-100 overflow-hidden group cursor-pointer">
          {/* Main Swiper Slider */}
          <Swiper
            onInit={(swiper) => {
              setDesktopSwiper(swiper);
            }}
            onSlideChange={(swiper) => {
              setActiveDesktopIndex(swiper.realIndex);
            }}
            modules={[Navigation]}
            spaceBetween={0}
            slidesPerView={1}
            loop={false}
            className="w-full h-full"
          >
            {images.map((img, index) => (
              <SwiperSlide key={index}>
                <div onClick={() => handleImageClick(index)} className="w-full h-full relative aspect-[3/4]">
                  <Image
                    src={img}
                    alt={`${productName} view ${index + 1}`}
                    fill
                    sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 40vw"
                    className="object-cover w-full h-full hover:opacity-95 transition-opacity"
                    priority={index === 0}
                    quality={85}
                    fetchPriority={index === 0 ? "high" : undefined}
                  />
                </div>
              </SwiperSlide>
            ))}
          </Swiper>

          {/* Navigation Arrows */}
          {images.length > 1 && (
            <>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  desktopSwiper?.slidePrev();
                }}
                aria-label="Previous image"
                className={`absolute left-4 top-1/2 -translate-y-1/2 z-10 w-10 h-10 flex items-center justify-center bg-white/85 hover:bg-white rounded-full shadow transition-all duration-300 opacity-0 group-hover:opacity-100 disabled:opacity-0 ${activeDesktopIndex === 0 ? 'pointer-events-none' : ''}`}
                disabled={activeDesktopIndex === 0}
              >
                <ChevronLeft className="w-5 h-5 text-gray-800" />
              </button>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  desktopSwiper?.slideNext();
                }}
                aria-label="Next image"
                className={`absolute right-4 top-1/2 -translate-y-1/2 z-10 w-10 h-10 flex items-center justify-center bg-white/85 hover:bg-white rounded-full shadow transition-all duration-300 opacity-0 group-hover:opacity-100 disabled:opacity-0 ${activeDesktopIndex === images.length - 1 ? 'pointer-events-none' : ''}`}
                disabled={activeDesktopIndex === images.length - 1}
              >
                <ChevronRight className="w-5 h-5 text-gray-800" />
              </button>
            </>
          )}
        </div>
      </div>

      {/* ── Mobile Gallery (Swiper Slider) ── */}
      <div className="block md:hidden w-full relative">
        <Swiper
          onInit={(swiper) => {
            setSwiperInstance(swiper);
          }}
          onSlideChange={(swiper) => {
            setMobileCurrentSlide(swiper.realIndex + 1);
          }}
          modules={[Navigation, Pagination]}
          spaceBetween={0}
          slidesPerView={1}
          loop={images.length > 1}
          navigation={false}
          pagination={false}
          className="w-full h-full"
        >
          {images.map((img, index) => (
            <SwiperSlide key={index}>
              <div onClick={() => handleImageClick(index)} className="block relative overflow-hidden aspect-[3/4]">
                <Image
                  src={img}
                  alt={`${productName} view ${index + 1}`}
                  fill
                  className="object-cover w-full h-full hover:opacity-90 transition-opacity"
                  sizes="100vw"
                  quality={85}
                  priority={index === 0}
                  fetchPriority={index === 0 ? "high" : undefined}
                />
              </div>
            </SwiperSlide>
          ))}
        </Swiper>
      </div>

      {/* ── Mobile: thumbnail strip ── */}
      <div className="flex md:hidden gap-2 mt-3 overflow-x-auto no-scrollbar pb-1 px-4">
        {images.map((img, i) => {
          const activeIndex = mobileCurrentSlide - 1;
          const isActive = i === activeIndex;

          return (
            <button
              key={img}
              onClick={() => handleThumbnailClick(i)}
              className={`relative aspect-[3/4] w-20 shrink-0 overflow-hidden outline-none transition-all duration-200 ${
                isActive ? "opacity-100 ring-1 ring-black scale-102" : "opacity-50"
              }`}
            >
              <Image
                src={img}
                alt={`${productName} thumbnail ${i + 1}`}
                fill
                className="object-cover"
                sizes="80px"
              />
            </button>
          );
        })}
      </div>

      {lightboxOpen && (
        <>
          {/* ── Desktop Image Lightbox ── */}
          <div className="hidden md:block">
            <ImageLightbox
              images={images}
              initialIndex={lightboxIndex}
              isOpen={lightboxOpen}
              onClose={() => setLightboxOpen(false)}
            />
          </div>

          {/* ── Mobile Image Lightbox ── */}
          <div className="block md:hidden">
            <MobileImageLightbox
              images={images}
              initialIndex={lightboxIndex}
              isOpen={lightboxOpen}
              onClose={() => setLightboxOpen(false)}
            />
          </div>
        </>
      )}
    </div>
  );
}
