import { useParams, Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowLeft, CheckCircle, ArrowRight } from "lucide-react";
import { useGetRoundSettlement, useFinalizeSettlement, useMarkSettlementPaid, useListSettlements } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Skeleton } from "@/components/ui/skeleton";
import { formatCurrency, formatMoneySign } from "@/lib/utils";

export default function Settlement() {
  const params = useParams();
  const roundId = parseInt(params.id || "0", 10);
  const queryClient = useQueryClient();

  const { data: settlement, isLoading: loadingSettlement } = useGetRoundSettlement(roundId);
  const { data: records, isLoading: loadingRecords } = useListSettlements(roundId);

  const finalize = useFinalizeSettlement({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries();
      },
    },
  });

  const markPaid = useMarkSettlementPaid({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries();
      },
    },
  });

  const isLoading = loadingSettlement || loadingRecords;

  const hasFinalized = records && records.length > 0;

  return (
    <div className="p-4 space-y-5 pb-24">
      <header className="flex items-center gap-3 py-4">
        <Link href={`/rounds/${roundId}`}>
          <Button variant="ghost" size="icon" className="rounded-full">
            <ArrowLeft className="w-5 h-5" />
          </Button>
        </Link>
        <h1 className="text-2xl font-bold">Final Settlement</h1>
      </header>

      {isLoading ? (
        <div className="space-y-3">
          <Skeleton className="h-24 w-full rounded-xl" />
          <Skeleton className="h-24 w-full rounded-xl" />
        </div>
      ) : settlement ? (
        <div className="space-y-5">
          {/* Net per player */}
          <section>
            <h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground mb-3">Net Results</h2>
            <div className="grid grid-cols-2 gap-3">
              {settlement.playerTotals
                .sort((a, b) => b.netAmount - a.netAmount)
                .map((pt) => {
                  const record = records?.find((r) => r.playerId === pt.playerId);
                  return (
                    <Card
                      key={pt.playerId}
                      className={`text-center ${pt.netAmount > 0 ? "border-green-200 bg-green-50" : pt.netAmount < 0 ? "border-red-200 bg-red-50" : ""}`}
                    >
                      <CardContent className="pt-4 pb-3">
                        <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground truncate">{pt.playerName}</p>
                        <p className={`text-3xl font-black mt-1 ${pt.netAmount > 0 ? "text-green-600" : pt.netAmount < 0 ? "text-red-600" : "text-foreground"}`}>
                          {formatMoneySign(pt.netAmount)}
                        </p>
                        {record?.settled && (
                          <p className="text-xs text-green-600 mt-1 font-bold flex items-center justify-center gap-1">
                            <CheckCircle className="w-3 h-3" /> Paid
                          </p>
                        )}
                      </CardContent>
                    </Card>
                  );
                })}
            </div>
          </section>

          {/* Transactions */}
          {settlement.transactions.length > 0 && (
            <section>
              <h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground mb-3">Transactions</h2>
              <Card>
                <CardContent className="space-y-3 pt-4 pb-4">
                  {settlement.transactions.map((tx, i) => {
                    const record = records?.find((r) => r.playerId === tx.fromPlayerId);
                    return (
                      <div key={i} className="flex items-center gap-3">
                        <div className="flex-1 flex items-center gap-2">
                          <span className="font-semibold text-sm">{tx.fromPlayerName}</span>
                          <ArrowRight className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                          <span className="font-semibold text-sm">{tx.toPlayerName}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-base">{formatCurrency(tx.amount)}</span>
                          {hasFinalized && record && !record.settled && (
                            <Button
                              size="sm"
                              variant="outline"
                              className="text-xs h-7 px-2"
                              onClick={() => markPaid.mutate({ roundId, playerId: tx.fromPlayerId })}
                              disabled={markPaid.isPending}
                            >
                              Mark Paid
                            </Button>
                          )}
                          {record?.settled && <CheckCircle className="w-4 h-4 text-green-600" />}
                        </div>
                      </div>
                    );
                  })}
                </CardContent>
              </Card>
            </section>
          )}

          {settlement.transactions.length === 0 && (
            <Card>
              <CardContent className="py-6 text-center">
                <p className="text-muted-foreground">All square — no money changes hands!</p>
              </CardContent>
            </Card>
          )}

          {/* Game Breakdowns */}
          {settlement.gameBreakdowns.length > 0 && (
            <section>
              <h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground mb-3">Game Breakdown</h2>
              <div className="space-y-3">
                {settlement.gameBreakdowns.map((game) => (
                  <Card key={game.gameId}>
                    <CardHeader className="pb-2 pt-3">
                      <CardTitle className="text-sm capitalize flex justify-between">
                        <span>{game.gameType.replace("_", " ")}</span>
                        <span className="text-muted-foreground font-normal text-xs">{game.description}</span>
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-1 pb-3">
                      {game.playerStandings.map((ps) => (
                        <div key={ps.playerId} className="flex justify-between text-sm">
                          <span>{ps.playerName}</span>
                          <span className={`font-bold ${ps.moneyWon > 0 ? "text-green-600" : ps.moneyWon < 0 ? "text-red-600" : "text-muted-foreground"}`}>
                            {formatMoneySign(ps.moneyWon)}
                          </span>
                        </div>
                      ))}
                    </CardContent>
                  </Card>
                ))}
              </div>
            </section>
          )}

          {/* Finalize Button */}
          {!hasFinalized ? (
            <Button
              size="lg"
              className="w-full h-14 text-base font-bold"
              onClick={() => finalize.mutate({ roundId })}
              disabled={finalize.isPending}
            >
              {finalize.isPending ? "Finalizing..." : "Finalize & Lock Settlement"}
            </Button>
          ) : (
            <Card className="border-green-200 bg-green-50">
              <CardContent className="py-4 text-center">
                <p className="font-bold text-green-700 flex items-center justify-center gap-2">
                  <CheckCircle className="w-5 h-5" /> Settlement Finalized
                </p>
              </CardContent>
            </Card>
          )}
        </div>
      ) : (
        <div className="bg-muted/50 rounded-xl p-8 text-center border border-dashed">
          <p className="text-muted-foreground text-sm">No scores entered yet — play some holes first!</p>
        </div>
      )}
    </div>
  );
}
