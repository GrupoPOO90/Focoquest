package expo.modules.focoquestblocker

import android.accessibilityservice.AccessibilityService
import android.graphics.Color
import android.graphics.PixelFormat
import android.graphics.Typeface
import android.net.Uri
import android.os.Handler
import android.os.Looper
import android.os.CountDownTimer
import android.view.Gravity
import android.view.View
import android.view.WindowManager
import android.view.accessibility.AccessibilityEvent
import android.view.accessibility.AccessibilityNodeInfo
import android.widget.Button
import android.widget.LinearLayout
import android.widget.TextView
import org.json.JSONArray
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URLEncoder
import java.net.URL
import java.util.concurrent.Executors

class FocoquestAccessibilityService : AccessibilityService() {
  companion object {
    const val PREFERENCES = "focoquest_blocker"
    const val KEY_API_BASE = "api_base"
    const val KEY_MAPPINGS = "package_mappings"
    const val KEY_BLOCKED_SITES = "blocked_sites"
    const val KEY_BLOCKED_KEYWORDS = "blocked_keywords"
    private const val PAUSA_MS = 10_000L
    private val NAVEGADORES = setOf(
      "com.android.chrome",
      "com.chrome.beta",
      "com.chrome.dev",
      "com.sec.android.app.sbrowser",
      "org.mozilla.firefox",
      "org.mozilla.fenix",
      "com.brave.browser",
      "com.microsoft.emmx",
      "com.opera.browser",
    )
  }

  private data class ApiReply(val status: Int, val body: JSONObject)
  private data class Tentativa(val appId: String, val id: Long, val motivo: String)

  private val worker = Executors.newSingleThreadExecutor()
  private val mainHandler = Handler(Looper.getMainLooper())
  @Volatile private var ultimoPacote: String? = null
  private var sessaoUsoId: Long? = null
  private var tentativaAtual: Tentativa? = null
  private var overlay: View? = null
  private var countdown: CountDownTimer? = null
  private var avisoView: TextView? = null
  private var liberarButton: Button? = null
  @Volatile private var tipoOverlay: String? = null
  @Volatile private var pacoteComSiteBloqueado: String? = null
  @Volatile private var siteBloqueadoAtual: String? = null
  private var ultimaConsultaDeEndereco = 0L
  @Volatile private var ultimoEnderecoContado: String? = null
  @Volatile private var enderecoComLimite: String? = null
  @Volatile private var sitesAgendados: Set<String> = emptySet()
  @Volatile private var palavrasAgendadas: Set<String> = emptySet()
  private val atualizarRegras = object : Runnable {
    override fun run() {
      worker.execute {
        val resposta = request("GET", "/regras-web-ativas")
        if (resposta?.status == 200) {
          val sites = resposta.body.optJSONArray("sites") ?: JSONArray()
          val palavras = resposta.body.optJSONArray("palavras") ?: JSONArray()
          sitesAgendados = (0 until sites.length()).mapNotNull { normalizarHost(sites.optString(it)) }.toSet()
          palavrasAgendadas = (0 until palavras.length()).mapNotNull {
            palavras.optString(it).trim().takeIf { palavra -> palavra.length >= 2 }
          }.toSet()
          runOnMain {
            val pacote = ultimoPacote
            if (pacote in NAVEGADORES) verificarSiteVisivel(pacote!!)
          }
        }
        val pacote = ultimoPacote
        val appId = pacote?.let { mapeamentoDePacotes()[it] }
        if (appId != null && sessaoUsoId != null) {
          val limite = request("GET", "/limites/${segmento(appId)}")
          if (limite?.status == 200 && limite.body.optString("status") == "ESTOURADO") {
            fecharSessaoAtual()
            runOnMain {
              if (ultimoPacote == pacote && tipoOverlay != "SITE") mostrarOverlayLimite(appId)
            }
          }
        }
      }
      mainHandler.postDelayed(this, 5000)
    }
  }

