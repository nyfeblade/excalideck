import Cocoa

// Generates a gorgeous 1024x1024 macOS Excalideck icon (squircle + floating
// sketchy slide cards + hand-drawn diagram arrow + Magic Move sparkle).

guard CommandLine.arguments.count >= 2 else {
  fputs("Usage: generate_icon.swift <output_png_path>\n", stderr)
  exit(1)
}

let outputPath = CommandLine.arguments[1]
let size: CGFloat = 1024

let rep = NSBitmapImageRep(
  bitmapDataPlanes: nil,
  pixelsWide: Int(size),
  pixelsHigh: Int(size),
  bitsPerSample: 8,
  samplesPerPixel: 4,
  hasAlpha: true,
  isPlanar: false,
  colorSpaceName: .deviceRGB,
  bytesPerRow: 0,
  bitsPerPixel: 0
)!

NSGraphicsContext.saveGraphicsState()
let nsCtx = NSGraphicsContext(bitmapImageRep: rep)!
NSGraphicsContext.current = nsCtx
let ctx = nsCtx.cgContext
ctx.setAllowsAntialiasing(true)
ctx.setShouldAntialias(true)

// Clear background
ctx.clear(CGRect(x: 0, y: 0, width: size, height: size))

// macOS Big Sur / Sequoia squircle inset (approx 824x824 centered)
let pad: CGFloat = 88
let iconRect = CGRect(x: pad, y: pad, width: size - pad * 2, height: size - pad * 2)
let squircle = CGPath(roundedRect: iconRect, cornerWidth: 192, cornerHeight: 192, transform: nil)

// Outer subtle drop shadow
ctx.saveGState()
ctx.setShadow(offset: CGSize(width: 0, height: -18), blur: 36, color: NSColor(calibratedWhite: 0, alpha: 0.34).cgColor)
ctx.addPath(squircle)
ctx.setFillColor(NSColor(calibratedRed: 0.33, green: 0.31, blue: 0.80, alpha: 1).cgColor)
ctx.fillPath()
ctx.restoreGState()

// Clip to squircle for rich indigo gradient background
ctx.saveGState()
ctx.addPath(squircle)
ctx.clip()

let colorSpace = CGColorSpaceCreateDeviceRGB()
let gradColors = [
  NSColor(calibratedRed: 0.45, green: 0.43, blue: 0.92, alpha: 1).cgColor,
  NSColor(calibratedRed: 0.27, green: 0.24, blue: 0.68, alpha: 1).cgColor,
  NSColor(calibratedRed: 0.15, green: 0.14, blue: 0.40, alpha: 1).cgColor,
] as CFArray
let gradient = CGGradient(colorsSpace: colorSpace, colors: gradColors, locations: [0.0, 0.55, 1.0])!
ctx.drawLinearGradient(
  gradient,
  start: CGPoint(x: iconRect.minX, y: iconRect.maxY),
  end: CGPoint(x: iconRect.maxX, y: iconRect.minY),
  options: []
)

// Subtle infinite-canvas dot grid inside icon
ctx.setFillColor(NSColor(calibratedWhite: 1, alpha: 0.11).cgColor)
let dotStep: CGFloat = 44
var gx = iconRect.minX + 36
while gx < iconRect.maxX {
  var gy = iconRect.minY + 36
  while gy < iconRect.maxY {
    ctx.fillEllipse(in: CGRect(x: gx - 2.5, y: gy - 2.5, width: 5, height: 5))
    gy += dotStep
  }
  gx += dotStep
}

// Back slide card (tilted spatial deck stack!)
ctx.saveGState()
ctx.translateBy(x: 525, y: 555)
ctx.rotate(by: 0.11)
let backCard = CGPath(roundedRect: CGRect(x: -255, y: -165, width: 510, height: 330), cornerWidth: 34, cornerHeight: 34, transform: nil)
ctx.setFillColor(NSColor(calibratedRed: 0.86, green: 0.85, blue: 1.0, alpha: 0.35).cgColor)
ctx.addPath(backCard)
ctx.fillPath()
ctx.setStrokeColor(NSColor(calibratedWhite: 1, alpha: 0.45).cgColor)
ctx.setLineWidth(5)
ctx.addPath(backCard)
ctx.strokePath()
ctx.restoreGState()

// Front hero slide card
ctx.saveGState()
ctx.setShadow(offset: CGSize(width: 0, height: -14), blur: 32, color: NSColor(calibratedWhite: 0, alpha: 0.30).cgColor)
let frontRect = CGRect(x: 224, y: 310, width: 550, height: 365)
let frontCard = CGPath(roundedRect: frontRect, cornerWidth: 36, cornerHeight: 36, transform: nil)
ctx.setFillColor(NSColor(calibratedRed: 0.99, green: 0.99, blue: 1.0, alpha: 1).cgColor)
ctx.addPath(frontCard)
ctx.fillPath()
ctx.restoreGState()

// Sketchy dots inside front slide card
ctx.saveGState()
ctx.addPath(frontCard)
ctx.clip()
ctx.setFillColor(NSColor(calibratedRed: 0.41, green: 0.39, blue: 0.86, alpha: 0.14).cgColor)
var sx = frontRect.minX + 28
while sx < frontRect.maxX {
  var sy = frontRect.minY + 28
  while sy < frontRect.maxY {
    ctx.fillEllipse(in: CGRect(x: sx - 2, y: sy - 2, width: 4, height: 4))
    sy += 34
  }
  sx += 34
}

