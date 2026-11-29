import { createNavigationContainerRef } from '@react-navigation/native';

// Lets code outside the screens (notification taps, the desktop top bar)
// navigate and see the current screen.
export const navigationRef = createNavigationContainerRef();
