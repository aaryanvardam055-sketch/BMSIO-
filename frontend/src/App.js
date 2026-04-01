import { useState } from "react";
import "@/App.css";
import Layout from "@/components/Layout";
import DashboardPage from "@/components/DashboardPage";
import IOSummaryPage from "@/components/io-summary/IOSummaryPage";
import ControllerPage from "@/components/controller/ControllerPage";
import ComponentLibraryPage from "@/components/ComponentLibraryPage";

function App() {
  const [activeModule, setActiveModule] = useState("home");
  const [controllerInitValues, setControllerInitValues] = useState(null);

  const handleSendToController = (totals) => {
    setControllerInitValues(totals);
    setActiveModule("controller");
  };

  const renderModule = () => {
    switch (activeModule) {
      case "io-summary":
        return <IOSummaryPage onSendToController={handleSendToController} />;
      case "controller":
        return <ControllerPage initialValues={controllerInitValues} />;
      case "library":
        return <ComponentLibraryPage />;
      default:
        return <DashboardPage onNavigate={setActiveModule} />;
    }
  };

  return (
    <Layout activeModule={activeModule} onModuleChange={setActiveModule}>
      {renderModule()}
    </Layout>
  );
}

export default App;
