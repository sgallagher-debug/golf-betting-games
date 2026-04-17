import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ChevronRight, ArrowLeft } from "lucide-react";
import { useLocation } from "wouter";

export default function NewRound() {
  const [, setLocation] = useLocation();
  const [step, setStep] = useState(1);

  const handleNext = () => setStep(s => Math.min(4, s + 1));
  const handlePrev = () => setStep(s => Math.max(1, s - 1));

  return (
    <div className="p-4 space-y-6">
      <header className="flex items-center gap-3 py-4">
        {step > 1 ? (
          <Button variant="ghost" size="icon" onClick={handlePrev} className="rounded-full">
            <ArrowLeft className="w-5 h-5" />
          </Button>
        ) : (
          <Button variant="ghost" size="icon" onClick={() => setLocation("/")} className="rounded-full">
            <ArrowLeft className="w-5 h-5" />
          </Button>
        )}
        <h1 className="text-xl font-bold">Setup Round (Step {step}/4)</h1>
      </header>

      <div className="bg-card border border-border rounded-xl p-6 min-h-[400px] flex flex-col justify-between">
        {step === 1 && (
          <div className="space-y-4">
            <h2 className="font-bold text-lg">Course & Details</h2>
            <p className="text-sm text-muted-foreground">Select course, date, and hole count.</p>
            {/* Stub for forms */}
            <div className="h-32 border-2 border-dashed border-border rounded-xl flex items-center justify-center text-muted-foreground text-sm">
              Course Selection Form
            </div>
          </div>
        )}
        
        {step === 2 && (
          <div className="space-y-4">
            <h2 className="font-bold text-lg">Players</h2>
            <p className="text-sm text-muted-foreground">Add players to this round.</p>
            <div className="h-32 border-2 border-dashed border-border rounded-xl flex items-center justify-center text-muted-foreground text-sm">
              Player Roster Selection
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-4">
            <h2 className="font-bold text-lg">Games & Stakes</h2>
            <p className="text-sm text-muted-foreground">Setup Nassau, Skins, Dots, etc.</p>
            <div className="h-32 border-2 border-dashed border-border rounded-xl flex items-center justify-center text-muted-foreground text-sm">
              Game Configuration Forms
            </div>
          </div>
        )}

        {step === 4 && (
          <div className="space-y-4">
            <h2 className="font-bold text-lg">Confirm & Start</h2>
            <p className="text-sm text-muted-foreground">Review details and tee off.</p>
            <div className="h-32 border-2 border-dashed border-border rounded-xl flex items-center justify-center text-muted-foreground text-sm">
              Round Summary
            </div>
          </div>
        )}

        <Button 
          size="lg" 
          className="w-full mt-6 h-14 text-lg font-bold"
          onClick={() => {
            if (step === 4) {
              // Submit and navigate
              setLocation("/rounds/1");
            } else {
              handleNext();
            }
          }}
        >
          {step === 4 ? "Start Round" : "Continue"}
        </Button>
      </div>
    </div>
  );
}