// Mini sketchy node 1 (indigo rounded box)
let n1 = CGPath(roundedRect: CGRect(x: 274, y: 495, width: 175, height: 112), cornerWidth: 22, cornerHeight: 22, transform: nil)
ctx.setFillColor(NSColor(calibratedRed: 0.89, green: 0.88, blue: 1.0, alpha: 1).cgColor)
ctx.addPath(n1)
ctx.fillPath()
ctx.setStrokeColor(NSColor(calibratedRed: 0.41, green: 0.39, blue: 0.86, alpha: 1).cgColor)
ctx.setLineWidth(8)
ctx.addPath(n1)
ctx.strokePath()

// Mini sketchy node 2 (cyan ellipse)
let n2Rect = CGRect(x: 540, y: 475, width: 175, height: 130)
ctx.setFillColor(NSColor(calibratedRed: 0.81, green: 0.93, blue: 1.0, alpha: 1).cgColor)
ctx.fillEllipse(in: n2Rect)
ctx.setStrokeColor(NSColor(calibratedRed: 0.10, green: 0.44, blue: 0.76, alpha: 1).cgColor)
ctx.setLineWidth(8)
ctx.strokeEllipse(in: n2Rect)

// Mini sketchy node 3 (warm orange box bottom left)
let n3 = CGPath(roundedRect: CGRect(x: 335, y: 350, width: 220, height: 84), cornerWidth: 20, cornerHeight: 20, transform: nil)
ctx.setFillColor(NSColor(calibratedRed: 1.0, green: 0.91, blue: 0.80, alpha: 1).cgColor)
ctx.addPath(n3)
ctx.fillPath()
ctx.setStrokeColor(NSColor(calibratedRed: 0.91, green: 0.35, blue: 0.05, alpha: 1).cgColor)
ctx.setLineWidth(8)
ctx.addPath(n3)
ctx.strokePath()

// Hand-drawn curved connecting arrow (node 1 -> node 2)
ctx.setStrokeColor(NSColor(calibratedRed: 0.41, green: 0.39, blue: 0.86, alpha: 1).cgColor)
ctx.setLineWidth(9)
ctx.setLineCap(.round)
ctx.setLineJoin(.round)
ctx.beginPath()
ctx.move(to: CGPoint(x: 458, y: 556))
ctx.addQuadCurve(to: CGPoint(x: 530, y: 546), control: CGPoint(x: 494, y: 568))
ctx.strokePath()
// Arrowhead
ctx.beginPath()
ctx.move(to: CGPoint(x: 512, y: 564))
ctx.addLine(to: CGPoint(x: 532, y: 546))
ctx.addLine(to: CGPoint(x: 510, y: 531))
ctx.strokePath()

// Hand-drawn arrow (node 2 -> node 3)
ctx.setStrokeColor(NSColor(calibratedRed: 0.91, green: 0.35, blue: 0.05, alpha: 1).cgColor)
ctx.beginPath()
ctx.move(to: CGPoint(x: 598, y: 472))
ctx.addQuadCurve(to: CGPoint(x: 560, y: 400), control: CGPoint(x: 596, y: 424))
ctx.strokePath()
ctx.beginPath()
ctx.move(to: CGPoint(x: 580, y: 410))
ctx.addLine(to: CGPoint(x: 558, y: 398))
ctx.addLine(to: CGPoint(x: 572, y: 378))
ctx.strokePath()

// Play triangle badge inside bottom-right of slide card
ctx.setFillColor(NSColor(calibratedRed: 0.41, green: 0.39, blue: 0.86, alpha: 1).cgColor)
ctx.fillEllipse(in: CGRect(x: 646, y: 344, width: 92, height: 92))
ctx.setFillColor(NSColor.white.cgColor)
ctx.beginPath()
ctx.move(to: CGPoint(x: 681, y: 412))
ctx.addLine(to: CGPoint(x: 716, y: 390))
ctx.addLine(to: CGPoint(x: 681, y: 368))
ctx.closePath()
ctx.fillPath()

ctx.restoreGState()

// Crisp 4-point Magic Move sparkle top-right!
func drawSparkle(cx: CGFloat, cy: CGFloat, r: CGFloat, color: CGColor) {
  ctx.saveGState()
  ctx.setFillColor(color)
  ctx.beginPath()
  ctx.move(to: CGPoint(x: cx, y: cy + r))
  ctx.addQuadCurve(to: CGPoint(x: cx + r, y: cy), control: CGPoint(x: cx + r * 0.18, y: cy + r * 0.18))
  ctx.addQuadCurve(to: CGPoint(x: cx, y: cy - r), control: CGPoint(x: cx + r * 0.18, y: cy - r * 0.18))
  ctx.addQuadCurve(to: CGPoint(x: cx - r, y: cy), control: CGPoint(x: cx - r * 0.18, y: cy - r * 0.18))
  ctx.addQuadCurve(to: CGPoint(x: cx, y: cy + r), control: CGPoint(x: cx - r * 0.18, y: cy + r * 0.18))
  ctx.closePath()
  ctx.fillPath()
  ctx.restoreGState()
}

drawSparkle(cx: 792, cy: 760, r: 58, color: NSColor(calibratedRed: 1.0, green: 0.84, blue: 0.28, alpha: 1).cgColor)
drawSparkle(cx: 722, cy: 812, r: 26, color: NSColor(calibratedWhite: 1, alpha: 0.92).cgColor)

// Subtle specular inner rim on squircle
ctx.addPath(squircle)
ctx.setStrokeColor(NSColor(calibratedWhite: 1, alpha: 0.22).cgColor)
ctx.setLineWidth(6)
ctx.strokePath()

ctx.restoreGState()
NSGraphicsContext.restoreGraphicsState()

let pngData = rep.representation(using: .png, properties: [:])!
try pngData.write(to: URL(fileURLWithPath: outputPath))
print("Generated icon PNG at \(outputPath)")
