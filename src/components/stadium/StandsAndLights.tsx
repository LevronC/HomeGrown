"use client";

const FLOODLIGHT_TOWERS: ReadonlyArray<[number, number]> = [
  [-48, -62],
  [48, -62],
  [-48, 62],
  [48, 62],
];

export function StandsAndLights({ lowDetail = false }: { lowDetail?: boolean }) {
  const westTiers = lowDetail ? [0, 1, 2] : [0, 1, 2, 3, 4];
  const eastTiers = lowDetail ? [0, 1] : [0, 1, 2, 3];

  return (
    <group name="stadium-structure">
      {/* Ground plane extending cleanly past stands */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.05, 0]} receiveShadow={!lowDetail}>
        <planeGeometry args={[320, 320]} />
        <meshStandardMaterial color="#e6e1d9" roughness={0.98} metalness={0} />
      </mesh>

      {/* WEST MAIN STAND (x < -39, press-box side) */}
      <group position={[-42, 0, 0]} name="west-main-stand">
        {/* Concrete front wall */}
        <mesh position={[2, 1.0, 0]} castShadow={!lowDetail} receiveShadow={!lowDetail}>
          <boxGeometry args={[1.2, 2.0, 102]} />
          <meshStandardMaterial color="#ede9e2" roughness={0.9} />
        </mesh>
        {/* Stepped seating tiers in matte Stetson green */}
        {westTiers.map((tier) => (
          <mesh
            key={`west-tier-${tier}`}
            position={[-tier * 2.6 - 0.5, 1.6 + tier * 1.4, 0]}
            castShadow={!lowDetail}
            receiveShadow={!lowDetail}
          >
            <boxGeometry args={[2.8, 1.4, 100]} />
            <meshStandardMaterial
              color={tier % 2 === 0 ? "#095540" : "#0b6149"}
              roughness={0.88}
            />
          </mesh>
        ))}
        {/* Rear structural wall */}
        <mesh position={[-14.2, 5.5, 0]} castShadow={!lowDetail} receiveShadow={!lowDetail}>
          <boxGeometry args={[1.2, 11, 100]} />
          <meshStandardMaterial color="#f5f1ec" roughness={0.9} />
        </mesh>
        {/* Crisp white roof canopy */}
        <mesh position={[-8.5, 12.2, 0]} rotation={[0, 0, -0.08]} castShadow={!lowDetail}>
          <boxGeometry args={[15, 0.5, 102]} />
          <meshStandardMaterial color="#ffffff" roughness={0.85} />
        </mesh>
        {/* Elevated central press box */}
        <group position={[-12.2, 10.6, 0]} name="press-box">
          <mesh castShadow={!lowDetail}>
            <boxGeometry args={[5.2, 3.2, 26]} />
            <meshStandardMaterial color="#f5f1ec" roughness={0.85} />
          </mesh>
          {/* Press-box glazing strip (matte dark ink) */}
          <mesh position={[2.62, 0.2, 0]}>
            <boxGeometry args={[0.12, 1.5, 22]} />
            <meshStandardMaterial color="#181c1a" roughness={0.35} />
          </mesh>
        </group>
      </group>

      {/* EAST STAND (x > +39) */}
      <group position={[42, 0, 0]} name="east-stand">
        <mesh position={[-2, 0.9, 0]} castShadow={!lowDetail} receiveShadow={!lowDetail}>
          <boxGeometry args={[1.2, 1.8, 96]} />
          <meshStandardMaterial color="#ede9e2" roughness={0.9} />
        </mesh>
        {eastTiers.map((tier) => (
          <mesh
            key={`east-tier-${tier}`}
            position={[tier * 2.6 + 0.5, 1.4 + tier * 1.35, 0]}
            castShadow={!lowDetail}
            receiveShadow={!lowDetail}
          >
            <boxGeometry args={[2.8, 1.35, 94]} />
            <meshStandardMaterial
              color={tier % 2 === 0 ? "#095540" : "#0b6149"}
              roughness={0.88}
            />
          </mesh>
        ))}
        <mesh position={[11.6, 4.0, 0]} castShadow={!lowDetail} receiveShadow={!lowDetail}>
          <boxGeometry args={[1.2, 8.0, 94]} />
          <meshStandardMaterial color="#f5f1ec" roughness={0.9} />
        </mesh>
      </group>

      {/* NORTH & SOUTH SIMPLE ENDS */}
      {[-60, 60].map((zPos) => (
        <group key={`end-${zPos}`} position={[0, 0, zPos]}>
          <mesh position={[0, 1.25, 0]} castShadow={!lowDetail} receiveShadow={!lowDetail}>
            <boxGeometry args={[76, 2.5, 1.4]} />
            <meshStandardMaterial color="#f5f1ec" roughness={0.9} />
          </mesh>
          <mesh position={[0, 2.58, 0]}>
            <boxGeometry args={[76, 0.2, 1.5]} />
            <meshStandardMaterial color="#095540" roughness={0.85} />
          </mesh>
        </group>
      ))}

      {/* FOUR FLOODLIGHT TOWERS */}
      {FLOODLIGHT_TOWERS.map(([tx, tz], idx) => {
        const yaw = Math.atan2(-tx, -tz);
        return (
          <group key={`tower-${idx}`} position={[tx, 0, tz]} rotation={[0, yaw, 0]}>
            {/* Mast */}
            <mesh position={[0, 15, 0]} castShadow={!lowDetail}>
              <cylinderGeometry args={[0.38, 0.55, 30, 8]} />
              <meshStandardMaterial color="#e8e4dc" roughness={0.7} metalness={0.2} />
            </mesh>
            {/* Cross-arm */}
            <mesh position={[0, 29.8, 0]}>
              <boxGeometry args={[4.6, 0.4, 0.5]} />
              <meshStandardMaterial color="#ffffff" roughness={0.6} />
            </mesh>
            {/* Luminaire panel */}
            <mesh position={[0, 29.6, 0.45]} rotation={[0.45, 0, 0]}>
              <boxGeometry args={[4.2, 1.7, 0.35]} />
              <meshStandardMaterial color="#1f2421" roughness={0.5} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}
