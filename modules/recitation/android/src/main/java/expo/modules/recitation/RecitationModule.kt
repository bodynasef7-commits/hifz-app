package expo.modules.recitation

import ai.quranlab.tajweedformer.TajweedChunk
import ai.quranlab.tajweedformer.TajweedClient
import ai.quranlab.tajweedformer.TajweedError
import ai.quranlab.tajweedformer.TajweedEvent
import ai.quranlab.tajweedformer.TajweedModel
import ai.quranlab.tajweedformer.TajweedSession
import ai.quranlab.tajweedformer.TajweedSessionOptions
import expo.modules.kotlin.exception.CodedException
import expo.modules.kotlin.functions.Coroutine
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.cancel
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext

class RecitationException(message: String) : CodedException("ERR_RECITATION", message, null)

/** Thin bridge: the JS side owns every decision (alignment, mistakes). This only moves the SDK's output across. */
class RecitationModule : Module() {
  private var client: TajweedClient? = null
  private var model: TajweedModel? = null
  private var session: TajweedSession? = null
  private var take = 0
  @Volatile private var sentSettled = 0
  private val scope = CoroutineScope(SupervisorJob() + Dispatchers.Default)
  private val readers = mutableListOf<Job>()

  override fun definition() = ModuleDefinition {
    Name("Recitation")

    Events("onChunk", "onEvent", "onProgress")

    Function("isAvailable") { true }

    Function("configure") { key: String ->
      if (client != null) return@Function
      val context = appContext.reactContext?.applicationContext
        ?: throw RecitationException("no_context: the app context is not ready")
      try {
        client = TajweedClient(context, key)
      } catch (e: Throwable) {
        throw RecitationException(describe(e))
      }
    }

    AsyncFunction("prepare") Coroutine { ->
      val c = client ?: throw RecitationException("not_configured: configure(key) first")
      try {
        c.prefetch { done, total ->
          sendEvent("onProgress", mapOf("done" to done.toDouble(), "total" to total.toDouble()))
        }
        val m = c.model()
        model = m
        m.reference?.fetch()
        val tokens = m.tokens
        mapOf(
          "version" to m.version,
          "backend" to m.backend.name,
          "blank" to tokens.blank,
          "wordBar" to tokens.wordBar,
          "tokenNames" to tokens.names,
          "hasReference" to (m.reference?.isDownloaded ?: false),
        )
      } catch (e: Throwable) {
        throw RecitationException(describe(e))
      }
    }

    AsyncFunction("ayahWords") Coroutine { surah: Int, ayah: Int ->
      val reference = model?.reference ?: throw RecitationException("reference_missing: prepare() first")
      try {
        withContext(Dispatchers.IO) {
          reference.words(surah, ayah).map { w ->
            mapOf(
              "units" to w.units.toList(),
              "forms" to w.forms.map { it.units.toList() },
              "stoppableAfter" to w.stoppableAfter,
            )
          }
        }
      } catch (e: Throwable) {
        throw RecitationException(describe(e))
      }
    }

    AsyncFunction("start") Coroutine { endOnSilenceMs: Int? ->
      val m = model ?: throw RecitationException("not_prepared: prepare() first")
      closeSession(cancel = true)
      try {
        val options = TajweedSessionOptions(
          heads = listOf("log_probs", "conf"),
          endOnSilenceMs = endOnSilenceMs?.takeIf { it > 0 },
        )
        val s = m.listen(options)
        take += 1
        sentSettled = 0
        session = s
        val t = take
        readers += scope.launch { s.chunks.collect { forward(it, t) } }
        readers += scope.launch { s.events.collect { forward(it, t) } }
        t
      } catch (e: Throwable) {
        throw RecitationException(describe(e))
      }
    }

    AsyncFunction("stop") Coroutine { ->
      closeSession(cancel = false)
    }

    AsyncFunction("cancel") Coroutine { ->
      closeSession(cancel = true)
    }

    OnDestroy {
      scope.cancel()
    }
  }

  private suspend fun closeSession(cancel: Boolean) {
    val s = session ?: return
    session = null
    if (cancel) {
      s.cancel()
    } else {
      try { s.finish() } catch (_: Throwable) {}
    }
  }

  private fun forward(chunk: TajweedChunk, take: Int) {
    val decoded = chunk.decoded
    val base = minOf(sentSettled, decoded.tokens.size)
    val tail = decoded.tokens.subList(base, decoded.tokens.size).map { t ->
      mapOf(
        "id" to t.id,
        "name" to t.name,
        "firstMs" to t.firstMs.toDouble(),
        "lastMs" to t.lastMs.toDouble(),
        "confidence" to t.confidence.toDouble(),
      )
    }
    sentSettled = decoded.settled
    sendEvent(
      "onChunk",
      mapOf(
        "take" to take,
        "index" to chunk.index,
        "base" to base,
        "tokens" to tail,
        "settled" to decoded.settled,
        "isFinal" to decoded.isFinal,
        "speech" to chunk.speech,
        "endMs" to chunk.endMs.toDouble(),
      )
    )
  }

  private fun forward(event: TajweedEvent, take: Int) {
    val body = mutableMapOf<String, Any?>("take" to take)
    when (event) {
      is TajweedEvent.SpeechStarted -> { body["type"] = "speechStarted"; body["atMs"] = event.atMs.toDouble() }
      is TajweedEvent.SpeechEnded -> {
        body["type"] = "speechEnded"; body["atMs"] = event.atMs.toDouble(); body["silenceMs"] = event.silenceMs.toDouble()
      }
      is TajweedEvent.Interrupted -> body["type"] = "interrupted"
      is TajweedEvent.Resumed -> body["type"] = "resumed"
      is TajweedEvent.BackendChanged -> {
        sentSettled = 0
        body["type"] = "backendChanged"; body["reason"] = event.backend.name
      }
      is TajweedEvent.Ended -> {
        body["type"] = "ended"
        body["reason"] = event.reason.name.lowercase()
        event.error?.let { body["error"] = describe(it) }
      }
      else -> body["type"] = "other"
    }
    sendEvent("onEvent", body)
  }

  private fun describe(e: Throwable): String =
    if (e is TajweedError) "${e.code}: ${e.message}" else (e.message ?: e.toString())
}
