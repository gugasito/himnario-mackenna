import AppKit
import CoreGraphics
import Foundation

let root = URL(fileURLWithPath: FileManager.default.currentDirectoryPath)
let logoURL = root.appendingPathComponent("public/brand/logo_mackenna_blanco.svg")
let wine = NSColor(calibratedRed: 105 / 255.0, green: 46 / 255.0, blue: 52 / 255.0, alpha: 1)

guard let logo = NSImage(contentsOf: logoURL),
      let mark = logo.cgImage(forProposedRect: nil, context: nil, hints: nil) else {
  fatalError("No se pudo abrir el logo oficial de Mackenna.")
}

func icon(size: Int, background: NSColor?, inset: CGFloat) -> Data {
  let bitmap = NSBitmapImageRep(bitmapDataPlanes: nil, pixelsWide: size, pixelsHigh: size,
                                bitsPerSample: 8, samplesPerPixel: 4, hasAlpha: true,
                                isPlanar: false, colorSpaceName: .deviceRGB,
                                bytesPerRow: 0, bitsPerPixel: 0)!
  let context = NSGraphicsContext(bitmapImageRep: bitmap)!.cgContext
  if let background {
    context.setFillColor(background.cgColor)
    context.fill(CGRect(x: 0, y: 0, width: size, height: size))
  }
  let margin = CGFloat(size) * inset
  context.draw(mark, in: CGRect(x: margin, y: margin,
                                width: CGFloat(size) - margin * 2,
                                height: CGFloat(size) - margin * 2))
  return bitmap.representation(using: .png, properties: [:])!
}

func write(_ data: Data, to path: String, expectedSize: Int) {
  let url = root.appendingPathComponent(path)
  try! FileManager.default.createDirectory(at: url.deletingLastPathComponent(), withIntermediateDirectories: true)
  try! data.write(to: url)
  guard let image = NSBitmapImageRep(data: data), image.pixelsWide == expectedSize, image.pixelsHigh == expectedSize else {
    fatalError("Tamaño de icono inválido: \(path)")
  }
}

for (density, legacySize, foregroundSize) in [
  ("mdpi", 48, 108), ("hdpi", 72, 162), ("xhdpi", 96, 216),
  ("xxhdpi", 144, 324), ("xxxhdpi", 192, 432)
] {
  let folder = "android/app/src/main/res/mipmap-\(density)/"
  write(icon(size: legacySize, background: wine, inset: 0.08), to: folder + "ic_launcher.png", expectedSize: legacySize)
  write(icon(size: legacySize, background: wine, inset: 0.08), to: folder + "ic_launcher_round.png", expectedSize: legacySize)
  write(icon(size: foregroundSize, background: nil, inset: 0.18), to: folder + "ic_launcher_foreground.png", expectedSize: foregroundSize)
}

write(icon(size: 1024, background: wine, inset: 0.08),
      to: "ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png", expectedSize: 1024)
