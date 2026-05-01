import { useRef, useEffect, useState, useCallback } from 'react';
import { X, MapPin, ZoomIn, ZoomOut, Move } from 'lucide-react';
import type { Booth, HallBBox } from '@/types/booth';

interface MapOverlayProps {
  booth: Booth;
  phase: string;
  hallBboxes: Record<string, HallBBox>;
  mapSize: { width: number; height: number };
  onClose: () => void;
}

export default function MapOverlay({
  booth,
  phase,
  hallBboxes,
  mapSize,
  onClose,
}: MapOverlayProps) {
  const viewportRef = useRef<HTMLDivElement>(null);

  // Transform state: x, y offset and scale
  const [transform, setTransform] = useState({ x: 0, y: 0, scale: 1 });
  const [viewportSize, setViewportSize] = useState({ w: 0, h: 0 });

  // Touch gesture state
  const touchState = useRef<{
    lastDist: number;
    lastCenter: { x: number; y: number };
    panning: boolean;
  } | null>(null);

  // Initialize viewport size and default transform
  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;

    const updateSize = () => {
      const rect = el.getBoundingClientRect();
      setViewportSize({ w: rect.width, h: rect.height });

      // Compute initial transform focused on hall
      const hall = hallBboxes[booth.hall];
      if (!hall || rect.width === 0) return;

      const hallCx = (hall.minX + hall.maxX) / 2;
      const hallCy = (hall.minY + hall.maxY) / 2;
      const hallW = hall.width;
      const hallH = hall.height;

      const scaleX = (rect.width / hallW) * 0.85;
      const scaleY = (rect.height / hallH) * 0.85;
      const scale = Math.min(scaleX, scaleY);

      const x = rect.width / 2 - hallCx * scale;
      const y = rect.height / 2 - hallCy * scale;

      setTransform({ x, y, scale });
    };

    updateSize();
    const obs = new ResizeObserver(updateSize);
    obs.observe(el);
    return () => obs.disconnect();
  }, [booth.hall, hallBboxes]);

  // Clamp transform to keep map somewhat visible
  const clampTransform = useCallback(
    (t: { x: number; y: number; scale: number }) => {
      const maxScale = 8;
      const minScale = 0.2;
      const s = Math.max(minScale, Math.min(maxScale, t.scale));

      // Allow some overscroll
      const maxX = viewportSize.w * 0.5;
      const minX = -(mapSize.width * s) + viewportSize.w * 0.5;
      const maxY = viewportSize.h * 0.5;
      const minY = -(mapSize.height * s) + viewportSize.h * 0.5;

      return {
        x: Math.max(minX, Math.min(maxX, t.x)),
        y: Math.max(minY, Math.min(maxY, t.y)),
        scale: s,
      };
    },
    [viewportSize, mapSize]
  );

  // Touch helpers
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const getTouchesCenter = (touches: any) => {
    if (touches.length === 1) {
      return { x: touches[0].clientX, y: touches[0].clientY };
    }
    return {
      x: (touches[0].clientX + touches[1].clientX) / 2,
      y: (touches[0].clientY + touches[1].clientY) / 2,
    };
  };

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const getTouchesDistance = (touches: any) => {
    if (touches.length < 2) return 0;
    const dx = touches[0].clientX - touches[1].clientX;
    const dy = touches[0].clientY - touches[1].clientY;
    return Math.sqrt(dx * dx + dy * dy);
  };

  const onTouchStart = useCallback(
    (e: React.TouchEvent) => {
      if (e.touches.length === 1) {
        // Single finger pan start
        const center = getTouchesCenter(e.touches);
        touchState.current = {
          lastDist: 0,
          lastCenter: center,
          panning: true,
        };
      } else if (e.touches.length === 2) {
        // Two finger pinch start
        const dist = getTouchesDistance(e.touches);
        const center = getTouchesCenter(e.touches);
        touchState.current = {
          lastDist: dist,
          lastCenter: center,
          panning: false,
        };
      }
    },
    []
  );

  const onTouchMove = useCallback(
    (e: React.TouchEvent) => {
      if (!touchState.current) return;
      e.preventDefault();

      const state = touchState.current;
      const center = getTouchesCenter(e.touches);

      if (e.touches.length === 2 && state.lastDist > 0) {
        // Pinch zoom
        const dist = getTouchesDistance(e.touches);
        const scaleFactor = dist / state.lastDist;

        // Zoom around center point
        const newScale = transform.scale * scaleFactor;
        const dx = center.x - state.lastCenter.x;
        const dy = center.y - state.lastCenter.y;

        setTransform((prev) =>
          clampTransform({
            x: prev.x + dx - (center.x - prev.x) * (scaleFactor - 1),
            y: prev.y + dy - (center.y - prev.y) * (scaleFactor - 1),
            scale: newScale,
          })
        );

        state.lastDist = dist;
        state.lastCenter = center;
      } else if (e.touches.length === 1 && state.panning) {
        // Pan
        const dx = center.x - state.lastCenter.x;
        const dy = center.y - state.lastCenter.y;

        setTransform((prev) =>
          clampTransform({
            x: prev.x + dx,
            y: prev.y + dy,
            scale: prev.scale,
          })
        );

        state.lastCenter = center;
      }
    },
    [transform.scale, clampTransform]
  );

  const onTouchEnd = useCallback(() => {
    touchState.current = null;
  }, []);

  // Wheel zoom (desktop)
  const onWheel = useCallback(
    (e: React.WheelEvent) => {
      e.preventDefault();
      const factor = e.deltaY > 0 ? 0.9 : 1.1;
      const rect = viewportRef.current?.getBoundingClientRect();
      if (!rect) return;

      const cx = e.clientX - rect.left;
      const cy = e.clientY - rect.top;

      setTransform((prev) =>
        clampTransform({
          x: prev.x - (cx - prev.x) * (factor - 1),
          y: prev.y - (cy - prev.y) * (factor - 1),
          scale: prev.scale * factor,
        })
      );
    },
    [clampTransform]
  );

  // Zoom buttons centered on booth marker
  const markerX = booth.px + booth.pw / 2;
  const markerY = booth.py + booth.ph / 2;

  const zoomIn = () =>
    setTransform((prev) => {
      const newScale = Math.min(8, prev.scale * 1.3);
      // Keep marker at same screen position
      const newX = (prev.x + markerX * prev.scale) - markerX * newScale;
      const newY = (prev.y + markerY * prev.scale) - markerY * newScale;
      return clampTransform({ x: newX, y: newY, scale: newScale });
    });

  const zoomOut = () =>
    setTransform((prev) => {
      const newScale = Math.max(0.2, prev.scale / 1.3);
      const newX = (prev.x + markerX * prev.scale) - markerX * newScale;
      const newY = (prev.y + markerY * prev.scale) - markerY * newScale;
      return clampTransform({ x: newX, y: newY, scale: newScale });
    });

  // Marker position
  const markerStyle: React.CSSProperties = {
    left: booth.px + booth.pw / 2,
    top: booth.py + booth.ph / 2,
    transform: `translate(-50%, -50%) scale(${1 / transform.scale})`,
  };

  const mapUrl = phase === 'A' ? '/map_phaseA.jpg' : '/map_phaseB.jpg';

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-black/80" onClick={onClose}>
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 bg-gray-900 text-white shrink-0">
        <div className="flex items-center gap-2">
          <MapPin className="h-5 w-5 text-pink-400" />
          <h3 className="text-base font-semibold">
            {booth.id} · {booth.hall}
          </h3>
        </div>
        <div className="flex items-center gap-2">
          {/* Zoom controls */}
          <button
            onClick={(e) => { e.stopPropagation(); zoomIn(); }}
            className="rounded-full p-1.5 text-gray-400 hover:bg-gray-700 hover:text-white transition-colors"
          >
            <ZoomIn className="h-5 w-5" />
          </button>
          <button
            onClick={(e) => { e.stopPropagation(); zoomOut(); }}
            className="rounded-full p-1.5 text-gray-400 hover:bg-gray-700 hover:text-white transition-colors"
          >
            <ZoomOut className="h-5 w-5" />
          </button>
          <button
            onClick={onClose}
            className="rounded-full p-1.5 text-gray-400 hover:bg-gray-700 hover:text-white transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      </div>

      {/* Map Viewport */}
      <div
        ref={viewportRef}
        className="flex-1 relative overflow-hidden touch-none select-none"
        onClick={(e) => e.stopPropagation()}
        onTouchStart={onTouchStart}
        onTouchMove={onTouchMove}
        onTouchEnd={onTouchEnd}
        onWheel={onWheel}
      >
        {viewportSize.w > 0 && (
          <div
            className="absolute top-0 left-0 origin-top-left"
            style={{
              width: mapSize.width,
              height: mapSize.height,
              transform: `translate(${transform.x}px, ${transform.y}px) scale(${transform.scale})`,
            }}
          >
            {/* Map Image */}
            <img
              src={mapUrl}
              alt="场馆地图"
              className="block w-full h-full"
              draggable={false}
            />

            {/* Booth marker */}
            <div className="absolute z-10" style={markerStyle}>
              <div className="relative">
                <div className="w-3 h-3 bg-pink-500 rounded-full animate-ping opacity-40 absolute" />
                <div className="w-3 h-3 bg-pink-500/70 rounded-full border border-white/80 shadow-sm relative" />
                <div className="absolute -bottom-4 left-1/2 -translate-x-1/2 whitespace-nowrap bg-black/60 text-white text-[9px] px-1 py-0.5 rounded">
                  {booth.id}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Hint overlay */}
        <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-1.5 bg-black/50 text-white text-[10px] px-2 py-1 rounded-full pointer-events-none">
          <Move className="h-3 w-3" />
          双指缩放 · 拖动平移
        </div>
      </div>
    </div>
  );
}
