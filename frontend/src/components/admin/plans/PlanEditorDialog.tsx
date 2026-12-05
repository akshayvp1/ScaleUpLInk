import { Button } from "../../ui/button";
import { Input } from "../../ui/input";
import { Label } from "../../ui/label";
import { Switch } from "../../ui/switch";
import { Textarea } from "../../ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "../../ui/dialog";
import { DURATION_PRESETS, type PlanForm } from "./planForm";

interface PlanEditorDialogProps {
  open: boolean;
  isNew: boolean;
  form: PlanForm;
  set: <K extends keyof PlanForm>(key: K, value: PlanForm[K]) => void;
  saving: boolean;
  onClose: () => void;
  onSave: () => void;
}

/** Create / edit form for a subscription plan. */
export function PlanEditorDialog({ open, isNew, form, set, saving, onClose, onSave }: PlanEditorDialogProps) {
  return (
    <Dialog open={open} onOpenChange={(next) => !next && !saving && onClose()}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{isNew ? "New plan" : `Edit ${form.name || "plan"}`}</DialogTitle>
          <DialogDescription>Members see the name, price, description and features on the Premium page.</DialogDescription>
        </DialogHeader>
  
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="plan-name">Name</Label>
            <Input id="plan-name" value={form.name} onChange={(event) => set("name", event.target.value)} placeholder="Premium Quarterly" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="plan-code">Code</Label>
            <Input
              id="plan-code"
              value={form.code}
              onChange={(event) => set("code", event.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""))}
              placeholder="quarterly"
            />
            <p className="text-xs text-muted-foreground">Lowercase id; locked once someone buys it.</p>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="plan-price">Price</Label>
            <Input id="plan-price" type="number" min={1} inputMode="decimal" value={form.price} onChange={(event) => set("price", event.target.value)} placeholder="499" />
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="plan-duration">Duration (days)</Label>
            <div className="flex flex-wrap gap-2">
              <Input
                id="plan-duration"
                type="number"
                min={1}
                className="w-28"
                value={form.durationDays}
                onChange={(event) => set("durationDays", event.target.value)}
              />
              {DURATION_PRESETS.map((preset) => (
                <Button
                  key={preset.days}
                  type="button"
                  size="sm"
                  variant={Number(form.durationDays) === preset.days ? "default" : "outline"}
                  onClick={() => set("durationDays", String(preset.days))}
                >
                  {preset.label}
                </Button>
              ))}
            </div>
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="plan-description">Short description</Label>
            <Input
              id="plan-description"
              value={form.description}
              maxLength={240}
              onChange={(event) => set("description", event.target.value)}
              placeholder="Best value for growing founders"
            />
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="plan-features">Features (one per line)</Label>
            <Textarea
              id="plan-features"
              rows={4}
              value={form.features}
              onChange={(event) => set("features", event.target.value)}
              placeholder={"Unlimited investor connections\nPremium badge"}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="plan-order">Display order</Label>
            <Input id="plan-order" type="number" value={form.sortOrder} onChange={(event) => set("sortOrder", event.target.value)} />
          </div>
          <div className="flex flex-col justify-end gap-3">
            <label className="flex items-center justify-between gap-3 text-sm">
              Live for members <Switch checked={form.isActive} onCheckedChange={(value) => set("isActive", value)} />
            </label>
            <label className="flex items-center justify-between gap-3 text-sm">
              Highlight as best value <Switch checked={form.isFeatured} onCheckedChange={(value) => set("isFeatured", value)} />
            </label>
          </div>
        </div>
  
        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button onClick={onSave} disabled={saving}>
            {isNew ? "Create plan" : "Save changes"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
