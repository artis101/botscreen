import fs from "node:fs"
import path from "node:path"
import { convertCircuitJsonToGltf } from "circuit-json-to-gltf"

const DIST_DIR = path.resolve("dist")

async function exportGlb(boardName: string) {
  const inPath = path.join(DIST_DIR, boardName, `${boardName}.circuit.json`)
  const outPath = path.join(DIST_DIR, boardName, `${boardName}.glb`)
  const cj = JSON.parse(fs.readFileSync(inPath, "utf8"))

  console.log(`Converting ${boardName} -> ${path.relative(process.cwd(), outPath)}...`)
  const t0 = Date.now()
  const glb = await convertCircuitJsonToGltf(cj, {
    format: "glb",
    boardTextureResolution: 1024,
    boardSideColor: "#141416",
    solderMaskWithCopperColor: "#1e1e22",
    copperColor: "#c8a35a",
    silkscreenColor: "#e8e8ec",
    drillColor: "#0a0a0c",
    includeModels: true,
    boardDrillQuality: "high",
  })

  const buf =
    glb instanceof ArrayBuffer
      ? Buffer.from(glb)
      : ArrayBuffer.isView(glb)
        ? Buffer.from(glb.buffer, glb.byteOffset, glb.byteLength)
        : Buffer.from(glb as any)

  fs.writeFileSync(outPath, buf)
  const magic = buf.subarray(0, 4).toString("ascii")
  console.log(
    `  Wrote ${outPath} (${(buf.length / 1024).toFixed(1)} KB, magic="${magic}", ${((Date.now() - t0) / 1000).toFixed(1)}s)`
  )
  if (magic !== "glTF") {
    throw new Error(`Invalid GLB header for ${boardName}: got "${magic}" (${buf.subarray(0, 4).toString("hex")})`)
  }
}

async function main() {
  await exportGlb("main-board")
  await exportGlb("baffle-grid")
  await exportGlb("backplate")
  await exportGlb("button-board")
  console.log("3D GLB export complete.")
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
