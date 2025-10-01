import { JitterGraph } from "@/components/jitter-graph";

export default function Home() {
  return (
    <div className="min-h-screen bg-white">
      <div className="container mx-auto py-8">
        <JitterGraph />
      </div>
    </div>
  );
}
