'use client';
import { useEffect, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { getScrollState } from '@/lib/scroll/scrollStore';
import { smooth } from '@/lib/descent/path';
import { imageGroundBounds } from '@/lib/descent/alignment';

/** Same NAIP crop the map shows, in scene metres, so one scroll step can swap them. */
export function AerialGround({ onReady }: { onReady?: () => void }) {
  const mesh = useRef<THREE.Mesh>(null);
  const [image, setImage] = useState<{ texture: THREE.Texture; bounds: number[] } | null>(null);
  const ready = useRef(onReady);
  useEffect(() => {
    ready.current = onReady;
  });
  useEffect(() => {
    let cancelled = false;
    let texture: THREE.Texture | undefined;
    fetch('/aerial/metadata.json')
      .then((r) => r.json())
      .then((meta: { handoverFile: string; handoverBounds: number[] }) => {
        new THREE.TextureLoader().load(meta.handoverFile, (t) => {
          texture = t;
          t.colorSpace = THREE.SRGBColorSpace;
          t.minFilter = THREE.LinearFilter;
          t.magFilter = THREE.LinearFilter;
          t.anisotropy = 4;
          if (cancelled) {
            t.dispose();
            return;
          }
          setImage({ texture: t, bounds: meta.handoverBounds });
          ready.current?.();
        }, undefined, () => { if (!cancelled) ready.current?.(); });
      })
      .catch(() => { if (!cancelled) ready.current?.(); });
    return () => {
      cancelled = true;
      texture?.dispose();
    };
  }, []);
  useFrame(() => {
    if (!mesh.current) return;
    const t = getScrollState().globe;
    mesh.current.visible = t >= 0.86 && t < 0.98;
    (mesh.current.material as THREE.MeshBasicMaterial).opacity = 1 - smooth((t - 0.92) / 0.06);
  });
  if (!image) return null;
  const b = imageGroundBounds(image.bounds);
  return (
    <mesh ref={mesh} name="aerial-ground" position={[b.x, -0.008, b.z]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={-1}>
      <planeGeometry args={[b.width, b.height]} />
      <meshBasicMaterial map={image.texture} toneMapped={false} fog={false} transparent depthWrite={false} />
    </mesh>
  );
}
