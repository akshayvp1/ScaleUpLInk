import { useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useAppDispatch, useAppSelector } from "../../../redux/hooks";
import { resetContactUnread, setContacts, setSelectedContact } from "../../../redux/features/chat/chatSlice";
import { resetGroupUnread, setGroups, setSelectedGroup } from "../../../redux/features/chat/groupSlice";
import type { Group, UserList } from "../../../types/chat/types";
import chatService from "../../../services/chat/chatService";
import groupService from "../../../services/chat/groupService";

/**
 * Loads contacts and groups, keeps the open conversation in sync with `?userId=` / `?groupId=`
 * (notification deep links, browser back/forward) and controls the mobile sidebar.
 * `onConversationChange` runs whenever the open conversation changes or closes.
 */
export function useChatSelection(onConversationChange: () => void) {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const targetUserId = searchParams.get("userId");
  const targetGroupId = searchParams.get("groupId");
  const contacts = useAppSelector((s) => s.chat.contacts);
  const selectedContact = useAppSelector((s) => s.chat.selectedContact);
  const groups = useAppSelector((s) => s.group.groups);
  const selectedGroup = useAppSelector((s) => s.group.selectedGroup);
  const [showSidebar, setShowSidebar] = useState(true);
  const [showContactInfo, setShowContactInfo] = useState(false);
  const selectedContactIdRef = useRef<string | null>(null);
  const selectedGroupIdRef = useRef<string | null>(null);
  const onChangeRef = useRef(onConversationChange);
  onChangeRef.current = onConversationChange;
  selectedContactIdRef.current = selectedContact?._id ?? null;
  selectedGroupIdRef.current = selectedGroup?._id ?? null;

  const refreshGroups = () =>
    groupService.getMyGroups().then((res) => {
      if (res.success && res.data) dispatch(setGroups(res.data));
    });

  useEffect(() => {
    if (contacts.length > 0) return;
    void chatService.getUsers().then((result) => {
      if (result.success && result.data) dispatch(setContacts(result.data));
    });
  }, [dispatch, contacts.length]);

  useEffect(() => {
    void groupService.getMyGroups().then((res) => {
      if (res.success && res.data) dispatch(setGroups(res.data));
    });
  }, [dispatch]);

  // A conversation already selected when the screen opens (e.g. "Message" on a profile)
  // opens straight away on mobile instead of showing the list first.
  useEffect(() => {
    if (selectedContact || selectedGroup) setShowSidebar(false);
    if (selectedContact) dispatch(resetContactUnread(selectedContact._id));
    if (selectedGroup) dispatch(resetGroupUnread(selectedGroup._id));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only when the selection changes
  }, [selectedContact?._id, selectedGroup?._id, dispatch]);

  const openContact = (contact: UserList) => {
    dispatch(setSelectedContact(contact));
    dispatch(setSelectedGroup(null));
    dispatch(resetContactUnread(contact._id));
    setShowSidebar(false);
    onChangeRef.current();
  };

  const openGroup = (group: Group) => {
    dispatch(setSelectedGroup(group));
    dispatch(setSelectedContact(null));
    dispatch(resetGroupUnread(group._id));
    setShowSidebar(false);
  };

  const clearSelection = () => {
    dispatch(setSelectedContact(null));
    dispatch(setSelectedGroup(null));
    setShowSidebar(true);
    onChangeRef.current();
    setShowContactInfo(false);
  };

  // Deep-link from a notification, and keep browser back/forward in sync.
  useEffect(() => {
    if (!targetUserId && !targetGroupId) {
      clearSelection();
      return;
    }
    if (targetGroupId && groups.length > 0) {
      const group = groups.find((item) => item._id === targetGroupId);
      if (group) openGroup(group);
      else if (selectedGroupIdRef.current !== targetGroupId) clearSelection();
      return;
    }
    if (targetUserId && contacts.length > 0) {
      const contact = contacts.find((item) => item._id === targetUserId);
      if (contact) openContact(contact);
      else if (selectedContactIdRef.current !== targetUserId) clearSelection();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the helpers only dispatch and set state
  }, [targetUserId, targetGroupId, groups, contacts, dispatch]);

  return {
    contacts,
    groups,
    selectedContact,
    selectedGroup,
    showSidebar,
    showContactInfo,
    setShowContactInfo,
    refreshGroups,
    goToMessages: () => {
      clearSelection();
      if (targetUserId || targetGroupId) navigate("/chat", { replace: true });
    },
    selectContact: (user: UserList) => {
      openContact(user);
      if (targetUserId !== user._id || targetGroupId) navigate(`/chat?userId=${encodeURIComponent(user._id)}`);
    },
    selectGroup: (group: Group) => {
      openGroup(group);
      if (targetGroupId !== group._id || targetUserId) navigate(`/chat?groupId=${encodeURIComponent(group._id)}`);
    },
  };
}
