import type { ObjectSet } from "@osdk/client";
import { useOsdkFunction } from "@osdk/react";
import { type Message, messagesWithPerson } from "@otegami/osdk";
import { useOpenApp } from "../app/services.tsx";
import { MessageResults } from "./MessageResults.tsx";

/** Messages with one renrakusaki person (messagesWithPerson Function); the person opens in renrakusaki. */
export function PersonMessages({ personId }: { personId: string }) {
  const openApp = useOpenApp();
  const result = useOsdkFunction(messagesWithPerson, { params: { personId }, dependsOn: ["Message"] });
  return (
    <div className="awai-stack">
      <button type="button" className="awai-button awai-button--tonal" onClick={() => void openApp({ app: "renrakusaki", objectType: "Person", primaryKey: personId })}>
        連絡先で開く
      </button>
      <MessageResults set={result.data as ObjectSet<Message> | undefined} loading={result.isLoading} empty="この人とのメールはありません。" />
    </div>
  );
}