  override fun onServiceConnected() {
    super.onServiceConnected()
    mainHandler.post(atualizarRegras)
  }

  override fun onAccessibilityEvent(event: AccessibilityEvent?) {
    event ?: return
    val pacote = event.packageName?.toString() ?: return

    if (pacoteComSiteBloqueado != null && pacote != pacoteComSiteBloqueado &&
      event.eventType == AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED) {
      pacoteComSiteBloqueado = null
      siteBloqueadoAtual = null
      if (tipoOverlay == "SITE") esconderOverlay()
    }
    if (event.eventType == AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED && pacote !in NAVEGADORES && pacote != packageName) {
      ultimoEnderecoContado = null
      enderecoComLimite = null
    }
    if (pacote in NAVEGADORES) {
      val agora = System.currentTimeMillis()
      val consultar = event.eventType == AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED ||
        ((event.eventType == AccessibilityEvent.TYPE_WINDOW_CONTENT_CHANGED || event.eventType == AccessibilityEvent.TYPE_VIEW_TEXT_CHANGED) && agora - ultimaConsultaDeEndereco >= 350L)
      if (consultar) {
        ultimaConsultaDeEndereco = agora
        verificarSiteVisivel(pacote)
      }
    }

    if (event.eventType != AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED) return
    if (pacote == ultimoPacote) return
    ultimoPacote = pacote
    worker.execute { processarMudancaDeApp(pacote) }
  }

  private fun processarMudancaDeApp(pacote: String) {
    fecharSessaoAtual()
    if (pacote == pacoteComSiteBloqueado && siteBloqueadoAtual != null) return
    if (pacote == packageName) {
      tentativaAtual = null
      runOnMain { esconderOverlay() }
      return
    }

    val appId = mapeamentoDePacotes()[pacote]
    if (appId == null) {
      tentativaAtual = null
      runOnMain { if (tipoOverlay != "SITE") esconderOverlay() }
      return
    }

    val resposta = request("POST", "/apps/${segmento(appId)}/abrir")
    if (ultimoPacote != pacote) return
    if (resposta == null) {
      tentativaAtual = null
      runOnMain { if (tipoOverlay != "SITE") esconderOverlay() }
      return // Sem rede, deixa a pessoa continuar usando o app.
    }
    if (resposta.status == 423) {
      if (resposta.body.optString("motivo") == "CONTAGEM") {
        tentativaAtual = null
        runOnMain { if (ultimoPacote == pacote && tipoOverlay != "SITE") mostrarOverlayLimite(appId, true) }
        return
      }
      val tentativaId = resposta.body.optLong("tentativaId", -1L)
      if (tentativaId <= 0L) {
        runOnMain { if (tipoOverlay != "SITE") esconderOverlay() }
        return
      }
      val motivo = resposta.body.optString("motivo", "AGENDA")
      if (motivo == "META") {
        tentativaAtual = null
        runOnMain { if (ultimoPacote == pacote && tipoOverlay != "SITE") mostrarOverlayLimite(appId) }
        return
      }
      tentativaAtual = Tentativa(appId, tentativaId, motivo)
      val label = try {
        packageManager.getApplicationLabel(packageManager.getApplicationInfo(pacote, 0)).toString()
      } catch (_: Exception) {
        pacote
      }
      runOnMain { if (ultimoPacote == pacote && tipoOverlay != "SITE") mostrarOverlay(label, motivo) }
      return
    }
    if (resposta.status in 200..299) {
      sessaoUsoId = resposta.body.optLong("sessaoUsoId").takeIf { it > 0L }
      tentativaAtual = null
      runOnMain { if (tipoOverlay != "SITE") esconderOverlay() }
    }
  }

