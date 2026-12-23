package io.estudapro.app

import android.app.Activity
import android.content.Intent
import android.net.Uri
import android.provider.OpenableColumns
import androidx.activity.result.ActivityResult
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.ActivityCallback
import com.getcapacitor.annotation.CapacitorPlugin
import java.io.File
import java.io.FileOutputStream
import java.util.UUID

/**
 * Plugin nativo Kotlin para Storage Access Framework (SAF), Menu Compartilhar
 * e gerenciamento seguro do diretório privado EstudaPro/ no Android.
 *
 * Não solicita permissões irrestritas de armazenamento (MANAGE_EXTERNAL_STORAGE).
 * Aplica limite de tamanho e sanitiza nomes de arquivos.
 */
@CapacitorPlugin(name = "EstudaProFiles")
class EstudaProFilesPlugin : Plugin() {

    private var pendingDocument: JSObject? = null

    private val maxImportBytes: Long = 50L * 1024L * 1024L // 50 MB (cobre PDF + .sdocx compactado)

    private fun rootDir(): File {
        val dir = File(context.filesDir, "EstudaPro")
        if (!dir.exists()) dir.mkdirs()
        return dir
    }

    private fun subDir(name: String): File {
        val dir = File(rootDir(), name)
        if (!dir.exists()) dir.mkdirs()
        return dir
    }

    private fun folderSize(dir: File): Long {
        if (!dir.exists()) return 0L
        return dir.walkTopDown().filter { it.isFile }.sumOf { it.length() }
    }

    private fun sanitizeFileName(raw: String?): String {
        val base = (raw ?: "documento.pdf")
            .replace(Regex("[^a-zA-Z0-9._\\- ]"), "_")
            .trim()
        return if (base.isEmpty()) "documento.pdf" else base.take(120)
    }

    private fun copyUriToPrivateDir(uri: Uri, fallbackMime: String?): JSObject {
        val resolver = context.contentResolver
        var displayName = "documento.pdf"
        var declaredSize = -1L

        resolver.query(uri, arrayOf(OpenableColumns.DISPLAY_NAME, OpenableColumns.SIZE), null, null, null)?.use { cursor ->
            if (cursor.moveToFirst()) {
                val nameIdx = cursor.getColumnIndex(OpenableColumns.DISPLAY_NAME)
                val sizeIdx = cursor.getColumnIndex(OpenableColumns.SIZE)
                if (nameIdx >= 0 && !cursor.isNull(nameIdx)) displayName = cursor.getString(nameIdx)
                if (sizeIdx >= 0 && !cursor.isNull(sizeIdx)) declaredSize = cursor.getLong(sizeIdx)
            }
        }

        if (declaredSize > maxImportBytes) {
            throw SecurityException("Arquivo acima do limite permitido de 50 MB.")
        }

        val safeName = sanitizeFileName(displayName)
        val mime = resolver.getType(uri) ?: fallbackMime ?: "application/octet-stream"
        val destFile = File(subDir("documents"), "${UUID.randomUUID()}_$safeName")

        var copied = 0L
        resolver.openInputStream(uri)?.use { input ->
            FileOutputStream(destFile).use { output ->
                val buffer = ByteArray(16 * 1024)
                while (true) {
                    val read = input.read(buffer)
                    if (read <= 0) break
                    copied += read
                    if (copied > maxImportBytes) {
                        destFile.delete()
                        throw SecurityException("Arquivo excedeu o limite permitido durante a cópia.")
                    }
                    output.write(buffer, 0, read)
                }
            }
        } ?: throw IllegalStateException("Não foi possível ler o arquivo selecionado.")

        val obj = JSObject()
        obj.put("name", safeName)
        obj.put("mimeType", mime)
        obj.put("sizeBytes", copied)
        obj.put("localPath", destFile.absolutePath)
        return obj
    }

    fun handleIncomingIntent(intent: Intent?) {
        if (intent == null) return
        val action = intent.action ?: return
        val uri: Uri? = when (action) {
            Intent.ACTION_VIEW -> intent.data
            Intent.ACTION_SEND -> {
                @Suppress("DEPRECATION")
                intent.getParcelableExtra(Intent.EXTRA_STREAM)
            }
            else -> null
        }
        if (uri == null) return
        try {
            val imported = copyUriToPrivateDir(uri, intent.type)
            pendingDocument = imported
            notifyListeners("incomingDocument", imported)
        } catch (_: Exception) {
            // Falha silenciosa e segura; nunca expõe caminhos internos em logs
        }
    }

    @PluginMethod
    fun pickDocument(call: PluginCall) {
        val intent = Intent(Intent.ACTION_OPEN_DOCUMENT).apply {
            addCategory(Intent.CATEGORY_OPENABLE)
            type = "*/*"
            putExtra(
                Intent.EXTRA_MIME_TYPES,
                arrayOf("application/pdf", "application/zip", "application/octet-stream")
            )
            addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
        }
        startActivityForResult(call, intent, "onDocumentPicked")
    }

    @ActivityCallback
    private fun onDocumentPicked(call: PluginCall?, result: ActivityResult) {
        if (call == null) return
        if (result.resultCode != Activity.RESULT_OK || result.data?.data == null) {
            call.resolve(JSObject())
            return
        }
        try {
            val uri = result.data!!.data!!
            call.resolve(copyUriToPrivateDir(uri, null))
        } catch (e: Exception) {
            call.reject(e.message ?: "Erro ao importar arquivo.")
        }
    }

    @PluginMethod
    fun consumePendingIntent(call: PluginCall) {
        val doc = pendingDocument
        pendingDocument = null
        call.resolve(doc ?: JSObject())
    }

    @PluginMethod
    fun getStorageSummary(call: PluginCall) {
        val summary = JSObject()
        summary.put("documentsBytes", folderSize(subDir("documents")))
        summary.put("annotationsBytes", folderSize(subDir("annotations")))
        summary.put("cacheBytes", folderSize(subDir("cache")))
        summary.put("rootPath", "EstudaPro/")
        call.resolve(summary)
    }

    @PluginMethod
    fun clearCache(call: PluginCall) {
        val cacheDir = subDir("cache")
        val before = folderSize(cacheDir)
        cacheDir.deleteRecursively()
        cacheDir.mkdirs()
        val ret = JSObject()
        ret.put("clearedBytes", before)
        call.resolve(ret)
    }
}
