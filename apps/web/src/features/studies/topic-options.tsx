import type { StudyTopic, StudyTrack } from '@ritmo/shared';

/** Os tópicos em aberto, agrupados pela trilha. `keep` mantém o já escolhido, mesmo concluído. */
export function TopicOptions({
  tracks,
  topics,
  keep,
  prefix = '',
}: {
  tracks: StudyTrack[];
  topics: StudyTopic[];
  keep?: string | null;
  prefix?: string;
}) {
  return (
    <>
      {tracks.map((track) => {
        const own = topics.filter(
          (topic) => topic.trackId === track.id && (topic.status !== 'done' || topic.id === keep),
        );
        if (own.length === 0) return null;
        return (
          <optgroup key={track.id} label={track.name}>
            {own.map((topic) => (
              <option key={topic.id} value={prefix + topic.id}>
                {topic.title}
              </option>
            ))}
          </optgroup>
        );
      })}
    </>
  );
}
