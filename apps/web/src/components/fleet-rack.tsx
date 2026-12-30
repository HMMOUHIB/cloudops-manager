'use client';

import { useEffect, useRef, useState } from 'react';
import type { FleetServer } from './dashboard-parts';
import { Art, artForServer } from './art';
import { statusTone } from './ui/badge';
import { humanize } from '@/lib/format';
import type { RackHandle, RackItem } from '@/three/rack-scene';

const stateOf = (s: FleetServer): RackItem['state'] => {
  const tone = statusTone(s.status);
  return s.status === 'MAINTENANCE' ? 'off' : tone === 'crit' ? 'crit' : tone === 'warn' ? 'warn' : 'ok';
};

/**
 * The fleet as a 3D rack: each server is a unit lit by its status. Clicking a unit selects it; the server list below
 * offers the same choice to keyboard and screen-reader users. Without WebGL the units are shown as pictures.
 */
export function FleetRack({ servers, selectedId, onSelect, stamp }: { servers: FleetServer[]; selectedId?: string; onSelect: (id: string) => void; /** changes when new readings arrive */ stamp: number }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const labels = useRef(new Map<string, HTMLSpanElement>());
  const scene = useRef<RackHandle | null>(null);
  const latest = useRef({ servers, selectedId });
  const [ready, setReady] = useState(false);
  const [hovered, setHovered] = useState<string>();
  latest.current = { servers, selectedId };

  const items = () => latest.current.servers.map((s): RackItem => ({ id: s.serverId, model: artForServer(s.name), state: stateOf(s) }));

  useEffect(() => {
    let stop: (() => void) | undefined;
    let gone = false;
    Promise.all([import('@/three/rack-scene'), import('@/three/run-scene')])
      .then(([{ createRackScene }, { runScene }]) => {
        if (gone || !canvas.current) return;
        const handle = createRackScene(canvas.current, (at) => {
          for (const [id, p] of at) {
            const el = labels.current.get(id);
            if (el) el.style.transform = `translate(${p.x}px, ${p.y}px) translateX(-50%)`;
          }
        });
        scene.current = handle;
        handle.update(items(), latest.current.selectedId);
        stop = runScene(canvas.current, handle);
        setReady(true);
      })
      .catch(() => undefined);
    return () => {
      gone = true;
      scene.current = null;
      stop?.();
    };
    // the scene is created once; data changes go through update() below
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    scene.current?.update(items(), selectedId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [servers, selectedId, ready]);
  useEffect(() => scene.current?.beat(), [stamp]);

  const at = (e: React.MouseEvent) => {
    const box = e.currentTarget.getBoundingClientRect();
    return scene.current?.pick(e.clientX - box.left, e.clientY - box.top);
  };

  return (
    <div className="absolute inset-0">
      <canvas
        ref={canvas}
        role="img"
        aria-label={`Rack of ${servers.length} servers: ${servers.map((s) => `${s.name} ${humanize(s.status).toLowerCase()}`).join(', ')}`}
        className={`size-full transition-opacity duration-500 ${ready ? '' : 'opacity-0'} ${hovered ? 'cursor-pointer' : ''}`}
        onClick={(e) => {
          const id = at(e);
          if (id) onSelect(id);
        }}
        onPointerMove={(e) => e.pointerType === 'mouse' && setHovered(at(e))}
        onPointerLeave={() => setHovered(undefined)}
      />
      {ready ? (
        servers.map((s) => {
          const shown = s.serverId === selectedId || s.serverId === hovered || (servers.length <= 12 && s.status !== 'HEALTHY');
          return (
            <span
              key={s.serverId}
              aria-hidden
              ref={(el) => {
                if (el) labels.current.set(s.serverId, el);
                else labels.current.delete(s.serverId);
              }}
              className={`pointer-events-none absolute top-0 left-0 px-2 py-0.5 text-[12px] font-semibold whitespace-nowrap transition-opacity max-sm:text-[11px] ${shown ? '' : 'opacity-0'} ${
                s.serverId === selectedId ? 'bg-white text-[#1a1517]' : 'bg-[#1a1517]/80 text-white'
              }`}
            >
              {s.name}
            </span>
          );
        })
      ) : (
        <div aria-hidden className="absolute inset-0 flex flex-wrap content-center items-center justify-center gap-4 p-6 opacity-60">
          {servers.slice(0, 12).map((s) => (
            <Art key={s.serverId} name={artForServer(s.name)} className="size-20" />
          ))}
        </div>
      )}
    </div>
  );
}
