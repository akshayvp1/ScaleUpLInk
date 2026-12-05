import type { SocketContext } from "../types";

/**
 * Keeps the socket in `group:<id>` rooms for the groups the user belongs to.
 * The initial join runs in the background so a slow database cannot delay
 * handler registration.
 */
export const registerGroupRooms = ({ socket, userId, groupService }: SocketContext): void => {
  const allowedGroupIds = new Set<string>();

  void (async () => {
    try {
      const userGroups = await groupService.getGroupsForUser(userId);
      userGroups.forEach((group) => {
        const groupId = group._id.toString();
        allowedGroupIds.add(groupId);
        socket.join(`group:${groupId}`);
      });
    } catch (error) {
      console.error("Failed to join group rooms:", error);
    }
  })();

  socket.on("join_groups", async (groupIds: string[]) => {
    try {
      const userGroups = await groupService.getGroupsForUser(userId);
      const nextGroupIds = new Set(userGroups.map((group) => group._id.toString()));

      for (const groupId of allowedGroupIds) {
        if (!nextGroupIds.has(groupId)) socket.leave(`group:${groupId}`);
      }

      allowedGroupIds.clear();
      nextGroupIds.forEach((groupId) => allowedGroupIds.add(groupId));
    } catch (error) {
      console.error("Failed to refresh group rooms:", error);
    }

    groupIds
      .filter((id) => allowedGroupIds.has(id))
      .forEach((id) => socket.join(`group:${id}`));
  });
};
