// /data/oceans.ts
import type { Ocean } from "@/src/types";

export const OCEANS: Ocean[] = [
  { id: "pacific",  name: "Pacific Ocean",  bbox: [-60, 110, 60, -70] },
  { id: "atlantic", name: "Atlantic Ocean", bbox: [-60, -60, 60,  20] },
  { id: "indian",   name: "Indian Ocean",   bbox: [-45,  20, 25, 120] },
  { id: "southern", name: "Southern Ocean", bbox: [-75, -180, -45, 180] },
  { id: "arctic",   name: "Arctic Ocean",   bbox: [ 65, -180,  90, 180] },
];