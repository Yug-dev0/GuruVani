"use client";

import React from "react";
import { LandingPage } from "@/components/LandingPage";
import { useGuru } from "@/context/GuruContext";

export default function WelcomePage() {
  const { user } = useGuru();
  return <LandingPage isAuthenticated={Boolean(user)} />;
}
