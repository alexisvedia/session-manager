import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
  type DragOverEvent
} from "@dnd-kit/core"
import { arrayMove, SortableContext, rectSortingStrategy } from "@dnd-kit/sortable"
import React from "react"

export { DndContext, DragOverlay, SortableContext, rectSortingStrategy }

export function useDndSensors() {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor)
  )
  return sensors
}

export type DndHandlers<T> = {
  onDragStart?: (e: DragStartEvent) => void
  onDragOver?: (e: DragOverEvent) => void
  onDragEnd?: (e: DragEndEvent) => void
}

export function reorder<T>(items: T[], activeId: string, overId: string) {
  const oldIndex = items.findIndex((i: any) => i.id === activeId)
  const newIndex = items.findIndex((i: any) => i.id === overId)
  if (oldIndex === -1 || newIndex === -1) return items
  return arrayMove(items, oldIndex, newIndex)
}

