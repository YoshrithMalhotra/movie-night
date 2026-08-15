export const colors = {
  bg: "#0B0E1A",
  card: "#141826",
  cardBorder: "#232841",
  inputBorder: "#2E3450",
  text: "#F4F1EA",
  textDim: "#9599AD",
  textFaint: "#5C6180",
  gold: "#F2B33D",
  green: "#3ED181",
  red: "#E4483A",
};

export const SERVICE_COLOR = {
  Netflix: "#E4483A",
  "Prime Video": "#3E92D1",
  Hulu: "#3ED181",
  "Disney+": "#3E63D1",
  Max: "#A15FE0",
  "Apple TV+": "#8A8A8A",
  Peacock: "#3E92D1",
  "Paramount+": "#3E63D1",
};

export function providerColor(name) {
  return SERVICE_COLOR[name] || "#888";
}
