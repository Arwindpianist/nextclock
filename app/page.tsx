import MinimalClock from "@/components/minimal-clock";
import Starfield from "@/components/starfield";

export default function Home() {
  return (
    <div className="bg-background relative min-h-dvh overflow-hidden">
      <Starfield />
      <MinimalClock />
    </div>
  );
}
