const modules = import.meta.glob(["./*.js", "!./index.js"], { eager: true, import: "default" });

export const overlays = Object.fromEntries(Object.entries(modules).map(([path, overlay]) => [path.slice(2, -3), overlay]));
