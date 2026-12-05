import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm, Controller } from 'react-hook-form';
import toast from 'react-hot-toast';
import { Loader2 } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '../ui/card';
import { Button } from '../ui/button';
import { Label } from '../ui/label';
import { Switch } from '../ui/switch';
import eventService from '../../services/event/eventService';
import { BannerUploader } from '../events/BannerUploader';
import { SectionHeading } from '../events/form/FormBits';
import { BasicInfoSection } from '../events/form/BasicInfoSection';
import { ScheduleSection } from '../events/form/ScheduleSection';
import { VenueSection } from '../events/form/VenueSection';
import { TicketsSection } from '../events/form/TicketsSection';
import { eventFormDefaults, getErrorMessage, type EventFormData } from '../events/form/eventFormTypes';

const EventForm: React.FC = () => {
  const navigate = useNavigate();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isUploadingMainBanner, setIsUploadingMainBanner] = useState(false);
  const [isUploadingPromoImage, setIsUploadingPromoImage] = useState(false);

  const form = useForm<EventFormData>({ defaultValues: eventFormDefaults(), mode: 'onChange' });
  const { handleSubmit, control, watch, setValue, formState: { errors } } = form;
  const mainBanner = watch('mainBanner');
  const promotionalImage = watch('promotionalImage');

  const onSubmit = async (data: EventFormData) => {
    if (isSubmitting) return;
    setIsSubmitting(true);
    try {
      await eventService.createEvent(data);
      toast.success('Event created successfully!');
      // Stay in the submitting state so the button can't fire a second create while we leave.
      navigate('/events');
    } catch {
      toast.error('Failed to create event. Please try again.');
      setIsSubmitting(false);
    }
  };

  const handleCancel = () => {
    if (window.confirm('Are you sure you want to cancel? All changes will be lost.')) {
      navigate('/events');
    }
  };

  return (
    <div className="mx-auto w-full max-w-4xl p-4 md:p-8">
      <form onSubmit={handleSubmit(onSubmit)}>
        <Card className="overflow-hidden rounded-2xl border-border/70 shadow-soft">
          <CardHeader className="border-b border-border bg-muted/30">
            <CardTitle className="text-2xl font-bold tracking-tight [font-family:var(--font-display)]">Create new event</CardTitle>
            <CardDescription>Fill in the details below to publish your event</CardDescription>
          </CardHeader>

          <CardContent className="space-y-8 pt-6">
            <BasicInfoSection form={form} />
            <ScheduleSection form={form} />
            <VenueSection form={form} />
            <TicketsSection form={form} />

            <div className="space-y-4">
              <SectionHeading title="Age restriction" />
              <div className="flex items-center justify-between gap-3 rounded-xl border border-border bg-muted/30 p-4">
                <div>
                  <Label htmlFor="ageRestriction" className="text-sm font-medium text-foreground">
                    This event has age restrictions
                  </Label>
                  <p className="mt-0.5 text-xs text-muted-foreground">Attendees will need to confirm their age before registering</p>
                </div>
                <Controller
                  name="ageRestriction"
                  control={control}
                  render={({ field }) => <Switch id="ageRestriction" checked={field.value} onCheckedChange={field.onChange} />}
                />
              </div>
            </div>

            <div className="space-y-4">
              <SectionHeading title="Event branding" description="Used across listings and promotion" />
              <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                <BannerUploader
                  id="mainBanner"
                  label="Main banner"
                  helperText="Recommended size: 1200×600px"
                  uploadName="main banner"
                  value={mainBanner}
                  onChange={(url) => setValue('mainBanner', url)}
                  onUploadingChange={setIsUploadingMainBanner}
                  hasError={!!errors.mainBanner}
                  errorMessage={getErrorMessage(errors.mainBanner)}
                />
                <BannerUploader
                  id="promotionalImage"
                  label="Promotional image (optional)"
                  helperText="Recommended size: 800×800px"
                  uploadName="promotional image"
                  value={promotionalImage}
                  onChange={(url) => setValue('promotionalImage', url)}
                  onUploadingChange={setIsUploadingPromoImage}
                />
              </div>
            </div>
          </CardContent>

          <CardFooter className="flex justify-end space-x-3 border-t border-border bg-muted/20 pt-6">
            <Button type="button" variant="outline" onClick={handleCancel} disabled={isSubmitting}>
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting || isUploadingMainBanner || isUploadingPromoImage || !mainBanner}
              className="shadow-sm"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Creating...
                </>
              ) : (
                'Create event'
              )}
            </Button>
          </CardFooter>
        </Card>
      </form>
    </div>
  );
};

export default EventForm;
