import Cocoa
import Network
import SQLite3
import UniformTypeIdentifiers
import WebKit

// ============================================================================
// Embedded Zero-Dependency Loopback Static HTTP Server (127.0.0.1)
// Serves bundled excalidraw-app/build over a stable localhost port so
// localStorage, IndexedDB, BroadcastChannel, Web Workers & fonts all work
// identically to a first-class web origin and persist across launches.
// ============================================================================

final class StaticHTTPServer: @unchecked Sendable {
  private let rootURL: URL
  private let queue = DispatchQueue(label: "com.excalideck.http", qos: .userInitiated)
  private var listener: NWListener?
  private(set) var port: UInt16 = 0

  init(rootURL: URL) {
    self.rootURL = rootURL.standardizedFileURL
  }

  func start() -> UInt16 {
    let candidatePorts: [UInt16] = Array(48721...48740) + [0]
    for candidate in candidatePorts {
      if let bound = tryStart(port: candidate) {
        self.port = bound
        return bound
      }
    }
    fatalError("Excalideck failed to bind a local loopback port")
  }

  func stop() {
    listener?.cancel()
    listener = nil
  }

  private func tryStart(port: UInt16) -> UInt16? {
    let params = NWParameters.tcp
    params.allowLocalEndpointReuse = true
    params.requiredLocalEndpoint = NWEndpoint.hostPort(
      host: NWEndpoint.Host("127.0.0.1"),
      port: port == 0 ? .any : NWEndpoint.Port(rawValue: port)!
    )

    guard let nwListener = try? NWListener(using: params) else {
      return nil
    }

    let semaphore = DispatchSemaphore(value: 0)
    var resolvedPort: UInt16?

    nwListener.stateUpdateHandler = { state in
      switch state {
      case .ready:
        resolvedPort = nwListener.port?.rawValue
        semaphore.signal()
      case .failed, .cancelled:
        semaphore.signal()
      default:
        break
      }
    }

    nwListener.newConnectionHandler = { [weak self] connection in
      self?.handleConnection(connection)
    }

    nwListener.start(queue: queue)
    _ = semaphore.wait(timeout: .now() + 2.0)

    if let bound = resolvedPort {
      self.listener = nwListener
      return bound
    } else {
      nwListener.cancel()
      return nil
    }
  }

  private func handleConnection(_ connection: NWConnection) {
    connection.start(queue: queue)
    receiveRequest(on: connection, buffer: Data())
  }

  private func receiveRequest(on connection: NWConnection, buffer: Data) {
    connection.receive(minimumIncompleteLength: 1, maximumLength: 65536) { [weak self] data, _, isComplete, error in
      guard let self = self else {
        connection.cancel()
        return
      }
      var acc = buffer
      if let data = data, !data.isEmpty {
        acc.append(data)
      }
      if let headerEnd = acc.range(of: Data("\r\n\r\n".utf8)) {
        let headerData = acc.subdata(in: 0..<headerEnd.lowerBound)
        self.respond(headerData: headerData, connection: connection)
        return
      }
      if isComplete || error != nil || acc.count > 131072 {
        connection.cancel()
        return
      }
      self.receiveRequest(on: connection, buffer: acc)
    }
  }

