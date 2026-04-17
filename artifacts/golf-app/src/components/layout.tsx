import { Link, useRoute } from "wouter";
import { Home, Users, BookOpen, Flag } from "lucide-react";

export function Layout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-[100dvh] w-full max-w-[500px] mx-auto bg-background text-foreground flex flex-col shadow-2xl relative">
      <main className="flex-1 overflow-y-auto pb-[80px]">
        {children}
      </main>

      <nav className="fixed bottom-0 w-full max-w-[500px] bg-card border-t border-border flex items-center justify-around h-[70px] pb-safe z-50">
        <NavItem href="/" icon={<Home className="w-6 h-6" />} label="Home" />
        <NavItem href="/players" icon={<Users className="w-6 h-6" />} label="Players" />
        <NavItem href="/rules" icon={<BookOpen className="w-6 h-6" />} label="Rules" />
      </nav>
    </div>
  );
}

function NavItem({ href, icon, label }: { href: string; icon: React.ReactNode; label: string }) {
  const [isActive] = useRoute(href === "/" ? "/" : `${href}/*`);

  return (
    <Link
      href={href}
      className={`flex flex-col items-center justify-center w-full h-full space-y-1 ${
        isActive ? "text-primary" : "text-muted-foreground hover:text-foreground"
      }`}
    >
      {icon}
      <span className="text-[10px] font-medium">{label}</span>
    </Link>
  );
}
