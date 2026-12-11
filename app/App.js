import React from 'react';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AppProvider } from './src/store';
import Root from './src/nav';

export default function App() {
  return (
    <SafeAreaProvider>
      <StatusBar style="light" backgroundColor="#0B2B5E" />
      <AppProvider><Root /></AppProvider>
    </SafeAreaProvider>
  );
}
