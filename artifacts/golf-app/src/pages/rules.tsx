export default function Rules() {
  return (
    <div className="p-4 space-y-6">
      <header className="py-4">
        <h1 className="text-2xl font-bold tracking-tight text-primary">Game Rules</h1>
        <p className="text-muted-foreground text-sm">How to play the games</p>
      </header>

      <div className="space-y-4">
        <div className="bg-card border border-border rounded-xl p-4">
          <h2 className="font-bold text-lg">Nassau</h2>
          <p className="text-sm text-muted-foreground mt-2">Three separate bets: front nine, back nine, and overall 18.</p>
        </div>
        
        <div className="bg-card border border-border rounded-xl p-4">
          <h2 className="font-bold text-lg">Skins</h2>
          <p className="text-sm text-muted-foreground mt-2">Each hole is worth a set amount. The lowest score on a hole wins the skin. Ties carry over.</p>
        </div>

        <div className="bg-card border border-border rounded-xl p-4">
          <h2 className="font-bold text-lg">Dots / Junk</h2>
          <p className="text-sm text-muted-foreground mt-2">Side bets for specific achievements like birdies, sandy pars, and closest to pin.</p>
        </div>
      </div>
    </div>
  );
}