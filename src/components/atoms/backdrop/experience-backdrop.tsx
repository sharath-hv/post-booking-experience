"use client";

import { AuroraLightLayer } from "@/components/atoms/backdrop/aurora-light-layer";
import { VideoBackgroundLayer } from "@/components/atoms/backdrop/video-background-layer";
import { useReducedMotion } from "@/lib/animations/utils";
import { useBackdropMode } from "@/hooks/use-backdrop-mode";
import { cn } from "@/utils/utils";
import styles from "./experience-backdrop.module.scss";

/**
 * Aurora CSS mesh by default; swaps to the tuned video layer when the
 * manage-menu “Video background” switch is on.
 * Positioned fixed so it does not scroll with page content.
 */
export function ExperienceBackdrop({ className }: { className?: string }) {
  const [mode] = useBackdropMode();
  const reduceMotion = useReducedMotion();

  return (
    <div className={cn(styles.root, className)} aria-hidden>
      {mode === "video" && !reduceMotion ? (
        <VideoBackgroundLayer />
      ) : (
        <AuroraLightLayer />
      )}
    </div>
  );
}