  private fun verificarSiteVisivel(pacote: String) {
    val endereco = encontrarEnderecoVisivel(rootInActiveWindow) ?: return
    val host = normalizarHost(endereco) ?: return
    if (enderecoComLimite != endereco) enderecoComLimite = null
    val site = (listaDeSitesBloqueados() + sitesAgendados).firstOrNull { regra -> host == regra || host.endsWith(".$regra") }
    val enderecoDecodificado = try { java.net.URLDecoder.decode(endereco, "UTF-8") } catch (_: Exception) { endereco }
    val palavra = if (site == null) (listaDePalavrasBloqueadas() + palavrasAgendadas).firstOrNull {
      endereco.contains(it, ignoreCase = true) || enderecoDecodificado.contains(it, ignoreCase = true)
    } else null
    val bloqueio = site ?: palavra?.let { "Palavra-chave: $it" }
    if (bloqueio != null) {
      pacoteComSiteBloqueado = pacote
      mostrarOverlaySite(bloqueio)
    } else if (tipoOverlay == "SITE" && enderecoComLimite == null) {
      pacoteComSiteBloqueado = null
      siteBloqueadoAtual = null
      esconderOverlay()
    }
    if (bloqueio == null && ultimoEnderecoContado != endereco) {
      ultimoEnderecoContado = endereco
      worker.execute {
        val resposta = request("POST", "/limites-aberturas-web/visitar", JSONObject().put("endereco", endereco))
        if (resposta == null || resposta.status !in 200..299) {
          if (ultimoEnderecoContado == endereco) ultimoEnderecoContado = null
        } else if (resposta.body.optBoolean("bloqueado")) {
          val valor = resposta.body.optString("valor", host)
          runOnMain {
            if (ultimoEnderecoContado == endereco && ultimoPacote == pacote) {
              enderecoComLimite = endereco
              pacoteComSiteBloqueado = pacote
              mostrarOverlaySite("Limite de acessos: $valor")
            }
          }
        }
      }
    }
  }

  private fun encontrarEnderecoVisivel(root: AccessibilityNodeInfo?): String? {
    if (root == null) return null
    var visitados = 0
    fun buscar(no: AccessibilityNodeInfo, profundidade: Int): String? {
      if (profundidade > 12 || visitados >= 350) return null
      visitados += 1
      val id = no.viewIdResourceName.orEmpty().lowercase()
      val campoDeEndereco = id.contains("url") || id.contains("address") || id.contains("location")
      if (campoDeEndereco) {
        val texto = no.text?.toString() ?: no.contentDescription?.toString()
        if (!texto.isNullOrBlank()) return texto
      }
      for (indice in 0 until no.childCount) {
        val filho = no.getChild(indice) ?: continue
        val encontrado = buscar(filho, profundidade + 1)
        if (encontrado != null) return encontrado
      }
      return null
    }
    return try {
      buscar(root, 0)
    } catch (_: Exception) {
      null
    }
  }

  private fun normalizarHost(valor: String): String? {
    val texto = valor.trim().trimEnd('.')
    if (texto.isBlank() || texto.contains(' ')) return null
    val uri = Uri.parse(if (texto.contains("://")) texto else "https://$texto")
    val host = uri.host?.lowercase()?.removePrefix("www.")?.trimEnd('.') ?: return null
    if (host.isBlank() || !host.contains('.')) return null
    return host
  }

  private fun listaDeSitesBloqueados(): Set<String> {
    val bruto = getSharedPreferences(PREFERENCES, MODE_PRIVATE).getString(KEY_BLOCKED_SITES, "[]") ?: "[]"
    return try {
      val itens = JSONArray(bruto)
      buildSet {
        for (indice in 0 until itens.length()) {
          val dominio = normalizarHost(itens.optString(indice))
          if (dominio != null) add(dominio)
        }
      }
    } catch (_: Exception) {
      emptySet()
    }
  }

  private fun listaDePalavrasBloqueadas(): Set<String> {
    val bruto = getSharedPreferences(PREFERENCES, MODE_PRIVATE).getString(KEY_BLOCKED_KEYWORDS, "[]") ?: "[]"
    return try {
      val itens = JSONArray(bruto)
      buildSet {
        for (indice in 0 until itens.length()) {
          val palavra = itens.optString(indice).trim().lowercase()
          if (palavra.length >= 2) add(palavra)
        }
      }
    } catch (_: Exception) {
      emptySet()
    }
  }