  private func respond(headerData: Data, connection: NWConnection) {
    guard let headerStr = String(data: headerData, encoding: .utf8),
          let requestLine = headerStr.components(separatedBy: "\r\n").first else {
      sendResponse(connection: connection, status: "400 Bad Request", contentType: "text/plain", body: Data("Bad Request".utf8), headOnly: false)
      return
    }

    let parts = requestLine.split(separator: " ")
    guard parts.count >= 2 else {
      sendResponse(connection: connection, status: "400 Bad Request", contentType: "text/plain", body: Data("Bad Request".utf8), headOnly: false)
      return
    }

    let method = String(parts[0]).uppercased()
    let rawTarget = String(parts[1])
    let headOnly = (method == "HEAD")

    let pathOnly = rawTarget.split(separator: "?", maxSplits: 1).first.map(String.init) ?? "/"
    let decodedPath = pathOnly.removingPercentEncoding ?? pathOnly
    let cleanRelative = decodedPath.hasPrefix("/") ? String(decodedPath.dropFirst()) : decodedPath

    var fileURL = rootURL.appendingPathComponent(cleanRelative.isEmpty ? "index.html" : cleanRelative).standardizedFileURL

    // Prevent directory traversal outside bundled web root
    if !fileURL.path.hasPrefix(rootURL.path) {
      sendResponse(connection: connection, status: "403 Forbidden", contentType: "text/plain", body: Data("Forbidden".utf8), headOnly: headOnly)
      return
    }

    var isDir: ObjCBool = false
    let exists = FileManager.default.fileExists(atPath: fileURL.path, isDirectory: &isDir)
    if exists && isDir.boolValue {
      fileURL = fileURL.appendingPathComponent("index.html")
    } else if !exists {
      // SPA fallback for client routes (e.g. /presenter)
      let ext = fileURL.pathExtension
      if ext.isEmpty {
        fileURL = rootURL.appendingPathComponent("index.html")
      } else {
        sendResponse(connection: connection, status: "404 Not Found", contentType: "text/plain", body: Data("Not Found".utf8), headOnly: headOnly)
        return
      }
    }

    guard let fileData = try? Data(contentsOf: fileURL) else {
      sendResponse(connection: connection, status: "404 Not Found", contentType: "text/plain", body: Data("Not Found".utf8), headOnly: headOnly)
      return
    }

    let mime = mimeType(for: fileURL.pathExtension.lowercased())
    sendResponse(connection: connection, status: "200 OK", contentType: mime, body: fileData, headOnly: headOnly)
  }

  private func sendResponse(
    connection: NWConnection,
    status: String,
    contentType: String,
    body: Data,
    headOnly: Bool
  ) {
    var headers = "HTTP/1.1 \(status)\r\n"
    headers += "Content-Type: \(contentType)\r\n"
    headers += "Content-Length: \(body.count)\r\n"
    headers += "Cache-Control: no-cache\r\n"
    headers += "Access-Control-Allow-Origin: *\r\n"
    headers += "Connection: close\r\n\r\n"

    var payload = Data(headers.utf8)
    if !headOnly {
      payload.append(body)
    }

    connection.send(content: payload, completion: .contentProcessed { _ in
      connection.cancel()
    })
  }

  private func mimeType(for ext: String) -> String {
    switch ext {
    case "html", "htm": return "text/html; charset=utf-8"
    case "js", "mjs", "cjs": return "application/javascript; charset=utf-8"
    case "css": return "text/css; charset=utf-8"
    case "json", "map": return "application/json; charset=utf-8"
    case "webmanifest": return "application/manifest+json; charset=utf-8"
    case "svg": return "image/svg+xml"
    case "png": return "image/png"
    case "jpg", "jpeg": return "image/jpeg"
    case "gif": return "image/gif"
    case "webp": return "image/webp"
    case "ico": return "image/x-icon"
    case "woff": return "font/woff"
    case "woff2": return "font/woff2"
    case "ttf": return "font/ttf"
    case "otf": return "font/otf"
    case "wasm": return "application/wasm"
    case "txt": return "text/plain; charset=utf-8"
    case "xml": return "application/xml; charset=utf-8"
    default: return "application/octet-stream"
    }
  }
}

// ============================================================================
// Native macOS Excalideck Window & App Delegate
// Supports Dual-Screen Presenter Console windows, native NSSavePanel exports,
// native NSOpenPanel imports, Fullscreen stage mode, and macOS Menu Bar.
// ============================================================================

/// Prevents a strong retain cycle between WKUserContentController and ExcalideckAppDelegate.
private final class WeakScriptMessageHandler: NSObject, WKScriptMessageHandler {
  weak var target: WKScriptMessageHandler?
  init(_ target: WKScriptMessageHandler) {
    self.target = target
  }
  func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage) {
    target?.userContentController(userContentController, didReceive: message)
  }
}

@MainActor
final class ExcalideckAppDelegate: NSObject, NSApplicationDelegate, NSWindowDelegate, WKUIDelegate, WKNavigationDelegate, WKScriptMessageHandler, WKDownloadDelegate {
  private var server: StaticHTTPServer!
  private var baseURL: URL!
  private var mainWindow: NSWindow?
  private var mainWebView: WKWebView?
  private var childWindows: [NSWindow] = []
  private var sharedConfig: WKWebViewConfiguration!

