import { useGameStore } from "@/store/useGameStore";
import { useWorldStore } from "@/store/useWorldStore";
import {
  initializeAudio,
  setAudioPreferences,
  startAudio,
} from "@/utils/audio";
import { useEffect } from "react";

export default function AudioManager() {
  const enabled = useGameStore((state) => state.audioEnabled);
  const masterVolume = useGameStore((state) => state.masterVolume);
  const teleporting = useGameStore((state) => state.isTeleporting);
  const weatherEnabled = useWorldStore((state) => state.weatherEnabled);

  useEffect(() => {
    initializeAudio();
    const handleFirstInteraction = () => {
      startAudio();
      window.removeEventListener("pointerdown", handleFirstInteraction, true);
      window.removeEventListener("keydown", handleFirstInteraction, true);
    };

    window.addEventListener("pointerdown", handleFirstInteraction, true);
    window.addEventListener("keydown", handleFirstInteraction, true);
    return () => {
      window.removeEventListener("pointerdown", handleFirstInteraction, true);
      window.removeEventListener("keydown", handleFirstInteraction, true);
    };
  }, []);

  useEffect(() => {
    setAudioPreferences({ enabled, masterVolume, teleporting, weatherEnabled });
  }, [enabled, masterVolume, teleporting, weatherEnabled]);

  return null;
}
