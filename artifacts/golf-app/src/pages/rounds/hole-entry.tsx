import { useParams, Link } from "wouter";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight, Menu, Trophy, DollarSign } from "lucide-react";

export default function HoleEntry() {
  const params = useParams();
  const roundId = parseInt(params.id || "0", 10);
  
  // Stub for hole entry UI
  return (
    <div className="flex flex-col min-h-[100dvh] bg-background text-foreground relative pb-[70px]">
      <header className="bg-primary text-primary-foreground p-4 sticky top-0 z-10 shadow-md">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs uppercase font-bold text-primary-foreground/70 tracking-wider">Round Active</p>
            <h1 className="text-lg font-bold">Pebble Beach</h1>
          </div>
          <div className="flex gap-2">
            <Link href={`/rounds/${roundId}/standings`}>
              <Button size="icon" variant="ghost" className="text-white hover:bg-white/20">
                <Trophy className="w-5 h-5" />
              </Button>
            </Link>
            <Link href={`/rounds/${roundId}/settlement`}>
              <Button size="icon" variant="ghost" className="text-white hover:bg-white/20">
                <DollarSign className="w-5 h-5" />
              </Button>
            </Link>
          </div>
        </div>
        
        <div className="flex items-center justify-between mt-6">
          <Button variant="ghost" size="icon" className="text-white hover:bg-white/20 h-12 w-12 rounded-full">
            <ChevronLeft className="w-8 h-8" />
          </Button>
          
          <div className="text-center flex flex-col items-center">
            <div className="bg-white text-primary rounded-full w-16 h-16 flex items-center justify-center text-3xl font-black shadow-lg">
              1
            </div>
            <p className="text-sm font-bold mt-2 uppercase tracking-widest">Par 4</p>
          </div>
          
          <Button variant="ghost" size="icon" className="text-white hover:bg-white/20 h-12 w-12 rounded-full">
            <ChevronRight className="w-8 h-8" />
          </Button>
        </div>
      </header>

      <main className="flex-1 p-4 space-y-6 overflow-y-auto">
        {/* Player Score Cards */}
        {[1, 2, 3, 4].map(player => (
          <div key={player} className="bg-card border border-border rounded-xl p-4 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-primary/10 text-primary font-bold rounded-full flex items-center justify-center">
                  P{player}
                </div>
                <span className="font-bold text-lg">Player {player}</span>
              </div>
              <div className="text-right">
                <span className="text-xs text-muted-foreground uppercase font-bold tracking-wider">Gross</span>
                <div className="text-3xl font-black">4</div>
              </div>
            </div>
            
            {/* Massive inputs */}
            <div className="grid grid-cols-3 gap-2">
              <Button variant="outline" className="h-16 text-2xl font-bold">-</Button>
              <div className="flex items-center justify-center text-4xl font-black">4</div>
              <Button variant="outline" className="h-16 text-2xl font-bold">+</Button>
            </div>
            
            {/* Side bets */}
            <div className="mt-4 flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
              <span className="px-3 py-1 bg-accent/10 text-accent border border-accent rounded-full text-xs font-bold whitespace-nowrap">Birdie</span>
              <span className="px-3 py-1 bg-muted text-muted-foreground border border-border rounded-full text-xs font-bold whitespace-nowrap">Sandy</span>
              <span className="px-3 py-1 bg-muted text-muted-foreground border border-border rounded-full text-xs font-bold whitespace-nowrap">Greenie</span>
            </div>
          </div>
        ))}
      </main>
    </div>
  );
}