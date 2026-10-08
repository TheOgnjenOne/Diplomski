import { Module } from '@nestjs/common';
import { TasksModule } from '../tasks/tasks.module';
import { CalendarModule } from '../calendar/calendar.module';
import { RemindersModule } from '../reminders/reminders.module';
import { CategoriesModule } from '../categories/categories.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { ContactsModule } from '../contacts/contacts.module';
import { UsersModule } from '../users/users.module';
import { SearchModule } from '../search/search.module';
import { CHAT_REPOSITORY } from './chat-repository.interface';
import { PrismaChatRepository } from './prisma-chat.repository';
import { ChatService } from './chat.service';
import { ChatController } from './chat.controller';
import { ChatRetentionService } from './chat-retention.service';
import { AgentOrchestratorService } from './agent-orchestrator.service';
import { aiAgentStrategyProvider } from './ai/agent-strategy.provider';
import { AGENT_TOOLS, type AgentTool } from './tools/agent-tool.interface';
import { AgentToolRegistry } from './tools/agent-tool.registry';
import { CreateTaskTool } from './tools/create-task.tool';
import { UpdateTaskTool } from './tools/update-task.tool';
import { UpdateTaskStatusTool } from './tools/update-task-status.tool';
import { DeleteTaskTool } from './tools/delete-task.tool';
import { CreateCalendarEventTool } from './tools/create-calendar-event.tool';
import { UpdateCalendarEventTool } from './tools/update-calendar-event.tool';
import { DeleteCalendarEventTool } from './tools/delete-calendar-event.tool';
import { InviteToEventTool } from './tools/invite-to-event.tool';
import { ListEventGuestsTool } from './tools/list-event-guests.tool';
import { RemoveFromEventTool } from './tools/remove-from-event.tool';
import { AcceptInvitationTool } from './tools/accept-invitation.tool';
import { DeclineInvitationTool } from './tools/decline-invitation.tool';
import { CreateReminderTool } from './tools/create-reminder.tool';
import { UpdateReminderTool } from './tools/update-reminder.tool';
import { DeleteReminderTool } from './tools/delete-reminder.tool';
import { ListRemindersTool } from './tools/list-reminders.tool';
import { ListTasksTool } from './tools/list-tasks.tool';
import { ListEventsTool } from './tools/list-events.tool';
import { GetScheduleTool } from './tools/get-schedule.tool';
import { ListCategoriesTool } from './tools/list-categories.tool';
import { CreateCategoryTool } from './tools/create-category.tool';
import { UpdateCategoryTool } from './tools/update-category.tool';
import { DeleteCategoryTool } from './tools/delete-category.tool';
import { ListInvitationsTool } from './tools/list-invitations.tool';
import { GetAvailabilityTool } from './tools/get-availability.tool';
import { ListNotificationsTool } from './tools/list-notifications.tool';
import { MarkNotificationReadTool } from './tools/mark-notification-read.tool';
import { MarkAllNotificationsReadTool } from './tools/mark-all-notifications-read.tool';
import { ListContactsTool } from './tools/list-contacts.tool';
import { SearchContactsTool } from './tools/search-contacts.tool';
import { AcceptContactTool } from './tools/accept-contact.tool';
import { DeclineContactTool } from './tools/decline-contact.tool';
import { DeleteContactTool } from './tools/delete-contact.tool';
import { ShareCalendarTool } from './tools/share-calendar.tool';
import { UiSearchContactsTool } from './tools/ui-search-contacts.tool';
import { UiSwitchLocaleTool } from './tools/ui-switch-locale.tool';
import { UpdateProfileTool } from './tools/update-profile.tool';
import { UiNavigateTool } from './tools/ui-navigate.tool';
import { UiOpenTaskTool } from './tools/ui-open-task.tool';
import { UiEditTaskTool } from './tools/ui-edit-task.tool';
import { UiNewTaskTool } from './tools/ui-new-task.tool';
import { UiFilterCategoryTool } from './tools/ui-filter-category.tool';
import { UiOpenReminderTool } from './tools/ui-open-reminder.tool';
import { UiNewReminderTool } from './tools/ui-new-reminder.tool';
import { UiOpenEventTool } from './tools/ui-open-event.tool';
import { UiNewEventTool } from './tools/ui-new-event.tool';
import { UiFillFieldTool } from './tools/ui-fill-field.tool';
import { UiFillFieldsTool } from './tools/ui-fill-fields.tool';
import { UiSubmitFormTool } from './tools/ui-submit-form.tool';
import { UiSwitchSettingsTabTool } from './tools/ui-switch-settings-tab.tool';
import { UiEditEventTool } from './tools/ui-edit-event.tool';
import { UiCloseModalTool } from './tools/ui-close-modal.tool';
import { UiSetCalendarViewTool } from './tools/ui-set-calendar-view.tool';
import { UiZoomCalendarTool } from './tools/ui-zoom-calendar.tool';
import { UiSetCalendarZoomTool } from './tools/ui-set-calendar-zoom.tool';
import { UiNavigateCalendarTool } from './tools/ui-navigate-calendar.tool';
import { UiFilterPriorityTool } from './tools/ui-filter-priority.tool';
import { UiSetTasksViewTool } from './tools/ui-set-tasks-view.tool';
import { SendContactRequestTool } from './tools/send-contact-request.tool';
import { MaybeInvitationTool } from './tools/maybe-invitation.tool';
import { LogoutTool } from './tools/logout.tool';
import { UiSwitchNotificationsTabTool } from './tools/ui-switch-notifications-tab.tool';
import { UiFilterInvitationsTool } from './tools/ui-filter-invitations.tool';
import { UiFocusModeTool } from './tools/ui-focus-mode.tool';
import { UiSetThemeTool } from './tools/ui-set-theme.tool';
import { UiSetVoiceTool } from './tools/ui-set-voice.tool';
import { UiSetVoiceBgTool } from './tools/ui-set-voice-bg.tool';
import { SaveAiIdentityTool } from './tools/save-ai-identity.tool';
import { UiOpenTaskUpdatesTool } from './tools/ui-open-task-updates.tool';
import { AddTaskNoteTool } from './tools/add-task-note.tool';
import { DeleteChatSessionTool } from './tools/delete-chat-session.tool';
import { UiStopFocusTool } from './tools/ui-stop-focus.tool';
import { UiOpenCategoriesTool } from './tools/ui-open-categories.tool';
import { InviteTaskGuestTool } from './tools/invite-task-guest.tool';
import { ListTaskGuestsTool } from './tools/list-task-guests.tool';
import { UiDismissAlarmTool } from './tools/ui-dismiss-alarm.tool';
import { UiSnoozeAlarmTool } from './tools/ui-snooze-alarm.tool';
import { UiShowAvailabilityTool } from './tools/ui-show-availability.tool';
import { UiCompareCalendarTool } from './tools/ui-compare-calendar.tool';
import { ListSentInvitationsTool } from './tools/list-sent-invitations.tool';
import { ListTaskInvitationsTool } from './tools/list-task-invitations.tool';
import { AcceptTaskInvitationTool } from './tools/accept-task-invitation.tool';
import { DeclineTaskInvitationTool } from './tools/decline-task-invitation.tool';
import { ListContactEventsTool } from './tools/list-contact-events.tool';
import { SearchAllTool } from './tools/search-all.tool';
import { UiSortTasksTool } from './tools/ui-sort-tasks.tool';
import { UiSetVoiceKeepaliveTool } from './tools/ui-set-voice-keepalive.tool';
import { UiSetMorningBriefingTool } from './tools/ui-set-morning-briefing.tool';
import { UiSetBriefingAutoVoiceTool } from './tools/ui-set-briefing-auto-voice.tool';
import { UiSetWakeWordEnabledTool } from './tools/ui-set-wake-word-enabled.tool';
import { UiSetWakeWordTool } from './tools/ui-set-wake-word.tool';

