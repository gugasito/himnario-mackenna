package org.ucbmackenna.himnario;

import android.net.Uri;
import android.os.Bundle;
import android.os.SystemClock;
import android.webkit.WebView;
import android.widget.Toast;
import androidx.activity.OnBackPressedCallback;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowInsetsCompat;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    private long lastBackPress;
    private String lastBackUrl;
    private int lastBackHistoryIndex = -1;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        observeKeyboardInsets();
        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                if (getBridge() == null) return;
                WebView webView = getBridge().getWebView();
                String url = webView.getUrl();
                Uri uri = url == null ? null : Uri.parse(url);
                String path = uri == null ? null : uri.getPath();
                if (path == null) return;

                if (!path.isEmpty() && !path.equals("/")) {
                    lastBackPress = 0;
                    lastBackUrl = url;
                    lastBackHistoryIndex = -1;
                    if (path.equals("/himnos") || path.startsWith("/himno/")) {
                        webView.evaluateJavascript("window.dispatchEvent(new Event('himnario:android-back'));", null);
                        return;
                    }
                    if (webView.canGoBack()) webView.goBack();
                    else webView.loadUrl(uri.buildUpon().path("/").query(null).fragment(null).build().toString());
                    return;
                }

                long now = SystemClock.elapsedRealtime();
                int historyIndex = webView.copyBackForwardList().getCurrentIndex();
                if (!url.equals(lastBackUrl) || historyIndex != lastBackHistoryIndex || now - lastBackPress > 2000) {
                    lastBackPress = now;
                    lastBackUrl = url;
                    lastBackHistoryIndex = historyIndex;
                    Toast.makeText(MainActivity.this, "Pulsa Atrás otra vez para salir", Toast.LENGTH_SHORT).show();
                } else {
                    finish();
                }
            }
        });
    }

    private void observeKeyboardInsets() {
        if (getBridge() == null) return;
        WebView webView = getBridge().getWebView();
        ViewCompat.setOnApplyWindowInsetsListener(webView, (view, insets) -> {
            boolean keyboardOpen = insets.isVisible(WindowInsetsCompat.Type.ime());
            webView.evaluateJavascript(
                "document.body.classList.toggle('android-keyboard-open', " + keyboardOpen + ");",
                null
            );
            return insets;
        });
        ViewCompat.requestApplyInsets(webView);
    }

    @Override
    public void onPause() {
        lastBackPress = 0;
        lastBackUrl = null;
        lastBackHistoryIndex = -1;
        super.onPause();
    }
}
