import type { Metadata, Viewport } from "next";
import "./globals.css";
import "./live.css";
import "./responsive.css";
import "./portal.css";
import "./intelligence.css";
import "./supply.css";
import "./build-status.css";
import "./finder.css";
import "./admin.css";
import "./built.css";
import "./marketplace.css";
import "./prices.css";
import "./report.css";
export const metadata:Metadata={title:"TradeSafe Africa",description:"Free cited country intelligence for African importers and exporters. A paid report is not live. Not escrow, not a verified buyer, not a harvest calendar we do not have."};
export const viewport:Viewport={width:"device-width",initialScale:1,viewportFit:"cover",themeColor:"#153d2d"};
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="en"><head><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"/></head><body>{children}</body></html>}