  private fun fecharSessaoAtual() {
    val id = sessaoUsoId ?: return
    request("POST", "/usos/$id/fechar")
    sessaoUsoId = null
  }

  private fun mapeamentoDePacotes(): Map<String, String> {
    val raw = getSharedPreferences(PREFERENCES, MODE_PRIVATE).getString(KEY_MAPPINGS, "[]") ?: "[]"
    return try {
      val entries = JSONArray(raw)
      buildMap {
        for (index in 0 until entries.length()) {
          val item = entries.optJSONObject(index) ?: continue
          val packageName = item.optString("pacoteAndroid")
          val appId = item.optString("appId")
          if (packageName.isNotBlank() && appId.isNotBlank()) put(packageName, appId)
        }
      }
    } catch (_: Exception) {
      emptyMap()
    }
  }

  private fun apiBase(): String? = getSharedPreferences(PREFERENCES, MODE_PRIVATE)
    .getString(KEY_API_BASE, null)
    ?.trimEnd('/')

  private fun request(method: String, route: String, body: JSONObject? = null): ApiReply? {
    val base = apiBase() ?: return null
    var connection: HttpURLConnection? = null
    return try {
      connection = (URL(base + route).openConnection() as HttpURLConnection).apply {
        requestMethod = method
        connectTimeout = 2500
        readTimeout = 2500
        setRequestProperty("Accept", "application/json")
        if (body != null) {
          doOutput = true
          setRequestProperty("Content-Type", "application/json; charset=utf-8")
          outputStream.use { it.write(body.toString().toByteArray(Charsets.UTF_8)) }
        }
      }
      val status = connection.responseCode
      val stream = if (status in 200..299) connection.inputStream else connection.errorStream
      val content = stream?.bufferedReader()?.use { it.readText() }.orEmpty()
      ApiReply(status, if (content.isBlank()) JSONObject() else JSONObject(content))
    } catch (_: Exception) {
      null
    } finally {
      connection?.disconnect()
    }
  }

  private fun segmento(valor: String): String = URLEncoder.encode(valor, Charsets.UTF_8.name())

  private fun mostrarOverlay(nomeApp: String, motivo: String) {
    esconderOverlay()
    val root = LinearLayout(this).apply {
      orientation = LinearLayout.VERTICAL
      gravity = Gravity.CENTER
      setPadding(dp(28), dp(36), dp(28), dp(36))
      setBackgroundColor(Color.rgb(30, 30, 42))
      isClickable = true
      isFocusable = true
    }
    val badge = texto("PAUSA CONSCIENTE", 13, Color.rgb(187, 134, 252), true)
    val title = texto("Hora de voltar ao foco", 28, Color.rgb(232, 230, 240), true).apply {
      gravity = Gravity.CENTER
      setPadding(0, dp(20), 0, dp(12))
    }
    val appText = texto(nomeApp, 18, Color.rgb(232, 230, 240), true).apply {
      gravity = Gravity.CENTER
    }
    val reason = texto(textoDoMotivo(motivo), 15, Color.rgb(169, 166, 184), false).apply {
      gravity = Gravity.CENTER
      setPadding(0, dp(14), 0, dp(30))
    }
    val voltar = Button(this).apply {
      text = "Voltar para o início"
      setTextColor(Color.rgb(232, 230, 240))
      setBackgroundColor(Color.rgb(44, 44, 62))
      setOnClickListener { performGlobalAction(GLOBAL_ACTION_HOME) }
    }
    val liberar = Button(this).apply {
      text = "Respire por 10 segundos"
      isEnabled = false
      setTextColor(Color.rgb(26, 17, 36))
      setBackgroundColor(Color.rgb(187, 134, 252))
      setOnClickListener { ignorarPausa() }
    }
    liberarButton = liberar
    avisoView = texto("Se ainda quiser abrir, a liberação dura 5 minutos.", 13, Color.rgb(169, 166, 184), false).apply {
      gravity = Gravity.CENTER
      setPadding(0, dp(14), 0, 0)
    }
    root.addView(badge, parametrosConteudo())
    root.addView(title, parametrosConteudo())
    root.addView(appText, parametrosConteudo())
    root.addView(reason, parametrosConteudo())
    root.addView(voltar, parametrosBotao())
    root.addView(liberar, parametrosBotao())
    root.addView(avisoView, parametrosConteudo())

    val params = WindowManager.LayoutParams(
      WindowManager.LayoutParams.MATCH_PARENT,
      WindowManager.LayoutParams.MATCH_PARENT,
      WindowManager.LayoutParams.TYPE_ACCESSIBILITY_OVERLAY,
      WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN or WindowManager.LayoutParams.FLAG_LAYOUT_NO_LIMITS,
      PixelFormat.TRANSLUCENT,
    ).apply { gravity = Gravity.CENTER }
    try {
      (getSystemService(WINDOW_SERVICE) as WindowManager).addView(root, params)
      overlay = root
      tipoOverlay = "APP"
      iniciarContagem()
    } catch (_: Exception) {
      overlay = null
    }
  }

