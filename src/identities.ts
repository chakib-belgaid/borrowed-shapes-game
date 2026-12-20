import type { Form } from "./light";

// Movement values describe the borrowed body. A preview is still free ink.
type Identity = {
  name: string;
  trait: string;
  speed: number;
  jump: number;
  steering: number;
  fall: number;
};
export const identities: Record<Form, Identity> = {
  ink: {
    name: "Ink",
    trait: "Quick feet · Short jump",
    speed: 412,
    jump: 756,
    steering: 2500,
    fall: 1270,
  },
  spoon: { name: "Spoon", trait: "Long reach · Rooted", speed: 0, jump: 0, steering: 0, fall: 1270 },
  moon: {
    name: "Crescent",
    trait: "High jump · Wide turns",
    speed: 412,
    jump: 1040,
    steering: 1300,
    fall: 1270,
  },
  flower: {
    name: "Jasmine",
    trait: "Glides · Drifts in air",
    speed: 412,
    jump: 716,
    steering: 920,
    fall: 244,
  },
  cage: {
    name: "Cage",
    trait: "Holds plates · Low hop",
    speed: 245,
    jump: 347,
    steering: 1720,
    fall: 1270,
  },
};
