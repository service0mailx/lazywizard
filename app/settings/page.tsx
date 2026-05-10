"use client";

import { useEffect } from "react";

export default function SettingsRedirect() {
  useEffect(() => {
    window.location.href = "/user";
  }, []);
  return null;
}
