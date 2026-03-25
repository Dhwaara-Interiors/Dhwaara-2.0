import { registerRootComponent } from 'expo';
import App from './App';

// registerRootComponent calls AppRegistry.registerComponent('main', () => App)
// and also ensures the proper environment is set up.
// This is the official Expo entry point for non-expo-router apps.
registerRootComponent(App);
