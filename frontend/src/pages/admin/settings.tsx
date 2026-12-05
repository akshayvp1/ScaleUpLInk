import { Bot, Building2, CreditCard, ToggleRight, Upload } from "lucide-react";

import { Input } from "../../components/ui/input";
import { Label } from "../../components/ui/label";
import { Switch } from "../../components/ui/switch";
import { Textarea } from "../../components/ui/textarea";
import { PageHeader } from "../../components/common/PageHeader";
import { DataState, StatusBadge } from "../../components/admin/shared/AdminUI";
import { SectionCard, SettingRow, UnsavedChangesBar } from "../../components/admin/settings/SettingsLayout";
import { useSettingsDraft, type SettingsSection as Section } from "../../components/admin/settings/useSettingsDraft";
import type { PlatformSettings } from "../../services/admin/adminService";

const AdminSettings = () => {
  const { response, draft, loading, error, saving, dirty, load, update, save, discard } = useSettingsDraft();

  const numberInput = <S extends Section>(section: S, key: keyof PlatformSettings[S], min: number, max: number, suffix?: string) => (
    <div className="flex items-center gap-2">
      <Input
        type="number"
        min={min}
        max={max}
        className="w-28"
        value={String(draft?.[section][key] ?? "")}
        onChange={(event) => update(section, key, Number(event.target.value) as PlatformSettings[S][typeof key])}
      />
      {suffix && <span className="text-sm text-muted-foreground">{suffix}</span>}
    </div>
  );

  const toggle = <S extends Section>(section: S, key: keyof PlatformSettings[S], disabled = false) => (
    <Switch
      checked={Boolean(draft?.[section][key])}
      disabled={disabled}
      onCheckedChange={(value) => update(section, key, value as PlatformSettings[S][typeof key])}
    />
  );

  const aiMeta = response?.meta.ai;
  const aiOff = !draft?.ai.enabled;

  return (
    <div className="mx-auto w-full max-w-4xl space-y-6 pb-24">
      <PageHeader title="Settings" description="Control how the whole platform behaves. Changes go live for every member within a minute." />

      <DataState loading={loading} error={error} isEmpty={!draft} onRetry={() => void load()}>
        {draft && (
          <div className="space-y-6">
            <SectionCard icon={Building2} title="General" description="Branding, contact details and sign-ups.">
              <SettingRow label="Platform name" hint="Shown in the browser tab, emails and AI replies.">
                <Input className="w-full sm:w-64" value={draft.general.siteName} maxLength={60} onChange={(event) => update("general", "siteName", event.target.value)} />
              </SettingRow>
              <SettingRow label="Support email" hint="Where members can reach you.">
                <Input
                  className="w-full sm:w-64"
                  type="email"
                  value={draft.general.supportEmail}
                  onChange={(event) => update("general", "supportEmail", event.target.value)}
                  placeholder="support@example.com"
                />
              </SettingRow>
              <SettingRow label="Allow new sign-ups" hint="Turn off to pause registrations.">
                {toggle("general", "allowSignups")}
              </SettingRow>
              <div className="space-y-2 py-3">
                <Label htmlFor="announcement">Announcement banner</Label>
                <Textarea
                  id="announcement"
                  rows={2}
                  maxLength={280}
                  value={draft.general.announcement}
                  onChange={(event) => update("general", "announcement", event.target.value)}
                  placeholder="Shown at the top of the app for every signed-in member. Leave empty to hide."
                />
              </div>
            </SectionCard>

            <SectionCard icon={CreditCard} title="Subscriptions" description="Premium access and the free-plan limit. Manage prices under Plans.">
              <SettingRow label="Sell Premium plans" hint="When off, nobody is limited and the Premium page is hidden.">
                {toggle("subscription", "enabled")}
              </SettingRow>
              <SettingRow label="Free investor connections" hint="How many investors a free entrepreneur can connect with.">
                {numberInput("subscription", "freeInvestorConnectionLimit", 0, 1000)}
              </SettingRow>
              <SettingRow label="Currency" hint="3-letter code used for new plans, e.g. INR or USD.">
                <Input
                  className="w-24 uppercase"
                  maxLength={3}
                  value={draft.subscription.currency.toUpperCase()}
                  onChange={(event) => update("subscription", "currency", event.target.value.toLowerCase())}
                />
              </SettingRow>
            </SectionCard>

            <SectionCard icon={ToggleRight} title="Features" description="Switch whole sections of the app on or off.">
              <SettingRow label="Stories" hint="Members can share 24-hour photo and video stories.">
                {toggle("features", "stories")}
              </SettingRow>
              <SettingRow label="Events" hint="Members can host events and sell tickets.">
                {toggle("features", "events")}
              </SettingRow>
              <SettingRow label="News" hint="Show the startup news section.">
                {toggle("features", "news")}
              </SettingRow>
            </SectionCard>

            <SectionCard icon={Upload} title="Uploads" description="Maximum file sizes for posts, stories and chat attachments.">
              <SettingRow label="Images">{numberInput("uploads", "maxImageMb", 1, 50, "MB")}</SettingRow>
              <SettingRow label="Videos">{numberInput("uploads", "maxVideoMb", 1, 500, "MB")}</SettingRow>
              <SettingRow label="Documents and audio" hint="PDFs, decks, spreadsheets, songs and other files in chat.">
                {numberInput("uploads", "maxFileMb", 1, 100, "MB")}
              </SettingRow>
            </SectionCard>

            <SectionCard icon={Bot} title="AI" description="AI writing tools and the in-app assistant.">
              <SettingRow
                label="AI provider"
                hint={
                  aiMeta?.configured
                    ? `${aiMeta.provider ? `${aiMeta.provider} · ` : ""}Model: ${aiMeta.model} · ${aiMeta.requestsToday} requests today`
                    : "Add AI_API_KEY (and AI_BASE_URL for non-OpenAI providers) to the backend .env, then restart."
                }
              >
                {aiMeta?.configured ? <StatusBadge tone="success">Connected</StatusBadge> : <StatusBadge tone="warning">Not configured</StatusBadge>}
              </SettingRow>
              <SettingRow label="Enable AI features">{toggle("ai", "enabled")}</SettingRow>
              <SettingRow label="AI assistant" hint="Chat with an assistant about fundraising, pitching and the platform.">
                {toggle("ai", "assistant", aiOff)}
              </SettingRow>
              <SettingRow label="Post writer" hint="Draft and polish posts in the composer.">
                {toggle("ai", "postWriter", aiOff)}
              </SettingRow>
              <SettingRow label="Smart replies" hint="Suggested quick replies in chat.">
                {toggle("ai", "smartReplies", aiOff)}
              </SettingRow>
              <SettingRow label="Event description writer">{toggle("ai", "eventWriter", aiOff)}</SettingRow>
              <SettingRow label="Profile bio writer">{toggle("ai", "profileWriter", aiOff)}</SettingRow>
              <SettingRow label="Daily limit per member" hint="0 means unlimited.">
                {numberInput("ai", "dailyLimitPerUser", 0, 10000, "requests")}
              </SettingRow>
            </SectionCard>
          </div>
        )}
      </DataState>

      {dirty && <UnsavedChangesBar saving={saving} onDiscard={discard} onSave={() => void save()} />}
    </div>
  );
};

export default AdminSettings;