  func applicationDidFinishLaunching(_ notification: Notification) {
    guard let resourceURL = Bundle.main.resourceURL?.appendingPathComponent("web") else {
      fatalError("Missing bundled web resources in Excalideck.app/Contents/Resources/web")
    }

    // Reclaim any bloated WebKit SQLite WAL files BEFORE WKWebView opens WebsiteData
    checkpointBloatedWebKitLocalStorageWAL()

    server = StaticHTTPServer(rootURL: resourceURL)
    let port = server.start()
    baseURL = URL(string: "http://127.0.0.1:\(port)/")!

    sharedConfig = makeWebViewConfiguration()
    buildMenuBar()
    openMainWindow()
  }

  /// Checkpoints and truncates any WebKit LocalStorage SQLite WAL file > 4 MB
  /// before WKWebView starts up, reclaiming disk space from older builds safely.
  private func checkpointBloatedWebKitLocalStorageWAL() {
    let fm = FileManager.default
    guard let bundleId = Bundle.main.bundleIdentifier,
          let libURL = fm.urls(for: .libraryDirectory, in: .userDomainMask).first else {
      return
    }
    let dataRoot = libURL
      .appendingPathComponent("WebKit")
      .appendingPathComponent(bundleId)
      .appendingPathComponent("WebsiteData")
    guard fm.fileExists(atPath: dataRoot.path),
          let enumerator = fm.enumerator(
            at: dataRoot,
            includingPropertiesForKeys: [.fileSizeKey],
            options: [.skipsHiddenFiles]
          ) else {
      return
    }
    for case let fileURL as URL in enumerator {
      guard fileURL.lastPathComponent == "localstorage.sqlite3" else { continue }
      let walPath = fileURL.path + "-wal"
      guard let attrs = try? fm.attributesOfItem(atPath: walPath),
            let walSize = attrs[.size] as? NSNumber,
            walSize.int64Value > 4 * 1024 * 1024 else {
        continue
      }
      var db: OpaquePointer?
      if sqlite3_open_v2(fileURL.path, &db, SQLITE_OPEN_READWRITE, nil) == SQLITE_OK {
        sqlite3_busy_timeout(db, 1500)
        sqlite3_exec(db, "PRAGMA wal_checkpoint(TRUNCATE);", nil, nil, nil)
        sqlite3_close(db)
      }
    }
  }

  func applicationShouldTerminateAfterLastWindowClosed(_ sender: NSApplication) -> Bool {
    return false
  }

  func applicationShouldHandleReopen(_ sender: NSApplication, hasVisibleWindows flag: Bool) -> Bool {
    if !flag {
      openMainWindow()
    } else {
      mainWindow?.makeKeyAndOrderFront(nil)
    }
    return true
  }

  func applicationWillTerminate(_ notification: Notification) {
    // Tear down WebViews cleanly before stopping the loopback server so WebKit
    // flushes pending IndexedDB writes and checkpoints SQLite WAL files.
    let openChildren = childWindows
    childWindows.removeAll()
    for win in openChildren {
      tearDownWebView(in: win)
      win.delegate = nil
      win.close()
    }
    if let mainWin = mainWindow {
      tearDownWebView(in: mainWin)
      mainWin.delegate = nil
      mainWindow = nil
      mainWebView = nil
      mainWin.close()
    }
    sharedConfig?.userContentController.removeScriptMessageHandler(forName: "excalideckSaveFile")
    server?.stop()
  }

  private func tearDownWebView(in window: NSWindow) {
    if let wv = window.contentView as? WKWebView {
      wv.stopLoading()
      wv.uiDelegate = nil
      wv.navigationDelegate = nil
    }
  }

  private func makeWebViewConfiguration() -> WKWebViewConfiguration {
    let config = WKWebViewConfiguration()
    config.websiteDataStore = .default()
    config.preferences.isElementFullscreenEnabled = true
    config.preferences.javaScriptCanOpenWindowsAutomatically = true
    config.preferences.setValue(true, forKey: "developerExtrasEnabled")

    let contentController = WKUserContentController()
    contentController.add(WeakScriptMessageHandler(self), name: "excalideckSaveFile")
    config.userContentController = contentController
    return config
  }

