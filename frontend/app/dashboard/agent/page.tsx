import { AgentsView } from "@/views/agent";
import { InDevelopment } from "@/shared/ui/InDevelopment";
import { isUnderConstruction } from "@/shared/utils/navigation";

export default function AgentPage() {
  if (isUnderConstruction("agent")) {
    return (
      <InDevelopment
        title="Агент"
        description="Здесь будет чат с ИИ-ассистентом по подбору и анализу кандидатов."
      />
    );
  }
  return <AgentsView />;
}
