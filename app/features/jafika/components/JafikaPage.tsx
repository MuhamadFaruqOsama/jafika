"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { OBJECT_OPTIONS } from "@/app/features/jafika/lib/constants";
import { useFpbGame } from "@/app/features/jafika/hooks/useFpbGame";
import { DivisionStepCard } from "@/app/features/jafika/components/DivisionStepCard";
import { FactorSelectionCard } from "@/app/features/jafika/components/FactorSelectionCard";
import { Navbar } from "@/app/components/ui/Navbar";
import { NumberInputList } from "@/app/features/jafika/components/NumberInputList";
import { ObjectPickerModal } from "@/app/features/jafika/components/ObjectPickerModal";
import { SettingsDrawer } from "@/app/features/jafika/components/SettingsDrawer";
import { NumberPreviewBar } from "@/app/features/jafika/components/NumberPreviewBar";
import Button from "@/app/components/ui/Button";
import Image from "next/image";
import { toast } from "sonner";
import { Field, FieldContent, FieldDescription, FieldLabel, FieldTitle } from "@/components/ui/field";
import { Checkbox } from "@/components/ui/checkbox";
import { MaterialDownload } from "@/app/components/ui/MaterialDownload";

const LazyJafikaThreeViewer = dynamic(
  () =>
    import("@/app/features/jafika/components/JafikaThreeViewer").then(
      (module) => module.JafikaThreeViewer,
    ),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full w-full items-center justify-center text-sm text-gray-500">
        Menyiapkan 3D...
      </div>
    ),
  },
);

export type JafikaShareConfig = {
  enabled: true;
  questionUuid: string;
  participantId: number;
  participantName: string;
  sessionStorageKey: string;
  title: string;
  description: string;
  material: string | null;
  thumbnail: string | null;
  kpkMode: boolean;
  fpbMode: boolean;
  findNumbers?: number[];
  assistant3dEnabled: boolean;
  cp?: string | null;
  tp?: string[] | null;
  onResetSession?: () => void;
};

type JafikaPageProps = {
  shareConfig?: JafikaShareConfig;
};

type AssistantAnimationKey = "waving" | "clap" | "headShake" | "dance1";
type AssistantAnimationTicks = Record<AssistantAnimationKey, number>;

