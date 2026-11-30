package com.pianozerotopro.app;

import android.Manifest;
import android.content.pm.PackageManager;
import android.os.Bundle;
import android.webkit.PermissionRequest;
import androidx.annotation.NonNull;
import androidx.core.app.ActivityCompat;
import androidx.core.content.ContextCompat;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.BridgeWebChromeClient;

public class MainActivity extends BridgeActivity {

    private static final int REQUEST_RECORD_AUDIO_CODE = 1001;
    private PermissionRequest pendingAudioPermissionRequest;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        if (!hasAudioPermissions()) {
            ActivityCompat.requestPermissions(
                this,
                new String[] {
                    Manifest.permission.RECORD_AUDIO,
                    Manifest.permission.MODIFY_AUDIO_SETTINGS,
                },
                REQUEST_RECORD_AUDIO_CODE
            );
        }

        if (this.bridge != null && this.bridge.getWebView() != null) {
            this.bridge.getWebView().setWebChromeClient(
                new BridgeWebChromeClient(this.bridge) {
                    @Override
                    public void onPermissionRequest(final PermissionRequest request) {
                        runOnUiThread(() -> {
                            boolean requestsAudio = false;
                            for (String resource : request.getResources()) {
                                if (PermissionRequest.RESOURCE_AUDIO_CAPTURE.equals(resource)) {
                                    requestsAudio = true;
                                    break;
                                }
                            }

                            if (!requestsAudio) {
                                super.onPermissionRequest(request);
                                return;
                            }

                            if (hasAudioPermissions()) {
                                request.grant(request.getResources());
                            } else {
                                pendingAudioPermissionRequest = request;
                                ActivityCompat.requestPermissions(
                                    MainActivity.this,
                                    new String[] {
                                        Manifest.permission.RECORD_AUDIO,
                                        Manifest.permission.MODIFY_AUDIO_SETTINGS,
                                    },
                                    REQUEST_RECORD_AUDIO_CODE
                                );
                            }
                        });
                    }
                }
            );
        }
    }

    @Override
    public void onRequestPermissionsResult(
        int requestCode,
        @NonNull String[] permissions,
        @NonNull int[] grantResults
    ) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);
        if (requestCode == REQUEST_RECORD_AUDIO_CODE && pendingAudioPermissionRequest != null) {
            PermissionRequest request = pendingAudioPermissionRequest;
            pendingAudioPermissionRequest = null;
            if (hasAudioPermissions()) {
                request.grant(request.getResources());
            } else {
                request.deny();
            }
        }
    }

    private boolean hasAudioPermissions() {
        return (
            ContextCompat.checkSelfPermission(this, Manifest.permission.RECORD_AUDIO) ==
            PackageManager.PERMISSION_GRANTED
        );
    }
}
