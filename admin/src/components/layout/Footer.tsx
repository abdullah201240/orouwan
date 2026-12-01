export default function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="w-full border-t border-border/40 bg-background/50 backdrop-blur-sm py-6 px-4 lg:px-8">
      <div className="flex flex-col md:flex-row items-center justify-between gap-4 max-w-[1600px] mx-auto">
        <div className="flex items-center gap-6">
          <p className="text-xs font-medium text-muted-foreground/80">
            &copy; {currentYear} Orouwan Admin. Built for performance.
          </p>
        </div>
        
        <div className="flex items-center gap-6">
          <a href="#" className="text-xs font-medium text-muted-foreground hover:text-primary transition-colors">Privacy Policy</a>
          <a href="#" className="text-xs font-medium text-muted-foreground hover:text-primary transition-colors">Terms of Service</a>
          <a href="#" className="text-xs font-medium text-muted-foreground hover:text-primary transition-colors">Support</a>
        </div>
      </div>
    </footer>
  );
}
