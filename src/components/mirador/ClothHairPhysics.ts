export interface SpringState {
  offset: number;
  velocity: number;
  stiffness: number;
  damping: number;
}

export function createSpring(stiffness = 95, damping = 8.5): SpringState {
  return {
    offset: 0,
    velocity: 0,
    stiffness,
    damping,
  };
}

/**
 * Steps a damped harmonic oscillator driven by windForce and character inertia.
 */
export function stepSpring(
  spring: SpringState,
  targetForce: number,
  dtSec: number
): number {
  const clampedDt = Math.min(dtSec, 0.05);
  const displacement = spring.offset - targetForce;
  const accel =
    -spring.stiffness * displacement - spring.damping * spring.velocity;
  spring.velocity += accel * clampedDt;
  spring.offset += spring.velocity * clampedDt;
  return spring.offset;
}

export interface ClothHairRigState {
  hairMain: SpringState;
  hairTipLeft: SpringState;
  hairTipRight: SpringState;
  clothHem: SpringState;
}

export function createClothHairPhysics(): ClothHairRigState {
  return {
    hairMain: createSpring(88, 7.5),
    hairTipLeft: createSpring(72, 6.8),
    hairTipRight: createSpring(78, 7.2),
    clothHem: createSpring(105, 9.2),
  };
}

export function updateClothHairPhysics(
  state: ClothHairRigState,
  params: {
    elapsed: number;
    windForce: number;
    moveVx: number;
    dtSec: number;
  }
) {
  const { elapsed, windForce, moveVx, dtSec } = params;
  const flutterA = Math.sin(elapsed * 4.2) * (0.4 + Math.abs(windForce) * 0.9);
  const flutterB = Math.cos(elapsed * 5.1 + 1.1) * (0.35 + Math.abs(windForce) * 0.8);

  const hairTarget = windForce * 8.5 - moveVx * 6.5 + flutterA * 1.4;
  const clothTarget = windForce * 5.5 - moveVx * 5.0 + flutterB * 1.1;

  return {
    hairOffset: stepSpring(state.hairMain, hairTarget, dtSec),
    tipLeftOffset: stepSpring(
      state.hairTipLeft,
      hairTarget * 1.15 + flutterB * 1.6,
      dtSec
    ),
    tipRightOffset: stepSpring(
      state.hairTipRight,
      hairTarget * 0.95 - flutterA * 1.3,
      dtSec
    ),
    clothOffset: stepSpring(state.clothHem, clothTarget, dtSec),
  };
}
