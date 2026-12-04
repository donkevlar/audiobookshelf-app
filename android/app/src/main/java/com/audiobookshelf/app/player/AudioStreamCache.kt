package com.audiobookshelf.app.player

import android.content.Context
import android.util.Log
import com.google.android.exoplayer2.C
import com.google.android.exoplayer2.database.StandaloneDatabaseProvider
import com.google.android.exoplayer2.upstream.DataSource
import com.google.android.exoplayer2.upstream.DefaultHttpDataSource
import com.google.android.exoplayer2.upstream.DefaultLoadErrorHandlingPolicy
import com.google.android.exoplayer2.upstream.HttpDataSource
import com.google.android.exoplayer2.upstream.LoadErrorHandlingPolicy
import com.google.android.exoplayer2.upstream.cache.CacheDataSource
import com.google.android.exoplayer2.upstream.cache.LeastRecentlyUsedCacheEvictor
import com.google.android.exoplayer2.upstream.cache.SimpleCache
import java.io.File

/**
 * Process-wide LRU disk cache (150 MB) for direct-play audiobook streams.
 * Combined with stable MediaItem customCacheKey values, byte ranges (including M4B moov atoms
 * and recently played chapters) are reused across seeks, pauses, reconnects, and app restarts
 * against both forked and production Audiobookshelf servers.
 */
object AudioStreamCache {
  private const val TAG = "AudioStreamCache"
  private const val CACHE_DIR_NAME = "exo_stream_cache"
  private const val MAX_CACHE_BYTES = 150L * 1024L * 1024L // 150 MB (~3-5 hrs of audiobook audio)

  @Volatile
  private var simpleCache: SimpleCache? = null

  @Synchronized
  fun getCache(context: Context): SimpleCache? {
    simpleCache?.let { return it }
    return try {
      val appCtx = context.applicationContext
      val cacheDir = File(appCtx.cacheDir, CACHE_DIR_NAME)
      val evictor = LeastRecentlyUsedCacheEvictor(MAX_CACHE_BYTES)
      val databaseProvider = StandaloneDatabaseProvider(appCtx)
      SimpleCache(cacheDir, evictor, databaseProvider).also {
        simpleCache = it
        Log.d(TAG, "Initialized ExoPlayer stream cache at ${cacheDir.absolutePath} (${MAX_CACHE_BYTES / (1024 * 1024)} MB)")
      }
    } catch (e: Exception) {
      Log.w(TAG, "Unable to initialize ExoPlayer stream cache; streaming directly without disk cache", e)
      null
    }
  }

  fun buildHttpDataSourceFactory(
    userAgent: String,
    headers: Map<String, String>? = null
  ): DefaultHttpDataSource.Factory {
    val factory = DefaultHttpDataSource.Factory()
      .setUserAgent(userAgent)
      .setAllowCrossProtocolRedirects(true)
      .setConnectTimeoutMs(15_000)
      .setReadTimeoutMs(20_000)
    if (!headers.isNullOrEmpty()) {
      factory.setDefaultRequestProperties(headers)
    }
    return factory
  }

  fun wrapWithCache(context: Context, upstreamFactory: DataSource.Factory): DataSource.Factory {
    val cache = getCache(context) ?: return upstreamFactory
    return CacheDataSource.Factory()
      .setCache(cache)
      .setUpstreamDataSourceFactory(upstreamFactory)
      .setFlags(CacheDataSource.FLAG_IGNORE_CACHE_ON_ERROR)
  }
}

/**
 * Audiobook-tuned ExoPlayer load error policy:
 * - Retries transient cellular/network IO errors up to 6 times with capped backoff (1s..5s)
 * - Fails fast on permanent HTTP 4xx errors (401/403/404/410) so expired sessions recover immediately
 */
class AudiobookLoadErrorHandlingPolicy : DefaultLoadErrorHandlingPolicy(6) {
  override fun getRetryDelayMsFor(loadErrorInfo: LoadErrorHandlingPolicy.LoadErrorInfo): Long {
    val exception = loadErrorInfo.exception
    if (exception is HttpDataSource.InvalidResponseCodeException) {
      val code = exception.responseCode
      if (code == 401 || code == 403 || code == 404 || code == 410) {
        return C.TIME_UNSET
      }
    }
    val superDelay = super.getRetryDelayMsFor(loadErrorInfo)
    if (superDelay == C.TIME_UNSET) {
      return C.TIME_UNSET
    }
    return (loadErrorInfo.errorCount * 1000L).coerceAtMost(5000L)
  }
}
