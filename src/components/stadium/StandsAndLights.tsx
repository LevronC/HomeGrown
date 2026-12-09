"use client";

const FLOODLIGHT_TOWERS: ReadonlyArray<[number, number]> = [
  [-48, -62],
  [48, -62],
  [-48, 62],
  [48, 62],
];

const ROOF_RIB_Z = [-42, -28, -14, 0, 14, 28, 42];

export function StandsAndLights({ lowDetail = false }: { lowDetail?: boolean }) {
  const westTiers = lowDetail ? [0, 1, 2] : [0, 1, 2, 3, 4];
  const eastTiers = lowDetail ? [0, 1] : [0, 1, 2, 3];

  return (
    <group name="stadium-structure">
      {/* Ground plane extending cleanly past stands */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.05, 0]} receiveShadow={!lowDetail}>
        <planeGeometry args={[360, 360]} />
        <meshStandardMaterial color="#e5dfd5" roughness={0.98} metalness={0} />
      </mesh>

      {/* WEST MAIN STAND (x < -39, press-box side) */}
      <group position={[-42, 0, 0]} name="west-main-stand">
        <mesh position={[2, 1.0, 0]} castShadow={!lowDetail} receiveShadow={!lowDetail}>
          <boxGeometry args={[1.2, 2.0, 102]} />
          <meshStandardMaterial color="#ece7de" roughness={0.92} metalness={0} />
        </mesh>
        {/* Subtle white perimeter coping */}
        <mesh position={[2, 2.05, 0]}>
          <boxGeometry args={[1.3, 0.14, 102]} />
          <meshStandardMaterial color="#ffffff" roughness={0.88} metalness={0} />
        </mesh>

        {/* Stepped seating tiers in matte Stetson green */}
        {westTiers.map((tier) => (
          <group key={`west-tier-${tier}`}>
            <mesh
              position={[-tier * 2.6 - 0.5, 1.6 + tier * 1.4, 0]}
              castShadow={!lowDetail}
              receiveShadow={!lowDetail}
            >
              <boxGeometry args={[2.8, 1.4, 100]} />
              <meshStandardMaterial
                color={tier % 2 === 0 ? "#095540" : "#0b5e47"}
                roughness={0.92}
                metalness={0}
              />
            </mesh>
            {!lowDetail && (
              <mesh position={[-tier * 2.6 + 0.86, 2.31 + tier * 1.4, 0]}>
                <boxGeometry args={[0.12, 0.06, 100]} />
                <meshStandardMaterial color="#e8e4dc" roughness={0.9} metalness={0} />
              </mesh>
            )}
          </group>
        ))}

        {/* Rear structural wall */}
        <mesh position={[-14.2, 5.5, 0]} castShadow={!lowDetail} receiveShadow={!lowDetail}>
          <boxGeometry args={[1.2, 11, 100]} />
          <meshStandardMaterial color="#f5f1ec" roughness={0.92} metalness={0} />
        </mesh>

        {/* Matte white roof canopy + architectural ribs */}
        <mesh position={[-8.5, 12.2, 0]} rotation={[0, 0, -0.08]} castShadow={!lowDetail}>
          <boxGeometry args={[15, 0.45, 102]} />
          <meshStandardMaterial color="#f8f6f2" roughness={0.9} metalness={0} />
        </mesh>
        <mesh position={[-1.05, 11.6, 0]}>
          <boxGeometry args={[0.25, 0.45, 102]} />
          <meshStandardMaterial color="#095540" roughness={0.88} metalness={0} />
        </mesh>
        {!lowDetail &&
          ROOF_RIB_Z.map((rz) => (
            <mesh key={`rib-${rz}`} position={[-8.5, 11.88, rz]} rotation={[0, 0, -0.08]}>
              <boxGeometry args={[14.4, 0.28, 0.25]} />
              <meshStandardMaterial color="#e3ded5" roughness={0.9} metalness={0} />
            </mesh>
          ))}

        {/* Elevated central press box */}
        <group position={[-12.2, 10.6, 0]} name="press-box">
          <mesh castShadow={!lowDetail}>
            <boxGeometry args={[5.2, 3.2, 26]} />
            <meshStandardMaterial color="#f5f1ec" roughness={0.9} metalness={0} />
          </mesh>
          <mesh position={[2.62, 0.2, 0]}>
            <boxGeometry args={[0.12, 1.5, 22]} />
            <meshStandardMaterial color="#1b201d" roughness={0.62} metalness={0} />
          </mesh>
          {!lowDetail &&
            [-7.5, 0, 7.5].map((mz) => (
              <mesh key={`mullion-${mz}`} position={[2.66, 0.2, mz]}>
                <boxGeometry args={[0.14, 1.55, 0.24]} />
                <meshStandardMaterial color="#ede9e2" roughness={0.88} metalness={0} />
              </mesh>
            ))}
        </group>
      </group>

      {/* EAST STAND (x > +39) */}
      <group position={[42, 0, 0]} name="east-stand">
        <mesh position={[-2, 0.9, 0]} castShadow={!lowDetail} receiveShadow={!lowDetail}>
          <boxGeometry args={[1.2, 1.8, 96]} />
          <meshStandardMaterial color="#ece7de" roughness={0.92} metalness={0} />
        </mesh>
        <mesh position={[-2, 1.85, 0]}>
          <boxGeometry args={[1.3, 0.14, 96]} />
          <meshStandardMaterial color="#ffffff" roughness={0.88} metalness={0} />
        </mesh>
        {eastTiers.map((tier) => (
          <group key={`east-tier-${tier}`}>
            <mesh
              position={[tier * 2.6 + 0.5, 1.4 + tier * 1.35, 0]}
              castShadow={!lowDetail}
              receiveShadow={!lowDetail}
            >
              <boxGeometry args={[2.8, 1.35, 94]} />
              <meshStandardMaterial
                color={tier % 2 === 0 ? "#095540" : "#0b5e47"}
                roughness={0.92}
                metalness={0}
              />
            </mesh>
            {!lowDetail && (
              <mesh position={[tier * 2.6 - 0.86, 2.08 + tier * 1.35, 0]}>
                <boxGeometry args={[0.12, 0.06, 94]} />
                <meshStandardMaterial color="#e8e4dc" roughness={0.9} metalness={0} />
              </mesh>
            )}
          </group>
        ))}
        <mesh position={[11.6, 4.0, 0]} castShadow={!lowDetail} receiveShadow={!lowDetail}>
          <boxGeometry args={[1.2, 8.0, 94]} />
          <meshStandardMaterial color="#f5f1ec" roughness={0.92} metalness={0} />
        </mesh>
      </group>

      {/* NORTH & SOUTH SIMPLE ENDS */}
      {[-60, 60].map((zPos) => (
        <group key={`end-${zPos}`} position={[0, 0, zPos]}>
          <mesh position={[0, 1.25, 0]} castShadow={!lowDetail} receiveShadow={!lowDetail}>
            <boxGeometry args={[76, 2.5, 1.4]} />
            <meshStandardMaterial color="#f5f1ec" roughness={0.92} metalness={0} />
          </mesh>
          <mesh position={[0, 2.58, 0]}>
            <boxGeometry args={[76, 0.22, 1.5]} />
            <meshStandardMaterial color="#095540" roughness={0.88} metalness={0} />
          </mesh>
        </group>
      ))}

      {/* FOUR FLOODLIGHT TOWERS */}
      {FLOODLIGHT_TOWERS.map(([tx, tz], idx) => {
        const yaw = Math.atan2(-tx, -tz);
        return (
          <group key={`tower-${idx}`} position={[tx, 0, tz]} rotation={[0, yaw, 0]}>
            <mesh position={[0, 15, 0]} castShadow={!lowDetail}>
              <cylinderGeometry args={[0.38, 0.55, 30, 8]} />
              <meshStandardMaterial color="#e6e2da" roughness={0.78} metalness={0.12} />
            </mesh>
            <mesh position={[0, 29.8, 0]}>
              <boxGeometry args={[4.6, 0.4, 0.5]} />
              <meshStandardMaterial color="#f5f1ec" roughness={0.8} metalness={0.05} />
            </mesh>
            <mesh position={[0, 29.6, 0.45]} rotation={[0.45, 0, 0]}>
              <boxGeometry args={[4.2, 1.7, 0.35]} />
              <meshStandardMaterial color="#1f2421" roughness={0.75} metalness={0} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}
