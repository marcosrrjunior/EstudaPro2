package io.estudapro.app;

import android.content.Intent;
import android.os.Bundle;
import android.view.MotionEvent;
import androidx.activity.OnBackPressedCallback;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.PluginHandle;

public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        registerPlugin(EstudaProStylusPlugin.class);
        registerPlugin(EstudaProFilesPlugin.class);
        registerPlugin(EstudaProLifecyclePlugin.class);
        super.onCreate(savedInstanceState);

        // Encaminha botão/gesto Voltar para a camada de prioridade da interface EstudaPro.
        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                EstudaProLifecyclePlugin lifecycle = getLifecyclePlugin();
                if (lifecycle != null) {
                    lifecycle.emitBackButton();
                } else {
                    setEnabled(false);
                    getOnBackPressedDispatcher().onBackPressed();
                    setEnabled(true);
                }
            }
        });

        EstudaProFilesPlugin files = getFilesPlugin();
        if (files != null) {
            files.handleIncomingIntent(getIntent());
        }
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        EstudaProFilesPlugin files = getFilesPlugin();
        if (files != null) {
            files.handleIncomingIntent(intent);
        }
    }

    @Override
    public boolean dispatchTouchEvent(MotionEvent event) {
        EstudaProStylusPlugin stylus = getStylusPlugin();
        if (stylus != null) {
            stylus.handleMotionEvent(event);
        }
        return super.dispatchTouchEvent(event);
    }

    @Override
    public boolean dispatchGenericMotionEvent(MotionEvent event) {
        EstudaProStylusPlugin stylus = getStylusPlugin();
        if (stylus != null) {
            stylus.handleMotionEvent(event);
        }
        return super.dispatchGenericMotionEvent(event);
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (!hasFocus) {
            EstudaProStylusPlugin stylus = getStylusPlugin();
            if (stylus != null) {
                stylus.emitCancel();
            }
        }
    }

    @Override
    public void onResume() {
        super.onResume();
        EstudaProLifecyclePlugin lifecycle = getLifecyclePlugin();
        if (lifecycle != null) {
            lifecycle.emitLifecycle("active");
        }
    }

    @Override
    public void onPause() {
        EstudaProLifecyclePlugin lifecycle = getLifecyclePlugin();
        if (lifecycle != null) {
            lifecycle.emitLifecycle("paused");
        }
        EstudaProStylusPlugin stylus = getStylusPlugin();
        if (stylus != null) {
            stylus.emitCancel();
        }
        super.onPause();
    }

    @Override
    public void onStop() {
        EstudaProLifecyclePlugin lifecycle = getLifecyclePlugin();
        if (lifecycle != null) {
            lifecycle.emitLifecycle("stopped");
        }
        super.onStop();
    }

    private EstudaProStylusPlugin getStylusPlugin() {
        if (getBridge() == null) return null;
        PluginHandle handle = getBridge().getPlugin("EstudaProStylus");
        return handle != null ? (EstudaProStylusPlugin) handle.getInstance() : null;
    }

    private EstudaProFilesPlugin getFilesPlugin() {
        if (getBridge() == null) return null;
        PluginHandle handle = getBridge().getPlugin("EstudaProFiles");
        return handle != null ? (EstudaProFilesPlugin) handle.getInstance() : null;
    }

    private EstudaProLifecyclePlugin getLifecyclePlugin() {
        if (getBridge() == null) return null;
        PluginHandle handle = getBridge().getPlugin("EstudaProLifecycle");
        return handle != null ? (EstudaProLifecyclePlugin) handle.getInstance() : null;
    }
}
