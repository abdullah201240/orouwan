/**
 * Theme initialization script that runs immediately to prevent flash of wrong theme
 * This script should be placed in <head> before any content renders
 * 
 * Note: We use a plain <script> tag instead of next/script with beforeInteractive
 * because beforeInteractive is only allowed in pages/_document.tsx
 */
export function ThemeScript() {
  return (
    <script
      dangerouslySetInnerHTML={{
        __html: `
          (function() {
            try {
              var theme = localStorage.getItem('admin-theme');
              if (!theme) {
                theme = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
              }
              if (theme === 'dark') {
                document.documentElement.classList.add('dark');
              } else {
                document.documentElement.classList.remove('dark');
              }
            } catch (e) {}
          })();
        `,
      }}
    />
  );
}
