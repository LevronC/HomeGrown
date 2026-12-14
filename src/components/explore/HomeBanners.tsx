import { useEffect, useMemo } from "react";
import * as T from "three";
const banners = [
  [-6, 3.02, -60.33, 0, "KWEEN   •   27", true],
  [6, 3.02, -60.33, 0, "GO HATTERS", false],
  [-39.12, 1.51, 0, Math.PI / 2, "BONNER", false],
  [36.29, 0.52, -18.5, -Math.PI / 2, "STETSON   HONORS", false],
  [-6, 3.02, 60.33, Math.PI, "DELAND   •   FL", false],
  [6, 3.02, 60.33, Math.PI, "CHEPTOYEK   27", true],
] as const;
function Cloth({ data }: { data: (typeof banners)[number] }) {
  const [x, y, z, yaw, text, uganda] = data;
  const [map, geo] = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 1536;
    canvas.height = 192;
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = uganda ? "#f8edd4" : "#004635";
    ctx.fillRect(0, 0, 1536, 192);
    ctx.fillStyle = uganda ? "#0e2119" : "#fbf2df";
    ctx.textAlign = "center";
    ctx.font = "900 123px sans-serif";
    ctx.fillText(text, 768, 141, 1220);
    const colors = uganda
      ? ["#121212", "#fbcd34", "#c93e2d"]
      : ["#f4eac6", "#75bf89", "#f4eac6"];
    colors.forEach((c, i) => {
      ctx.fillStyle = c;
      ctx.fillRect(26 + i * 26, 0, 26, 192);
      ctx.fillRect(1484 - i * 26, 0, 26, 192);
    });
    for (let n = 0; n < 1536; n++) {
      ctx.fillStyle =
        "rgba(0,0,0," +
        (0.1 + 0.07 * Math.sin(n * 0.036) + 0.03 * Math.sin(n * 0.127)) +
        ")";
      ctx.fillRect(n, 0, 1, 192);
    }
    const texture = new T.CanvasTexture(canvas);
    texture.colorSpace = T.SRGBColorSpace;
    texture.anisotropy = 4;
    const geometry = new T.PlaneGeometry(
      x < -30 ? 4.25 : x > 30 ? 6.08 : 9.6,
      Math.abs(x) > 30 ? 0.87 : 1.2,
      64,
      3,
    );
    const p = geometry.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i);
      p.setY(i, p.getY(i) - 0.085 * Math.cos(u * 0.94) ** 2);
      p.setZ(i, 0.048 * Math.sin(u * 7.2));
    }
    return [texture, geometry] as const;
  }, [text, uganda, x]);
  useEffect(
    () => () => {
      map.dispose();
      geo.dispose();
    },
    [map, geo],
  );
  return (
    <mesh position={[x, y, z]} rotation-y={yaw} geometry={geo}>
      <meshBasicMaterial map={map} toneMapped={false} />
    </mesh>
  );
}
export function HomeBanners() {
  return (
    <>
      {banners.map((data) => (
        <Cloth key={data[4]} data={data} />
      ))}
    </>
  );
}
