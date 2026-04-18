import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ArrowLeft, Check, Plus, Minus } from "lucide-react";
import { useLocation } from "wouter";
import {
  useListCourses,
  useListPlayers,
  useCreateRound,
  useAddRoundPlayer,
  useCreateGame,
  useUpdateRound,
} from "@workspace/api-client-react";
import type { CreateGameRequestGameType, CreateGameRequestScoringMode } from "@workspace/api-client-react";
import { Skeleton } from "@/components/ui/skeleton";
import { format } from "date-fns";

const GAME_TYPES: { value: CreateGameRequestGameType; label: string }[] = [
  { value: "nassau", label: "Nassau" },
  { value: "skins", label: "Skins" },
  { value: "dots", label: "Dots / Junk" },
  { value: "quota", label: "Quota" },
  { value: "match_play", label: "Match Play" },
  { value: "best_ball", label: "Best Ball" },
  { value: "stroke_play", label: "Stroke Play" },
];

interface SelectedGame {
  gameType: CreateGameRequestGameType;
  stakeAmount: number;
  scoringMode: CreateGameRequestScoringMode;
}

export default function NewRound() {
  const [, setLocation] = useLocation();
  const [step, setStep] = useState(1);

  // Step 1: Course & Details
  const [selectedCourseId, setSelectedCourseId] = useState<number | null>(null);
  const [date, setDate] = useState(() => format(new Date(), "yyyy-MM-dd"));
  const [holeCount, setHoleCount] = useState<9 | 18>(18);

  // Step 2: Players
  const [selectedPlayerIds, setSelectedPlayerIds] = useState<number[]>([]);

  // Step 3: Games
  const [games, setGames] = useState<SelectedGame[]>([
    { gameType: "nassau", stakeAmount: 5, scoringMode: "net" },
    { gameType: "skins", stakeAmount: 2, scoringMode: "gross" },
  ]);

  const { data: courses, isLoading: loadingCourses } = useListCourses();
  const { data: players, isLoading: loadingPlayers } = useListPlayers();

  const createRound = useCreateRound();
  const addPlayer = useAddRoundPlayer();
  const createGame = useCreateGame();
  const updateRound = useUpdateRound();

  const handleNext = () => setStep((s) => Math.min(4, s + 1));
  const handlePrev = () => setStep((s) => Math.max(1, s - 1));

  const MAX_PLAYERS = 4;
  const togglePlayer = (id: number) => {
    setSelectedPlayerIds((prev) => {
      if (prev.includes(id)) return prev.filter((p) => p !== id);
      if (prev.length >= MAX_PLAYERS) return prev;
      return [...prev, id];
    });
  };

  const addGame = () => {
    const usedTypes = new Set(games.map((g) => g.gameType));
    const next = GAME_TYPES.find((t) => !usedTypes.has(t.value));
    if (next) {
      setGames((prev) => [...prev, { gameType: next.value, stakeAmount: 1, scoringMode: "gross" }]);
    }
  };

  const removeGame = (i: number) => {
    setGames((prev) => prev.filter((_, idx) => idx !== i));
  };

  const updateGame = (i: number, patch: Partial<SelectedGame>) => {
    setGames((prev) => prev.map((g, idx) => (idx === i ? { ...g, ...patch } : g)));
  };

  const handleStart = async () => {
    const round = await createRound.mutateAsync({
      data: { courseId: selectedCourseId, date, holeCount },
    });

    for (const pid of selectedPlayerIds) {
      const player = players?.find((p) => p.id === pid);
      await addPlayer.mutateAsync({
        id: round.id,
        data: { playerId: pid, playingHandicap: player?.handicapIndex ? Math.round(player.handicapIndex) : null },
      });
    }

    for (const g of games) {
      await createGame.mutateAsync({
        roundId: round.id,
        data: { gameType: g.gameType, stakeAmount: g.stakeAmount, scoringMode: g.scoringMode },
      });
    }

    await updateRound.mutateAsync({ id: round.id, data: { status: "active" } });

    setLocation(`/rounds/${round.id}`);
  };

  const isSubmitting = createRound.isPending || addPlayer.isPending || createGame.isPending || updateRound.isPending;

  const canProceed =
    step === 1 ? !!date :
    step === 2 ? selectedPlayerIds.length >= 2 :
    step === 3 ? games.length >= 1 :
    true;

  return (
    <div className="p-4 space-y-6 pb-24">
      <header className="flex items-center gap-3 py-4">
        <Button
          variant="ghost"
          size="icon"
          onClick={step > 1 ? handlePrev : () => setLocation("/")}
          className="rounded-full"
        >
          <ArrowLeft className="w-5 h-5" />
        </Button>
        <div>
          <h1 className="text-xl font-bold">New Round</h1>
          <p className="text-sm text-muted-foreground">Step {step} of 4</p>
        </div>
      </header>

      {/* Step indicators */}
      <div className="flex gap-1.5">
        {[1, 2, 3, 4].map((s) => (
          <div
            key={s}
            className={`h-1.5 flex-1 rounded-full transition-colors ${s <= step ? "bg-primary" : "bg-muted"}`}
          />
        ))}
      </div>

      <Card className="min-h-[380px] flex flex-col">
        <CardContent className="pt-6 flex-1 space-y-4">
          {/* Step 1: Course & Details */}
          {step === 1 && (
            <div className="space-y-5">
              <h2 className="font-bold text-lg">Course & Details</h2>

              <div className="space-y-1">
                <label className="text-sm font-semibold">Date</label>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full border border-border rounded-lg px-3 py-2 text-base focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>

              <div className="space-y-1">
                <label className="text-sm font-semibold">Holes</label>
                <div className="flex gap-2">
                  {([9, 18] as const).map((h) => (
                    <button
                      key={h}
                      onClick={() => setHoleCount(h)}
                      className={`flex-1 py-3 rounded-xl border-2 font-bold text-lg transition-colors ${holeCount === h ? "border-primary bg-primary/10 text-primary" : "border-border"}`}
                    >
                      {h}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-sm font-semibold">Course (optional)</label>
                {loadingCourses ? (
                  <Skeleton className="h-10 w-full rounded-lg" />
                ) : (
                  <div className="space-y-2 max-h-48 overflow-y-auto">
                    <button
                      onClick={() => setSelectedCourseId(null)}
                      className={`w-full text-left px-3 py-2 rounded-lg border-2 text-sm transition-colors ${selectedCourseId === null ? "border-primary bg-primary/10" : "border-border"}`}
                    >
                      No specific course
                    </button>
                    {courses?.map((c) => (
                      <button
                        key={c.id}
                        onClick={() => setSelectedCourseId(c.id)}
                        className={`w-full text-left px-3 py-2 rounded-lg border-2 text-sm transition-colors ${selectedCourseId === c.id ? "border-primary bg-primary/10" : "border-border"}`}
                      >
                        <span className="font-medium">{c.name}</span>
                        {c.city && <span className="text-muted-foreground ml-2 text-xs">{c.city}, {c.state}</span>}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Step 2: Players */}
          {step === 2 && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-bold text-lg">Select Players</h2>
                <span className="text-sm text-muted-foreground">{selectedPlayerIds.length} selected</span>
              </div>
              <p className="text-sm text-muted-foreground">Select 2–4 players for this round.</p>
              {loadingPlayers ? (
                <Skeleton className="h-40 w-full rounded-xl" />
              ) : (
                <div className="space-y-2">
                  {players?.map((p) => {
                    const selected = selectedPlayerIds.includes(p.id);
                    return (
                      <button
                        key={p.id}
                        onClick={() => togglePlayer(p.id)}
                        className={`w-full flex items-center justify-between px-4 py-3 rounded-xl border-2 transition-colors text-left ${selected ? "border-primary bg-primary/10" : "border-border"}`}
                      >
                        <div>
                          <p className="font-semibold">{p.name}</p>
                          <p className="text-xs text-muted-foreground">HCP {p.handicapIndex ?? "N/A"}</p>
                        </div>
                        {selected && <Check className="w-5 h-5 text-primary" />}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Step 3: Games */}
          {step === 3 && (
            <div className="space-y-4">
              <h2 className="font-bold text-lg">Games & Stakes</h2>
              <div className="space-y-3">
                {games.map((game, i) => (
                  <div key={i} className="border border-border rounded-xl p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <select
                        value={game.gameType}
                        onChange={(e) => updateGame(i, { gameType: e.target.value as CreateGameRequestGameType })}
                        className="font-bold text-sm border-0 bg-transparent focus:outline-none focus:ring-0 pr-2 capitalize"
                      >
                        {GAME_TYPES.map((t) => (
                          <option key={t.value} value={t.value}>{t.label}</option>
                        ))}
                      </select>
                      {games.length > 1 && (
                        <button onClick={() => removeGame(i)} className="text-muted-foreground hover:text-destructive text-lg leading-none">×</button>
                      )}
                    </div>
                    <div className="flex gap-3">
                      <div className="flex-1 space-y-1">
                        <label className="text-xs text-muted-foreground font-semibold uppercase tracking-wider">Stake ($)</label>
                        <div className="flex items-center gap-2">
                          <button onClick={() => updateGame(i, { stakeAmount: Math.max(0.5, game.stakeAmount - 1) })} className="w-8 h-8 rounded-full border border-border flex items-center justify-center">
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="font-bold text-lg w-8 text-center">{game.stakeAmount}</span>
                          <button onClick={() => updateGame(i, { stakeAmount: game.stakeAmount + 1 })} className="w-8 h-8 rounded-full border border-border flex items-center justify-center">
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                      <div className="flex-1 space-y-1">
                        <label className="text-xs text-muted-foreground font-semibold uppercase tracking-wider">Scoring</label>
                        <div className="flex gap-1">
                          {(["gross", "net"] as const).map((m) => (
                            <button
                              key={m}
                              onClick={() => updateGame(i, { scoringMode: m })}
                              className={`flex-1 py-1.5 rounded-lg text-xs font-bold border-2 capitalize transition-colors ${game.scoringMode === m ? "border-primary bg-primary/10 text-primary" : "border-border"}`}
                            >
                              {m}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
                {games.length < GAME_TYPES.length && (
                  <button
                    onClick={addGame}
                    className="w-full border-2 border-dashed border-border rounded-xl py-3 text-sm text-muted-foreground font-semibold flex items-center justify-center gap-2 hover:border-primary hover:text-primary transition-colors"
                  >
                    <Plus className="w-4 h-4" /> Add Game
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Step 4: Confirm */}
          {step === 4 && (
            <div className="space-y-4">
              <h2 className="font-bold text-lg">Ready to Tee Off?</h2>
              <div className="space-y-3">
                <div className="bg-muted/50 rounded-xl p-4 space-y-2">
                  <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Course</p>
                  <p className="font-semibold">
                    {selectedCourseId
                      ? courses?.find((c) => c.id === selectedCourseId)?.name ?? "Selected Course"
                      : "No Course"}
                    {" "}&bull; {holeCount} Holes &bull; {format(new Date(date), "MMM d, yyyy")}
                  </p>
                </div>
                <div className="bg-muted/50 rounded-xl p-4 space-y-2">
                  <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Players ({selectedPlayerIds.length})</p>
                  <div className="flex flex-wrap gap-2">
                    {selectedPlayerIds.map((id) => {
                      const player = players?.find((p) => p.id === id);
                      return (
                        <span key={id} className="bg-primary/10 text-primary text-sm font-semibold px-3 py-1 rounded-full">
                          {player?.name ?? `Player ${id}`}
                        </span>
                      );
                    })}
                  </div>
                </div>
                <div className="bg-muted/50 rounded-xl p-4 space-y-2">
                  <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Games ({games.length})</p>
                  <div className="space-y-1">
                    {games.map((g, i) => (
                      <div key={i} className="flex justify-between text-sm">
                        <span className="font-medium capitalize">{g.gameType.replace("_", " ")}</span>
                        <span className="text-muted-foreground">${g.stakeAmount} · {g.scoringMode}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {createRound.isError && (
        <p className="text-sm text-red-600 text-center">Failed to create round. Please try again.</p>
      )}

      <Button
        size="lg"
        className="w-full h-14 text-lg font-bold"
        onClick={step === 4 ? handleStart : handleNext}
        disabled={!canProceed || isSubmitting}
      >
        {step === 4
          ? isSubmitting ? "Starting..." : "Start Round"
          : "Continue"}
      </Button>
    </div>
  );
}
