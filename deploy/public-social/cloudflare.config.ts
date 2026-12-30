export default {
  worker: {
    name: "baja-california-atlas-public",
    compatibilityDate: "2026-12-01",
    workersDev: false,
    previewUrls: false,
    observability: { enabled: false },
    domains: ["atlas.bns.studio"],
    assets: { runWorkerFirst: ["/", "/index.html"], notFoundHandling: "none" },
    bindings: { ASSETS: {type:"assets"} }
  }
}