  private fun mostrarOverlaySite(alvo: String) {
    if (tipoOverlay == "SITE" && siteBloqueadoAtual == alvo && overlay != null) return
    siteBloqueadoAtual = alvo
    esconderOverlay()
    val root = LinearLayout(this).apply {
      orientation = LinearLayout.VERTICAL
      gravity = Gravity.CENTER
      setPadding(dp(28), dp(36), dp(28), dp(36))
      setBackgroundColor(Color.rgb(30, 30, 42))
      isClickable = true
      isFocusable = true
    }
    val tituloAlvo = if (alvo.startsWith("Palavra-chave:")) "PALAVRA-CHAVE BLOQUEADA" else "SITE BLOQUEADO"
    root.addView(texto(tituloAlvo, 13, Color.rgb(187, 134, 252), true).apply { gravity = Gravity.CENTER }, parametrosConteudo())
    root.addView(texto("Hora de voltar ao foco", 26, Color.rgb(232, 230, 240), true).apply {
      gravity = Gravity.CENTER
      setPadding(0, dp(20), 0, dp(12))
    }, parametrosConteudo())
    root.addView(texto(alvo, 17, Color.rgb(232, 230, 240), true).apply {
      gravity = Gravity.CENTER
      setPadding(0, 0, 0, dp(26))
    }, parametrosConteudo())
    root.addView(Button(this).apply {
      text = "Voltar para a página anterior"
      setTextColor(Color.rgb(26, 17, 36))
      setBackgroundColor(Color.rgb(187, 134, 252))
      setOnClickListener { performGlobalAction(GLOBAL_ACTION_BACK) }
    }, parametrosBotao())

    val params = WindowManager.LayoutParams(
      WindowManager.LayoutParams.MATCH_PARENT,
      WindowManager.LayoutParams.MATCH_PARENT,
      WindowManager.LayoutParams.TYPE_ACCESSIBILITY_OVERLAY,
      WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN or WindowManager.LayoutParams.FLAG_LAYOUT_NO_LIMITS,
      PixelFormat.TRANSLUCENT,
    ).apply { gravity = Gravity.CENTER }
    try {
      (getSystemService(WINDOW_SERVICE) as WindowManager).addView(root, params)
      overlay = root
      tipoOverlay = "SITE"
    } catch (_: Exception) {
      overlay = null
      tipoOverlay = null
    }
  }

