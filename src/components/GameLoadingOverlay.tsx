import { useEffect, useState } from 'react';
import { EventBus } from '../game/EventBus';

export default function GameLoadingOverlay() {
  const [progress, setProgress] = useState<number>(0);
  const [isCompleted, setIsCompleted] = useState<boolean>(false);
  const [isFadingOut, setIsFadingOut] = useState<boolean>(false);
  const [isMounted, setIsMounted] = useState<boolean>(true);

  useEffect(() => {
    const handleProgress = (value: number) => {
      const pct = Math.round(value * 100);
      setProgress(pct);
      
      if (pct >= 100) {
        setIsCompleted(true);
      }
    };

    const handleComplete = () => {
      setIsCompleted(true);
      setProgress(100);

      // Pequeña pausa premium para mostrar el 100% y luego iniciar el desvanecimiento
      const fadeTimeout = setTimeout(() => {
        setIsFadingOut(true);
      }, 450);

      // Desmontar el componente completamente cuando acabe la transición CSS (500ms)
      const unmountTimeout = setTimeout(() => {
        setIsMounted(false);
      }, 950);

      return () => {
        clearTimeout(fadeTimeout);
        clearTimeout(unmountTimeout);
      };
    };

    EventBus.on('preload-progress', handleProgress);
    EventBus.on('preload-complete', handleComplete);

    return () => {
      EventBus.off('preload-progress', handleProgress);
      EventBus.off('preload-complete', handleComplete);
    };
  }, []);

  if (!isMounted) return null;

  // Obtener mensaje dinámico e inmersivo según el porcentaje de carga
  const getLoadingMessage = () => {
    if (progress < 25) return 'Invocando a Ágata...';
    if (progress < 50) return 'Abriendo los portales prohibidos...';
    if (progress < 75) return 'Desenterrando las lápidas de marcas...';
    if (progress < 100) return 'Purificando el Museo de los Horrores...';
    return 'Listo para investigar... 💀';
  };

  return (
    <div 
      className={`fi-loading-overlay ${isFadingOut ? 'fi-loading-overlay--hidden' : ''}`}
      style={{ '--progress-value': `${progress}%` } as React.CSSProperties}
    >
      <div className="fi-loading-box">
        {/* Calavera gótica estilizada */}
        <div className="fi-loading-icon">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
            <path d="M12 2C8.13 2 5 5.13 5 9c0 2.38 1 4.54 2.62 6.07L9 19v2c0 .55.45 1 1 1h4c.55 0 1-.45 1-1v-2l1.38-3.93C18 13.54 19 11.38 19 9c0-3.87-3.13-7-7-7z" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M9 21h6" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M10 14h4" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="9" cy="9" r="1.5" fill="currentColor" />
            <circle cx="15" cy="9" r="1.5" fill="currentColor" />
          </svg>
        </div>

        <h3 className="fi-loading-title">Cargando Investigación</h3>
        
        {/* Contenedor de la barra de progreso */}
        <div className="fi-loading-bar-container">
          <div className="fi-loading-bar-fill" />
        </div>

        {/* Textos de estado y porcentaje */}
        <div className="fi-loading-status">
          <span className="fi-loading-message">{getLoadingMessage()}</span>
          <span className="fi-loading-percent">{progress}%</span>
        </div>
      </div>
    </div>
  );
}
