import { Github } from "lucide-react";
import { Button } from "@/components/ui/button";
import Link from "next/link";

const Navbar = () => {
  return (
    <nav className="w-full border-b bg-background/80 backdrop-blur-sm sticky top-0 z-50">
      <div className="max-w-6xl mx-auto px-6 h-14 flex items-center justify-between">
        {/* Logo */}
        <Link href="/" className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
          <span className="text-sm font-bold tracking-widest font-mono uppercase text-foreground">
            DevPulse
          </span>
        </Link>

        {/* CTA */}
        <div className="flex items-center gap-3">
          <Link
            href="https://github.com/grimmy-dev/DevPulse"
            className="hidden md:flex text-muted-foreground hover:text-foreground transition-colors"
          >
            <Github size={16} />
          </Link>
          <Button
            size="sm"
            className="font-mono rounded-sm text-xs h-8 px-4"
            asChild
          >
            <Link href="/dashboard">Add your endpoints →</Link>
          </Button>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
