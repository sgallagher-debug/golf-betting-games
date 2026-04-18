import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useListRounds } from "@workspace/api-client-react";
import { Plus } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { format } from "date-fns";

export default function Home() {
  const { data: activeRounds, isLoading: loadingActive } = useListRounds({ status: "active" });
  const { data: pastRounds, isLoading: loadingPast } = useListRounds({ status: "complete" });

  return (
    <div className="p-4 space-y-6">
      <header className="py-4">
        <h1 className="text-3xl font-black tracking-tight text-primary">GolfBets</h1>
        <p className="text-muted-foreground text-sm">Honest golf. Real stakes.</p>
      </header>

      <section>
        <Link href="/rounds/new" className="w-full">
          <Button size="lg" className="w-full h-16 text-lg font-bold shadow-md rounded-xl">
            <Plus className="w-6 h-6 mr-2" /> Start New Round
          </Button>
        </Link>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-bold uppercase tracking-wider text-muted-foreground">Active Rounds</h2>
        {loadingActive ? (
          <Skeleton className="h-24 w-full rounded-xl" />
        ) : activeRounds && activeRounds.length > 0 ? (
          <div className="space-y-3">
            {activeRounds.map((round) => (
              <Link key={round.id} href={`/rounds/${round.id}`} className="block">
                <Card className="cursor-pointer border-l-4 border-l-accent">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-base flex items-center justify-between">
                      <span>{round.courseName || "Unknown Course"}</span>
                      <Badge className="bg-accent/10 text-accent font-bold">
                        Hole {round.currentHole}
                      </Badge>
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground">
                      {format(new Date(round.date), "MMM d, yyyy")} • {round.holeCount} Holes
                    </p>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        ) : (
          <div className="bg-muted/50 rounded-xl p-6 text-center border border-dashed border-border">
            <p className="text-muted-foreground text-sm">No active rounds. Time to tee off.</p>
          </div>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-bold uppercase tracking-wider text-muted-foreground">Past Rounds</h2>
        {loadingPast ? (
          <Skeleton className="h-16 w-full rounded-xl" />
        ) : pastRounds && pastRounds.length > 0 ? (
          <div className="space-y-2">
            {pastRounds.map((round) => (
              <Link key={round.id} href={`/rounds/${round.id}/settlement`} className="block">
                <Card className="cursor-pointer opacity-80 hover:opacity-100 transition-opacity">
                  <CardContent className="py-3 flex items-center justify-between">
                    <div>
                      <p className="font-semibold text-sm">{round.courseName || "Unknown Course"}</p>
                      <p className="text-xs text-muted-foreground">
                        {format(new Date(round.date), "MMM d, yyyy")} • {round.playerNames.slice(0, 2).join(", ")}
                        {round.playerNames.length > 2 ? ` +${round.playerNames.length - 2}` : ""}
                      </p>
                    </div>
                    <span className="text-xs text-muted-foreground capitalize">{round.gameTypes.join(", ")}</span>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        ) : (
          <div className="bg-muted/50 rounded-xl p-4 text-center border border-dashed border-border">
            <p className="text-muted-foreground text-sm">No completed rounds yet.</p>
          </div>
        )}
      </section>
    </div>
  );
}

function Badge({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${className ?? ""}`}>
      {children}
    </span>
  );
}
