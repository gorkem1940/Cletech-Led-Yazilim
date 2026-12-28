// Shared geometry for the app and the PDF. Only the built-in path constants
// are rendered here. User uploads are stored separately as raster images.
export function frameArt(code = "") {
  const wall = code === "wall-in" || code === "wall-out" || code === "walkway";
  const suspended = code === "suspended",
    floor = code === "floor-in" || code === "floor-out";
  const walk = code === "walkway",
    totem = code === "totem";
  const support: string[] = [];
  if (wall) {
    support.push(
      "M13 7V68M6 14l7-7M6 28l7-7M6 42l7-7M6 56l7-7M6 68l7-7",
      walk ? "M13 16H40M13 40H40" : "M13 24H32M13 47H32",
    );
    if (walk)
      support.push(
        "M13 54H94M14 67L37 54M21 54V44M21 44H32V54M49 54V44H91V54M70 44V54",
      );
  } else if (suspended)
    support.push("M11 4H89M11 68H89M29 4V68M71 4V68M23 65H35M65 65H77");
  else if (floor) support.push("M10 67H90M31 43V64M69 43V64M22 63H39M61 63H78");
  else if (totem) support.push("M45 40V63H32V67H68V63H55V40Z");
  else support.push("M20 58H80M20 54V62M80 54V62");
  return {
    support,
    totem,
    sun:
      code === "wall-out" || code === "floor-out"
        ? "M85 10a5 5 0 1 0 10 0a5 5 0 1 0-10 0M90 1V2M90 18V19M81 10H80M99 10H98M84 4L83 3M96 4L97 3M96 16L97 17M84 16L83 17"
        : "",
    x: walk ? 37 : wall ? 28 : 18,
    y: walk ? 10 : wall ? 17 : 12,
    scale: walk ? 0.87 : 1,
    grid: "M15.5 1V35M31 1V35M46.5 1V35M1 12H61M1 24H61",
    light: "M3 30L24 3H40L14 33H3Z",
  };
}
