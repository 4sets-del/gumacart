import { Dimensions, Platform } from 'react-native';
import { IS_DESKTOP, COLUMN_WIDTH } from './layout';

// Web version sizing. Imported first in App.js, before any screen reads
// Dimensions.
//   - Computers (IS_DESKTOP): the desktop layout (top bar, wide pages; see
//     utils/layout.js and navigation/DesktopShell.js). Screens designed for
//     phones sit in a centred column, so Dimensions reports that column's
//     width to them; wide screens use PAGE_WIDTH instead.
//   - Tablets and in-between widths: the page itself becomes a phone-width
//     column on dark green. Its CSS transform keeps pop-ups (attached to the
//     page with position: fixed) inside the column.
//   - Phones: nothing changes.
export const WEB_MAX_WIDTH = 480;

if (Platform.OS === 'web' && typeof document !== 'undefined') {
  const style = document.createElement('style');
  style.textContent = IS_DESKTOP
    ? `html, body, #root { height: 100%; } body { overflow: hidden; }`
    : `
    html { height: 100%; background: #0B3A1C; }
    body {
      height: 100%; width: 100%; max-width: ${WEB_MAX_WIDTH}px; margin: 0 auto;
      overflow: hidden; transform: translateZ(0);
      box-shadow: 0 0 40px rgba(0, 0, 0, 0.35);
    }
    #root { height: 100%; }
  `;
  document.head.appendChild(style);

  const max = IS_DESKTOP ? COLUMN_WIDTH : WEB_MAX_WIDTH;
  const get = Dimensions.get.bind(Dimensions);
  Dimensions.get = (dim) => {
    const d = get(dim);
    return d && d.width > max ? { ...d, width: max } : d;
  };
}