  private func openMainWindow() {
    if let existing = mainWindow {
      existing.makeKeyAndOrderFront(nil)
      return
    }

    let screenFrame = NSScreen.main?.visibleFrame ?? NSRect(x: 0, y: 0, width: 1440, height: 900)
    let w = min(1480, screenFrame.width * 0.92)
    let h = min(940, screenFrame.height * 0.92)
    let x = screenFrame.midX - w / 2
    let y = screenFrame.midY - h / 2

    let window = NSWindow(
      contentRect: NSRect(x: x, y: y, width: w, height: h),
      styleMask: [.titled, .closable, .miniaturizable, .resizable],
      backing: .buffered,
      defer: false
    )
    // CRITICAL under ARC: NSWindow defaults to isReleasedWhenClosed = true (legacy MRR),
    // which over-releases the window when closed and crashes inside NSAutoreleasePool drain!
    window.isReleasedWhenClosed = false
    window.title = "Excalideck"
    window.minSize = NSSize(width: 960, height: 620)
    window.collectionBehavior = [.fullScreenPrimary]
    window.delegate = self

    let webView = WKWebView(frame: window.contentView!.bounds, configuration: sharedConfig)
    webView.autoresizingMask = [.width, .height]
    webView.uiDelegate = self
    webView.navigationDelegate = self
    webView.allowsBackForwardNavigationGestures = false
    if #available(macOS 13.3, *) {
      webView.isInspectable = true
    }

    window.contentView = webView
    window.makeKeyAndOrderFront(nil)
    NSApp.activate(ignoringOtherApps: true)

    mainWindow = window
    mainWebView = webView