/** Each tool is its own provider so Nest injects the domain service it delegates to. */
const TOOL_CLASSES = [
  CreateTaskTool,
  UpdateTaskTool,
  UpdateTaskStatusTool,
  DeleteTaskTool,
  CreateCalendarEventTool,
  UpdateCalendarEventTool,
  DeleteCalendarEventTool,
  InviteToEventTool,
  ListEventGuestsTool,
  RemoveFromEventTool,
  AcceptInvitationTool,
  DeclineInvitationTool,
  CreateReminderTool,
  UpdateReminderTool,
  DeleteReminderTool,
  ListRemindersTool,
  ListTasksTool,
  ListEventsTool,
  GetScheduleTool,
  ListCategoriesTool,
  CreateCategoryTool,
  UpdateCategoryTool,
  DeleteCategoryTool,
  ListInvitationsTool,
  GetAvailabilityTool,
  ListNotificationsTool,
  MarkNotificationReadTool,
  MarkAllNotificationsReadTool,
  ListContactsTool,
  SearchContactsTool,
  AcceptContactTool,
  DeclineContactTool,
  DeleteContactTool,
  ShareCalendarTool,
  UpdateProfileTool,
  UiSearchContactsTool,
  UiSwitchLocaleTool,
  UiNavigateTool,
  UiOpenTaskTool,
  UiEditTaskTool,
  UiNewTaskTool,
  UiFilterCategoryTool,
  UiOpenReminderTool,
  UiNewReminderTool,
  UiOpenEventTool,
  UiNewEventTool,
  UiFillFieldTool,
  UiFillFieldsTool,
  UiSubmitFormTool,
  UiSwitchSettingsTabTool,
  UiEditEventTool,
  UiCloseModalTool,
  UiSetCalendarViewTool,
  UiZoomCalendarTool,
  UiSetCalendarZoomTool,
  UiNavigateCalendarTool,
  UiFilterPriorityTool,
  UiSetTasksViewTool,
  SendContactRequestTool,
  MaybeInvitationTool,
  LogoutTool,
  UiSwitchNotificationsTabTool,
  UiFilterInvitationsTool,
  UiFocusModeTool,
  UiSetThemeTool,
  UiSetVoiceTool,
  UiSetVoiceBgTool,
  SaveAiIdentityTool,
  UiOpenTaskUpdatesTool,
  AddTaskNoteTool,
  DeleteChatSessionTool,
  UiStopFocusTool,
  UiOpenCategoriesTool,
  InviteTaskGuestTool,
  ListTaskGuestsTool,
  UiDismissAlarmTool,
  UiSnoozeAlarmTool,
  UiShowAvailabilityTool,
  UiCompareCalendarTool,
  ListSentInvitationsTool,
  ListTaskInvitationsTool,
  AcceptTaskInvitationTool,
  DeclineTaskInvitationTool,
  ListContactEventsTool,
  SearchAllTool,
  UiSortTasksTool,
  UiSetVoiceKeepaliveTool,
  UiSetMorningBriefingTool,
  UiSetBriefingAutoVoiceTool,
  UiSetWakeWordEnabledTool,
  UiSetWakeWordTool,
];

@Module({
  // Tools reuse the existing domain services (and their IDOR scoping + limits).
  imports: [TasksModule, CalendarModule, RemindersModule, CategoriesModule, NotificationsModule, ContactsModule, UsersModule, SearchModule],
  controllers: [ChatController],
  providers: [
    ChatService,
    ChatRetentionService,
    AgentOrchestratorService,
    AgentToolRegistry,
    ...TOOL_CLASSES,
    aiAgentStrategyProvider,
    { provide: CHAT_REPOSITORY, useClass: PrismaChatRepository },
    // Collect every concrete tool into the array the registry consumes.
    { provide: AGENT_TOOLS, useFactory: (...tools: AgentTool[]) => tools, inject: TOOL_CLASSES },
  ],
})
export class ChatModule {}
