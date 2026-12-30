"use client";
import { useEffect } from "react";
import { mount } from "../game/play.mjs";
export default function Game() {
 useEffect(() => {
    const root = document.getElementById("app")
    if (root && !root.dataset.mounted) {
      root.dataset.mounted="true"
      mount()
    }
 }, [])
 return null
}
