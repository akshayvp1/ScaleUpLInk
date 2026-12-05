import { StoriesBar } from "../../components/stories/StoriesBar";
import { usePlatformSettings } from "../../context/PlatformSettingsContext";
import { PostComposer } from "../../components/feed/PostComposer";
import { FeedList } from "../../components/feed/FeedList";
import { FeedSidebar } from "../../components/feed/FeedSidebar";

/** Home: stories, the post composer and the main feed. */
function HomePage() {
  const { settings } = usePlatformSettings();
  return (
    <div className="mx-auto grid max-w-5xl gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
      <div className="min-w-0 space-y-4">
        {settings.features.stories && <StoriesBar />}
        <PostComposer />
        <FeedList scope="all" />
      </div>
      <aside className="hidden lg:block">
        <div className="sticky top-4">
          <FeedSidebar />
        </div>
      </aside>
    </div>
  );
}

export default HomePage;
