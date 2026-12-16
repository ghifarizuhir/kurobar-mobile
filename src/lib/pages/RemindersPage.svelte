<script lang="ts">
  import Icon from "../components/Icon.svelte";
  import type { ReminderItem } from "../types";
  import { addReminder, dismissReminder, listReminders, snoozeReminder } from "../api";
  import { dayBucket, formatClock, formatRelative, plural } from "../format";
  import {
    permissionState,
    requestNotificationPermission,
    resyncReminders,
    type NotificationPermission,
  } from "../notifications";
  import { dataVersion } from "../sync";
  import { now } from "../clock";
  import { humanizeError, type ErrorContext } from "../errors";
  import Notice from "../components/Notice.svelte";

  let reminders = $state<ReminderItem[]>([]);
  let input = $state("");
  let busy = $state(false);
  let error = $state("");
  let actionError = $state("");
  let actionContext = $state<ErrorContext>("reminders");
  let loading = $state(true);
  let permission = $state<NotificationPermission>("prompt");
  let scheduled = $state(0);
  let checking = $state(false);

  let loadFriendly = $derived(
    error ? humanizeError(error, "remindersLoad") : null
  );
  let actionFriendly = $derived(
    actionError ? humanizeError(actionError, actionContext) : null
  );

  let groups = $derived.by(() => {
    const buckets = {
      overdue: [] as ReminderItem[],
      today: [] as ReminderItem[],
      later: [] as ReminderItem[],
    };
    for (const reminder of reminders) {
      if (reminder.status === "dismissed") continue;
      buckets[dayBucket(reminder.due_at, $now)].push(reminder);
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
    actionError = "";
    try {
      await addReminder(value);
      input = "";
      await load();
    } catch (err) {
      actionContext = "reminderAdd";
      actionError = err instanceof Error ? err.message : String(err);
    } finally {
      busy = false;
    }
  }

  async function snooze(reminder: ReminderItem) {
    busy = true;
    actionError = "";
    try {
      await snoozeReminder(reminder.id);
      await load();
    } catch (err) {
      actionContext = "reminders";
      actionError = err instanceof Error ? err.message : String(err);
    } finally {
      busy = false;
    }
  }

  async function done(reminder: ReminderItem) {
    busy = true;
    actionError = "";
    try {
      await dismissReminder(reminder.id);
      await load();
    } catch (err) {
      actionContext = "reminders";
      actionError = err instanceof Error ? err.message : String(err);
    } finally {
      busy = false;
    }
  }

  async function enableNotifications() {
    permission = await requestNotificationPermission();
    if (permission === "granted") {
      scheduled = await resyncReminders(reminders);
    }
  }

  async function checkNotifications() {
    checking = true;
    permission = await permissionState();
    if (permission === "granted") {
      scheduled = await resyncReminders(reminders);
    }
    checking = false;
  }
</script>

<div class="page-head">
  <div>
    <h1 class="page-title">Reminders</h1>
    <p class="page-desc">
      {activeCount === 0
        ? "No reminders yet"
        : permission === "granted"
          ? `${plural(activeCount, "reminder")} · ${scheduled} scheduled`
          : `${plural(activeCount, "reminder")} · notifications off`}
    </p>
  </div>
  {#if groups.overdue.length > 0}
    <span class="badge amber">{groups.overdue.length} overdue</span>
  {/if}
</div>

{#if loadFriendly}
  <div class="page-notice">
    <Notice
      title={loadFriendly.title}
      detail={loadFriendly.detail}
      raw={loadFriendly.raw}
      actionLabel={loadFriendly.action === "retry" ? "Try again" : undefined}
      onaction={loadFriendly.action === "retry" ? () => load() : undefined}
    />
  </div>
{/if}

{#if permission === "prompt"}
  <div class="card permission">
    <div>
      <div class="permission-title">Notifications are off</div>
      <p>Turn them on so reminders can reach you when the app is closed.</p>
    </div>
    <button class="btn btn-primary" type="button" onclick={enableNotifications}>
      Enable notifications
    </button>
  </div>
{:else if permission === "blocked"}
  <div class="card permission blocked">
    <div>
      <div class="permission-title">Notifications are blocked</div>
      <p>
        Allow notifications in Android Settings → Apps → KuroBar → Notifications.
        Until then, reminders only appear while the app is open.
      </p>
    </div>
    <button class="btn" type="button" onclick={checkNotifications} disabled={checking}>
      {checking ? "Checking…" : "Check again"}
    </button>
  </div>
{/if}

<form class="card add-form" onsubmit={add}>
  <input
    class="input"
    bind:value={input}
    placeholder={'“20m follow up”'}
    disabled={busy}
    aria-label="New reminder"
  />
  <button class="btn btn-primary" type="submit" disabled={busy || !input.trim()}>
    {busy ? "Adding…" : "Add reminder"}
  </button>
</form>

{#if actionFriendly}
  <div class="action-notice">
    <Notice
      title={actionFriendly.title}
      detail={actionFriendly.detail}
      raw={actionFriendly.raw}
    />
  </div>
{/if}

{#if loading}
  <div class="empty">Loading reminders…</div>
{:else if activeCount === 0}
  <div class="card empty">No reminders yet. Add a time and a title above.</div>
{:else}
  {#each Object.entries(groups) as [bucket, items] (bucket)}
    {#if items.length > 0}
      <section class="group">
        <div class="group-head">
          <span class="group-label">{bucket}</span>
          <span class="group-count">{items.length}</span>
        </div>
        <div class="reminder-list">
          {#each items as reminder (reminder.id)}
            <div class="reminder card" class:due={reminder.status === "due"}>
              <div class="reminder-main">
                <span class="reminder-clock" class:due={reminder.status === "due"}>
                  <Icon name="clock" size={16} />
                </span>
                <div class="reminder-copy">
                  <div class="reminder-title">{reminder.title}</div>
                  <div class="reminder-meta">
                    {formatClock(reminder.due_at)} · {formatRelative(reminder.due_at, $now)}
                  </div>
                </div>
              </div>
              <div class="reminder-actions">
                <button
                  class="btn btn-ghost small"
                  type="button"
                  aria-label={`Snooze ${reminder.title} by 10 minutes`}
                  onclick={() => snooze(reminder)}
                  disabled={busy}
                >
                  Snooze 10m
                </button>
                <button
                  class="btn btn-ghost small check"
                  type="button"
                  aria-label={`Mark ${reminder.title} done`}
                  onclick={() => done(reminder)}
                  disabled={busy}
                >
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
    gap: var(--space-3);
    margin-bottom: var(--space-3);
    flex-wrap: wrap;
  }

  .permission.blocked {
    border-color: var(--signal-line);
    background: var(--signal-soft);
  }

  .permission > div {
    flex: 1 1 190px;
    min-width: 0;
  }

  .page-notice,
  .action-notice {
    margin-bottom: var(--space-3);
  }

  .action-notice {
    margin-top: calc(var(--space-1) * -1);
    margin-bottom: var(--space-3);
  }

  .permission-title {
    font-size: 0.9375rem;
    font-weight: 700;
  }

  .permission p {
    margin: 3px 0 0;
    color: var(--muted);
    font-size: 0.8125rem;
    line-height: 1.45;
  }

  .add-form {
    display: flex;
    gap: var(--space-2);
    margin-bottom: var(--space-4);
    padding: var(--space-3);
  }

  .add-form .input {
    height: 44px;
  }

  .group {
    margin-bottom: var(--space-4);
  }

  .group-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0 var(--space-1) var(--space-2);
  }

  .group-label {
    text-transform: capitalize;
    color: var(--soft);
    font-size: 0.8125rem;
    font-weight: 600;
  }

  .group-count {
    color: var(--muted);
    font-size: 0.8125rem;
    font-family: var(--font-mono);
    font-variant-numeric: tabular-nums;
  }

  .reminder-list {
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
  }

  .reminder {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-3);
    padding: var(--space-3);
  }

  .reminder-main {
    display: flex;
    align-items: center;
    gap: 10px;
    min-width: 0;
    flex: 1 1 auto;
  }

  .reminder-copy {
    min-width: 0;
    flex: 1;
  }

  .reminder-clock {
    width: 24px;
    height: 24px;
    display: grid;
    place-items: center;
    color: var(--muted);
    flex: none;
  }

  .reminder-clock.due {
    color: var(--signal);
  }

  .reminder-title {
    font-size: 0.875rem;
    font-weight: 600;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
    overflow-wrap: anywhere;
    line-height: 1.35;
  }

  .reminder-meta {
    color: var(--muted);
    font-size: 0.8125rem;
    font-family: var(--font-mono);
    font-variant-numeric: tabular-nums;
    margin-top: 2px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .reminder-actions {
    display: flex;
    gap: 5px;
    flex: none;
  }

  .small {
    height: 44px;
    padding: 0 12px;
    font-size: 0.875rem;
    border-radius: var(--radius-control);
  }

  .check {
    width: 44px;
    padding: 0;
    display: grid;
    place-items: center;
    color: var(--green);
  }
</style>
