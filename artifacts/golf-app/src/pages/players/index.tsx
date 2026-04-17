import { useListPlayers } from "@workspace/api-client-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { UserPlus, User } from "lucide-react";

export default function PlayersIndex() {
  const { data: players, isLoading } = useListPlayers();

  return (
    <div className="p-4 space-y-6">
      <header className="flex items-center justify-between py-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-primary">Players</h1>
          <p className="text-muted-foreground text-sm">Manage the roster</p>
        </div>
        <Button size="icon" variant="outline" className="rounded-full">
          <UserPlus className="w-5 h-5" />
        </Button>
      </header>

      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-16 w-full rounded-xl" />)}
        </div>
      ) : players && players.length > 0 ? (
        <div className="space-y-3">
          {players.map((player) => (
            <Link key={player.id} href={`/players/${player.id}`} className="block">
              <div className="bg-card border border-border rounded-xl p-4 flex items-center justify-between hover-elevate">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold">
                    {player.name.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <p className="font-semibold text-foreground">{player.name}</p>
                    <p className="text-xs text-muted-foreground">{player.paymentHandle || 'No payment handle'}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="font-black text-lg">{player.handicapIndex ?? 'N/A'}</p>
                  <p className="text-[10px] uppercase text-muted-foreground font-bold tracking-wider">HCP</p>
                </div>
              </div>
            </Link>
          ))}
        </div>
      ) : (
        <div className="bg-muted/50 rounded-xl p-8 text-center border border-dashed border-border">
          <User className="w-12 h-12 mx-auto text-muted-foreground opacity-50 mb-3" />
          <h3 className="font-bold text-foreground">No Players Yet</h3>
          <p className="text-muted-foreground text-sm mb-4">Add your friends to start playing games.</p>
          <Button variant="outline">Add Player</Button>
        </div>
      )}
    </div>
  );
}