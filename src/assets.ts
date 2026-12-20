// Both the browser and the offline packer load the same illustrated layers.
export const layers = [
  "arcade",
  "roofs",
  "cistern",
  "harbor",
  "belfries",
  "trellises",
  "homecoming",
  "pier",
  "beacon",
  "brass",
  "ferry",
  "keeper",
] as const;
export type Atlas = Record<(typeof layers)[number], HTMLImageElement>;
