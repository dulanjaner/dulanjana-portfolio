"use client";

import { useEffect } from "react";
import { createClient } from "@/lib/supabase/client";
import { retryPendingStorageCleanup } from "@/lib/supabase/storage-cleanup";

export default function StorageCleanupRetry() {
  useEffect(() => {
    async function retryIfAdmin() {
      try {
        const supabase = createClient();
        const {
          data: { user },
          error: authError,
        } = await supabase.auth.getUser();

        if (authError) throw authError;
        if (!user) return;

        const { data: admin, error: adminError } = await supabase
          .from("admin_users")
          .select("user_id")
          .eq("user_id", user.id)
          .maybeSingle();

        if (adminError) throw adminError;
        if (admin) await retryPendingStorageCleanup(supabase);
      } catch (error) {
        console.error("[Storage Cleanup] Could not retry pending cleanup:", error);
      }
    }

    void retryIfAdmin();
  }, []);

  return null;
}
