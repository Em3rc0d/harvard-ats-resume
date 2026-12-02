"use client";

import { useState } from "react";

/** Comma-separated list input that keeps what the user types (including a trailing comma) while editing. */
export function ListField({ label, value, onChange, placeholder }: {
  label: string;
  value: string[];
  onChange: (items: string[]) => void;
  placeholder?: string;
}) {
  const [text, setText] = useState(value.join(", "));
  return (
    <>
      <label>{label}</label>
      <input
        type="text"
        value={text}
        placeholder={placeholder}
        onChange={(e) => {
          setText(e.target.value);
          onChange(e.target.value.split(",").map((s) => s.trim()).filter(Boolean).map((s) => s.slice(0, 120)));
        }}
      />
    </>
  );
}
