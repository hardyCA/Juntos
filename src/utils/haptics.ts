export function vibrateLight() {
  try {
    navigator.vibrate?.(12);
  } catch {
    // ignore on unsupported devices
  }
}

export function vibrateSuccess() {
  try {
    navigator.vibrate?.([15, 35, 22]);
  } catch {
    // ignore
  }
}

export function vibrateError() {
  try {
    navigator.vibrate?.([30, 25, 30]);
  } catch {
    // ignore
  }
}
