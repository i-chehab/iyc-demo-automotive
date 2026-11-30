"use client";

import { configCode } from "@/lib/options";
import { useStudio } from "./StudioProvider";

export function InquiryCode() {
  const { config } = useStudio();
  return <code dir="ltr">{configCode(config)}</code>;
}
