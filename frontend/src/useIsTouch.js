import { useEffect, useState } from "react";

// Detecta dispositivos con entrada táctil. `any-pointer: coarse` cubre tablets
// y híbridos con pantalla táctil; maxTouchPoints es el respaldo para navegadores
// que no exponen la media query.
const QUERY = "(any-pointer: coarse)";

// Atajo de QA para probar la UI táctil en una computadora sin emulador:
// http://localhost:4173/?touch=1
function forcedTouch() {
  if (typeof window === "undefined") return false;
  return new URLSearchParams(window.location.search).get("touch") === "1";
}

function detectTouch() {
  if (typeof window === "undefined") return false;
  if (forcedTouch()) return true;
  const coarse = window.matchMedia?.(QUERY)?.matches ?? false;
  return coarse || (navigator.maxTouchPoints ?? 0) > 0;
}

export default function useIsTouch() {
  const [isTouch, setIsTouch] = useState(detectTouch);

  useEffect(() => {
    if (forcedTouch()) return undefined;
    if (!window.matchMedia) return undefined;
    const media = window.matchMedia(QUERY);
    const update = () => setIsTouch(media.matches || (navigator.maxTouchPoints ?? 0) > 0);
    update();
    media.addEventListener?.("change", update);
    return () => media.removeEventListener?.("change", update);
  }, []);

  return isTouch;
}
