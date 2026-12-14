import ExpoModulesCore
import TajweedFormer

/// Thin bridge: the JS side owns every decision (alignment, mistakes). This only moves the SDK's output across.
public class RecitationModule: Module {
  private var client: TajweedClient?
  private var model: TajweedModel?
  private var session: TajweedSession?
  private var take = 0
  private var sentSettled = 0
  private var readers: [Task<Void, Never>] = []

  public func definition() -> ModuleDefinition {
    Name("Recitation")

    Events("onChunk", "onEvent", "onProgress")

    Function("isAvailable") { true }

    Function("configure") { (key: String) in
      if self.client != nil { return }
      do {
        self.client = try TajweedClient(key: key)
      } catch {
        throw Exception(name: "ERR_RECITATION", description: Self.describe(error))
      }
    }

    AsyncFunction("prepare") { () async throws -> [String: Any] in
      guard let client = self.client else {
        throw Exception(name: "ERR_RECITATION", description: "not_configured: configure(key) first")
      }
      do {
        try await client.prefetch(onProgress: { [weak self] done, total in
          self?.sendEvent("onProgress", ["done": Double(done), "total": Double(total)])
        })
        let model = try await client.model()
        self.model = model
        try await model.reference?.fetch()
        let tokens = model.tokens
        let backend = await model.backend
        return [
          "version": model.version,
          "backend": backend.name,
          "blank": tokens.blank,
          "wordBar": tokens.wordBar ?? -1,
          "tokenNames": (0..<tokens.count).map { tokens.name($0) },
          "hasReference": model.reference?.isDownloaded ?? false,
        ]
      } catch {
        throw Exception(name: "ERR_RECITATION", description: Self.describe(error))
      }
    }

    AsyncFunction("ayahWords") { (surah: Int, ayah: Int) async throws -> [[String: Any]] in
      guard let reference = self.model?.reference else {
        throw Exception(name: "ERR_RECITATION", description: "reference_missing: prepare() first")
      }
      do {
        let words = try await Task.detached { try reference.words(surah: surah, ayah: ayah) }.value
        return words.map { w in
          [
            "units": w.units,
            "forms": w.forms.map { $0.units },
            "stoppableAfter": w.stoppableAfter,
          ]
        }
      } catch {
        throw Exception(name: "ERR_RECITATION", description: Self.describe(error))
      }
    }

    AsyncFunction("start") { (endOnSilenceMs: Int?) async throws -> Int in
      guard let model = self.model else {
        throw Exception(name: "ERR_RECITATION", description: "not_prepared: prepare() first")
      }
      await self.closeSession(cancel: true)
      do {
        var options = TajweedSessionOptions(heads: ["log_probs", "conf"])
        if let ms = endOnSilenceMs, ms > 0 { options.endOnSilenceMs = ms }
        let session = try await model.listen(options: options)
        self.take += 1
        self.sentSettled = 0
        self.session = session
        let take = self.take
        self.readers = [
          Task { [weak self] in
            for await chunk in session.chunks { self?.forward(chunk, take: take) }
          },
          Task { [weak self] in
            for await event in session.events { self?.forward(event, take: take) }
          },
        ]
        return take
      } catch {
        throw Exception(name: "ERR_RECITATION", description: Self.describe(error))
      }
    }

    AsyncFunction("stop") { () async in
      await self.closeSession(cancel: false)
    }

    AsyncFunction("cancel") { () async in
      await self.closeSession(cancel: true)
    }
  }

  private func closeSession(cancel: Bool) async {
    guard let session = self.session else { return }
    self.session = nil
    if cancel {
      await session.cancel()
    } else {
      _ = try? await session.finish()
    }
  }

  private func forward(_ chunk: TajweedChunk, take: Int) {
    let decoded = chunk.decoded
    let base = min(sentSettled, decoded.tokens.count)
    let tail = decoded.tokens[base...].map { t -> [String: Any] in
      [
        "id": t.id,
        "name": t.name,
        "firstMs": t.firstMs,
        "lastMs": t.lastMs,
        "confidence": t.confidence ?? -1,
      ]
    }
    sentSettled = decoded.settled
    sendEvent("onChunk", [
      "take": take,
      "index": chunk.index,
      "base": base,
      "tokens": Array(tail),
      "settled": decoded.settled,
      "isFinal": decoded.isFinal,
      "speech": chunk.speech,
      "endMs": chunk.endMs,
    ])
  }

  private func forward(_ event: TajweedEvent, take: Int) {
    var body: [String: Any] = ["take": take]
    switch event {
    case .speechStarted(let atMs):
      body["type"] = "speechStarted"; body["atMs"] = atMs
    case .speechEnded(let atMs, let silenceMs):
      body["type"] = "speechEnded"; body["atMs"] = atMs; body["silenceMs"] = silenceMs
    case .interrupted(let cause):
      body["type"] = "interrupted"; body["reason"] = cause.rawValue
    case .resumed:
      body["type"] = "resumed"
    case .backendChanged(let backend, _):
      // the chunks from here on replace what was sent: resend the whole take from the next chunk
      sentSettled = 0
      body["type"] = "backendChanged"; body["reason"] = backend.name
    case .ended(let reason):
      body["type"] = "ended"
      switch reason {
      case .silence: body["reason"] = "silence"
      case .background: body["reason"] = "background"
      case .hidden: body["reason"] = "hidden"
      case .interrupted: body["reason"] = "interrupted"
      case .sourceEnd: body["reason"] = "sourceEnd"
      case .limit: body["reason"] = "limit"
      case .error(let error):
        body["reason"] = "error"
        body["error"] = Self.describe(error)
      @unknown default: body["reason"] = "other"
      }
    @unknown default:
      body["type"] = "other"
    }
    sendEvent("onEvent", body)
  }

  private static func describe(_ error: Error) -> String {
    if let e = error as? TajweedError { return "\(e.code): \(e.message)" }
    return "\(error)"
  }
}
