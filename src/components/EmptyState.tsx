import React from "react"

export const EmptyState: React.FC<{
  title: string
  description?: string
  action?: React.ReactNode
}> = ({ title, description, action }) => {
  return (
    <div className="text-center py-20 text-slate-300">
      <div className="text-2xl font-semibold">{title}</div>
      {description && <p className="mt-2 text-slate-400">{description}</p>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  )
}

export default EmptyState

