import type { FlagshipProgramData } from "../pages/FlagshipProgram";

type FlagshipPrograms = {
  hacksummer: FlagshipProgramData;
  codeTillSehri: FlagshipProgramData;
  micathon: FlagshipProgramData;
};

export const flagshipPrograms: FlagshipPrograms = {
  hacksummer: {
    slug: "hacksummer",
    name: "Hacksummer",
    tagline: "Microsoft Club GIKI Flagship Program",
    description: "Official program description to be added.",
    highlights: [],
  },

  codeTillSehri: {
    slug: "code-till-sehri",
    name: "Code Till Sehri",
    tagline: "Microsoft Club GIKI Flagship Program",
    description: "Official program description to be added.",
    highlights: [],
  },

  micathon: {
    slug: "micathon",
    name: "Micathon",
    tagline: "Microsoft Club GIKI Flagship Program",
    description: "Official program description to be added.",
    highlights: [],
  },
};
