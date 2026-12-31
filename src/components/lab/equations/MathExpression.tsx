"use client";

import { useMemo } from "react";
import katex from "katex";

interface MathExpressionProps {
  readonly latex: string;
  readonly displayMode?: boolean;
  readonly className?: string;
}

/**
 * Renders trusted application-generated LaTeX via KaTeX with `trust: false`
 * and graceful fallback if an expression fails to render.
 */
export function MathExpression({
  latex,
  displayMode = false,
  className = "",
}: MathExpressionProps) {
  const rendered = useMemo(() => {
    try {
      return {
        html: katex.renderToString(latex, {
          displayMode,
          throwOnError: true,
          trust: false,
          strict: "ignore",
        }),
        failed: false,
      };
    } catch {
      return { html: "", failed: true };
    }
  }, [latex, displayMode]);

  if (rendered.failed) {
    return (
      <code className={`font-[family-name:var(--font-mono)] text-xs text-[var(--text-primary)] ${className}`}>
        {latex}
      </code>
    );
  }

  return (
    <span
      className={`inline-block max-w-full overflow-x-auto align-middle [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${className}`}
      dangerouslySetInnerHTML={{ __html: rendered.html }}
    />
  );
}
