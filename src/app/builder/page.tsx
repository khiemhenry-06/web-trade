"use client";

import { Builder } from "@/components/builder/Builder";
import { useApp } from "@/store/useApp";

export default function BuilderPage() {
  const { strategy, tf } = useApp();
  // Re-create the initial draft if persistence restores a saved strategy.
  return <Builder key={strategy.id + "-" + tf} />;
}
