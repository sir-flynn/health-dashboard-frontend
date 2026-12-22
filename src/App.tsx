import { useEffect, useState } from "react";
import { Route, Routes } from "react-router-dom";
import { getPin } from "./api";
import { AppleHealth } from "./pages/AppleHealth";
import { Dashboard } from "./pages/Dashboard";
import { History } from "./pages/History";
import { Plan } from "./pages/Plan";
import { PlanDay } from "./pages/PlanDay";
import { Setup } from "./pages/Setup";
import { Unlock } from "./pages/Unlock";
import { Workout } from "./pages/Workout";

export function App() {
  const [unlocked, setUnlocked] = useState(() => getPin() !== "");

  useEffect(() => {
    const lock = () => setUnlocked(false);
    window.addEventListener("hd-locked", lock);
    return () => window.removeEventListener("hd-locked", lock);
  }, []);

  if (!unlocked) return <Unlock onUnlock={() => setUnlocked(true)} />;

  return (
    <Routes>
      <Route path="/" element={<Dashboard />} />
      <Route path="/workout/:id" element={<Workout />} />
      <Route path="/plan" element={<Plan />} />
      <Route path="/plan/new" element={<PlanDay />} />
      <Route path="/plan/:id" element={<PlanDay />} />
      <Route path="/setup" element={<Setup />} />
      <Route path="/apple-health" element={<AppleHealth />} />
      <Route path="/history/:id" element={<History />} />
    </Routes>
  );
}
