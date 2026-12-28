const shades = {
  Neutrals:
    "Linen:f3ead9 Oat:e1d0b9 Sand:d5b796 Putty:bca798 Stone:988980 Clay:826d60",
  Earth:
    "Peach:f5c7ad Apricot:eba389 Terracotta:d48769 Sienna:ba6248 Brick:994836 Cocoa:713e33",
  Greens:
    "Mist:dde4ce Eucalyptus:b7c7ad Sage:91aa95 Moss:798e64 Olive:52664c Pine:264d42",
  Blues:
    "Cloud:dce9ef Powder:afcddf Lagoon:73acb6 Slate:65859f Denim:415979 Midnight:233452",
  Pinks:
    "Blush:f6d9db Rose:dfa5a6 Coral:dd7972 Mauve:b685a2 Berry:924969 Plum:583451",
  Sunshine:
    "Butter:fbefbb Honey:f4d586 Marigold:e6af49 Ochre:c18b43 Amber:b97236 Umber:855528",
};
module.exports = [
  ...Object.entries(shades).flatMap(([group, list]) =>
    list.split(" ").map((pair) => {
      let [name, hex] = pair.split(":");
      return { name, group, hex: "#" + hex, brand: "Tintroom", kind: "shade" };
    }),
  ),
  ...["Solid", "Two tone", "Stripes", "Checks", "Dots"].map((name, i) => ({
    kind: "pattern",
    name,
    mode: i,
    size: 60,
  })),
];
