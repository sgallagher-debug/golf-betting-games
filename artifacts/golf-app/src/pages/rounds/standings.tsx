import { useParams, Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowLeft, RefreshCw, DollarSign } from "lucide-react";
import { useGetRoundStandings, useGetRound } from "@workspace/api-client-react";
import { Skeleton } from "@/components/ui/skeleton";
import { formatMoneySign } from "@/lib/utils";

export default function Standings() {
  const params = useParams();
  const roundId = parseInt(params.id || "0", 10);

  const { data: round } = useGetRound(roundId);
  const { data: standings, isLoading, refetch } = useGetRoundStandings(roundId);

  return (
    <div className="p-4 space-y-5 pb-24">
      <header className="flex items-center gap-3 py-4">
        <Link href={`/rounds/${roundId}`}>
          <Button variant="ghost" size="icon" className="rounded-full">
            <ArrowLeft className="w-5 h-5" />
          </Button>
        </Link>
        <div className="flex-1">
          <h1 className="text-2xl font-bold">Standings</h1>
          {round && <p className="text-sm text-muted-foreground">Hole {standings?.currentHole ?? 1} of {round.holeCount}</p>}
        </div>
        <Button variant="ghost" size="icon" onClick={() => refetch()} className="rounded-full">
          <RefreshCw className="w-4 h-4" />
        </Button>
      </header>

      {isLoading ? (
        <div className="space-y-3">
          <Skeleton className="h-28 w-full rounded-xl" />
          <Skeleton className="h-28 w-full rounded-xl" />
        </div>
      ) : standings ? (
        <div className="space-y-5">
          {/* Money Board */}
          <section>
            <h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground mb-3">Money Board</h2>
            <div className="grid grid-cols-2 gap-3">
              {standings.moneyBoard
                .sort((a, b) => b.netAmount - a.netAmount)
                .map((entry) => (
                  <Card key={entry.playerId} className={`text-center ${entry.netAmount > 0 ? "border-green-200 bg-green-50" : entry.netAmount < 0 ? "border-red-200 bg-red-50" : ""}`}>
                    <CardContent className="pt-4 pb-4">
                      <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground truncate">{entry.playerName}</p>
                      <p className={`text-3xl font-black mt-1 ${entry.netAmount > 0 ? "text-green-600" : entry.netAmount < 0 ? "text-red-600" : "text-foreground"}`}>
                        {formatMoneySign(entry.netAmount)}
                      </p>
                    </CardContent>
                  </Card>
                ))}
            </div>
          </section>

          {/* Per-Game Standings */}
          {standings.gameStandings.map((game) => (
            <section key={game.gameId}>
              <h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground mb-2 capitalize">
                {game.gameType.replace("_", " ")}
              </h2>
              <Card>
                <CardHeader className="pb-2 pt-4">
                  <CardTitle className="text-sm text-muted-foreground font-normal">{game.description}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2 pb-4">
                  {game.playerStandings
                    .sort((a, b) => b.moneyWon - a.moneyWon)
                    .map((ps) => (
                      <div key={ps.playerId} className="flex items-center justify-between">
                        <div>
                          <p className="font-semibold text-sm">{ps.playerName}</p>
                          <p className="text-xs text-muted-foreground">{ps.status}</p>
                        </div>
                        <span className={`font-bold text-sm ${ps.moneyWon > 0 ? "text-green-600" : ps.moneyWon < 0 ? "text-red-600" : "text-muted-foreground"}`}>
                          {formatMoneySign(ps.moneyWon)}
                        </span>
                      </div>
                    ))}
                </CardContent>
              </Card>
            </section>
          ))}

          {standings.skinsCarryover != null && standings.skinsCarryover > 0 && (
            <Card className="border-accent/30 bg-accent/5">
              <CardContent className="py-3 text-center">
                <p className="text-sm font-bold text-accent">
                  ${standings.skinsCarryover} carrying over in Skins
                </p>
              </CardContent>
            </Card>
          )}

          <Link href={`/rounds/${roundId}/settlement`} className="block">
            <Button variant="outline" className="w-full gap-2">
              <DollarSign className="w-4 h-4" /> View Settlement
            </Button>
          </Link>
        </div>
      ) : (
        <div className="bg-muted/50 rounded-xl p-8 text-center border border-dashed">
          <p className="text-muted-foreground">No standings yet — start entering scores.</p>
        </div>
      )}
    </div>
  );
}
