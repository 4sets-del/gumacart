import { Dimensions, Platform } from 'react-native';

// Web version: the app is designed for phones, so on a wide screen the whole
// page becomes a phone-width column in the middle, on the app's dark green.
//   - The page (body) is the column. Its CSS transform makes pop-ups, sheets,
//     the tour and photo viewers (which are attached to the body and use
//     position: fixed) stay inside the column instead of the whole window.
//   - Screens size their cards and photos from Dimensions, so it reports the
//     column's width instead of the browser window's.
// Imported first in App.js, before any screen reads Dimensions.
export const WEB_MAX_WIDTH = 480;

if (Platform.OS === 'web' && typeof document !== 'undefined') {
  const style = document.createElement('style');
  style.textContent = `
    html { height: 100%; background: #0B3A1C; }
    body {
      height: 100%; width: 100%; max-width: ${WEB_MAX_WIDTH}px; margin: 0 auto;
      overflow: hidden; transform: translateZ(0);
      box-shadow: 0 0 40px rgba(0, 0, 0, 0.35);
    }
    #root { height: 100%; }
  `;
  document.head.appendChild(style);

  const get = Dimensions.get.bind(Dimensions);
  Dimensions.get = (dim) => {
    const d = get(dim);
    return d && d.width > WEB_MAX_WIDTH ? { ...d, width: WEB_MAX_WIDTH } : d;
  };
}
