import type { Metadata } from "next";
import { BagProvider } from "@/context/BagContext";
import SmoothScroll from "./SmoothScroll";
import PageTransition from "./PageTransition";
import "./globals.css";

export const metadata: Metadata = {
  title: "Doshell — Whitening Serum | 30 ml",
  description:
    "Doshell daily skincare formulated with alpha arbutin, niacinamide, vitamin C, ceramide NP, and SPF 60 for brighter, hydrated skin.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        <PageTransition />
        {/* Start the first navigation deadline even when the React bundle is delayed. */}
        <script dangerouslySetInnerHTML={{ __html: `
          (() => {
            const splash = document.querySelector('[data-splash]');
            if (!splash) return;
            setTimeout(() => {
              if (splash.isConnected && !splash.hidden && !splash.dataset.release) {
                const logo = document.querySelector('.hy-logo');
                const mark = splash.firstElementChild;
                if (logo && mark && !scrollY && mark.clientWidth) {
                  splash.style.setProperty('--landing', 'scale(' + logo.clientWidth / mark.clientWidth + ')');
                }
                splash.dataset.release = 'timeout';
              }
            }, Math.max(0, 8000 - 2250 * .56 - performance.now()));
            setTimeout(() => {
              if (splash.isConnected && !splash.hidden) {
                splash.dataset.release = 'timeout';
                splash.hidden = true;
              }
            }, Math.max(0, 8000 - performance.now()));
          })();
        ` }} />
        <BagProvider>
          <SmoothScroll>{children}</SmoothScroll>
        </BagProvider>
      </body>
    </html>
  );
}
