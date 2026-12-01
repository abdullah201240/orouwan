declare module "swiper/react" {
  import { ComponentType, HTMLAttributes, Ref } from "react";
  
  export interface SwiperProps extends HTMLAttributes<HTMLDivElement> {
    ref?: Ref<any>;
    modules?: any[];
    spaceBetween?: number;
    slidesPerView?: number | 'auto';
    loop?: boolean;
    navigation?: boolean | any;
    pagination?: boolean | any;
    zoom?: boolean | any;
    grabCursor?: boolean;
    speed?: number;
    effect?: string;
    preventInteractionOnTransition?: boolean;
    initialSlide?: number;
    onInit?: (swiper: any) => void;
    onSlideChange?: (swiper: any) => void;
    className?: string;
  }

  export const Swiper: ComponentType<SwiperProps>;
  export const SwiperSlide: ComponentType<any>;
}

declare module "swiper/modules" {
  export const Zoom: any;
  export const Navigation: any;
  export const Pagination: any;
}
