require("esbuild").buildSync({
  entryPoints: ["studio.js"],
  bundle: true,
  minify: true,
  outfile: "public/app.js",
  loader: { ".html": "text", ".woff2": "file" },
  define: { ngDevMode: "false" },
});
