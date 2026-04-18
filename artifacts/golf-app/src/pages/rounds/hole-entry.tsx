import { useState, useEffect } from "react";
import { useParams, Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight, Trophy, DollarSign, Save } from "lucide-react";
import {
  useGetRound,
  useGetHoleScores,
  useGetCourse,
  useUpsertHoleScore,
  useUpdateRound,
  useListGameEvents,
  useCreateGameEvent,
  useDeleteGameEvent,
} from "@workspace/api-client-react";
import type { CreateGameEventRequestEventType } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Skeleton } from "@/components/ui/skeleton";

const JUNK_EVENTS: { type: CreateGameEventRequestEventType; label: string }[] = [
  { type: "birdie", label: "Birdie" },
  { type: "eagle", label: "Eagle" },
  { type: "sandy", label: "Sandy" },
  { type: "greenie", label: "Greenie" },
  { type: "snake", label: "Snake" },
];

export default function HoleEntry() {
  const params = useParams();
  const [, setLocation] = useLocation();
  const roundId = parseInt(params.id || "0", 10);
  const queryClient = useQueryClient();

  const { data: round, isLoading: loadingRound } = useGetRound(roundId);
  const currentHole = round?.currentHole ?? 1;

  const { data: holeScores, isLoading: loadingScores } = useGetHoleScores(roundId, currentHole);
  const { data: courseData } = useGetCourse(round?.courseId ?? 0);
  const { data: allEvents } = useListGameEvents(roundId);
  const events = allEvents?.filter((e) => e.holeNumber === currentHole);

  const upsertScore = useUpsertHoleScore({
    mutation: { onSuccess: () => queryClient.invalidateQueries() },
  });
  const updateRound = useUpdateRound({
    mutation: { onSuccess: () => queryClient.invalidateQueries() },
  });
  const createEvent = useCreateGameEvent({
    mutation: { onSuccess: () => queryClient.invalidateQueries() },
  });
  const deleteEvent = useDeleteGameEvent({
    mutation: { onSuccess: () => queryClient.invalidateQueries() },
  });

  const hole = courseData?.holes?.find((h) => h.holeNumber === currentHole);
  const par = hole?.par ?? 4;
  const holeCount = round?.holeCount ?? 18;

  // Local score state per player
  const [scores, setScores] = useState<Record<number, number>>({});
  const [saving, setSaving] = useState(false);

  // Sync incoming scores from server
  useEffect(() => {
    if (!holeScores || !round) return;
    const initial: Record<number, number> = {};
    round.players.forEach((rp) => {
      const existing = holeScores.find((s) => s.playerId === rp.playerId);
      initial[rp.playerId] = existing?.grossScore ?? par;
    });
    setScores(initial);
  }, [holeScores, round, par]);

  const adjustScore = (playerId: number, delta: number) => {
    setScores((prev) => ({ ...prev, [playerId]: Math.max(1, (prev[playerId] ?? par) + delta) }));
  };

  const handleSaveHole = async () => {
    if (!round) return;
    setSaving(true);
    try {
      for (const rp of round.players) {
        const grossScore = scores[rp.playerId] ?? par;
        await upsertScore.mutateAsync({
          roundId,
          data: { holeNumber: currentHole, playerId: rp.playerId, grossScore },
        });
      }
    } finally {
      setSaving(false);
    }
  };

  const goToHole = async (hole: number) => {
    await updateRound.mutateAsync({ id: roundId, data: { currentHole: hole } });
  };

  const handlePrevHole = async () => {
    if (currentHole > 1) {
      await handleSaveHole();
      await goToHole(currentHole - 1);
    }
  };

  const handleNextHole = async () => {
    await handleSaveHole();
    if (currentHole < holeCount) {
      await goToHole(currentHole + 1);
    } else {
      await updateRound.mutateAsync({ id: roundId, data: { status: "complete" } });
      setLocation(`/rounds/${roundId}/settlement`);
    }
  };

  const toggleEvent = async (playerId: number, eventType: CreateGameEventRequestEventType) => {
    const existing = events?.find((e) => e.playerId === playerId && e.eventType === eventType);
    if (existing) {
      await deleteEvent.mutateAsync({ roundId, eventId: existing.id });
    } else {
      await createEvent.mutateAsync({
        roundId,
        data: { holeNumber: currentHole, playerId, eventType, value: 1 },
      });
    }
  };

  const isLoading = loadingRound || loadingScores;

  return (
    <div className="flex flex-col min-h-[100dvh] bg-background text-foreground relative">
      {/* Fixed Header */}
      <header className="bg-primary text-primary-foreground p-4 sticky top-0 z-10 shadow-md">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs uppercase font-bold text-primary-foreground/70 tracking-wider">
              {round?.status === "active" ? "Round Active" : "Round"}
            </p>
            <h1 className="text-lg font-bold">{round?.courseName ?? "Course"}</h1>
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

        {/* Hole Navigator */}
        <div className="flex items-center justify-between mt-5">
          <Button
            variant="ghost"
            size="icon"
            className="text-white hover:bg-white/20 h-12 w-12 rounded-full"
            onClick={handlePrevHole}
            disabled={currentHole <= 1}
          >
            <ChevronLeft className="w-8 h-8" />
          </Button>

          <div className="text-center flex flex-col items-center">
            <div className="bg-white text-primary rounded-full w-16 h-16 flex items-center justify-center text-3xl font-black shadow-lg">
              {currentHole}
            </div>
            <p className="text-sm font-bold mt-2 uppercase tracking-widest">Par {par}</p>
            {hole?.handicapRank && (
              <p className="text-xs text-primary-foreground/60">Hcp {hole.handicapRank}</p>
            )}
          </div>

          <Button
            variant="ghost"
            size="icon"
            className="text-white hover:bg-white/20 h-12 w-12 rounded-full"
            onClick={() => {
              if (currentHole < holeCount) goToHole(currentHole + 1);
            }}
          >
            <ChevronRight className="w-8 h-8" />
          </Button>
        </div>
      </header>

      {/* Player Score Cards */}
      <main className="flex-1 p-4 space-y-4 overflow-y-auto pb-32">
        {isLoading ? (
          <div className="space-y-4">
            {[1, 2, 3, 4].map((i) => (
              <Skeleton key={i} className="h-36 w-full rounded-xl" />
            ))}
          </div>
        ) : (
          round?.players.map((rp) => {
            const score = scores[rp.playerId] ?? par;
            const diff = score - par;
            const diffClass = diff < 0 ? "text-red-600" : diff > 0 ? "text-muted-foreground" : "text-foreground";

            return (
              <div key={rp.playerId} className="bg-card border border-border rounded-xl p-4 shadow-sm">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-primary/10 text-primary font-bold rounded-full flex items-center justify-center text-sm">
                      {rp.playerName.charAt(0)}
                    </div>
                    <div>
                      <p className="font-bold">{rp.playerName}</p>
                      {rp.playingHandicap != null && (
                        <p className="text-xs text-muted-foreground">HCP {rp.playingHandicap}</p>
                      )}
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-muted-foreground uppercase font-bold tracking-wider">Score</p>
                    <p className={`text-sm font-bold ${diffClass}`}>
                      {diff === 0 ? "E" : diff > 0 ? `+${diff}` : diff}
                    </p>
                  </div>
                </div>

                {/* +/- Score Stepper */}
                <div className="flex items-center gap-3">
                  <Button
                    variant="outline"
                    className="h-16 w-16 text-2xl font-bold rounded-xl flex-shrink-0"
                    onClick={() => adjustScore(rp.playerId, -1)}
                  >
                    −
                  </Button>
                  <div className="flex-1 flex items-center justify-center text-5xl font-black">{score}</div>
                  <Button
                    variant="outline"
                    className="h-16 w-16 text-2xl font-bold rounded-xl flex-shrink-0"
                    onClick={() => adjustScore(rp.playerId, 1)}
                  >
                    +
                  </Button>
                </div>

                {/* Junk Events */}
                <div className="mt-4 flex gap-2 overflow-x-auto pb-1">
                  {JUNK_EVENTS.map((evt) => {
                    const active = events?.some((e) => e.playerId === rp.playerId && e.eventType === evt.type);
                    return (
                      <button
                        key={evt.type}
                        onClick={() => toggleEvent(rp.playerId, evt.type)}
                        className={`px-3 py-1 rounded-full text-xs font-bold whitespace-nowrap border transition-colors ${
                          active
                            ? "bg-accent text-white border-accent"
                            : "bg-muted text-muted-foreground border-border"
                        }`}
                      >
                        {evt.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })
        )}
      </main>

      {/* Fixed Bottom Actions */}
      <div className="fixed bottom-0 left-0 right-0 bg-background border-t border-border p-4 flex gap-3">
        <Button
          variant="outline"
          className="flex-1 h-14 font-bold gap-2"
          onClick={handleSaveHole}
          disabled={saving}
        >
          <Save className="w-4 h-4" /> {saving ? "Saving..." : "Save"}
        </Button>
        <Button
          className="flex-2 h-14 font-bold px-6 gap-2"
          style={{ flex: 2 }}
          onClick={handleNextHole}
          disabled={saving || updateRound.isPending}
        >
          {currentHole >= holeCount ? "Finish Round" : `Save & Hole ${currentHole + 1}`}
          {currentHole < holeCount && <ChevronRight className="w-4 h-4" />}
        </Button>
      </div>
    </div>
  );
}
