import { ContentEditor } from "@/components/admin/ContentEditor";
import { TABLES } from "@/lib/admin/tables";

export default function Content() {
  return (
    <div>
      <h1 className="display mb-4 text-5xl">Content</h1>
      <p className="mb-10 max-w-2xl text-sm text-greige">Add and edit designers, houses, creative leadership, collections, licensed images, iconic works, collaborations, career records and sources. Every edit is logged. Images display only when display is allowed and licence details are complete.</p>
      <ContentEditor tables={Object.values(TABLES)} />
    </div>
  );
}
