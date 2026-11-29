package expo.modules.focoquestblocker

import android.app.AppOpsManager
import android.app.usage.UsageStatsManager
import android.graphics.Bitmap
import android.graphics.Canvas
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.os.Process
import android.provider.Settings
import android.util.Base64
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import org.json.JSONArray
import java.io.ByteArrayOutputStream
import java.util.Calendar

class FocoquestBlockerModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("FocoquestBlocker")

    Function("getLaunchableApps") {
      val context = requireContext()
      val intent = Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER)
      @Suppress("DEPRECATION")
      val activities = context.packageManager.queryIntentActivities(intent, 0)
      activities
        .asSequence()
        .mapNotNull { resolveInfo -> resolveInfo.activityInfo?.packageName?.let { resolveInfo to it } }
        .filter { (_, packageName) -> packageName != context.packageName }
        .filter { (resolveInfo, _) ->
          ((resolveInfo.activityInfo?.applicationInfo?.flags ?: 0) and android.content.pm.ApplicationInfo.FLAG_SYSTEM) == 0
        }
        .distinctBy { (_, packageName) -> packageName }
        .map { (resolveInfo, packageName) ->
          mapOf(
            "nome" to resolveInfo.loadLabel(context.packageManager).toString(),
            "pacoteAndroid" to packageName,
            "iconeUri" to iconeComoUri(resolveInfo.loadIcon(context.packageManager)),
          )
        }
        .sortedBy { it["nome"]?.lowercase() }
        .toList()
    }

    Function("getStatus") {
      val context = requireContext()
      mapOf(
        "acessoUso" to temAcessoDeUso(context),
        "acessibilidade" to acessibilidadeAtiva(context),
      )
    }

    Function("getBlockedSites") {
      val raw = requireContext()
        .getSharedPreferences(FocoquestAccessibilityService.PREFERENCES, Context.MODE_PRIVATE)
        .getString(FocoquestAccessibilityService.KEY_BLOCKED_SITES, "[]") ?: "[]"
      val values = JSONArray(raw)
      (0 until values.length()).mapNotNull { values.optString(it).takeIf(String::isNotBlank) }
    }

    Function("getBlockedKeywords") {
      val raw = requireContext()
        .getSharedPreferences(FocoquestAccessibilityService.PREFERENCES, Context.MODE_PRIVATE)
        .getString(FocoquestAccessibilityService.KEY_BLOCKED_KEYWORDS, "[]") ?: "[]"
      val values = JSONArray(raw)
      (0 until values.length()).mapNotNull { values.optString(it).takeIf(String::isNotBlank) }
    }

    Function("getTodayUsageStats") {
      val context = requireContext()
      if (!temAcessoDeUso(context)) return@Function emptyList<Map<String, Any>>()
      val calendario = Calendar.getInstance()
      calendario.set(Calendar.HOUR_OF_DAY, 0)
      calendario.set(Calendar.MINUTE, 0)
      calendario.set(Calendar.SECOND, 0)
      calendario.set(Calendar.MILLISECOND, 0)
      val inicio = calendario.timeInMillis
      val agora = System.currentTimeMillis()
      val gerente = context.getSystemService(Context.USAGE_STATS_SERVICE) as UsageStatsManager
      gerente.queryUsageStats(UsageStatsManager.INTERVAL_DAILY, inicio, agora)
        .groupBy { it.packageName }
        .map { (pacote, registros) ->
          mapOf("pacoteAndroid" to pacote, "minutos" to (registros.sumOf { it.totalTimeInForeground } / 60_000).toInt())
        }
        .filter { (it["minutos"] as Int) > 0 }
        .sortedByDescending { it["minutos"] as Int }
    }

    Function("configure") { apiBaseUrl: String, mappingsJson: String, blockedSitesJson: String ->
      val context = requireContext()
      val base = apiBaseUrl.trim().trimEnd('/')
      require(base.startsWith("http://") || base.startsWith("https://")) {
        "Informe uma URL HTTP(S) para a API do FocoQuest."
      }
      val mappings = JSONArray(mappingsJson)
      val salvou = context.getSharedPreferences(FocoquestAccessibilityService.PREFERENCES, Context.MODE_PRIVATE)
        .edit()
        .putString(FocoquestAccessibilityService.KEY_API_BASE, base)
        .putString(FocoquestAccessibilityService.KEY_MAPPINGS, mappings.toString())
        .putString(FocoquestAccessibilityService.KEY_BLOCKED_SITES, JSONArray(blockedSitesJson).toString())
        .commit()
      check(salvou) { "Não foi possível gravar as regras de bloqueio no Android." }
    }

    Function("configureBlockedKeywords") { blockedKeywordsJson: String ->
      val salvou = requireContext().getSharedPreferences(FocoquestAccessibilityService.PREFERENCES, Context.MODE_PRIVATE)
        .edit()
        .putString(FocoquestAccessibilityService.KEY_BLOCKED_KEYWORDS, JSONArray(blockedKeywordsJson).toString())
        .commit()
      check(salvou) { "Não foi possível gravar as palavras-chave no Android." }
    }

    Function("openUsageAccessSettings") {
      val context = requireContext()
      context.startActivity(
        Intent(Settings.ACTION_USAGE_ACCESS_SETTINGS)
          .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
          .setData(android.net.Uri.parse("package:${context.packageName}")),
      )
    }

    Function("openAccessibilitySettings") {
      requireContext().startActivity(
        Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK),
      )
    }
  }

  private fun requireContext(): Context = appContext.reactContext
    ?: throw IllegalStateException("Contexto Android indisponível.")

  private fun iconeComoUri(drawable: android.graphics.drawable.Drawable): String {
    val tamanho = 96
    val bitmap = Bitmap.createBitmap(tamanho, tamanho, Bitmap.Config.ARGB_8888)
    Canvas(bitmap).also { canvas ->
      drawable.setBounds(0, 0, tamanho, tamanho)
      drawable.draw(canvas)
    }
    val bytes = ByteArrayOutputStream().use { saida ->
      bitmap.compress(Bitmap.CompressFormat.PNG, 100, saida)
      saida.toByteArray()
    }
    bitmap.recycle()
    return "data:image/png;base64,${Base64.encodeToString(bytes, Base64.NO_WRAP)}"
  }

  private fun temAcessoDeUso(context: Context): Boolean {
    val appOps = context.getSystemService(Context.APP_OPS_SERVICE) as AppOpsManager
    @Suppress("DEPRECATION")
    return appOps.checkOpNoThrow(
      AppOpsManager.OPSTR_GET_USAGE_STATS,
      Process.myUid(),
      context.packageName,
    ) == AppOpsManager.MODE_ALLOWED
  }

  private fun acessibilidadeAtiva(context: Context): Boolean {
    val habilitado = Settings.Secure.getString(
      context.contentResolver,
      Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES,
    ) ?: return false
    val componente = ComponentName(context, FocoquestAccessibilityService::class.java).flattenToString()
    return habilitado.split(':').any { it.equals(componente, ignoreCase = true) }
  }
}
