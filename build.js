import { build } from "esbuild";

build({
  entryPoints: ["src/Typescript/spmIndex.ts"],
  bundle: true,
  minify: false,
  outfile: "dist/spm.esm.js",
  platform: "neutral",
  format: "esm",
});

build({
  entryPoints: ["src/Typescript/spmIndex.ts"],
  bundle: true,
  minify: false,
  outfile: "dist/spm.cjs.js",
  platform: "neutral",
  format: "cjs",
});

build({
  entryPoints: ["src/Typescript/spmIndex.ts"],
  bundle: true,
  minify: false,
  outfile: "dist/spm.iife.js",
  platform: "browser",
  format: "iife",
});

build({
  entryPoints: ["src/Typescript/mspIndex.ts"],
  bundle: true,
  minify: false,
  outfile: "dist/msp.esm.js",
  platform: "neutral",
  format: "esm",
});

build({
  entryPoints: ["src/Typescript/spmIndex.ts"],
  bundle: true,
  minify: false,
  outfile: "dist/msp.cjs.js",
  platform: "neutral",
  format: "cjs",
});

build({
  entryPoints: ["src/Typescript/spmIndex.ts"],
  bundle: true,
  minify: false,
  outfile: "dist/msp.iife.js",
  platform: "browser",
  format: "iife",
});

build({
  entryPoints: ["src/Typescript/spmHtmlwidget.ts"],
  bundle: true,
  minify: false,
  external: ["Shiny", "HTMLWidgets"],
  outfile: "htmlwidget/spm/inst/htmlwidgets/scatterPlotMatrix.js",
  platform: "browser",
  format: "iife"
});

build({
    entryPoints: ["src/Typescript/mspHtmlwidget.ts"],
    bundle: true,
    minify: false,
    external: ["Shiny", "HTMLWidgets"],
    outfile: "htmlwidget/msp/inst/htmlwidgets/multipleScatterPlot.js",
    platform: "browser",
    format: "iife"
});