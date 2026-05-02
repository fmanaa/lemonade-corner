import { Link } from "wouter";

export function Footer() {
  return (
    <footer className="border-t bg-muted/40 px-4 py-12 md:px-8">
      <div className="container max-w-screen-2xl mx-auto flex flex-col md:flex-row justify-between items-center gap-6">
        <div className="flex flex-col items-center md:items-start gap-2">
          <Link href="/">
            <span className="font-serif text-2xl font-bold tracking-tight text-primary">Lemonade Corner</span>
          </Link>
          <p className="text-sm text-muted-foreground text-center md:text-left max-w-xs">
            A joyful marketplace where kids learn to build businesses, make cool stuff, and give back.
          </p>
        </div>
        
        <div className="flex gap-8 text-sm text-muted-foreground">
          <div className="flex flex-col gap-2">
            <span className="font-medium text-foreground">Marketplace</span>
            <Link href="/browse" className="hover:text-primary transition-colors">Browse All</Link>
            <Link href="/register" className="hover:text-primary transition-colors">Start a Stand</Link>
          </div>
          <div className="flex flex-col gap-2">
            <span className="font-medium text-foreground">Account</span>
            <Link href="/login" className="hover:text-primary transition-colors">Log In</Link>
            <Link href="/cart" className="hover:text-primary transition-colors">Cart</Link>
          </div>
        </div>
      </div>
      <div className="container max-w-screen-2xl mx-auto mt-12 pt-8 border-t flex flex-col md:flex-row justify-between items-center gap-4 text-xs text-muted-foreground">
        <p>© {new Date().getFullYear()} Lemonade Corner. All rights reserved.</p>
        <p>Built with ❤️ for kids everywhere.</p>
      </div>
    </footer>
  );
}
