import { ScrollViewStyleReset } from 'expo-router/html';
import { StyleSheet } from 'react-native';
import type { ReactNode } from 'react';

// This file is web-only and used to configure the root HTML for every
// web page during static rendering.
// The contents of this function only run in Node.js environments and
// do not have access to the DOM or browser APIs.
export default function Root({ children }: { children: ReactNode }) {
  const sheet = (StyleSheet as typeof StyleSheet & { getSheet?: () => { textContent: string } }).getSheet?.();

  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta httpEquiv="X-UA-Compatible" content="IE=edge" />
        <meta name="viewport" content="width=device-width, initial-scale=1, shrink-to-fit=no" />

        {/*
          Disable body scrolling on web. This makes ScrollView components work closer to how they do on native.
          However, body scrolling is often nice to have for mobile web. If you want to enable it, remove this line.
        */}
        <ScrollViewStyleReset />

        {sheet?.textContent ? <style id="react-native-stylesheet" dangerouslySetInnerHTML={{ __html: sheet.textContent }} /> : null}

        <style dangerouslySetInnerHTML={{ __html: responsiveBackground }} />
        {/* Add any additional <head> elements that you want globally available on web... */}
      </head>
      <body>{children}</body>
    </html>
  );
}

const responsiveBackground = `
body {
  background-color: #08120f;
  color-scheme: dark;
}

@media (max-width: 760px) {
  #ff-shell { padding-left: 18px !important; padding-right: 18px !important; }
  #ff-nav { height: 68px !important; }
  #ff-hero {
    min-height: 0 !important;
    flex-direction: column !important;
    align-items: stretch !important;
    padding-left: 24px !important;
    padding-right: 24px !important;
    border-radius: 22px !important;
  }
  #ff-hero-copy { padding-top: 36px !important; padding-bottom: 24px !important; }
  #ff-hero-title { font-size: 43px !important; line-height: 49px !important; letter-spacing: -1.7px !important; }
  #ff-proof-row { flex-wrap: wrap !important; row-gap: 12px !important; }
  #ff-visual-wrap { width: 100% !important; min-height: 560px !important; flex: none !important; }
  #ff-feature-section { padding-top: 58px !important; padding-bottom: 50px !important; }
  #ff-section-heading { flex-direction: column !important; align-items: stretch !important; gap: 14px !important; }
  #ff-feature-grid { flex-wrap: wrap !important; }
  #ff-feature-grid > * { flex-basis: 100% !important; }
  #ff-privacy { flex-wrap: wrap !important; padding-left: 20px !important; padding-right: 20px !important; }
  #ff-privacy-copy { min-width: 0 !important; }
  #ff-footer { flex-wrap: wrap !important; padding-top: 20px !important; padding-bottom: 20px !important; }
}

@media (max-width: 400px) {
  #ff-hero { padding-left: 16px !important; padding-right: 16px !important; }
  #ff-hero-title { font-size: 39px !important; line-height: 45px !important; }
  #ff-visual-wrap { min-height: 520px !important; }
}
}`;
