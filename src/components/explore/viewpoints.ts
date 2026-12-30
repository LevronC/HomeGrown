// Camera positions are in the same local metre grid as the pitch and roads.
// Separating the focus from the player's position lets him stay on the mark.
function from(
  cx: number,
  height: number,
  cz: number,
  x: number,
  target: number,
  z: number,
) {
  return {
    x,
    z,
    target,
    height,
    distance: Math.hypot(cx - x, cz - z),
    yaw: Math.atan2(cx - x, cz - z),
  };
}
export const viewpoints = [
  {
    id: "deland",
    label: "Aerial",
    desktop: from(-108, 267, 175, 0, 0, 2),
    portrait: from(-34, 378, 155, -2, 0, 0),
  },
  {
    id: "west",
    label: "West gate",
    desktop: from(-128, 36, 49, -82, 1, 13),
    portrait: from(-130, 41, -19, -81, 2, -6.2),
    // Come through the tree line to the first row of parked cars.
    close: { x: -69.7, z: 11.5, height: 2.5, radius: 14.1 },
  },
  {
    id: "south",
    label: "South gate",
    desktop: from(32, 13, 136, -6, 3, 83),
    portrait: from(23, 17, 158, 3, 3, 89),
    // Finish above the traffic with the ticket queues at eye level.
    close: { x: 5.15, z: 95.8, height: 2.22, radius: 14.8 },
  },
];
