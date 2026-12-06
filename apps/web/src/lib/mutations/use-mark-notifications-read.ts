import type { NotificationListResponse } from "@slj/contracts";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "../api.js";
import { queryKeys } from "../query-keys.js";

type Target = { id: string } | "all";

/** Marks one reminder, or all of them, read. The bell updates at once and a failure puts it back. */
export function useMarkNotificationsRead() {
  const client = useQueryClient();
  return useMutation<void, Error, Target, { previous: NotificationListResponse | undefined }>({
    mutationFn: (target) =>
      target === "all" ? api.markAllNotificationsRead() : api.markNotificationRead(target.id),
    onMutate: async (target) => {
      await client.cancelQueries({ queryKey: queryKeys.notifications });
      const previous = client.getQueryData<NotificationListResponse>(queryKeys.notifications);
      client.setQueryData<NotificationListResponse>(queryKeys.notifications, (old) => {
        if (old === undefined) return old;
        const notifications = old.notifications.map((n) =>
          target === "all" || n.id === target.id ? { ...n, read: true } : n,
        );
        return { notifications, unreadCount: notifications.filter((n) => !n.read).length };
      });
      return { previous };
    },
    onError: (_error, _target, context) => {
      if (context?.previous !== undefined) {
        client.setQueryData(queryKeys.notifications, context.previous);
      }
    },
    onSettled: () => client.invalidateQueries({ queryKey: queryKeys.notifications }),
  });
}
