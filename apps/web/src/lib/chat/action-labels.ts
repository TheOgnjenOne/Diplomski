import type { AgentAction, AgentToolName } from '@aph/types';
import type { Locale } from '@/stores/locale.store';

/**
 * Serbian chip labels, one per agent tool. Tool summaries are written on the server (and in the
 * voice tool executor) in English and stored with the message, so they cannot follow the UI
 * language. A Serbian UI shows these labels instead and keeps the original summary as a tooltip.
 *
 * Labels name the action ("Kreiranje obaveze"), not its outcome, because the same chip is shown
 * for failed calls, with a warning icon in place of the check.
 *
 * Typed as a full Record so adding a tool to AGENT_TOOL_NAMES without a label fails the build.
 */
const SR_LABELS: Record<AgentToolName, string> = {
  create_task: 'Kreiranje obaveze',
  update_task: 'Izmena obaveze',
  update_task_status: 'Promena statusa obaveze',
  delete_task: 'Brisanje obaveze',
  create_calendar_event: 'Kreiranje događaja',
  update_calendar_event: 'Izmena događaja',
  delete_calendar_event: 'Brisanje događaja',
  invite_to_event: 'Pozivanje na događaj',
  list_event_guests: 'Pregled gostiju događaja',
  remove_from_event: 'Uklanjanje gosta sa događaja',
  accept_invitation: 'Prihvatanje pozivnice',
  decline_invitation: 'Odbijanje pozivnice',
  create_reminder: 'Kreiranje podsetnika',
  update_reminder: 'Izmena podsetnika',
  delete_reminder: 'Brisanje podsetnika',
  list_reminders: 'Pregled podsetnika',
  list_tasks: 'Pregled obaveza',
  list_events: 'Pregled događaja',
  get_schedule: 'Učitavanje rasporeda',
  list_categories: 'Pregled kategorija',
  create_category: 'Kreiranje kategorije',
  update_category: 'Izmena kategorije',
  delete_category: 'Brisanje kategorije',
  list_invitations: 'Pregled pozivnica',
  get_availability: 'Provera dostupnosti',
  list_notifications: 'Pregled obaveštenja',
  mark_notification_read: 'Označavanje obaveštenja kao pročitanog',
  mark_all_notifications_read: 'Označavanje svih obaveštenja kao pročitanih',
  list_contacts: 'Pregled kontakata',
  search_contacts: 'Pretraga korisnika',
  accept_contact: 'Prihvatanje zahteva za kontakt',
  decline_contact: 'Odbijanje zahteva za kontakt',
  delete_contact: 'Uklanjanje kontakta',
  share_calendar: 'Deljenje kalendara',
  update_profile: 'Izmena profila',
  send_contact_request: 'Slanje zahteva za kontakt',
  maybe_invitation: 'Odgovor „možda” na pozivnicu',
  ui_navigate: 'Otvaranje stranice',
  ui_open_task: 'Otvaranje obaveze',
  ui_edit_task: 'Otvaranje obaveze za izmenu',
  ui_new_task: 'Otvaranje forme za novu obavezu',
  ui_filter_category: 'Filtriranje po kategoriji',
  ui_filter_priority: 'Filtriranje po prioritetu',
  ui_set_tasks_view: 'Promena prikaza obaveza',
  ui_open_reminder: 'Otvaranje podsetnika',
  ui_new_reminder: 'Otvaranje forme za novi podsetnik',
  ui_open_event: 'Otvaranje događaja',
  ui_edit_event: 'Otvaranje događaja za izmenu',
  ui_close_modal: 'Zatvaranje prozora',
  ui_zoom_calendar: 'Uvećanje kalendara',
  ui_set_calendar_zoom: 'Podešavanje uvećanja kalendara',
  ui_set_calendar_view: 'Promena prikaza kalendara',
  ui_new_event: 'Otvaranje forme za novi događaj',
  ui_fill_field: 'Popunjavanje polja',
  ui_fill_fields: 'Popunjavanje forme',
  ui_submit_form: 'Slanje forme',
  ui_switch_settings_tab: 'Promena kartice podešavanja',
  ui_navigate_calendar: 'Pomeranje kalendara',
  ui_search_contacts: 'Pretraga kontakata',
  ui_switch_locale: 'Promena jezika',
  logout: 'Odjava',
  ui_switch_notifications_tab: 'Promena kartice obaveštenja',
  ui_filter_invitations: 'Filtriranje pozivnica',
  ui_set_voice: 'Izbor glasa asistenta',
  ui_set_voice_bg: 'Pozadina tokom glasovne sesije',
  end_voice_session: 'Kraj glasovne sesije',
  ui_focus_mode: 'Pokretanje režima fokusa',
  ui_set_theme: 'Promena teme',
  save_ai_identity: 'Čuvanje imena asistenta i korisnika',
  ui_open_task_updates: 'Otvaranje izmena na obavezi',
  add_task_note: 'Dodavanje beleške na obavezu',
  delete_chat_session: 'Brisanje razgovora',
  ui_stop_focus: 'Kraj režima fokusa',
  ui_open_categories: 'Otvaranje kategorija',
  invite_task_guest: 'Pozivanje saradnika na obavezu',
  list_task_guests: 'Pregled saradnika na obavezi',
  ui_dismiss_alarm: 'Isključivanje alarma',
  ui_snooze_alarm: 'Odlaganje alarma',
  ui_show_availability: 'Prikaz dostupnosti',
  ui_compare_calendar: 'Poređenje kalendara',
  list_sent_invitations: 'Pregled poslatih pozivnica',
  list_task_invitations: 'Pregled poziva na obaveze',
  accept_task_invitation: 'Prihvatanje poziva na obavezu',
  decline_task_invitation: 'Odbijanje poziva na obavezu',
  list_contact_events: 'Pregled događaja kontakta',
  search_all: 'Pretraga',
  ui_sort_tasks: 'Sortiranje obaveza',
  ui_set_voice_keepalive: 'Zadržavanje glasovne sesije',
  ui_set_morning_briefing: 'Podešavanje jutarnjeg brifinga',
  ui_set_briefing_auto_voice: 'Glasovno čitanje brifinga',
  ui_set_wake_word_enabled: 'Uključivanje reči za buđenje',
  ui_set_wake_word: 'Izbor reči za buđenje',
};

const SR_VIEWS: Record<string, string> = {
  overview: 'Pregled',
  tasks: 'Obaveze',
  calendar: 'Kalendar',
  reminders: 'Podsetnici',
  contacts: 'Kontakti',
  chat: 'Asistent',
  settings: 'Podešavanja',
  notifications: 'Obaveštenja',
};

/** Text for one action chip in the active UI language. */
export function actionLabel(action: AgentAction, locale: Locale): string {
  if (locale !== 'sr') return action.summary;
  const label = SR_LABELS[action.tool];
  // Unknown tool name (older stored message, or a tool the client does not know yet).
  if (!label) return action.summary;
  const ui = action.uiAction;
  if (ui?.type === 'navigate' && SR_VIEWS[ui.view]) return `${label} ${SR_VIEWS[ui.view]}`;
  return label;
}
