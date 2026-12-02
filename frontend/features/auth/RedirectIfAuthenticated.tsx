"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuthSession } from "./AuthProvider";

export function RedirectIfAuthenticated({ to = "/dashboard" }: { to?: string }) {
  const { user, isLoading } = useAuthSession();
  const router = useRouter();

  useEffect(() => {
    if (!isLoading && user) router.replace(to);
  }, [isLoading, user, router, to]);

  return null;
}
