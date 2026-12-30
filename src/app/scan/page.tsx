import type { Metadata } from "next";
import { ScannerClient } from "@/components/scanner/ScannerClient";

export const metadata: Metadata = {
  title: "Scan a Sketch | PaperPortal",
  description:
    "Capture or upload a physics diagram and prepare it locally for an interactive experiment.",
};

export default function ScanPage() {
  return <ScannerClient />;
}
