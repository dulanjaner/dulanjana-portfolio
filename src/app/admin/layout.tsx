import type { ReactNode } from "react";
import StorageCleanupRetry from "./storage-cleanup-retry";

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <>
      {children}
      <StorageCleanupRetry />
    </>
  );
}