    webView.load(URLRequest(url: baseURL))
  }

  func windowWillClose(_ notification: Notification) {
    guard let closed = notification.object as? NSWindow else { return }
    tearDownWebView(in: closed)
    closed.delegate = nil
    if closed === mainWindow {
      mainWindow = nil
      mainWebView = nil
    } else {
      childWindows.removeAll { $0 === closed }
    }
  }

  // MARK: - Dual-Screen Native Popup Windows (Presenter Console!)

  func webView(
    _ webView: WKWebView,
    createWebViewWith configuration: WKWebViewConfiguration,
    for navigationAction: WKNavigationAction,
    windowFeatures: WKWindowFeatures
  ) -> WKWebView? {
    if let targetURL = navigationAction.request.url,
       targetURL.host != "127.0.0.1" && targetURL.host != "localhost" {
      NSWorkspace.shared.open(targetURL)
      return nil
    }

    let isPresenter = navigationAction.request.url?.query?.contains("presenter=1") == true
    let w = CGFloat(windowFeatures.width?.doubleValue ?? (isPresenter ? 1280 : 1200))
    let h = CGFloat(windowFeatures.height?.doubleValue ?? (isPresenter ? 800 : 800))

    // Place Presenter Console on a secondary screen automatically if connected!
    let targetScreen = (isPresenter && NSScreen.screens.count > 1)
      ? NSScreen.screens[1]
      : (NSScreen.main ?? NSScreen.screens.first)
    let visible = targetScreen?.visibleFrame ?? NSRect(x: 80, y: 80, width: w, height: h)
    let winW = min(w, visible.width * 0.94)
    let winH = min(h, visible.height * 0.94)
    let frame = NSRect(
      x: visible.midX - winW / 2,
      y: visible.midY - winH / 2,
      width: winW,
      height: winH
    )

    let popup = NSWindow(
      contentRect: frame,
      styleMask: [.titled, .closable, .miniaturizable, .resizable],
      backing: .buffered,
      defer: false
    )
    // CRITICAL under ARC: prevent legacy extra release on close!
    popup.isReleasedWhenClosed = false
    popup.title = isPresenter ? "Excalideck — Presenter Console" : "Excalideck"
    popup.collectionBehavior = [.fullScreenPrimary]
    popup.delegate = self

    let childWebView = WKWebView(frame: popup.contentView!.bounds, configuration: configuration)
    childWebView.autoresizingMask = [.width, .height]
    childWebView.uiDelegate = self
    childWebView.navigationDelegate = self
    if #available(macOS 13.3, *) {
      childWebView.isInspectable = true
    }

    popup.contentView = childWebView
    popup.makeKeyAndOrderFront(nil)
    childWindows.append(popup)
    return childWebView
  }

  func webViewDidClose(_ webView: WKWebView) {
    webView.window?.close()
  }

  func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
    // Gracefully recover if WebKit's WebContent process is ever terminated under memory pressure
    webView.reload()
  }

  // MARK: - Navigation & External Links

  func webView(
    _ webView: WKWebView,
    decidePolicyFor navigationAction: WKNavigationAction,
    decisionHandler: @escaping (WKNavigationActionPolicy) -> Void
  ) {
    if navigationAction.shouldPerformDownload {
      decisionHandler(.download)
      return
    }
    if let url = navigationAction.request.url {
      let scheme = url.scheme?.lowercased() ?? ""
      if (scheme == "http" || scheme == "https"),
         url.host != "127.0.0.1" && url.host != "localhost" {
        NSWorkspace.shared.open(url)
        decisionHandler(.cancel)
        return
      }
    }
    decisionHandler(.allow)
  }

  func webView(
    _ webView: WKWebView,
    decidePolicyFor navigationResponse: WKNavigationResponse,
    decisionHandler: @escaping (WKNavigationResponsePolicy) -> Void
  ) {
    if !navigationResponse.canShowMIMEType {
      decisionHandler(.download)
    } else {
      decisionHandler(.allow)
    }
  }

  func webView(_ webView: WKWebView, navigationAction: WKNavigationAction, didBecome download: WKDownload) {
    download.delegate = self
  }

  func webView(_ webView: WKWebView, navigationResponse: WKNavigationResponse, didBecome download: WKDownload) {
    download.delegate = self
  }

  // MARK: - Native macOS File Save & Open Panels

  func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage) {
    guard message.name == "excalideckSaveFile",
          let dict = message.body as? [String: Any],
          let filename = dict["filename"] as? String,
          let base64 = dict["base64"] as? String,
          let data = Data(base64Encoded: base64) else {
      return
    }

    let panel = NSSavePanel()
    panel.nameFieldStringValue = filename
    panel.canCreateDirectories = true
    if let downloads = FileManager.default.urls(for: .downloadsDirectory, in: .userDomainMask).first {
      panel.directoryURL = downloads
    }

    let hostWindow = NSApp.keyWindow ?? mainWindow
    let handleSave: (NSApplication.ModalResponse) -> Void = { response in
      guard response == .OK, let dest = panel.url else { return }
      do {
        try data.write(to: dest, options: .atomic)
      } catch {
        let alert = NSAlert(error: error)
        alert.runModal()
      }
    }

    if let win = hostWindow {
      panel.beginSheetModal(for: win, completionHandler: handleSave)
    } else {
      handleSave(panel.runModal())
    }
  }

  func download(
    _ download: WKDownload,
    decideDestinationUsing response: URLResponse,
    suggestedFilename: String,
    completionHandler: @escaping (URL?) -> Void
  ) {
    let panel = NSSavePanel()
    panel.nameFieldStringValue = suggestedFilename
    panel.canCreateDirectories = true
    if let downloads = FileManager.default.urls(for: .downloadsDirectory, in: .userDomainMask).first {
      panel.directoryURL = downloads
    }
    if let win = NSApp.keyWindow ?? mainWindow {
      panel.beginSheetModal(for: win) { res in
        completionHandler(res == .OK ? panel.url : nil)
      }
    } else {
      completionHandler(panel.runModal() == .OK ? panel.url : nil)
    }
  }

  func webView(
    _ webView: WKWebView,
    runOpenPanelWith parameters: WKOpenPanelParameters,
    initiatedByFrame frame: WKFrameInfo,
    completionHandler: @escaping ([URL]?) -> Void
  ) {
    let panel = NSOpenPanel()
    panel.allowsMultipleSelection = parameters.allowsMultipleSelection
    panel.canChooseDirectories = parameters.allowsDirectories
    panel.canChooseFiles = true

    if let win = webView.window ?? mainWindow {
      panel.beginSheetModal(for: win) { res in
        completionHandler(res == .OK ? panel.urls : nil)
      }
    } else {
      completionHandler(panel.runModal() == .OK ? panel.urls : nil)
    }
  }

  func webView(
    _ webView: WKWebView,
    runJavaScriptAlertPanelWithMessage message: String,
    initiatedByFrame frame: WKFrameInfo,
    completionHandler: @escaping () -> Void
  ) {
    let alert = NSAlert()
    alert.messageText = "Excalideck"
    alert.informativeText = message
    alert.addButton(withTitle: "OK")
    alert.runModal()
    completionHandler()
  }

  func webView(
    _ webView: WKWebView,
    runJavaScriptConfirmPanelWithMessage message: String,
    initiatedByFrame frame: WKFrameInfo,
    completionHandler: @escaping (Bool) -> Void
  ) {
    let alert = NSAlert()
    alert.messageText = "Excalideck"
    alert.informativeText = message
    alert.addButton(withTitle: "OK")
    alert.addButton(withTitle: "Cancel")
    completionHandler(alert.runModal() == .alertFirstButtonReturn)
  }

  // MARK: - Native macOS Menu Bar

  private func buildMenuBar() {
    let mainMenu = NSMenu()

    // App Menu
    let appItem = NSMenuItem()
    mainMenu.addItem(appItem)
    let appMenu = NSMenu()
    appMenu.addItem(withTitle: "About Excalideck", action: #selector(showAbout), keyEquivalent: "")
    appMenu.addItem(.separator())
    appMenu.addItem(withTitle: "Hide Excalideck", action: #selector(NSApplication.hide(_:)), keyEquivalent: "h")
    let hideOthers = appMenu.addItem(withTitle: "Hide Others", action: #selector(NSApplication.hideOtherApplications(_:)), keyEquivalent: "h")
    hideOthers.keyEquivalentModifierMask = [.command, .option]
    appMenu.addItem(withTitle: "Show All", action: #selector(NSApplication.unhideAllApplications(_:)), keyEquivalent: "")
    appMenu.addItem(.separator())
    appMenu.addItem(withTitle: "Quit Excalideck", action: #selector(NSApplication.terminate(_:)), keyEquivalent: "q")
    appItem.submenu = appMenu

    // File Menu
    let fileItem = NSMenuItem()
    mainMenu.addItem(fileItem)
    let fileMenu = NSMenu(title: "File")
    fileMenu.addItem(withTitle: "New Excalideck Window", action: #selector(menuNewWindow), keyEquivalent: "n")
    let importItem = fileMenu.addItem(withTitle: "Import PowerPoint (.pptx) / excalidraw.com…", action: #selector(menuImportExcalidraw), keyEquivalent: "i")
    importItem.keyEquivalentModifierMask = [.command, .shift]
    let consoleItem = fileMenu.addItem(withTitle: "Open Presenter Console", action: #selector(menuOpenPresenterConsole), keyEquivalent: "p")
    consoleItem.keyEquivalentModifierMask = [.command, .shift]
    let exportItem = fileMenu.addItem(withTitle: "Export Deck (PPTX / PDF / HTML)…", action: #selector(menuExportDeck), keyEquivalent: "e")
    exportItem.keyEquivalentModifierMask = [.command, .shift]
    fileMenu.addItem(.separator())
    fileMenu.addItem(withTitle: "Close Window", action: #selector(NSWindow.performClose(_:)), keyEquivalent: "w")
    fileItem.submenu = fileMenu

    // Edit Menu (essential for standard macOS Cmd+C/V/X/Z/A inside WKWebView!)
    let editItem = NSMenuItem()
    mainMenu.addItem(editItem)
    let editMenu = NSMenu(title: "Edit")
    editMenu.addItem(withTitle: "Undo", action: Selector(("undo:")), keyEquivalent: "z")
    let redo = editMenu.addItem(withTitle: "Redo", action: Selector(("redo:")), keyEquivalent: "z")
    redo.keyEquivalentModifierMask = [.command, .shift]
    editMenu.addItem(.separator())
    editMenu.addItem(withTitle: "Cut", action: #selector(NSText.cut(_:)), keyEquivalent: "x")
    editMenu.addItem(withTitle: "Copy", action: #selector(NSText.copy(_:)), keyEquivalent: "c")
    editMenu.addItem(withTitle: "Paste", action: #selector(NSText.paste(_:)), keyEquivalent: "v")
    editMenu.addItem(withTitle: "Select All", action: #selector(NSText.selectAll(_:)), keyEquivalent: "a")
    editItem.submenu = editMenu

    // Presentation Menu
    let presItem = NSMenuItem()
    mainMenu.addItem(presItem)
    let presMenu = NSMenu(title: "Presentation")
    let playItem = presMenu.addItem(withTitle: "Present Spatial Deck", action: #selector(menuStartPresent), keyEquivalent: "\r")
    playItem.keyEquivalentModifierMask = [.command, .option]
    let autoItem = presMenu.addItem(withTitle: "✨ Automatica: Auto-Animate…", action: #selector(menuAutoAnimate), keyEquivalent: "a")
    autoItem.keyEquivalentModifierMask = [.command, .shift]
    let mapItem = presMenu.addItem(withTitle: "Bird's-Eye Spatial Overview", action: #selector(menuOverview), keyEquivalent: "g")
    mapItem.keyEquivalentModifierMask = [.command, .shift]
    let mdItem = presMenu.addItem(withTitle: "Generate from Markdown / Mermaid", action: #selector(menuMarkdownGen), keyEquivalent: "m")
    mdItem.keyEquivalentModifierMask = [.command, .shift]
    presItem.submenu = presMenu

    // View Menu
    let viewItem = NSMenuItem()
    mainMenu.addItem(viewItem)
    let viewMenu = NSMenu(title: "View")
    viewMenu.addItem(withTitle: "Reload Canvas", action: #selector(menuReload), keyEquivalent: "r")
    viewMenu.addItem(.separator())
    let fsItem = viewMenu.addItem(withTitle: "Toggle Full Screen", action: #selector(NSWindow.toggleFullScreen(_:)), keyEquivalent: "f")
    fsItem.keyEquivalentModifierMask = [.control, .command]
    viewItem.submenu = viewMenu

    // Window Menu
    let winItem = NSMenuItem()
    mainMenu.addItem(winItem)
    let winMenu = NSMenu(title: "Window")
    winMenu.addItem(withTitle: "Minimize", action: #selector(NSWindow.performMiniaturize(_:)), keyEquivalent: "m")
    winMenu.addItem(withTitle: "Zoom", action: #selector(NSWindow.performZoom(_:)), keyEquivalent: "")
    winMenu.addItem(.separator())
    winMenu.addItem(withTitle: "Bring All to Front", action: #selector(NSApplication.arrangeInFront(_:)), keyEquivalent: "")
    winItem.submenu = winMenu
    NSApp.windowsMenu = winMenu

    NSApp.mainMenu = mainMenu
  }

  @objc private func showAbout() {
    let alert = NSAlert()
    alert.messageText = "Excalideck"
    alert.informativeText = "Spatial infinite-canvas slide deck studio built on a forked Excalidraw engine.\n\n• Spatial Camera & Overview Map\n• Magic Move & Hand-Drawn Draw-On Builds\n• Dual-Screen Presenter Console\n• Local PDF, Standalone HTML & .excalideck Export"
    alert.addButton(withTitle: "Awesome")
    alert.runModal()
  }

  @objc private func menuNewWindow() {
    openMainWindow()
  }

  @objc private func menuReload() {
    (NSApp.keyWindow?.contentView as? WKWebView)?.reload()
  }

  @objc private func menuStartPresent() {
    mainWebView?.evaluateJavaScript(
      "document.querySelector('.excalideck-top-island button.is-primary')?.click();"
    )
  }

  @objc private func menuOpenPresenterConsole() {
    mainWebView?.evaluateJavaScript(
      "document.querySelector('.excalideck-top-island button[title*=\"Presenter Console\"]')?.click();"
    )
  }

  @objc private func menuOverview() {
    mainWebView?.evaluateJavaScript(
      "document.querySelector('.excalideck-top-island button[title*=\"Overview\"]')?.click();"
    )
  }

  @objc private func menuMarkdownGen() {
    mainWebView?.evaluateJavaScript(
      "document.querySelector('.excalideck-top-island button[title*=\"Markdown\"]')?.click();"
    )
  }

  @objc private func menuAutoAnimate() {
    mainWebView?.evaluateJavaScript(
      "document.querySelector('.excalideck-top-island button[title*=\"Automatica\"]')?.click();"
    )
  }

  @objc private func menuImportExcalidraw() {
    mainWebView?.evaluateJavaScript(
      "document.querySelector('.excalideck-top-island button[title*=\"Import\"]')?.click();"
    )
  }

  @objc private func menuExportDeck() {
    mainWebView?.evaluateJavaScript(
      "document.querySelector('.excalideck-top-island button[title*=\"Export\"]')?.click();"
    )
  }
}

// ============================================================================
// App Entrypoint
// ============================================================================

autoreleasepool {
  MainActor.assumeIsolated {
    let app = NSApplication.shared
    app.setActivationPolicy(.regular)
    let delegate = ExcalideckAppDelegate()
    app.delegate = delegate
    withExtendedLifetime(delegate) {
      app.run()
    }
  }
}
