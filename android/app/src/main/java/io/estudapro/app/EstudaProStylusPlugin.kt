package io.estudapro.app

import android.content.pm.PackageManager
import android.view.MotionEvent
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin

/**
 * Plugin nativo Kotlin para diferenciação de entrada da Samsung S Pen via MotionEvent.
 * Detecta TOOL_TYPE_STYLUS, TOOL_TYPE_ERASER, TOOL_TYPE_FINGER, TOOL_TYPE_MOUSE,
 * botões laterais (PRIMARY/SECONDARY), pressão (AXIS_PRESSURE) e inclinação (AXIS_TILT).
 *
 * Não presume suporte automático de rejeição de palma; emite sinais estruturados
 * e garante evento stylusCancel em cancelamentos ou perda de foco.
 */
@CapacitorPlugin(name = "EstudaProStylus")
class EstudaProStylusPlugin : Plugin() {

    @PluginMethod
    fun getCapabilities(call: PluginCall) {
        val pm = context.packageManager
        val ret = JSObject()
        ret.put("nativeBridge", true)
        ret.put("hasTouchScreen", pm.hasSystemFeature(PackageManager.FEATURE_TOUCHSCREEN))
        ret.put("supportsPressure", true)
        ret.put("supportsTilt", true)
        call.resolve(ret)
    }

    fun handleMotionEvent(event: MotionEvent) {
        val actionMasked = event.actionMasked
        val actionIndex = event.actionIndex
        val toolType = event.getToolType(actionIndex)

        // Emite eventos prioritariamente para caneta, borracha e hover com botão lateral
        val isStylusOrEraser = toolType == MotionEvent.TOOL_TYPE_STYLUS ||
            toolType == MotionEvent.TOOL_TYPE_ERASER
        if (!isStylusOrEraser && actionMasked != MotionEvent.ACTION_CANCEL) {
            return
        }

        if (actionMasked == MotionEvent.ACTION_CANCEL) {
            notifyListeners("stylusCancel", JSObject())
            return
        }

        val toolName = when (toolType) {
            MotionEvent.TOOL_TYPE_STYLUS -> "stylus"
            MotionEvent.TOOL_TYPE_ERASER -> "eraser"
            MotionEvent.TOOL_TYPE_FINGER -> "finger"
            MotionEvent.TOOL_TYPE_MOUSE -> "mouse"
            else -> "unknown"
        }

        val buttonState = event.buttonState
        val primaryBtn = (buttonState and MotionEvent.BUTTON_STYLUS_PRIMARY) != 0
        val secondaryBtn = (buttonState and MotionEvent.BUTTON_STYLUS_SECONDARY) != 0
        val isHover = actionMasked == MotionEvent.ACTION_HOVER_ENTER ||
            actionMasked == MotionEvent.ACTION_HOVER_MOVE ||
            actionMasked == MotionEvent.ACTION_HOVER_EXIT

        val payload = JSObject()
        payload.put("pointerId", event.getPointerId(actionIndex))
        payload.put("tool", toolName)
        payload.put("action", MotionEvent.actionToString(actionMasked))
        payload.put("source", event.source)
        payload.put("x", event.getX(actionIndex).toDouble())
        payload.put("y", event.getY(actionIndex).toDouble())
        payload.put("pressure", event.getAxisValue(MotionEvent.AXIS_PRESSURE, actionIndex).toDouble())
        payload.put("tiltX", event.getAxisValue(MotionEvent.AXIS_TILT, actionIndex).toDouble())
        payload.put("tiltY", event.getAxisValue(MotionEvent.AXIS_ORIENTATION, actionIndex).toDouble())
        payload.put("contactWidth", event.getTouchMajor(actionIndex).toDouble())
        payload.put("contactHeight", event.getTouchMinor(actionIndex).toDouble())
        payload.put("primaryButtonPressed", primaryBtn)
        payload.put("secondaryButtonPressed", secondaryBtn)
        payload.put("isHovering", isHover)
        payload.put("timestampMs", event.eventTime)

        notifyListeners("stylusEvent", payload)
    }

    fun emitCancel() {
        notifyListeners("stylusCancel", JSObject())
    }
}