export function JafikaPage({ shareConfig }: JafikaPageProps) {
  const isShareMode = shareConfig?.enabled === true;
  const isPemfaktoran = isShareMode && !shareConfig.kpkMode && !shareConfig.fpbMode;
  const targetNumber = shareConfig?.findNumbers?.[0];
  const isFpbModeEnabled = isShareMode ? (isPemfaktoran ? false : shareConfig.fpbMode) : true;
  const isKpkModeEnabled = isShareMode ? (isPemfaktoran ? false : shareConfig.kpkMode) : true;
  const showAiAssistantSetting = !isShareMode;
  const game = useFpbGame({
    initialInputCount: isPemfaktoran ? 1 : 2,
    initialValues: isPemfaktoran && targetNumber ? [String(targetNumber)] : undefined,
    minInputCount: isPemfaktoran ? 1 : 2,
    lockInputCount: isPemfaktoran,
    isPemfaktoran,
  });
  const is3dEnabled = isShareMode ? shareConfig?.assistant3dEnabled === true : game.isAssistant3dEnabled;
  const [selectedKpkMode, setSelectedKpkMode] = useState(false);
  const [selectedFpbMode, setSelectedFpbMode] = useState(false);
  const [isThreeReady, setIsThreeReady] = useState(false);
  const [hasShownThreeReadyToast, setHasShownThreeReadyToast] = useState(false);
  const [showStartOverlay, setShowStartOverlay] = useState(false);
  const [showFinishOverlay, setShowFinishOverlay] = useState(false);
  const [isShareStarting, setIsShareStarting] = useState(false);
  const backsoundRef = useRef<HTMLAudioElement | null>(null);
  const clickSoundRef = useRef<HTMLAudioElement | null>(null);
  const distributionSoundRef = useRef<HTMLAudioElement | null>(null);
  const correctSoundRef = useRef<HTMLAudioElement | null>(null);
  const startSoundRef = useRef<HTMLAudioElement | null>(null);
  const magicSoundRef = useRef<HTMLAudioElement | null>(null);
  const invalidSoundRef = useRef<HTMLAudioElement | null>(null);
  const finishVoiceRef = useRef<HTMLAudioElement | null>(null);
  const lastDistributionTickRef = useRef(0);
  const lastCorrectTickRef = useRef(0);
  const lastInvalidTickRef = useRef(0);
  const lastInvalidAtRef = useRef(0);
  const pendingClickTimeoutRef = useRef<number | null>(null);
  const hasPlayedFinishVoiceRef = useRef(false);
  const hasMarkedShareFinishRef = useRef(false);
  const hasAutoStartedPemfaktoranRef = useRef(false);
  const hasTriggeredShareEntryWaveRef = useRef(false);
  const lastDistributionAnimationTickRef = useRef(0);
  const lastInvalidAnimationTickRef = useRef(0);
  const hasTriggeredWinDanceRef = useRef(false);
  const pendingWaveOnReadyRef = useRef(is3dEnabled);
  const prevIs3dEnabledRef = useRef(is3dEnabled);
  const [assistantAnimationTicks, setAssistantAnimationTicks] = useState<AssistantAnimationTicks>({
    waving: 0,
    clap: 0,
    headShake: 0,
    dance1: 0,
  });
  const labelNumbers = game.numberInputs.map((value, index) => {
    const parsed = Number.parseInt(value, 10);
    return Number.isInteger(parsed) ? parsed : index + 1;
  });
  const previewNumbers = game.numberInputs
    .map((value) => Number.parseInt(value, 10))
    .filter((value) => Number.isInteger(value) && value > 0);
  const shouldAskFpb = isShareMode ? (isPemfaktoran ? false : selectedFpbMode) : isFpbModeEnabled;
  const shouldAskKpk = isShareMode ? (isPemfaktoran ? false : selectedKpkMode) : isKpkModeEnabled;
  const fpbCompleted = !shouldAskFpb || game.showExplanation;
  const kpkCompleted = !shouldAskKpk || game.showKpkExplanation;
  const isGameWon = isPemfaktoran ? game.isFinished : (game.isFinished && fpbCompleted && kpkCompleted);
  const isShareCompleted =
    isShareMode &&
    isGameWon;

  const triggerAssistantAnimation = useCallback((animation: AssistantAnimationKey) => {
    setAssistantAnimationTicks((prev) => ({
      ...prev,
      [animation]: prev[animation] + 1,
    }));
  }, []);

  useEffect(() => {
    if (!game.isFinished) {
      hasPlayedFinishVoiceRef.current = false;
      return;
    }

    if (hasPlayedFinishVoiceRef.current) return;
    hasPlayedFinishVoiceRef.current = true;

    if (isPemfaktoran) {
      if (game.isSoundEffectEnabled && correctSoundRef.current) {
        correctSoundRef.current.currentTime = 0;
        void correctSoundRef.current.play().catch(() => {});
      }
      return;
    }

    if (game.isSoundEffectEnabled) {
      const voiceAudio = finishVoiceRef.current;
      if (voiceAudio) {
        voiceAudio.currentTime = 0;
        void voiceAudio.play().catch(() => {
          // Browser dapat memblokir autoplay sebelum interaksi user.
        });
      }
    }
  }, [game.isFinished, game.isSoundEffectEnabled, isPemfaktoran]);

  useEffect(() => {
    if (!game.isFinished) {
      setShowFinishOverlay(false);
      return;
    }

    if (isPemfaktoran) {
      return;
    }

    setShowFinishOverlay(true);
    const timeout = window.setTimeout(() => {
      setShowFinishOverlay(false);
    }, 2000);

    return () => window.clearTimeout(timeout);
  }, [game.isFinished, isPemfaktoran]);

  useEffect(() => {
    const audio = backsoundRef.current;
    if (!audio) return;

    if (!game.isBacksoundEnabled) {
      audio.pause();
      return;
    }

    let detachInteractionListeners: (() => void) | null = null;

    const tryPlayBacksound = () => {
      void audio.play().then(
        () => {
          detachInteractionListeners?.();
          detachInteractionListeners = null;
        },
        () => {
          // Browser memblokir autoplay sebelum interaksi user.
        },
      );
    };

    const handleUserInteraction = () => {
      tryPlayBacksound();
    };

    detachInteractionListeners = () => {
      window.removeEventListener("pointerdown", handleUserInteraction, true);
      window.removeEventListener("keydown", handleUserInteraction, true);
    };

    window.addEventListener("pointerdown", handleUserInteraction, true);
    window.addEventListener("keydown", handleUserInteraction, true);
    tryPlayBacksound();

    return () => {
      detachInteractionListeners?.();
    };
  }, [game.isBacksoundEnabled]);

  useEffect(() => {
    if (!game.isSoundEffectEnabled) {
      lastDistributionTickRef.current = game.distributionTick;
      return;
    }

    if (game.distributionTick <= lastDistributionTickRef.current) return;
    lastDistributionTickRef.current = game.distributionTick;

    const audio = distributionSoundRef.current;
    if (!audio) return;

    audio.currentTime = 0;
    void audio.play().catch(() => {
      // Browser dapat memblokir autoplay sebelum interaksi user.
    });
  }, [game.distributionTick, game.isSoundEffectEnabled]);

  useEffect(() => {
    if (!game.isSoundEffectEnabled) {
      lastCorrectTickRef.current = game.correctTick;
      return;
    }

    if (game.correctTick <= lastCorrectTickRef.current) return;
    lastCorrectTickRef.current = game.correctTick;

    const audio = correctSoundRef.current;
    if (!audio) return;

    audio.currentTime = 0;
    void audio.play().catch(() => {
      // Browser dapat memblokir autoplay sebelum interaksi user.
    });
  }, [game.correctTick, game.isSoundEffectEnabled]);

  useEffect(() => {
    if (!game.isSoundEffectEnabled) {
      lastInvalidTickRef.current = game.invalidTick;
      return;
    }

    if (game.invalidTick <= lastInvalidTickRef.current) return;
    lastInvalidTickRef.current = game.invalidTick;

    const audio = invalidSoundRef.current;
    if (!audio) return;

    audio.currentTime = 0;
    void audio.play().catch(() => {
      // Browser dapat memblokir autoplay sebelum interaksi user.
    });

    lastInvalidAtRef.current = performance.now();
    if (pendingClickTimeoutRef.current !== null) {
      window.clearTimeout(pendingClickTimeoutRef.current);
      pendingClickTimeoutRef.current = null;
    }
  }, [game.invalidTick, game.isSoundEffectEnabled]);

  useEffect(() => {
    if (game.distributionTick <= lastDistributionAnimationTickRef.current) return;
    lastDistributionAnimationTickRef.current = game.distributionTick;
    triggerAssistantAnimation("clap");
  }, [game.distributionTick, triggerAssistantAnimation]);

  useEffect(() => {
    if (game.invalidTick <= lastInvalidAnimationTickRef.current) return;
    lastInvalidAnimationTickRef.current = game.invalidTick;
    triggerAssistantAnimation("headShake");
  }, [game.invalidTick, triggerAssistantAnimation]);

  useEffect(() => {
    if (!isGameWon) {
      hasTriggeredWinDanceRef.current = false;
      return;
    }

    if (hasTriggeredWinDanceRef.current) return;
    hasTriggeredWinDanceRef.current = true;
    triggerAssistantAnimation("dance1");
  }, [isGameWon, triggerAssistantAnimation]);

  useEffect(() => {
    const was3dEnabled = prevIs3dEnabledRef.current;
    if (!was3dEnabled && is3dEnabled) {
      pendingWaveOnReadyRef.current = true;
    }

    prevIs3dEnabledRef.current = is3dEnabled;
  }, [is3dEnabled]);

  useEffect(() => {
    hasTriggeredShareEntryWaveRef.current = false;
  }, [shareConfig?.questionUuid]);

  useEffect(() => {
    const handleButtonClick = (event: MouseEvent) => {
      if (!game.isSoundEffectEnabled) return;

      const target = event.target as HTMLElement | null;
      if (!target) return;
      if (target.closest('[data-sfx="none"]')) return;
      if (!target.closest("button") && !target.closest('input[type="checkbox"]')) {
        return;
      }

      const clickAt = performance.now();
      if (pendingClickTimeoutRef.current !== null) {
        window.clearTimeout(pendingClickTimeoutRef.current);
      }

      pendingClickTimeoutRef.current = window.setTimeout(() => {
        pendingClickTimeoutRef.current = null;
        if (!game.isSoundEffectEnabled) return;
        if (lastInvalidAtRef.current > clickAt) return;

        const audio = clickSoundRef.current;
        if (!audio) return;

        audio.currentTime = 0;
        void audio.play().catch(() => {
          // Browser dapat memblokir autoplay sebelum interaksi user.
        });
      }, 60);
    };

    document.addEventListener("click", handleButtonClick, true);
    return () => {
      document.removeEventListener("click", handleButtonClick, true);
      if (pendingClickTimeoutRef.current !== null) {
        window.clearTimeout(pendingClickTimeoutRef.current);
        pendingClickTimeoutRef.current = null;
      }
    };
  }, [game.isSoundEffectEnabled]);

  useEffect(() => {
    if (!isShareCompleted || !shareConfig) return;
    if (hasMarkedShareFinishRef.current) return;
    hasMarkedShareFinishRef.current = true;

    const markFinished = async () => {
      try {
        const response = await fetch(`/api/share/${shareConfig.questionUuid}/participant`, {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            action: "finish",
            participantId: shareConfig.participantId,
          }),
        });

        if (!response.ok) {
          const payload = (await response.json()) as { error?: string };
          toast.error(payload.error ?? "Gagal menandai peserta selesai.");
          return;
        }

        toast.success("Selamat! Kamu sudah menyelesaikan soal.");
      } catch {
        toast.error("Terjadi kendala jaringan saat menyimpan status selesai.");
      }
    };

    void markFinished();
  }, [isShareCompleted, shareConfig]);

  useEffect(() => {
    if (!isShareMode || !shareConfig || !isPemfaktoran) return;
    const num = shareConfig.findNumbers?.[0];
    if (!num || num <= 1) return;
    if (hasAutoStartedPemfaktoranRef.current) return;
    hasAutoStartedPemfaktoranRef.current = true;

    const autoStart = async () => {
      try {
        await fetch(`/api/share/${shareConfig.questionUuid}/participant`, {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            action: "start",
            participantId: shareConfig.participantId,
            numbers: [num],
            kpkMode: false,
            fpbMode: false,
          }),
        });
      } catch {
        // Abaikan jika network error / session sudah start sebelumnya
      }

      const started = game.startDistribution([num]);
      if (!started) return;

      triggerAssistantAnimation("clap");

      if (game.isSoundEffectEnabled) {
        if (startSoundRef.current) {
          startSoundRef.current.currentTime = 0;
          void startSoundRef.current.play().catch(() => {});
        }
        if (magicSoundRef.current) {
          magicSoundRef.current.currentTime = 0;
          void magicSoundRef.current.play().catch(() => {});
        }
      }

      setShowStartOverlay(true);
      window.setTimeout(() => {
        setShowStartOverlay(false);
      }, 2000);
    };

    void autoStart();
  }, [isPemfaktoran, isShareMode, shareConfig, game, triggerAssistantAnimation]);

  useEffect(() => {
    if (!is3dEnabled) {
      setIsThreeReady(false);
      setHasShownThreeReadyToast(false);
      toast.dismiss("jafika-3d-loading");
      return;
    }

    if (!isThreeReady) {
      toast.loading("3D sedang disiapkan...", { id: "jafika-3d-loading" });
    }
  }, [is3dEnabled, isThreeReady]);

  useEffect(() => {
    if (!is3dEnabled || !isThreeReady) return;

    toast.dismiss("jafika-3d-loading");
    if (hasShownThreeReadyToast) return;

    toast.success("3D siap ditampilkan.");
    setHasShownThreeReadyToast(true);
  }, [is3dEnabled, isThreeReady, hasShownThreeReadyToast]);

  const handleStartDistribution = async () => {
    if (isShareMode && shareConfig) {
      const parsedNumbers = game.numberInputs.map((value) => Number.parseInt(value, 10));

      if (isPemfaktoran) {
        const isValid =
          parsedNumbers.length === 1 &&
          Number.isInteger(parsedNumbers[0]) &&
          parsedNumbers[0] > 1;

        if (!isValid) {
          toast.error("Masukkan 1 bilangan valid (lebih dari 1) sebelum mulai.");
          return;
        }

        setIsShareStarting(true);
        try {
          const response = await fetch(`/api/share/${shareConfig.questionUuid}/participant`, {
            method: "PATCH",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              action: "start",
              participantId: shareConfig.participantId,
              numbers: parsedNumbers,
              kpkMode: false,
              fpbMode: false,
            }),
          });

          if (!response.ok) {
            const payload = (await response.json()) as { error?: string };
            if (response.status === 404) {
              window.localStorage.removeItem(shareConfig.sessionStorageKey);
              window.location.reload();
              return;
            }
            toast.error(payload.error ?? "Belum bisa memulai sesi.");
            return;
          }
        } catch {
          toast.error("Terjadi kendala jaringan saat memulai sesi.");
          return;
        } finally {
          setIsShareStarting(false);
        }
      } else {
        const isValid =
          parsedNumbers.length >= 2 &&
          parsedNumbers.every((value) => Number.isInteger(value) && value > 0);

        if (!selectedKpkMode && !selectedFpbMode) {
          toast.error("Pilih minimal satu mode (KPK atau FPB) sebelum mulai.");
          return;
        }

        if (!isValid) {
          toast.error("Isi semua bilangan dengan benar dulu sebelum mulai.");
          return;
        }

        setIsShareStarting(true);
        try {
          const response = await fetch(`/api/share/${shareConfig.questionUuid}/participant`, {
            method: "PATCH",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              action: "start",
              participantId: shareConfig.participantId,
              numbers: parsedNumbers,
              kpkMode: selectedKpkMode,
              fpbMode: selectedFpbMode,
            }),
          });

          if (!response.ok) {
            const payload = (await response.json()) as { error?: string };
            if (response.status === 404) {
              window.localStorage.removeItem(shareConfig.sessionStorageKey);
              window.location.reload();
              return;
            }
            toast.error(payload.error ?? "Belum bisa memulai sesi.");
            return;
          }
        } catch {
          toast.error("Terjadi kendala jaringan saat memulai sesi.");
          return;
        } finally {
          setIsShareStarting(false);
        }
      }
    }

    const started = game.startDistribution();
    if (!started) return;
    if (isShareMode) {
      triggerAssistantAnimation("clap");
    }

    if (game.isSoundEffectEnabled) {
      const startAudio = startSoundRef.current;
      if (startAudio) {
        startAudio.currentTime = 0;
        void startAudio.play().catch(() => {
          // Browser dapat memblokir autoplay sebelum interaksi user.
        });
      }

      const magicAudio = magicSoundRef.current;
      if (magicAudio) {
        magicAudio.currentTime = 0;
        void magicAudio.play().catch(() => {
          // Browser dapat memblokir autoplay sebelum interaksi user.
        });
      }
    }

    setShowStartOverlay(true);
    window.setTimeout(() => {
      setShowStartOverlay(false);
    }, 2000);
  };

  const handleResetShareSession = () => {
    if (!isShareMode || !shareConfig) return;
    window.localStorage.removeItem(shareConfig.sessionStorageKey);
    toast.dismiss("jafika-3d-loading");
    toast.success("Sesi direset. Silakan masukkan nama peserta.");
    if (shareConfig.onResetSession) {
      shareConfig.onResetSession();
      return;
    }
    window.location.reload();
  };

  return (
    <main className="flex min-h-screen flex-col items-center bg-gray-100 dark:bg-[#121212]">
      <audio ref={backsoundRef} src="/audio/backsound.mp3" loop preload="none" hidden />
      <audio ref={clickSoundRef} src="/audio/soundEffect/click.mp3" preload="metadata" hidden />
      <audio
        ref={distributionSoundRef}
        src="/audio/soundEffect/distribution.mp3"
        preload="none"
        hidden
      />
      <audio ref={correctSoundRef} src="/audio/soundEffect/correct.mp3" preload="none" hidden />
      <audio ref={startSoundRef} src="/audio/speech/ayo-mulai.mp3" preload="none" hidden />
      <audio ref={magicSoundRef} src="/audio/soundEffect/magic.mp3" preload="none" hidden />
      <audio ref={invalidSoundRef} src="/audio/soundEffect/invalid.mp3" preload="none" hidden />
      <audio ref={finishVoiceRef} src="/audio/speech/tentuin-jawaban.mp3" preload="none" hidden />

      {showStartOverlay && (
        <div className="fixed inset-0 z-9999999 flex items-center justify-center bg-black/50">
          <Image
            src="/img/ayo-mulai.png"
            alt="Ayo Mulai"
            width={1500}
            height={1500}
            className="ayo-mulai-zoom w-56 md:w-80"
          />
        </div>
      )}

      {showFinishOverlay && (
        <div className="fixed inset-0 z-9999999 flex items-center justify-center bg-black/50">
          <Image
            src="/img/tentuin-jawaban.png"
            alt="Tentuin Jawaban"
            width={1500}
            height={1500}
            className="division-overlay-text w-64 md:w-96"
          />
        </div>
      )}

      <Navbar
        onOpenSettings={() => game.setSettingsOpen(true)}
        hideAuthAction={isShareMode}
        showHomeButton={isShareMode}
      />

      {game.hasStartedDistribution && !showStartOverlay && (
        <NumberPreviewBar numbers={previewNumbers} />
      )}

      <div className="pointer-events-none fixed -bottom-10 md:-bottom-12 -left-12 md:left-auto md:-right-10 z-80 flex flex-col items-end gap-2 h-[40vh] md:h-[60vh]">
        {/* {!isShareMode && (
          <Button
            variant="secondary"
            data-sfx="none"
            className="rounded-full px-4 py-1 text-sm font-semibold pointer-events-auto"
            onClick={() => game.toggleAssistant3d(!game.isAssistant3dEnabled)}
          >
            {game.isAssistant3dEnabled ? "Sembunyikan 3D" : "Lihat 3D"}
          </Button>
        )} */}

        {is3dEnabled && (
          <div className="pointer-events-none h-[40vh] md:h-[60vh] aspect-3/4 max-h-140 min-h-70">
            <LazyJafikaThreeViewer
              onReady={() => {
                setIsThreeReady(true);
                let hasTriggeredWave = false;

                if (pendingWaveOnReadyRef.current) {
                  triggerAssistantAnimation("waving");
                  pendingWaveOnReadyRef.current = false;
                  hasTriggeredWave = true;
                }

                if (isShareMode && !hasTriggeredShareEntryWaveRef.current && !hasTriggeredWave) {
                  triggerAssistantAnimation("waving");
                }

                if (isShareMode) {
                  hasTriggeredShareEntryWaveRef.current = true;
                }
              }}
              animationTriggerTicks={assistantAnimationTicks}
            />
          </div>
        )}
      </div>

      <div className="flex w-full max-w-screen-2xl flex-col md:flex-row pb-80">
        <div
          className={`w-full px-3 md:px-6 ${game.hasStartedDistribution ? "mt-5 pt-5" : "mt-20"}`}
        >
          {isShareMode && shareConfig && (
            <>
              <div className="shadow-sm mb-2 bg-pink-500 py-2 px-6 w-fit rounded-full font-semibold text-white">
                Soal Sharing
              </div>
              <div className="rounded-4xl border border-gray-200 bg-white p-4 shadow-sm mb-5">
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div className="space-y-3">
                    <div className="relative aspect-video w-full overflow-hidden rounded-lg border border-gray-200 bg-gray-100">
                      {shareConfig.thumbnail ? (
                        <Image
                          src={shareConfig.thumbnail}
                          alt={shareConfig.title}
                          fill
                          className="object-cover"
                          sizes="(max-width: 768px) 100vw, 50vw"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center text-sm text-gray-500">
                          Belum ada thumbnail
                        </div>
                      )}
                    </div>
                    <MaterialDownload materialPath={shareConfig.material} />
                  </div>
                  <div>
                    {shareConfig.cp && (
                      <div className="mt-3">
                        <p className="font-semibold text-gray-900">Capaian Pembelajaran:</p>
                        <p className="text-gray-700 mt-0.5">{shareConfig.cp}</p>
                      </div>
                    )}
                    {Array.isArray(shareConfig.tp) && shareConfig.tp.length > 0 && (
                      <div className="mt-3">
                        <p className="font-semibold text-gray-900">Tujuan Pembelajaran:</p>
                        <ol className="list-decimal list-inside space-y-0.5 text-gray-700 mt-0.5">
                          {shareConfig.tp.map((item, index) => (
                            <li key={index}>{item}</li>
                          ))}
                        </ol>
                      </div>
                    )}
                    <div className="mt-3">
                      <h2 className="text-xl font-semibold text-gray-900">{shareConfig.title}</h2>
                      <p className="text-gray-700">{shareConfig.description}</p>
                    </div>
                    <p className="mt-3 text-gray-600">
                      Peserta: <span>{shareConfig.participantName}</span>
                    </p>
                  </div>
                </div>
              </div>
            </>
          )}
          
          {(!game.hasStartedDistribution || showStartOverlay) && !isPemfaktoran && (
            <div className="">
              <div className="shadow-sm mb-2 bg-pink-500 py-2 px-6 w-fit rounded-full font-semibold text-white">
                {
                  isShareMode && shareConfig
                    ? 'Mari pecahkan masalah tersebut'
                    : 'Masukkan bilangan dulu sebelum memulai yaa'
                }
              </div>
              <div className="bg-white border border-gray-200 shadow-sm px-4 py-6 rounded-4xl  dark:bg-black/40 dark:border-gray-800/50">
                {/* menentukan apakah kpk atau fpb */}
                {
                  isShareMode && shareConfig && !isPemfaktoran && (
                    <>
                      <div className="px-4 py-1 bg-pink-100 text-black rounded-full w-fit">
                        1. Tentuin jenis faktorisasinya dulu yaa
                      </div>
                      <small className="text-gray-500 ms-3">Tentukan jenisnya dulu yaa. Berdasarkan soal tersebut, yang harus ditentukan adalah KPK atau FPB?</small>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-2">
                        <FieldLabel>
                          <Field orientation="horizontal">
                            <Checkbox
                              id="kpk"
                              name="kpk"
                              checked={selectedKpkMode}
                              onCheckedChange={(checked) => setSelectedKpkMode(checked === true)}
                            />
                            <FieldContent>
                              <FieldTitle>KPK</FieldTitle>
                              <FieldDescription>
                                Kelipatan Persekutuan Terkecil.
                              </FieldDescription>
                            </FieldContent>
                          </Field>
                        </FieldLabel>
                        <FieldLabel>
                          <Field orientation="horizontal">
                            <Checkbox
                              id="fpb"
                              name="fpb"
                              checked={selectedFpbMode}
                              onCheckedChange={(checked) => setSelectedFpbMode(checked === true)}
                            />
                            <FieldContent>
                              <FieldTitle>FPB</FieldTitle>
                              <FieldDescription>
                                Faktor Persekutuan Terbesar.
                              </FieldDescription>
                            </FieldContent>
                          </Field>
                        </FieldLabel>
                      </div>

                      <div className="px-4 py-1 bg-pink-100 text-black rounded-full w-fit mt-10">
                        2. Lalu Tentuin bilangannya
                      </div>
                      <small className="text-gray-500 ms-3">Ada berapa bilangan yang akan digunakan? Yuk, masukkan bilangannya!</small>
                    </>
                  )
                }
                
                {!isPemfaktoran && (
                  <div className="flex justify-end gap-3">
                    <Button variant="secondary" onClick={game.addNumberInput}>
                      Tambah Bilangan
                    </Button>
                    <Button variant="secondary" onClick={game.removeNumberInput}>
                      Hapus Bilangan
                    </Button>
                  </div>
                )}
                <NumberInputList
                  values={game.numberInputs}
                  locked={game.isNumbersLocked}
                  onChange={game.setInputValue}
                />
                <div className="mt-5">
                  <Button
                    variant="secondary"
                    data-sfx="none"
                    className="w-full justify-center rounded-full py-2 text-xl font-bold"
                    onClick={handleStartDistribution}
                    disabled={isShareStarting}
                  >
                    {isShareStarting ? "Memvalidasi..." : "Mulai"}
                  </Button>
                </div>
              </div>
            </div>
          )}

          <div id="angka-pembagi">
            {game.steps.map((step) => (
              <DivisionStepCard
                key={step.step}
                step={step}
                imageUrl={game.selectedImageUrl}
                totalNumbers={game.numberInputs.length}
                labelNumbers={labelNumbers}
              />
            ))}

            {game.hasStartedDistribution && !showStartOverlay && !game.isFinished && (
              <div
                id={`angka-pembagi-${game.steps.length + 1}`}
                className="mb-2 rounded-4xl bg-white border border-gray-200 shadow-sm p-4 dark:bg-pink-500/70"
              >
                <small className="text-gray-800 dark:text-white">{game.steps.length + 1}.</small>
                <div className="flex justify-center">
                  <div className="mb-2">
                    <label
                      htmlFor={`angka_pembagi_${game.steps.length + 1}`}
                      className="ms-3 mb-1 dark:text-white"
                    >
                      Masukkan angka pembagi
                    </label>
                    <input
                      id={`angka_pembagi_${game.steps.length + 1}`}
                      type="number"
                      min={2}
                      value={game.currentDividerInput}
                      onChange={(event) => {
                        const value = event.target.value;
                        game.setCurrentDividerInput(value);
                        if (value.trim() !== "") {
                          game.submitDivider(value);
                        }
                      }}
                      className="rounded-full border-3 border-pink-500 bg-gray-50 px-4 py-2 focus:outline-pink-500 dark:text-white dark:bg-black w-full focus:shadow-lg shadow-pink-500/50 outline-none"
                      placeholder={game.steps.length === 0 ? "contoh: 2" : "contoh: 3"}
                    />
                  </div>
                </div>
              </div>
            )}
          </div>

          {game.isFinished && shouldAskFpb && (
            <FactorSelectionCard
              id="hasil-fpb"
              variant="FPB"
              promptTitle="Hitung FPB"
              factorOptions={game.factorOptions}
              selectedFactors={game.selectedFactors}
              onToggle={game.toggleFactor}
              onCheck={game.checkAnswer}
              explanationVisible={game.showExplanation}
              explanationNumbers={game.originalNumbers}
              explanationResultValue={game.expectedAnswer.product}
              explanationFaktorList={game.expectedAnswer.faktorList}
              explanationLabel="FPB"
            />
          )}

          {game.isFinished && shouldAskKpk && (!shouldAskFpb || game.showExplanation) && (
            <FactorSelectionCard
              id="hasil-kpk"
              variant="KPK"
              promptTitle={
                shouldAskFpb
                  ? "Hitung KPK"
                  : "Hitung KPK"
              }
              factorOptions={game.factorOptions}
              selectedFactors={game.selectedKpkFactors}
              onToggle={game.toggleKpkFactor}
              onCheck={game.checkKpkAnswer}
              explanationVisible={game.showKpkExplanation}
              explanationNumbers={game.originalNumbers}
              explanationResultValue={game.expectedKpkAnswer.product}
              explanationFaktorList={game.expectedKpkAnswer.faktorList}
              explanationLabel="KPK"
            />
          )}

          {isPemfaktoran && game.isFinished && (
            <div className="mb-10 mt-3 bg-pink-100 px-4 py-5 rounded-3xl border border-pink-200 dark:bg-pink-950/30 dark:border-pink-800">
              <div className="mb-3 rounded-full border border-yellow-500 bg-yellow-100 dark:bg-yellow-300/20 dark:text-white py-1.5 px-4 w-fit font-bold text-sm">
                Hasil Faktorisasi Prima
              </div>
              <div className="text-gray-800 dark:text-white">
                Faktorisasi prima dari <b>{game.originalNumbers[0]}</b> adalah:
                <div className="mt-3 rounded-2xl border-2 border-green-500 bg-white p-4 text-center text-xl font-bold dark:bg-black dark:text-white">
                  {game.factorOptions[0]?.map((factor, index) => (
                    <span key={`${factor.prime}-${factor.exp}`}>
                      {factor.prime}
                      {factor.exp > 1 && <sup>{factor.exp}</sup>}
                      {index < (game.factorOptions[0]?.length ?? 0) - 1 ? " x " : ""}
                    </span>
                  ))}{" "}
                  = {game.originalNumbers[0]}
                </div>
              </div>
            </div>
          )}

          {isGameWon && (
            <div className="mt-5 space-y-4">
              <div className="bg-green-100 text-green-900 font-medium text-lg py-2 text-center border border-green-300 rounded-xl">
                Selamat, Kamu telah berhasil menyelesaikan soal ini!
              </div>
              {isShareMode && shareConfig && (
                <Button
                  variant="secondary"
                  className="w-full justify-center rounded-full py-2 text-xl font-bold"
                  onClick={handleResetShareSession}
                >
                  Mulai dari awal
                </Button>
              )}
            </div>
          )}
        </div>
      </div>

      <SettingsDrawer
        open={game.settingsOpen}
        onClose={() => game.setSettingsOpen(false)}
        onReset={game.resetGame}
        onOpenObjectModal={() => {
          game.setSettingsOpen(false);
          game.setObjectModalOpen(true);
        }}
        soundEffectEnabled={game.isSoundEffectEnabled}
        onToggleSoundEffect={game.toggleSoundEffect}
        backsoundEnabled={game.isBacksoundEnabled}
        onToggleBacksound={game.toggleBacksound}
        showAiAssistant={showAiAssistantSetting}
        assistant3dEnabled={is3dEnabled}
        onToggleAssistant3d={game.toggleAssistant3d}
      />

      <ObjectPickerModal
        open={game.objectModalOpen}
        options={OBJECT_OPTIONS}
        selectedObject={game.selectedObjectName}
        onSelect={(name) => game.setSelectedObjectName(name)}
        onClose={() => game.setObjectModalOpen(false)}
      />

    </main>
  );
}
