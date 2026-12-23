/**
 * Housekeeping Operations Service (Phase 4)
 * Manages cleaning tasks, checklists, room inspections, and minibar services.
 */

import { RoomStateEngine, type PhysicalRoomState } from './room-state.server';

export interface HousekeepingTask {
  id: string;
  propertyId: string;
  roomId: string;
  roomNumber: string;
  taskType: 'CLEANING' | 'TURNDOWN' | 'DEEP_CLEAN' | 'INSPECTION';
  status: 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'INSPECTED' | 'SKIPPED';
  priority: 'LOW' | 'NORMAL' | 'HIGH' | 'URGENT';
  assigneeId?: string | null;
  assigneeName?: string | null;
  checklistItems: Array<{ id: string; label: string; checked: boolean }>;
  notes?: string | null;
  completedAt?: string | null;
  inspectedAt?: string | null;
  inspectorId?: string | null;
  createdAt: string;
}

export interface LostAndFoundRecord {
  id: string;
  propertyId: string;
  roomId?: string;
  itemDescription: string;
  foundLocation: string;
  foundByStaffId: string;
  status: 'STORED' | 'CLAIMED' | 'DISPOSED';
  claimedByGuestName?: string;
  createdAt: string;
}

export class HousekeepingService {
  /**
   * Spawns an automatic cleaning turnover task for a room.
   */
  static createTurnoverTask(room: PhysicalRoomState, priority: 'NORMAL' | 'HIGH' | 'URGENT' = 'NORMAL'): HousekeepingTask {
    return {
      id: `hk_task_${Date.now()}_${room.roomId.slice(0, 5)}`,
      propertyId: room.propertyId,
      roomId: room.roomId,
      roomNumber: room.roomNumber,
      taskType: 'CLEANING',
      status: 'PENDING',
      priority,
      checklistItems: [
        { id: 'c1', label: 'Strip and replace bed linens', checked: false },
        { id: 'c2', label: 'Disinfect high-touch surfaces & bathroom', checked: false },
        { id: 'c3', label: 'Restock guest amenities & towels', checked: false },
        { id: 'c4', label: 'Audit minibar inventory', checked: false },
        { id: 'c5', label: 'Vacuum and mop flooring', checked: false },
      ],
      createdAt: new Date().toISOString(),
    };
  }

  /**
   * Transitions task to COMPLETED and room to CLEAN.
   */
  static completeCleaningTask(
    task: HousekeepingTask,
    room: PhysicalRoomState,
    checkedItemIds: string[]
  ): { task: HousekeepingTask; room: PhysicalRoomState } {
    const updatedChecklist = task.checklistItems.map((item) => ({
      ...item,
      checked: checkedItemIds.includes(item.id),
    }));

    const allChecked = updatedChecklist.every((i) => i.checked);
    if (!allChecked) {
      throw new Error('All checklist cleaning items must be verified before marking cleaning complete.');
    }

    const completedTask: HousekeepingTask = {
      ...task,
      status: 'COMPLETED',
      checklistItems: updatedChecklist,
      completedAt: new Date().toISOString(),
    };

    const cleanRoom: PhysicalRoomState = {
      ...room,
      housekeeping: 'CLEAN',
      lastCleanedAt: new Date().toISOString(),
      version: room.version + 1,
    };

    return { task: completedTask, room: cleanRoom };
  }

  /**
   * Supervisor performs inspection on a completed room.
   */
  static performSupervisorInspection(params: {
    task: HousekeepingTask;
    room: PhysicalRoomState;
    inspectorId: string;
    passed: boolean;
    score: number;
    notes?: string;
  }): { task: HousekeepingTask; room: PhysicalRoomState } {
    const { task, room, inspectorId, passed, score, notes } = params;

    const inspectedRoom = RoomStateEngine.processInspection(room, passed, inspectorId);

    const updatedTask: HousekeepingTask = {
      ...task,
      status: passed ? 'INSPECTED' : 'PENDING', // If failed, resets to pending for rework
      inspectorId,
      inspectedAt: new Date().toISOString(),
      notes: notes ? `${task.notes ? task.notes + ' | ' : ''}Inspection Score: ${score}% - ${notes}` : task.notes,
    };

    return { task: updatedTask, room: inspectedRoom };
  }
}
