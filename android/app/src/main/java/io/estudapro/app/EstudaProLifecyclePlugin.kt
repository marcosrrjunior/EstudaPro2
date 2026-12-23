package io.estudapro.app

import android.content.pm.PackageManager
import android.content.res.Configuration
import android.os.Build
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin

/**
 * Plugin nativo Kotlin para ciclo de vida (pausa/retomada do cronômetro individual),
 * detecção básica de Samsung DeX e encaminhamento hierárquico do botão Voltar.
 */
@CapacitorPlugin(name = "EstudaProLifecycle")
class EstudaProLifecyclePlugin : Plugin() {

    @PluginMethod
    fun getAppInfo(call: PluginCall) {
        val pm = context.packageManager
        val info = try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                pm.getPackageInfo(context.packageName, PackageManager.PackageInfoFlags.of(0))
            } else {
                @Suppress("DEPRECATION")
                pm.getPackageInfo(context.packageName, 0)
            }
        } catch (_: Exception) {
            null
        }

        val config = context.resources.configuration
        val isDeX = try {
            val field = Configuration::class.java.getField("semDesktopModeEnabled")
            field.getInt(config) == 1
        } catch (_: Exception) {
            false
        }

        val ret = JSObject()
        ret.put("versionName", info?.versionName ?: "0.1.0")
        val code = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
            info?.longVersionCode ?: 1L
        } else {
            @Suppress("DEPRECATION")
            (info?.versionCode ?: 1).toLong()
        }
        ret.put("versionCode", code)
        ret.put("sdkInt", Build.VERSION.SDK_INT)
        ret.put("isDeX", isDeX)
        call.resolve(ret)
    }

    fun emitLifecycle(state: String) {
        val payload = JSObject()
        payload.put("state", state)
        notifyListeners("lifecycleState", payload)
    }

    fun emitBackButton() {
        val payload = JSObject()
        payload.put("canGoBack", true)
        notifyListeners("backButton", payload)
    }
}
