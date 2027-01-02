'use client';

import { type MouseEvent, useEffect, useRef, useState } from 'react';
import type { Server } from '@/lib/types';
import type { RackHandle, RackItem } from '@/three/rack-scene';
import { Art, artForServer } from './art';
import { label } from './ui';

const LIGHTS: Record<string, RackItem['state']> = {
  HEALTHY: 'ok',
  WARNING: 'warn',
  CRITICAL: 'crit',
  OFFLINE: 'crit',
  MAINTENANCE: 'off',
};

interface FleetRackProps {
  servers: Server[];
  selectedId?: string;
  onSelect: (id: string) => void;
  // changes when new readings arrive: every unit blinks once
  stamp: number;
}

// One 3D unit per server, lit by its status. Without WebGL the units are shown as pictures.
export function FleetRack({ servers, selectedId, onSelect, stamp }: FleetRackProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const names = useRef(new Map<string, HTMLSpanElement>());
  const [scene, setScene] = useState<RackHandle>();
  const [hovered, setHovered] = useState<string>();

  useEffect(() => {
    let stop: (() => void) | undefined;
    let gone = false;

    async function start() {
      const [{ createRackScene }, { runScene }] = await Promise.all([
        import('@/three/rack-scene'),
        import('@/three/run-scene'),
      ]);
      if (gone || !canvas.current) return;
      const handle = createRackScene(canvas.current, (places) => {
        for (const [id, { x, y }] of places) {
          const name = names.current.get(id);
          if (name) name.style.transform = `translate(${x}px, ${y}px) translateX(-50%)`;
        }
      });
      stop = runScene(canvas.current, handle);
      setScene(handle);
    }

    start().catch(() => undefined);
    return () => {
      gone = true;
      stop?.();
    };
  }, []);

  useEffect(() => {
    const items = servers.map((server) => ({
      id: server.id,
      model: artForServer(server.name),
      state: LIGHTS[server.status],
    }));
    scene?.update(items, selectedId);
  }, [scene, servers, selectedId]);

  useEffect(() => scene?.beat(), [scene, stamp]);

  const serverAt = (event: MouseEvent) => {
    const box = event.currentTarget.getBoundingClientRect();
    return scene?.pick(event.clientX - box.left, event.clientY - box.top);
  };

  return (
    <div className="absolute inset-0">
      <canvas
        ref={canvas}
        role="img"
        aria-label={servers.map((server) => `${server.name} ${label(server.status)}`).join(', ')}
        className={`size-full ${hovered ? 'cursor-pointer' : ''}`}
        onClick={(event) => {
          const id = serverAt(event);
          if (id) onSelect(id);
        }}
        onMouseMove={(event) => setHovered(serverAt(event))}
        onMouseLeave={() => setHovered(undefined)}
      />
      {!scene && (
        <div aria-hidden className="absolute inset-0 flex flex-wrap content-center justify-center gap-4 p-6 opacity-60">
          {servers.slice(0, 12).map((server) => (
            <Art key={server.id} name={artForServer(server.name)} className="size-20" />
          ))}
        </div>
      )}
      {scene &&
        servers.map(({ id, name, status }) => (
          <span
            key={id}
            aria-hidden
            ref={(element) => {
              if (element) names.current.set(id, element);
              else names.current.delete(id);
            }}
            className={`pointer-events-none absolute top-0 left-0 px-2 py-0.5 text-xs font-semibold whitespace-nowrap ${
              id === selectedId ? 'bg-white text-canvas' : 'bg-canvas/80'
            } ${id === selectedId || id === hovered || status !== 'HEALTHY' ? '' : 'opacity-0'}`}
          >
            {name}
          </span>
        ))}
    </div>
  );
}
