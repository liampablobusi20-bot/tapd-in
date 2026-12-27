"use client";

import { useEffect, useRef } from "react";
import { addMissingTitles } from "@/lib/actions/people";

// Shown only while some messages still lack a title. They are written once, and the page updates itself.
export function FillTitles() {
  const asked = useRef(false);
  useEffect(() => {
    if (asked.current) return;
    asked.current = true;
    void addMissingTitles();
  }, []);
  return null;
}
