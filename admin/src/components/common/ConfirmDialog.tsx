/**
 * ConfirmDialog Component
 * Reusable confirmation dialog using SweetAlert2
 * Eliminates duplicate Swal.fire calls across pages
 */

import Swal from 'sweetalert2';

interface ConfirmDialogOptions {
  title: string;
  html?: string;
  text?: string;
  icon?: 'warning' | 'error' | 'success' | 'info' | 'question';
  confirmText?: string;
  cancelText?: string;
  confirmColor?: string;
  cancelColor?: string;
}

const defaultOptions: ConfirmDialogOptions = {
  title: 'Are you sure?',
  icon: 'warning',
  confirmText: 'Yes, proceed',
  cancelText: 'Cancel',
  confirmColor: '#dc2626',
  cancelColor: '#6b7280',
};

export async function confirmDialog(
  options: ConfirmDialogOptions
): Promise<boolean> {
  const isDark = document.documentElement.classList.contains('dark');
  const config = { ...defaultOptions, ...options };

  const result = await Swal.fire({
    title: config.title,
    html: config.html,
    text: config.text,
    icon: config.icon,
    showCancelButton: true,
    confirmButtonColor: config.confirmColor,
    cancelButtonColor: config.cancelColor,
    confirmButtonText: config.confirmText,
    cancelButtonText: config.cancelText,
    reverseButtons: true,
    background: isDark ? '#1a1a1a' : '#ffffff',
    color: isDark ? '#f5f5f5' : '#1a1a1a',
  });

  return result.isConfirmed;
}

export async function successDialog(
  title: string,
  message: string,
  timer: number = 2000
): Promise<void> {
  const isDark = document.documentElement.classList.contains('dark');

  await Swal.fire({
    title,
    text: message,
    icon: 'success',
    timer,
    timerProgressBar: true,
    showConfirmButton: false,
    background: isDark ? '#1a1a1a' : '#ffffff',
    color: isDark ? '#f5f5f5' : '#1a1a1a',
  });
}
