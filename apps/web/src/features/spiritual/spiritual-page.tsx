import { PageHeader } from '@/components/shared/page-header';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { BibleTab } from './bible-tab';
import { FastTab } from './fast-tab';
import { GratitudeTab } from './gratitude-tab';
import { PrayerTab } from './prayer-tab';
import { WordTab } from './word-tab';

const TABS = [
  { value: 'bible', label: 'Bíblia', content: BibleTab },
  { value: 'prayer', label: 'Oração', content: PrayerTab },
  { value: 'fast', label: 'Jejum', content: FastTab },
  { value: 'word', label: 'Palavra', content: WordTab },
  { value: 'gratitude', label: 'Gratidão', content: GratitudeTab },
];

export function SpiritualPage() {
  return (
    <>
      <PageHeader
        title="Espiritualidade"
        description="Seu tempo com Deus: leitura, oração, jejum e a Palavra. Só você vê."
      />
      <Tabs defaultValue="bible" className="gap-5">
        <TabsList className="w-full sm:w-fit">
          {TABS.map((tab) => (
            <TabsTrigger key={tab.value} value={tab.value} className="px-1 sm:px-4">
              {tab.label}
            </TabsTrigger>
          ))}
        </TabsList>
        {TABS.map(({ value, content: Content }) => (
          <TabsContent key={value} value={value}>
            <Content />
          </TabsContent>
        ))}
      </Tabs>
    </>
  );
}
