<script lang="ts">
  import Icon from "../components/Icon.svelte";
  import type { ReminderItem } from "../types";
  import { addReminder, dismissReminder, listReminders, snoozeReminder } from "../api";
  import { dayBucket, formatClock, formatRelative } from "../format";
  import {
    ensureNotificationPermission,
    permissionState,
    resyncReminders,
    type NotificationPermission,
  } from "../notifications";
  import { dataVersion } from "../sync";

  let reminders = $state<ReminderItem[]>([]);
  let input = $state("");
  let busy = $state(false);
  let error = $state("");
  let loading = $state(true);
  let permission = $state<NotificationPermission>("prompt");
  let scheduled = $state(0);

  let groups = $derived.by(() => {
    const buckets = {
      overdue: [] as ReminderItem[],
      today: [] as ReminderItem[],
      later: [] as ReminderItem[],
    };
    for (const reminder of reminders) {
      if (reminder.status === "dismissed") continue;
      buckets[dayBucket(reminder.due_at)].push(reminder);
    }
    for (const items of Object.values(buckets)) {
      items.sort((a, b) => a.due_at - b.due_at);
    }
    return buckets;
  });

  let activeCount = $derived(
    reminders.filter((reminder) => reminder.status !== "dismissed").length
  );

  async function load() {
    try {
      reminders = await listReminders();
      permission = await permissionState();
      if (permission === "granted") {
        scheduled = await resyncReminders(reminders);
      }
      error = "";
    } catch (err) {
      error = err instanceof Error ? err.message : String(err);
    } finally {
      loading = false;
    }
  }

  $effect(() => {
    if ($dataVersion >= 0) void load();
  });

  async function add(event: SubmitEvent) {
    event.preventDefault();
    const value = input.trim();
    if (!value || busy) return;
    busy = true;
    error = "";
    try {
      await addReminder(value);
      input = "";
      await load();
    } catch (err) {
      error = err instanceof Error ? err.message : String(err);
    } finally {
      busy = false;
    }
  }

  async function snooze(reminder: ReminderItem) {
    busy = true;
    error = "";
    try {
      await snoozeReminder(reminder.id);
      await load();
    } catch (err) {
      error = err instanceof Error ? err.message : String(err);
    } finally {
      busy = false;
    }
  }

  async function done(reminder: ReminderItem) {
    busy = true;
    error = "";
    try {
      await dismissReminder(reminder.id);
      await load();
    } catch (err) {
      error = err instanceof Error ? err.message : String(err);
    } finally {
      busy = false;
    }
  }

  async function enableNotifications() {
    const granted = await ensureNotificationPermission();
    permission = granted ? "granted" : "denied";
    if (granted) {
      scheduled = await resyncReminders(reminders);
    }
  }
</script>

<div class="page-head">
  <div>
    <div class="eyebrow">TIME</div>
    <h1 class="page-title">Reminders</h1>
    <p class="page-desc">{activeCount} active · {scheduled} scheduled</p>
  </div>
  <span class="badge" class:amber={groups.overdue.length > 0}>
    {groups.overdue.length > 0 ? `${groups.overdue.length} overdue` : "on track"}
  </span>
</div>

{#if error}
  <div class="error">{error}</div>
{/if}

{#if permission !== "granted"}
  <div class="card permission">
    <div>
      <div class="permission-title">Notifications are off</div>
      <p>Enable them so reminders can alert you when the app is closed.</p>
    </div>
    <button class="btn btn-primary" type="button" onclick={enableNotifications}>
      Enable
    </button>
  </div>
{/if}

<form class="card add-form" onsubmit={add}>
  <input
    class="input"
    bind:value={input}
    placeholder={'“20m laundry” or “14:30 call Alex”'}
    disabled={busy}
    aria-label="New reminder"
  />
  <button class="btn btn-primary" type="submit" disabled={busy || !input.trim()}>
    {busy ? "…" : "Add"}
  </button>
</form>

{#if loading}
  <div class="empty">Loading reminders…</div>
{:else if activeCount === 0}
  <div class="card empty">Nothing scheduled. Add a time and a title above.</div>
{:else}
  {#each Object.entries(groups) as [bucket, items] (bucket)}
    {#if items.length > 0}
      <section class="group">
        <div class="group-head">
          <span class="eyebrow">{bucket}</span>
          <span class="group-count">{items.length}</span>
        </div>
        <div class="reminder-list">
          {#each items as reminder (reminder.id)}
            <div class="reminder card" class:due={reminder.status === "due"}>
              <div class="reminder-main">
                <span class="reminder-clock" class:due={reminder.status === "due"}>
                  <Icon name="clock" size={16} />
                </span>
                <div>
                  <div class="reminder-title">{reminder.title}</div>
                  <div class="reminder-meta">
                    {formatClock(reminder.due_at)} · {formatRelative(reminder.due_at)}
                  </div>
                </div>
              </div>
              <div class="reminder-actions">
                <button class="btn btn-ghost small" type="button" onclick={() => snooze(reminder)} disabled={busy}>
                  10m
                </button>
                <button class="btn btn-ghost small check" type="button" onclick={() => done(reminder)} disabled={busy}>
                  <Icon name="check" size={15} />
                </button>
              </div>
            </div>
          {/each}
        </div>
      </section>
    {/if}
  {/each}
{/if}

<style>
  .permission {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    margin-bottom: 10px;
  }

  .permission-title {
    font-size: 13px;
    font-weight: 700;
  }

  .permission p {
    margin: 3px 0 0;
    color: var(--muted);
    font-size: 11px;
    line-height: 1.45;
  }

  .add-form {
    display: flex;
    gap: 8px;
    margin-bottom: 14px;
    padding: 10px;
  }

  .add-form .input {
    border: 0;
    background: transparent;
    height: 40px;
  }

  .add-form .input:focus {
    box-shadow: none;
  }

  .group {
    margin-bottom: 14px;
  }

  .group-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0 4px 7px;
  }

  .group-head .eyebrow {
    text-transform: uppercase;
  }

  .group-count {
    color: var(--muted);
    font-size: 10px;
  }

  .reminder-list {
    display: flex;
    flex-direction: column;
    gap: 7px;
  }

  .reminder {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    padding: 12px;
  }

  .reminder.due {
    border-color: rgba(255, 207, 112, 0.28);
  }

  .reminder-main {
    display: flex;
    align-items: center;
    gap: 10px;
    min-width: 0;
  }

  .reminder-clock {
    width: 32px;
    height: 32px;
    border-radius: 10px;
    display: grid;
    place-items: center;
    background: rgba(140, 124, 255, 0.12);
    color: #b9afff;
    flex: none;
  }

  .reminder-clock.due {
    background: rgba(255, 207, 112, 0.12);
    color: var(--amber);
  }

  .reminder-title {
    font-size: 14px;
    font-weight: 650;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .reminder-meta {
    color: var(--muted);
    font-size: 10px;
    margin-top: 2px;
  }

  .reminder-actions {
    display: flex;
    gap: 5px;
    flex: none;
  }

  .small {
    height: 34px;
    padding: 0 10px;
    font-size: 11px;
    border-radius: 10px;
  }

  .check {
    width: 34px;
    padding: 0;
    display: grid;
    place-items: center;
    color: var(--green);
  }
</style>