  private fun mostrarOverlayLimite(appId: String, contagem: Boolean = false) {
    val nome = try {
      val pacote = mapeamentoDePacotes().entries.firstOrNull { it.value == appId }?.key
      if (pacote == null) appId else packageManager.getApplicationLabel(packageManager.getApplicationInfo(pacote, 0)).toString()
    } catch (_: Exception) { appId }
    mostrarOverlay(nome, if (contagem) "CONTAGEM" else "META")
    countdown?.cancel()
    liberarButton?.visibility = View.GONE
    avisoView?.text = "O aplicativo ficará bloqueado até o próximo dia ou até você alterar o limite."
  }

  private fun iniciarContagem() {
    countdown?.cancel()
    countdown = object : CountDownTimer(PAUSA_MS, 1000L) {
      override fun onTick(millisUntilFinished: Long) {
        liberarButton?.text = "Respire por ${((millisUntilFinished + 999) / 1000)} segundos"
      }

      override fun onFinish() {
        liberarButton?.isEnabled = true
        liberarButton?.text = "Abrir por 5 minutos"
        avisoView?.text = "Você decide. A pausa será liberada pelo FocoQuest."
      }
    }.start()
  }

  private fun ignorarPausa() {
    val tentativa = tentativaAtual ?: return
    liberarButton?.isEnabled = false
    avisoView?.text = "Confirmando a liberação…"
    worker.execute {
      var resposta = request("POST", "/tentativas/${tentativa.id}/ignorar")
      if (resposta?.status == 422 && resposta.body.optString("erro") == "PAUSA_INCOMPLETA") {
        Thread.sleep(1100)
        resposta = request("POST", "/tentativas/${tentativa.id}/ignorar")
      }
      if (resposta != null && resposta.status in 200..299) {
        val abertura = request("POST", "/apps/${segmento(tentativa.appId)}/abrir")
        if (abertura != null && abertura.status in 200..299) {
          sessaoUsoId = abertura.body.optLong("sessaoUsoId").takeIf { it > 0L }
          tentativaAtual = null
          runOnMain { esconderOverlay() }
          return@execute
        }
      }
      runOnMain {
        liberarButton?.isEnabled = true
        avisoView?.text = "Não foi possível liberar agora. Confira a conexão e tente novamente."
      }
    }
  }

  private fun esconderOverlay() {
    countdown?.cancel()
    countdown = null
    val current = overlay ?: return
    try {
      (getSystemService(WINDOW_SERVICE) as WindowManager).removeView(current)
    } catch (_: Exception) {
      // A tela já foi removida pelo Android.
    }
    overlay = null
    tipoOverlay = null
    avisoView = null
    liberarButton = null
  }

  private fun texto(text: String, size: Int, color: Int, bold: Boolean): TextView = TextView(this).apply {
    this.text = text
    textSize = size.toFloat()
    setTextColor(color)
    if (bold) typeface = Typeface.DEFAULT_BOLD
  }

  private fun parametrosConteudo() = LinearLayout.LayoutParams(
    LinearLayout.LayoutParams.MATCH_PARENT,
    LinearLayout.LayoutParams.WRAP_CONTENT,
  )

  private fun parametrosBotao() = LinearLayout.LayoutParams(
    LinearLayout.LayoutParams.MATCH_PARENT,
    dp(54),
  ).apply { setMargins(0, dp(8), 0, dp(8)) }

  private fun dp(value: Int): Int = (value * resources.displayMetrics.density).toInt()

  private fun textoDoMotivo(motivo: String): String = when (motivo) {
    "FOCO" -> "Um bloco de foco está em andamento."
    "META" -> "O limite diário deste app foi atingido."
    "CONTAGEM" -> "O limite diário de aberturas deste app foi atingido."
    else -> "Este app está bloqueado pelo seu perfil de horário."
  }

  private fun runOnMain(action: () -> Unit) {
    if (Looper.myLooper() == Looper.getMainLooper()) action() else mainHandler.post(action)
  }

  override fun onInterrupt() {
    runOnMain { esconderOverlay() }
  }

  override fun onDestroy() {
    mainHandler.removeCallbacks(atualizarRegras)
    runOnMain { esconderOverlay() }
    worker.shutdownNow()
    super.onDestroy()
  }
}
