package com.muslim.companion;

import android.os.Bundle;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(NoorMediaPlugin.class);
        super.onCreate(savedInstanceState);
    }
}
