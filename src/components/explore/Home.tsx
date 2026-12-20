import Image from "next/image";

export function PlayerProfile() {
  return (
    <div className="profile27">
      <Image
        alt="Levi Cheptoyek"
        src="/capture/levi-portrait.png"
        width={62}
        height={73}
      />
      <div>
        <strong>Levi Cheptoyek</strong>
        <br />
        Computer Science · Stetson 2028
        <br />
        Finance, Civic and Social Responsibility
      </div>
    </div>
  );
}
