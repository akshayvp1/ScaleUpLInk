import { createSlice, PayloadAction } from "@reduxjs/toolkit";
import type { Group, GroupMessage } from "../../../types/chat/types";

interface GroupState {
  groups: Group[];
  selectedGroup: Group | null;
  groupMessages: GroupMessage[];
}

const initialState: GroupState = {
  groups: [],
  selectedGroup: null,
  groupMessages: [],
};

const groupSlice = createSlice({
  name: "group",
  initialState,
  reducers: {
    setGroups: (state, action: PayloadAction<Group[]>) => {
      state.groups = action.payload;
    },
    setSelectedGroup: (state, action: PayloadAction<Group | null>) => {
      state.selectedGroup = action.payload;
    },
    setGroupMessages: (state, action: PayloadAction<GroupMessage[]>) => {
      state.groupMessages = action.payload;
    },
    addGroupMessage: (state, action: PayloadAction<GroupMessage>) => {
      if (state.groupMessages.some((m) => m._id === action.payload._id)) return;
      state.groupMessages.push(action.payload);
    },
    prependGroupMessages: (state, action: PayloadAction<GroupMessage[]>) => {
      const known = new Set(state.groupMessages.map((m) => m._id));
      state.groupMessages = [...action.payload.filter((m) => !known.has(m._id)), ...state.groupMessages];
    },
    removeGroupMessage: (state, action: PayloadAction<string>) => {
      state.groupMessages = state.groupMessages.filter((m) => m.tempId !== action.payload && m._id !== action.payload);
    },
    replaceGroupMessage: (state, action: PayloadAction<GroupMessage>) => {
      const index = state.groupMessages.findIndex(
        (m) => m.tempId !== undefined && m.tempId === action.payload.tempId
      );
      if (index !== -1) state.groupMessages[index] = action.payload;
    },
    markGroupMessageError: (state, action: PayloadAction<string>) => {
      const index = state.groupMessages.findIndex((m) => m.tempId === action.payload && m.status === "sending");
      if (index !== -1) state.groupMessages[index] = { ...state.groupMessages[index], status: "error" };
    },
    markGroupMessagesSeen: (
      state,
      action: PayloadAction<{ messageIds: string[]; userId: string }>
    ) => {
      const ids = new Set(action.payload.messageIds);

      state.groupMessages = state.groupMessages.map((message) => {
        if (!ids.has(message._id)) return message;

        const seenBy = message.seenBy ?? [];

        return seenBy.includes(action.payload.userId)
          ? message
          : { ...message, seenBy: [...seenBy, action.payload.userId] };
      });
    },
    markGroupMessageDelivered: (state, action: PayloadAction<string>) => {
      state.groupMessages = state.groupMessages.map((message) =>
        message._id === action.payload ? { ...message, delivered: true } : message
      );
    },
    incrementGroupUnread: (state, action: PayloadAction<string>) => {
      if (!action.payload) return;
      const group = state.groups.find((item) => item._id === action.payload);
      if (group) {
        group.unreadCount = (group.unreadCount ?? 0) + 1;
      }
    },
    resetGroupUnread: (state, action: PayloadAction<string>) => {
      const group = state.groups.find((item) => item._id === action.payload);
      if (group) {
        group.unreadCount = 0;
      }
    },
    addGroup: (state, action: PayloadAction<Group>) => {
      state.groups.unshift(action.payload);
    },
    clearGroupChat: (state) => {
      state.selectedGroup = null;
      state.groupMessages = [];
      state.groups = [];
    },
  },
});

export const {
  setGroups,
  setSelectedGroup,
  setGroupMessages,
  addGroupMessage,
  prependGroupMessages,
  removeGroupMessage,
  replaceGroupMessage,
  markGroupMessageError,
  markGroupMessagesSeen,
  markGroupMessageDelivered,
  incrementGroupUnread,
  resetGroupUnread,
  addGroup,
  clearGroupChat,
} = groupSlice.actions;

export default groupSlice.reducer;