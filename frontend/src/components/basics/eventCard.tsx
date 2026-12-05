import { useNavigate } from 'react-router-dom';
import { AlertCircle, CalendarX, Plus, RefreshCw } from 'lucide-react';

import { Button } from '../ui/button';
import { Tabs, TabsList, TabsTrigger } from '../ui/tabs';
import { PageHeader } from '../common/PageHeader';
import { EmptyState } from '../common/EmptyState';
import EventModal from './EventModal';
import { EventCardSkeleton, EventGridCard } from '../events/gallery/EventGridCard';
import { useEventGallery } from '../events/gallery/useEventGallery';
import { EVENT_TABS, type EventTab } from '../events/gallery/eventProps';

export { toEventProps, type EventProps } from '../events/gallery/eventProps';

const GRID = 'grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3';

export const EventGallery = () => {
  const navigate = useNavigate();
  const { activeTab, setActiveTab, events, isLoading, error, reload, openEvent, selectedEvent, closeEvent } =
    useEventGallery();
  const tabCopy = EVENT_TABS.find((tab) => tab.value === activeTab) ?? EVENT_TABS[0];

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6">
      <PageHeader
        title="Events"
        description="Discover meetups, pitch nights and workshops, or host your own."
        actions={
          <Button onClick={() => navigate('/event-create')}>
            <Plus /> Host an event
          </Button>
        }
      />

      <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as EventTab)}>
        <TabsList className="grid h-auto w-full grid-cols-4 sm:inline-grid sm:w-auto">
          {EVENT_TABS.map((tab) => (
            <TabsTrigger key={tab.value} value={tab.value} className="px-2 text-xs sm:px-4 sm:text-sm">
              {tab.label}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      {isLoading ? (
        <div className={GRID}>
          {Array.from({ length: 6 }).map((_, index) => (
            <EventCardSkeleton key={index} />
          ))}
        </div>
      ) : error ? (
        <EmptyState
          icon={<AlertCircle className="size-6 text-destructive" />}
          title="Something went wrong"
          description={error}
          action={
            <Button variant="outline" onClick={reload}>
              <RefreshCw /> Try again
            </Button>
          }
        />
      ) : events.length === 0 ? (
        <EmptyState icon={<CalendarX className="size-6" />} title="No events found" description={tabCopy.empty} />
      ) : (
        <div className={GRID}>
          {events.map((event) => (
            <EventGridCard
              key={event.id}
              event={event}
              showStatus={activeTab === 'hosting' || activeTab === 'tickets'}
              onOpen={openEvent}
            />
          ))}
        </div>
      )}

      <EventModal event={selectedEvent} isOpen={selectedEvent !== null} onClose={closeEvent} />
    </div>
  );
};

export default EventGallery;
