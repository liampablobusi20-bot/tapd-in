"use client";

import { useEffect } from "react";
import { markPersonSeen } from "@/lib/actions/people";

// Clears this person's "new" badge once their page has actually been opened.
export function MarkSeen({ personKey }: { personKey: string }) {
  useEffect(() => {
    void markPersonSeen(personKey);
  }, [personKey]);
  return null;
}
