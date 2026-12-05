import { useSearchParams } from "react-router-dom";

import { Tabs, TabsList, TabsTrigger } from "../../components/ui/tabs";
import { PageHeader } from "../../components/common/PageHeader";
import { FeedList } from "../../components/feed/FeedList";
import { PostComposer } from "../../components/feed/PostComposer";
import type { FeedScope } from "../../types/feed.types";

const TABS: Array<{ value: FeedScope; label: string; emptyTitle: string; emptyDescription: string }> = [
  { value: "all", label: "For you", emptyTitle: "No posts yet", emptyDescription: "Be the first to share something with the community." },
  {
    value: "network",
    label: "My network",
    emptyTitle: "Your network is quiet",
    emptyDescription: "Posts from you and your connections show up here. Connect with more people to fill it up.",
  },
  { value: "saved", label: "Saved", emptyTitle: "Nothing saved yet", emptyDescription: "Tap the bookmark on any post to read it later." },
];

function FeedsPage() {
  const [params, setParams] = useSearchParams();
  const scope = (TABS.find((tab) => tab.value === params.get("tab"))?.value ?? "all") as FeedScope;
  const active = TABS.find((tab) => tab.value === scope) ?? TABS[0];

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <PageHeader title="Feed" description="Updates, pitches and ideas from the ScaleUp Link community." />

      <Tabs value={scope} onValueChange={(value) => setParams(value === "all" ? {} : { tab: value }, { replace: true })}>
        <TabsList className="grid w-full grid-cols-3">
          {TABS.map((tab) => (
            <TabsTrigger key={tab.value} value={tab.value}>
              {tab.label}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      {scope !== "saved" && <PostComposer />}

      {/* key remounts the list so each tab keeps its own pagination */}
      <FeedList key={scope} scope={scope} emptyTitle={active.emptyTitle} emptyDescription={active.emptyDescription} />
    </div>
  );
}

export default FeedsPage;
