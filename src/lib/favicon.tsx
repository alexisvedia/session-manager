export function getFavicon(url: string) {
  try {
    const u = new URL(url)
    const domain = u.hostname
    const primary = `https://www.google.com/s2/favicons?sz=64&domain=${domain}`
    const fallback = `${u.origin}/favicon.ico`
    return { primary, fallback }
  } catch {
    return { primary: "", fallback: "" }
  }
}

import React from "react"

export const Favicon: React.FC<{ srcs: string[]; alt?: string; size?: number }>
  = ({ srcs, alt = "", size = 48 }) => {
    const [srcIndex, setSrcIndex] = React.useState(0)
    const src = srcs[srcIndex]
    return (
      <img
        src={src}
        alt={alt}
        width={size}
        height={size}
        className="rounded-xl bg-slate-800"
        onError={() => {
          if (srcIndex < srcs.length - 1) setSrcIndex(srcIndex + 1)
        }}
      />
    )
  }

