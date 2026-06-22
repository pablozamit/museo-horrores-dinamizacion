import { useState, useEffect, useRef } from 'react';
import PhaserGame, { type IRefPhaserGame } from './components/PhaserGame';
import MissionIntro from './components/MissionIntro';
import FinalScreen from './components/FinalScreen';
import AgataDialogueOverlay from './components/AgataDialogueOverlay';
import MobilePortalsOverlay from './components/MobilePortalsOverlay';
import GameLoadingOverlay from './components/GameLoadingOverlay';


import { EventBus } from './game/EventBus';
import { loadProgress, saveProgress, type GameProgress } from './game/utils/storage';
import { pillars } from './data/brandData';
import './index.css';

type AppPhase = 'mission' | 'hub' | 'pillar' | 'final';

export default function App() {
  const [progress, setProgress] = useState<GameProgress | null>(() => loadProgress());
  const [phase, setPhase] = useState<AppPhase>(() => {
    const stored = loadProgress();
    if (stored) {
      return stored.pillarsCompleted.length >= 4 ? 'final' : 'hub';
    }
    return 'mission';
  });
  const gameRef = useRef<IRefPhaserGame>({ game: null, scene: null });

  useEffect(() => {
    const onPortalEntered = (): void => {
      setPhase('pillar');
    };

    const onPillarProgress = (data: { pillar: string; completed: number; total: number }): void => {
      const stored = loadProgress();
      if (stored) {
        const updated: GameProgress = {
          ...stored,
          currentPillar: data.pillar,
        };
        saveProgress(updated);
        setProgress(updated);
      } else {
        setProgress((prev) => {
          if (!prev) return prev;
          const updated: GameProgress = {
            ...prev,
            currentPillar: data.pillar,
          };
          saveProgress(updated);
          return updated;
        });
      }
    };

    const onFraseClaveCollected = (frase: string, brandId?: string): void => {
      // 1. Sincronizar inmediatamente en localStorage para evitar condiciones de carrera con Phaser
      const stored = loadProgress();
      if (stored) {
        const hasFrase = stored.frasesClave.includes(frase);
        
        let pillarId: string | null = null;
        if (brandId) {
          const foundPillar = pillars.find((p) => p.brands.some((b) => b.id === brandId));
          if (foundPillar) pillarId = foundPillar.id;
        }
        
        if (!pillarId) {
          const cleanString = (str: string) => str.replace(/[^a-zA-Z0-9]/g, '').toLowerCase();
          const cleanFrase = cleanString(frase);
          for (const pillar of pillars) {
            if (pillar.brands.some((b) => cleanString(b.result.fraseClave) === cleanFrase)) {
              pillarId = pillar.id;
              break;
            }
          }
        }
        
        const hasPillar = pillarId ? stored.pillarsCompleted.includes(pillarId) : true;
        
        if (!hasFrase || !hasPillar) {
          const nextFrases = hasFrase ? stored.frasesClave : [...stored.frasesClave, frase];
          const nextPillars = (pillarId && !stored.pillarsCompleted.includes(pillarId))
            ? [...stored.pillarsCompleted, pillarId]
            : stored.pillarsCompleted;
            
          const updated: GameProgress = {
            ...stored,
            frasesClave: nextFrases,
            pillarsCompleted: nextPillars,
          };
          
          saveProgress(updated);
          setProgress(updated);
          return;
        }
      }
      
      // Fallback defensivo si no había stored
      setProgress((prev) => {
        if (!prev) return prev;
        
        const hasFrase = prev.frasesClave.includes(frase);
        
        let pillarId: string | null = null;
        if (brandId) {
          const foundPillar = pillars.find((p) => p.brands.some((b) => b.id === brandId));
          if (foundPillar) pillarId = foundPillar.id;
        }
        
        if (!pillarId) {
          const cleanString = (str: string) => str.replace(/[^a-zA-Z0-9]/g, '').toLowerCase();
          const cleanFrase = cleanString(frase);
          for (const pillar of pillars) {
            if (pillar.brands.some((b) => cleanString(b.result.fraseClave) === cleanFrase)) {
              pillarId = pillar.id;
              break;
            }
          }
        }
        
        const hasPillar = pillarId ? prev.pillarsCompleted.includes(pillarId) : true;
        
        if (hasFrase && hasPillar) return prev;
        
        const nextFrases = hasFrase ? prev.frasesClave : [...prev.frasesClave, frase];
        const nextPillars = (pillarId && !prev.pillarsCompleted.includes(pillarId))
          ? [...prev.pillarsCompleted, pillarId]
          : prev.pillarsCompleted;
          
        const updated: GameProgress = {
          ...prev,
          frasesClave: nextFrases,
          pillarsCompleted: nextPillars,
        };
        
        saveProgress(updated);
        return updated;
      });
    };

    const onDialogueFinished = (): void => {
      // Dialogue finished
    };

    const onSceneReady = (scene: Phaser.Scene): void => {
      const key = scene.scene.key;
      const stored = loadProgress();
      
      if (key === 'HubScene') {
        const hasAllCompleted = stored && stored.pillarsCompleted.length >= 4;
        if (hasAllCompleted) {
          setPhase('final');
        } else {
          setPhase('hub');
        }
        // Cuando volvemos al Hub, quitamos el pilar actual de la barra de forma sincrónica y limpia
        if (stored) {
          const updated = { ...stored, currentPillar: null };
          saveProgress(updated);
          setProgress(updated);
        }
      } else {
        if (stored) setProgress(stored);
        if (key === 'PillarScene') {
          setPhase('pillar');
        }
      }
    };

    EventBus.on('portal-entered', onPortalEntered);
    EventBus.on('pillar-progress-updated', onPillarProgress);
    EventBus.on('frase-clave-collected', onFraseClaveCollected);
    EventBus.on('dialogue-finished', onDialogueFinished);
    EventBus.on('current-scene-ready', onSceneReady);

    return () => {
      EventBus.off('portal-entered', onPortalEntered);
      EventBus.off('pillar-progress-updated', onPillarProgress);
      EventBus.off('frase-clave-collected', onFraseClaveCollected);
      EventBus.off('dialogue-finished', onDialogueFinished);
      EventBus.off('current-scene-ready', onSceneReady);
    };
  }, []);

  useEffect(() => {
    // Asegurar que el viewport móvil se resetea a la parte superior y no queda descuadrado por el teclado
    window.scrollTo(0, 0);

    // Barrido defensivo secuencial con retardos para sincronizar la restauración con la bajada del teclado virtual en iOS Safari
    const scrollTimers = [50, 150, 350].map((delay) =>
      setTimeout(() => {
        window.scrollTo(0, 0);
      }, delay)
    );

    if (phase === 'hub' || phase === 'pillar') {
      document.body.classList.add('fi-game-active');
      document.documentElement.classList.add('fi-game-active');
    } else {
      document.body.classList.remove('fi-game-active');
      document.documentElement.classList.remove('fi-game-active');
    }

    const sm = gameRef.current.scene?.scene;
    if (phase !== 'hub' || !sm) {
      return () => {
        scrollTimers.forEach(clearTimeout);
        document.body.classList.remove('fi-game-active');
        document.documentElement.classList.remove('fi-game-active');
      };
    }
    
    if (sm.isActive('PreloadScene')) return;
    if (sm.isActive('HubScene')) return;
    if (sm.isSleeping('HubScene')) {
      sm.wake('HubScene');
    } else {
      sm.start('HubScene');
    }

    return () => {
      scrollTimers.forEach(clearTimeout);
      document.body.classList.remove('fi-game-active');
      document.documentElement.classList.remove('fi-game-active');
    };
  }, [phase]);

  const handleMissionComplete = (newProgress: GameProgress): void => {
    setProgress(newProgress);
    setPhase('hub');
    window.scrollTo(0, 0);
    EventBus.emit('lead-capture-complete');
  };

  return (
    <div className="fi-app">
      {phase === 'mission' && <MissionIntro onComplete={handleMissionComplete} />}

      {(phase === 'hub' || phase === 'pillar') && (
        <div className="fi-game-stage">
          <PhaserGame ref={gameRef} />
          <GameLoadingOverlay />
          {/* CORREGIDO: El overlay ahora está dentro del stage y se renderiza en ambas fases */}
          <AgataDialogueOverlay />
          
          {/* CORREGIDO: Overlay responsivo activado solo en el Hub para evitar solapamientos en móvil */}
          {phase === 'hub' && (
            <MobilePortalsOverlay 
              pillarsCompleted={progress?.pillarsCompleted ?? []} 
              onPortalClick={(pillarId) => {
                EventBus.emit('mobile-portal-clicked', pillarId);
              }}
            />
          )}
        </div>
      )}

      {phase === 'final' && (
        <FinalScreen userName={progress?.name ?? ''} />
      )}
    </div>
  );
}
